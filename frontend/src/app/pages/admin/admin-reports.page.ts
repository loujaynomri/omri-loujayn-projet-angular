import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminService } from '../../core/admin.service';
import { ConfirmService } from '../../core/confirm.service';
import { AdminReport, AdminStats, ReportPage, ReportStatus, ReportTarget } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { TARGET_LABELS } from '../../shared/report-categories';
import { AdminTabsComponent } from './admin-tabs.component';

type State = { s: 'loading' } | { s: 'error' } | { s: 'ok'; data: ReportPage };

// The administrator's dashboard: what is going on (numbers) and the reports to decide.
@Component({
  selector: 'app-admin-reports-page',
  imports: [DatePipe, RouterLink, AdminTabsComponent],
  template: `
    <section class="container page">
      <header class="head">
        <div><h1>Moderation</h1><p class="muted">Read the reports, then remove the content or dismiss the report.</p></div>
        <app-admin-tabs />
      </header>

      @if (stats(); as st) {
        <div class="tiles" aria-label="Numbers">
          <div class="tile hot" [class.zero]="st.reports.open === 0"><b>{{ st.reports.open }}</b><span>open {{ st.reports.open === 1 ? 'report' : 'reports' }}</span></div>
          <div class="tile"><b>{{ st.reports.resolved }}</b><span>resolved</span></div>
          <div class="tile"><b>{{ st.reports.dismissed }}</b><span>dismissed</span></div>
          <div class="tile"><b>{{ st.reports.lastWeek }}</b><span>in the last 7 days</span></div>
          <div class="tile plain"><b>{{ st.platform.readers }}</b><span>readers</span></div>
          <div class="tile plain"><b>{{ st.platform.books }}</b><span>books</span></div>
          <div class="tile plain"><b>{{ st.platform.publicBoards }}</b><span>public boards</span></div>
          <div class="tile plain"><b>{{ st.platform.publicCollections }}</b><span>public collections</span></div>
        </div>
        @if (st.openByCategory.length) {
          <p class="why"><strong>Open reports by reason:</strong>
            @for (c of st.openByCategory; track c.category) { <span class="pill">{{ c.label }} · {{ c.count }}</span> }
          </p>
        }
      }

      <div class="filters">
        <div class="seg" role="group" aria-label="Status">
          @for (o of statuses; track o.value) { <button type="button" [class.on]="status() === o.value" (click)="setStatus(o.value)">{{ o.label }}</button> }
        </div>
        <label class="type">Type
          <select class="input" [value]="type()" (change)="setType($any($event.target).value)">
            <option value="">All</option>
            @for (t of types; track t.value) { <option [value]="t.value">{{ t.label }}</option> }
          </select>
        </label>
      </div>

      @switch (state().s) {
        @case ('loading') { <div class="card skel" aria-busy="true"></div> }
        @case ('error') { <div class="card empty"><p>We could not load the reports.</p><button type="button" class="btn btn-primary" (click)="reload()">Try again</button></div> }
        @default {
          @if (data(); as d) {
            @if (!d.data.length) {
              <div class="card empty"><p>{{ status() === 'open' ? 'No open reports. All quiet.' : 'No reports here.' }}</p></div>
            }
            <ul class="list">
              @for (r of d.data; track r.id) {
                <li class="card rep" [class.closed]="r.status !== 'open'">
                  <div class="top">
                    <span class="chip kind">{{ label(r.targetType) }}</span>
                    <span class="reason">{{ r.categoryLabel }}</span>
                    @if (r.otherOpenReports > 0) { <span class="more">+ {{ r.otherOpenReports }} other open {{ r.otherOpenReports === 1 ? 'report' : 'reports' }} on this</span> }
                    <span class="when">{{ r.createdAt | date: 'd MMM y, HH:mm' }}</span>
                  </div>

                  <p class="who">Reported by <strong>{{ r.reporter.username }}</strong>@if (r.targetUser) { · content by <strong>{{ r.targetUser.username }}</strong> }</p>
                  @if (r.details) { <p class="details">“{{ r.details }}”</p> }

                  <div class="content">
                    @if (r.targetType === 'image') {
                      @if (r.targetExists && r.snapshot?.filePath) { <img [src]="r.snapshot!.filePath" [alt]="r.snapshot?.altText || 'Reported picture'" loading="lazy" /> }
                      @else { <p class="gone">The picture was removed.</p> }
                      @if (r.snapshot?.caption) { <p class="cap">{{ r.snapshot!.caption }}</p> }
                    } @else if (r.snapshot?.body) {
                      <blockquote>{{ r.snapshot!.body }}</blockquote>
                      <p class="cap">{{ r.targetType === 'book_comment' ? 'On the book' : 'On the board' }} “{{ r.snapshot!.bookTitle || r.snapshot!.boardTitle }}”</p>
                    } @else {
                      <p class="ttl">{{ r.snapshot?.title }}</p>
                      @if (r.snapshot?.description) { <p class="cap">{{ r.snapshot!.description }}</p> }
                      @if (r.snapshot?.bookTitle) { <p class="cap">About “{{ r.snapshot!.bookTitle }}”</p> }
                    }
                    @if (!r.targetExists && r.targetType !== 'image') { <p class="gone">This content was removed.</p> }
                  </div>

                  @if (r.status === 'open') {
                    <div class="act">
                      @if (r.targetExists && r.link) { <a [routerLink]="r.link" class="btn btn-ghost btn-small" target="_blank" rel="noopener">Open it</a> }
                      <input class="input note" type="text" maxlength="500" placeholder="Note for the record (optional)" [value]="notes()[r.id] ?? ''" (input)="setNote(r.id, $any($event.target).value)" [attr.aria-label]="'Note for report ' + r.id" />
                      <button type="button" class="btn btn-ghost btn-small" [disabled]="busyId() === r.id" (click)="dismiss(r)">Dismiss</button>
                      <button type="button" class="btn btn-primary btn-small danger" [disabled]="busyId() === r.id" (click)="remove(r)">Remove {{ r.targetExists ? 'content' : 'and close' }}</button>
                    </div>
                  } @else {
                    <p class="done"><strong>{{ r.status === 'resolved' ? 'Content removed' : 'Dismissed' }}</strong> by {{ r.resolvedBy || 'an administrator' }} · {{ r.resolvedAt | date: 'd MMM y, HH:mm' }}@if (r.adminNote) { · “{{ r.adminNote }}” }</p>
                  }
                </li>
              }
            </ul>

            @if (d.totalPages > 1) {
              <div class="pager">
                <button type="button" class="btn btn-ghost btn-small" [disabled]="page() <= 1" (click)="page.set(page() - 1)">Previous</button>
                <span>Page {{ d.page }} of {{ d.totalPages }}</span>
                <button type="button" class="btn btn-ghost btn-small" [disabled]="page() >= d.totalPages" (click)="page.set(page() + 1)">Next</button>
              </div>
            }
          }
        }
      }
    </section>
  `,
  styles: `
    .page { padding-top: 30px; padding-bottom: 30px; display: grid; gap: 22px; }
    .head { display: flex; justify-content: space-between; align-items: end; gap: 16px; flex-wrap: wrap; }
    h1 { font-size: clamp(2.2rem, 4vw, 3rem); }
    .tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 12px; }
    .tile { display: grid; gap: 2px; padding: 14px 16px; border-radius: 14px; background: var(--parchment); border: 1px solid var(--sand); box-shadow: var(--shadow); }
    .tile b { font-family: var(--serif); font-size: 2.2rem; line-height: 1; font-weight: 600; }
    .tile span { font-size: 0.82rem; color: var(--muted); }
    .tile.hot { background: linear-gradient(160deg, #8d4452, #6a2735); color: #fbf0ec; border-color: transparent; }
    .tile.hot span { color: #f1d9d6; }
    .tile.hot.zero { background: linear-gradient(160deg, #6f7c44, #55612f); }
    .tile.plain { background: transparent; box-shadow: none; }
    .why { font-size: 0.9rem; display: flex; flex-wrap: wrap; gap: 6px 8px; align-items: center; }
    .pill { background: var(--pill); border-radius: 999px; padding: 2px 11px; font-size: 0.82rem; }
    .filters { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
    .seg { display: inline-flex; padding: 4px; border-radius: 999px; background: var(--pill); }
    .seg button { border: 0; background: none; padding: 6px 15px; border-radius: 999px; font-weight: 600; font-size: 0.86rem; color: var(--muted); }
    .seg button.on { background: var(--btn); color: #fbf5e8; }
    .type { display: inline-flex; align-items: center; gap: 8px; font-size: 0.88rem; font-weight: 600; }
    .type .input { width: auto; }
    .skel { height: 160px; background: linear-gradient(90deg, var(--sand) 25%, var(--shimmer) 50%, var(--sand) 75%); background-size: 200% 100%; animation: shimmer 1.4s infinite; }
    @keyframes shimmer { to { background-position: -200% 0; } }
    .empty { padding: 36px 24px; text-align: center; display: grid; gap: 12px; justify-items: center; }
    .list { list-style: none; margin: 0; padding: 0; display: grid; gap: 16px; }
    .rep { padding: 18px 20px; display: grid; gap: 10px; border-left: 5px solid var(--burgundy); }
    .rep.closed { border-left-color: var(--sand-dark); opacity: 0.9; }
    .top { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .kind { font-size: 0.78rem; padding: 2px 12px; }
    .reason { font-weight: 700; color: var(--burgundy); }
    .more { font-size: 0.8rem; color: var(--muted); }
    .when { margin-left: auto; font-size: 0.8rem; color: var(--muted); }
    .who { font-size: 0.9rem; color: var(--muted); }
    .who strong { color: var(--ink); }
    .details { font-family: var(--serif); font-style: italic; font-size: 1.05rem; }
    .content { padding: 12px 14px; border-radius: 10px; background: var(--ivory); border: 1px dashed var(--sand-dark); display: grid; gap: 6px; }
    .content img { max-height: 220px; max-width: 100%; border-radius: 8px; object-fit: contain; justify-self: start; }
    blockquote { margin: 0; font-family: var(--serif); font-size: 1.1rem; white-space: pre-line; }
    .ttl { font-family: var(--serif); font-size: 1.2rem; font-weight: 600; }
    .cap { font-size: 0.85rem; color: var(--muted); }
    .gone { color: var(--danger); font-weight: 600; font-size: 0.88rem; }
    .act { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .note { flex: 1; min-width: 180px; padding: 6px 12px; font-size: 0.88rem; }
    .btn.danger { background: #8d2f2a; }
    .btn.danger:hover { background: #702420; }
    .done { font-size: 0.88rem; color: var(--muted); }
    .pager { display: flex; align-items: center; justify-content: center; gap: 16px; font-size: 0.9rem; }
  `,
})
export class AdminReportsPage {
  private readonly api = inject(AdminService);
  private readonly confirm = inject(ConfirmService);
  private readonly toasts = inject(ToastService);

