import { Component, computed, inject, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { apiErrorMessages } from '../core/api-error';
import { AuthService } from '../core/auth.service';
import { CollectionService } from '../core/collection.service';
import { CollectionCard } from '../core/models';
import { ToastService } from '../core/toast.service';

// "Add to a collection" on a book page: tick the collections that should contain this book, or start a new one.
@Component({
  selector: 'app-add-to-collection',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    @if (auth.isLoggedIn()) {
      <div class="atc">
        <button type="button" class="btn btn-ghost btn-small" [attr.aria-expanded]="open()" (click)="toggle()">
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 4h11a2 2 0 0 1 2 2v14l-3.5-2.2L11 20V6a2 2 0 0 0-2-2z M5 4v14a2 2 0 0 0 2 2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" /></svg>
          Add to a collection @if (inCount()) { <span class="n">{{ inCount() }}</span> }
        </button>
        @if (open()) {
          <section class="card pop" aria-label="Your collections">
            @if (loading()) {
              <p class="muted" aria-busy="true">Loading your collections…</p>
            } @else {
              @if (!items().length) { <p class="muted">You have no collection yet. Start your first one:</p> }
              <ul class="list">
                @for (c of items(); track c.id) {
                  <li>
                    <button type="button" class="row" [class.in]="c.hasBook" [disabled]="busy()" [attr.aria-pressed]="c.hasBook" (click)="toggleBook(c)">
                      <span class="tick" aria-hidden="true">{{ c.hasBook ? '✓' : '' }}</span>
                      <span class="name">{{ c.title }}</span>
                      <span class="muted small">{{ c.bookCount }} {{ c.bookCount === 1 ? 'book' : 'books' }}@if (c.visibility === 'private') { · private }</span>
                    </button>
                  </li>
                }
              </ul>
              <form class="new" (ngSubmit)="create()">
                <label class="sr-only" for="atc-new">Name of a new collection</label>
                <input id="atc-new" class="input" [formControl]="title" maxlength="150" placeholder="New collection, e.g. Dark Academia" />
                <button class="btn btn-primary btn-small" type="submit" [disabled]="title.invalid || busy()">Create &amp; add</button>
              </form>
              @for (m of errors(); track m) { <p class="error-text">{{ m }}</p> }
              <a routerLink="/collections" [queryParams]="{ tab: 'mine' }" class="small">Manage my collections →</a>
            }
          </section>
        }
      </div>
    }
  `,
  styles: `
    .atc { display: grid; gap: 10px; justify-items: start; }
    .btn { display: inline-flex; align-items: center; gap: 8px; }
    .n { background: color-mix(in srgb, currentColor 16%, transparent); border-radius: 999px; padding: 0 8px; font-size: 0.78rem; }
    .pop { padding: 16px 18px; display: grid; gap: 12px; width: min(100%, 26em); border-left: 5px solid var(--olive); }
    .list { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; max-height: 240px; overflow: auto; }
    .row { width: 100%; display: grid; grid-template-columns: 24px 1fr auto; align-items: center; gap: 10px; text-align: left; background: var(--paper); border: 1.5px solid var(--sand-dark); border-radius: 8px; padding: 8px 12px; color: var(--ink); transition: border-color 0.15s, background 0.15s; }
    .row:hover { border-color: var(--accent); }
    .row.in { border-color: var(--olive); background: var(--olive-soft); }
    .tick { width: 22px; height: 22px; border: 1.5px solid var(--sand-dark); border-radius: 5px; display: grid; place-items: center; font-weight: 800; color: var(--olive); background: var(--parchment); }
    .row.in .tick { border-color: var(--olive); }
    .name { font-weight: 600; overflow-wrap: anywhere; }
    .new { display: flex; gap: 8px; }
    .new .input { flex: 1; min-width: 0; }
    .small { font-size: 0.84rem; }
  `,
})
export class AddToCollectionComponent {
  readonly bookId = input.required<number>();

  readonly auth = inject(AuthService);
  private readonly api = inject(CollectionService);
  private readonly toasts = inject(ToastService);

  readonly open = signal(false);
  readonly loading = signal(false);
  readonly busy = signal(false);
  readonly items = signal<CollectionCard[]>([]);
  readonly errors = signal<string[]>([]);
  readonly inCount = computed(() => this.items().filter((c) => c.hasBook).length);
  readonly title = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(150), Validators.pattern(/\S/)] });

  toggle(): void {
    this.open.update((v) => !v);
    if (this.open()) this.load();
  }

  private load(): void {
    this.loading.set(true); this.errors.set([]);
    this.api.mine(this.bookId()).subscribe({
      next: (list) => { this.items.set(list); this.loading.set(false); },
      error: (e) => { this.loading.set(false); this.errors.set(apiErrorMessages(e)); },
    });
  }

  // tick = add the book, untick = remove it (the list updates by itself)
  toggleBook(c: CollectionCard): void {
    this.busy.set(true); this.errors.set([]);
    const adding = !c.hasBook;
    const done = () => {
      this.busy.set(false);
      this.items.update((l) => l.map((x) => (x.id === c.id ? { ...x, hasBook: adding, bookCount: x.bookCount + (adding ? 1 : -1) } : x)));
      this.toasts.show(adding ? `Added to “${c.title}”.` : `Removed from “${c.title}”.`, 'success');
    };
    const fail = (e: unknown) => { this.busy.set(false); this.errors.set(apiErrorMessages(e)); };
    if (adding) this.api.addBook(c.id, this.bookId()).subscribe({ next: done, error: fail });
    else this.api.removeBook(c.id, this.bookId()).subscribe({ next: done, error: fail });
  }

  create(): void {
    if (this.title.invalid) return;
    this.busy.set(true); this.errors.set([]);
    this.api.create({ title: this.title.value.trim(), description: null, coverUrl: null, visibility: 'public' }).subscribe({
      next: (c) => {
        this.api.addBook(c.id, this.bookId()).subscribe({
          next: () => { this.busy.set(false); this.title.reset(''); this.toasts.show(`Added to the new collection “${c.title}”.`, 'success'); this.load(); },
          error: (e) => { this.busy.set(false); this.errors.set(apiErrorMessages(e)); this.load(); },
        });
      },
      error: (e) => { this.busy.set(false); this.errors.set(apiErrorMessages(e)); },
    });
  }
}
