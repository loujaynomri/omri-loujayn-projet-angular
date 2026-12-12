import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { AuthService } from '../../core/auth.service';
import { BoardService } from '../../core/board.service';
import { BoardCard, PublicShelf, ReaderProfile, Shelf } from '../../core/models';
import { ReaderService } from '../../core/reader.service';
import { AvatarComponent } from '../../shared/avatar.component';
import { BoardCardComponent } from '../../shared/board-card.component';
import { CoverComponent } from '../../shared/cover.component';
import { ReadDatePipe } from '../../shared/pipes';

type Tab = 'boards' | Shelf;

// What a reader made public: their boards and the shelves they chose to show.
@Component({
  selector: 'app-reader-profile-page',
  imports: [RouterLink, DatePipe, AvatarComponent, BoardCardComponent, CoverComponent, ReadDatePipe],
  template: `
    <div class="container page">
      <nav class="crumbs" aria-label="Breadcrumb"><a routerLink="/community">Community</a> <span aria-hidden="true">/</span> <span>{{ username() }}</span></nav>

      @if (notFound()) {
        <div class="card state"><h1>We could not find this reader</h1><p class="muted">The account may have been deleted.</p><a routerLink="/community" class="btn btn-primary">Back to the community</a></div>
      } @else if (profile(); as p) {
        <header class="card hero">
          <app-avatar [username]="p.username" [size]="112" />
          <div class="who">
            <p class="eyebrow">Reader</p>
            <h1>{{ p.username }}</h1>
            @if (p.bio) { <p class="bio">{{ p.bio }}</p> }
            <p class="muted small">Reader since {{ p.createdAt | date: 'MMMM y' }} · {{ p.publicBoards }} public {{ p.publicBoards === 1 ? 'board' : 'boards' }}</p>
          </div>
          @if (isMe()) { <a routerLink="/settings" class="btn btn-ghost btn-small">Edit my profile</a> }
        </header>

        @if (isMe()) { <p class="muted me">This is what other readers see when they open your profile.</p> }

        <div class="tabs" role="tablist" aria-label="What this reader shares">
          <button type="button" role="tab" [attr.aria-selected]="tab() === 'boards'" [class.on]="tab() === 'boards'" (click)="go('boards')">Boards <span class="n">{{ p.publicBoards }}</span></button>
          @for (s of shelfTabs; track s.key) {
            <button type="button" role="tab" [attr.aria-selected]="tab() === s.key" [class.on]="tab() === s.key" (click)="go(s.key)">
              {{ s.label }} @if (p.shelves[s.key].public) { <span class="n">{{ p.shelves[s.key].count }}</span> } @else { <span class="lock" aria-label="private">🔒</span> }
            </button>
          }
        </div>

        @if (tab() === 'boards') {
          @if (loadingBoards() && !boards().length) { <p class="muted" aria-busy="true">Opening the scrapbooks…</p> }
          @else if (!boards().length) { <div class="card state"><h2>No public board yet</h2><p class="muted">{{ p.username }} has not shared any board.</p></div> }
          @else {
            <div class="mason">@for (b of boards(); track b.id) { <app-board-card [board]="b" /> }</div>
            @if (boardPage() < boardPages()) { <div class="more"><button type="button" class="btn btn-ghost" [disabled]="loadingBoards()" (click)="moreBoards()">{{ loadingBoards() ? 'Loading…' : 'Load more' }}</button></div> }
          }
        } @else {
          @if (shelfIsPrivate()) {
            <div class="card state"><h2>This shelf is private</h2><p class="muted">{{ p.username }} chose not to show it.</p></div>
          } @else if (shelf(); as sh) {
            @if (!sh.entries.length) { <div class="card state"><h2>Nothing here yet</h2></div> }
            @else {
              <ul class="books">
                @for (e of sh.entries; track e.id) {
                  <li>
                    <a class="book" [routerLink]="['/books', e.book.id]">
                      <span class="cv"><app-cover [url]="e.book.coverUrl" [title]="e.book.title" /></span>
                      <span class="t">{{ e.book.title }}</span>
                      <span class="muted small">{{ e.book.author }}</span>
                      @if (e.rating) { <span class="stars" [attr.aria-label]="e.rating + ' out of 5'">{{ '★'.repeat(e.rating) }}</span> }
                      @if (e.finishDate) { <span class="muted small">Finished {{ e.finishDate | readDate }}</span> }
                    </a>
                  </li>
                }
              </ul>
            }
          } @else { <p class="muted" aria-busy="true">Loading the shelf…</p> }
        }
      } @else {
        <p class="muted" aria-busy="true">Loading…</p>
      }
    </div>
  `,
  styles: `
    .page { padding-top: 24px; padding-bottom: 60px; }
    .crumbs { font-size: 0.9rem; color: var(--muted); margin-bottom: 16px; }
    .hero { display: flex; align-items: center; gap: 24px; padding: 26px 30px; flex-wrap: wrap; }
    .who { flex: 1; min-width: 200px; display: grid; gap: 4px; }
    h1 { font-size: clamp(1.9rem, 4vw, 2.6rem); overflow-wrap: anywhere; }
    .bio { margin: 0; max-width: 46em; white-space: pre-line; }
    .small { font-size: 0.88rem; margin: 0; }
    .me { margin: 12px 0 0; font-size: 0.9rem; }
    .tabs { display: flex; gap: 8px; flex-wrap: wrap; margin: 22px 0 20px; }
    .tabs button { background: transparent; border: 1.5px solid var(--sand-dark); color: var(--ink); border-radius: 999px; padding: 8px 16px; font-weight: 600; cursor: pointer; font: inherit; font-weight: 600; }
    .tabs button:hover { border-color: var(--wine); }
    .tabs button.on { background: var(--wine); border-color: var(--wine); color: #fff; }
    .n { background: color-mix(in srgb, currentColor 16%, transparent); border-radius: 999px; padding: 0 8px; margin-left: 4px; font-size: 0.82rem; }
    .mason { columns: 4 260px; column-gap: 20px; }
    .mason > * { display: block; break-inside: avoid; margin-bottom: 20px; }
    .books { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 22px 18px; }
    .book { display: grid; gap: 4px; color: var(--ink); text-decoration: none; align-content: start; }
    .book:hover .t { text-decoration: underline; }
    .cv { display: block; }
    .t { font-weight: 600; line-height: 1.25; }
    .stars { color: var(--gold); letter-spacing: 1px; }
    .more { text-align: center; margin-top: 12px; }
    .state { padding: 40px 24px; text-align: center; display: grid; gap: 10px; justify-items: center; }
  `,
})
export class ReaderProfilePage {
  readonly username = input.required<string>();   // route parameter /readers/:username