  readonly statuses: { value: ReportStatus | 'all'; label: string }[] = [
    { value: 'open', label: 'Open' }, { value: 'resolved', label: 'Resolved' }, { value: 'dismissed', label: 'Dismissed' }, { value: 'all', label: 'All' },
  ];
  readonly types = (Object.keys(TARGET_LABELS) as ReportTarget[]).map((value) => ({ value, label: TARGET_LABELS[value] }));
  label(t: ReportTarget): string { return TARGET_LABELS[t]; }

  readonly status = signal<ReportStatus | 'all'>('open');
  readonly type = signal<ReportTarget | ''>('');
  readonly page = signal(1);
  readonly state = signal<State>({ s: 'loading' });
  readonly data = computed(() => { const s = this.state(); return s.s === 'ok' ? s.data : null; });
  readonly stats = signal<AdminStats | null>(null);
  readonly notes = signal<Record<number, string>>({});
  readonly busyId = signal<number | null>(null);

  constructor() {
    this.loadStats();
    effect(() => {
      const f = { status: this.status(), type: this.type(), page: this.page() };
      untracked(() => this.load(f));
    });
  }

  setStatus(s: ReportStatus | 'all'): void { this.page.set(1); this.status.set(s); }
  setType(t: ReportTarget | ''): void { this.page.set(1); this.type.set(t); }
  setNote(id: number, v: string): void { this.notes.update((n) => ({ ...n, [id]: v })); }