  private readonly readers = inject(ReaderService);
  private readonly boardApi = inject(BoardService);
  private readonly title = inject(Title);
  private readonly auth = inject(AuthService);

  readonly shelfTabs: { key: Shelf; label: string }[] = [{ key: 'read', label: 'Read' }, { key: 'reading', label: 'Reading' }, { key: 'tbr', label: 'Want to read' }];
  readonly profile = signal<ReaderProfile | null>(null);
  readonly notFound = signal(false);
  readonly tab = signal<Tab>('boards');
  readonly shelfIsPrivate = computed(() => { const t = this.tab(); const p = this.profile(); return t !== 'boards' && !!p && !p.shelves[t].public; });
  readonly isMe = computed(() => this.auth.user()?.username === this.username());

  readonly boards = signal<BoardCard[]>([]);
  readonly boardPage = signal(1);
  readonly boardPages = signal(1);
  readonly loadingBoards = signal(false);
  readonly shelf = signal<PublicShelf | null>(null);

  constructor() {
    effect(() => {
      const name = this.username();
      untracked(() => {
        this.profile.set(null); this.notFound.set(false); this.tab.set('boards'); this.boards.set([]); this.shelf.set(null);
        this.title.setTitle(`${name} · Curio`);
        this.readers.profile(name).subscribe({ next: (p) => this.profile.set(p), error: () => this.notFound.set(true) });
        this.fetchBoards(name, 1);
      });
    });
  }

  go(tab: Tab): void {
    this.tab.set(tab);
    if (tab === 'boards') return;
    this.shelf.set(null);
    if (this.profile()?.shelves[tab].public) this.readers.shelf(this.username(), tab).subscribe({ next: (s) => { if (this.tab() === tab) this.shelf.set(s); } });
  }

  moreBoards(): void { this.fetchBoards(this.username(), this.boardPage() + 1); }

  private fetchBoards(name: string, page: number): void {
    this.loadingBoards.set(true);
    this.boardApi.community('newest', page, 12, { username: name }).subscribe({
      next: (r) => {
        if (name !== this.username()) return;
        this.boards.update((l) => (page === 1 ? r.data : [...l, ...r.data]));
        this.boardPage.set(r.page); this.boardPages.set(r.totalPages); this.loadingBoards.set(false);
      },
      error: () => this.loadingBoards.set(false),
    });
  }
}