  private loadStats(): void { this.api.stats().subscribe({ next: (s) => this.stats.set(s), error: () => this.stats.set(null) }); }
  private load(f: { status: ReportStatus | 'all'; type: ReportTarget | ''; page: number }): void {
    this.state.set({ s: 'loading' });
    this.api.reports(f).subscribe({ next: (d) => this.state.set({ s: 'ok', data: d }), error: () => this.state.set({ s: 'error' }) });
  }
  reload(): void { this.load({ status: this.status(), type: this.type(), page: this.page() }); this.loadStats(); }

  private decide(r: AdminReport, action: 'dismiss' | 'remove_content', done: string): void {
    this.busyId.set(r.id);
    this.api.resolve(r.id, action, this.notes()[r.id] ?? '').subscribe({
      next: () => { this.busyId.set(null); this.toasts.show(done, 'success'); this.reload(); },
      error: () => { this.busyId.set(null); this.toasts.show('Could not save the decision. It may already be handled.', 'error'); this.reload(); },
    });
  }

  dismiss(r: AdminReport): void { this.decide(r, 'dismiss', 'Report dismissed. The content stays.'); }

  async remove(r: AdminReport): Promise<void> {
    const ok = await this.confirm.ask({
      title: r.targetExists ? 'Remove this content?' : 'Close this report?',
      message: r.targetExists ? `The ${this.label(r.targetType).toLowerCase()} will be deleted for good, and every open report about it will be closed.` : 'The content is already gone. The report will be closed.',
      confirmLabel: r.targetExists ? 'Remove it' : 'Close',
      cancelLabel: 'Cancel',
    });
    if (ok) this.decide(r, 'remove_content', r.targetExists ? 'Content removed.' : 'Report closed.');
  }
}
