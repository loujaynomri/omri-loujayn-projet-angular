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

// What a reader made public: their boards and the shelves they chose to show.
@Component({
  selector: 'app-reader-profile-page',
  imports: [RouterLink, DatePipe, AvatarComponent, BoardCardComponent, CoverComponent, ReadDatePipe],
  template: `
    <div class="container page">
      @if (notFound()) {
        <div class="card state"><h1>We could not find this reader</h1><p class="muted">The account may have been deleted.</p><a routerLink="/community" class="btn btn-primary">Back to the community</a></div>
      } @else if (profile(); as p) {
        <div class="dash">
          <header class="card me">
            <div class="banner" aria-hidden="true"></div>
            <div class="av"><app-avatar [username]="p.username" [size]="112" /></div>
            <p class="eyebrow">Reader</p>
            <h1>{{ p.username }}</h1>
            @if (p.bio) { <p class="bio">{{ p.bio }}</p> } @else if (isMe()) { <p class="muted bio">You have no bio yet.</p> }
            <p class="muted small">Reader since {{ p.createdAt | date: 'MMMM y' }}<br />{{ p.publicBoards }} public {{ p.publicBoards === 1 ? 'board' : 'boards' }}</p>
            @if (isMe()) {
              <a routerLink="/settings" class="btn btn-ghost btn-small">Edit my profile</a>
              <p class="muted small hint">This is what other readers see when they open your profile.</p>
            }
            <a routerLink="/community" class="back small">← Community</a>
          </header>

          <section class="card boards" aria-labelledby="h-boards">
            <h2 id="h-boards">Boards <span class="n">{{ p.publicBoards }}</span></h2>
            <div class="scroll">
              @if (loadingBoards() && !boards().length) { <p class="muted" aria-busy="true">Opening the scrapbooks…</p> }
              @else if (!boards().length) { <p class="muted empty">{{ p.username }} has not shared any board yet.</p> }
              @else {
                <div class="mason">@for (b of boards(); track b.id) { <app-board-card [board]="b" /> }</div>
                @if (boardPage() < boardPages()) { <div class="more"><button type="button" class="btn btn-ghost btn-small" [disabled]="loadingBoards()" (click)="moreBoards()">{{ loadingBoards() ? 'Loading…' : 'Load more' }}</button></div> }
              }
            </div>
          </section>

          @for (s of shelfTabs; track s.key) {
            <section class="card shelf" [class]="'shelf s-' + s.key" [attr.aria-label]="s.label">
              <h2>{{ s.label }} @if (p.shelves[s.key].public) { <span class="n">{{ p.shelves[s.key].count }}</span> }</h2>
              <div class="scroll">
                @if (!p.shelves[s.key].public) {
                  <p class="muted empty"><span aria-hidden="true">🔒</span> {{ p.username }} keeps this shelf private.</p>
                } @else if (shelves()[s.key]; as sh) {
                  @if (!sh.entries.length) { <p class="muted empty">Nothing here yet.</p> }
                  @else {
                    <ul class="books">
                      @for (e of sh.entries; track e.id) {
                        <li>
                          <a class="book" [routerLink]="['/books', e.book.id]" [attr.aria-label]="e.book.title + ' by ' + e.book.author">
                            <span class="cv"><app-cover [url]="e.book.coverUrl" [title]="e.book.title" /></span>
                            <span class="t">{{ e.book.title }}</span>
                            @if (e.rating) { <span class="stars" [attr.aria-label]="e.rating + ' out of 5'">{{ '★'.repeat(e.rating) }}</span> }
                            @if (s.key === 'read' && e.finishDate) { <span class="muted tiny">{{ e.finishDate | readDate }}</span> }
                          </a>
                        </li>
                      }
                    </ul>
                  }
                } @else { <p class="muted" aria-busy="true">Loading the shelf…</p> }
              </div>
            </section>
          }
        </div>
      } @else {
        <p class="muted" aria-busy="true">Loading…</p>
      }
    </div>
  `,
  styles: `
    .page { max-width: 1480px; padding-top: 20px; padding-bottom: 20px; }
    /* a dashboard: the boxes sit next to each other and on top of each other and fill the screen */
    .dash { display: grid; gap: 18px; grid-template-columns: 330px repeat(3, minmax(0, 1fr)); grid-template-rows: minmax(0, 1.2fr) minmax(0, 1fr);
      grid-template-areas: 'me boards boards boards' 'me read reading tbr'; height: calc(100vh - 112px); min-height: 640px; }
    .me { grid-area: me; } .boards { grid-area: boards; } .s-read { grid-area: read; } .s-reading { grid-area: reading; } .s-tbr { grid-area: tbr; }
    .me { overflow: hidden; display: flex; flex-direction: column; align-items: center; text-align: center; gap: 8px; padding: 0 22px 24px; }
    .banner { height: 120px; width: calc(100% + 44px); margin: 0 -22px; flex: none; background: var(--wine); background-image: repeating-linear-gradient(135deg, rgba(255,255,255,0.07) 0 10px, transparent 10px 20px); }
    .av { margin-top: -62px; background: var(--parchment); border-radius: 50%; padding: 5px; display: grid; }
    h1 { font-size: 2rem; overflow-wrap: anywhere; }
    h2 { font-size: 1.3rem; margin: 0 0 10px; }
    .bio { margin: 0; white-space: pre-line; max-width: 24em; }
    .small { font-size: 0.86rem; margin: 0; }
    .tiny { font-size: 0.72rem; }
    .hint { margin-top: 4px; }
    .back { margin-top: auto; padding-top: 12px; }
    .boards, .shelf { padding: 18px 20px; display: flex; flex-direction: column; min-height: 0; }
    .scroll { overflow: auto; min-height: 0; flex: 1; padding-right: 4px; }
    .n { background: color-mix(in srgb, currentColor 14%, transparent); border-radius: 999px; padding: 0 9px; margin-left: 4px; font-size: 0.8rem; font-family: var(--sans); }
    .mason { columns: 3 220px; column-gap: 16px; }
    .mason > * { display: block; break-inside: avoid; margin-bottom: 16px; }
    .empty { margin: 0; padding: 16px; border: 2px dashed var(--sand-dark); border-radius: 12px; text-align: center; }
    .books { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(86px, 1fr)); gap: 14px 12px; }
    .book { display: grid; gap: 3px; color: var(--ink); text-decoration: none; align-content: start; }
    .book:hover .t { text-decoration: underline; }
    .t { font-size: 0.76rem; font-weight: 600; line-height: 1.2; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .stars { color: var(--gold); letter-spacing: 1px; font-size: 0.78rem; }
    .more { text-align: center; margin-top: 8px; }
    .state { padding: 40px 24px; text-align: center; display: grid; gap: 10px; justify-items: center; }
    @media (max-width: 1100px) {
      .dash { height: auto; grid-template-columns: repeat(2, minmax(0, 1fr)); grid-template-rows: none; grid-template-areas: 'me boards' 'read reading' 'tbr tbr'; }
      .scroll { max-height: 420px; }
    }
    @media (max-width: 680px) { .dash { grid-template-columns: 1fr; grid-template-areas: 'me' 'boards' 'read' 'reading' 'tbr'; } }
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
  readonly isMe = computed(() => this.auth.user()?.username === this.username());

  readonly boards = signal<BoardCard[]>([]);
  readonly boardPage = signal(1);
  readonly boardPages = signal(1);
  readonly loadingBoards = signal(false);
  readonly shelves = signal<Partial<Record<Shelf, PublicShelf>>>({});

  constructor() {
    effect(() => {
      const name = this.username();
      untracked(() => {
        this.profile.set(null); this.notFound.set(false); this.boards.set([]); this.shelves.set({});
        this.title.setTitle(`${name} · Curio`);
        this.readers.profile(name).subscribe({
          next: (p) => {
            this.profile.set(p);
            // the three shelves load together (a private shelf is not even requested)
            for (const s of this.shelfTabs) {
              if (p.shelves[s.key].public) this.readers.shelf(name, s.key).subscribe({ next: (sh) => { if (name === this.username()) this.shelves.update((m) => ({ ...m, [s.key]: sh })); } });
            }
          },
          error: () => this.notFound.set(true),
        });
        this.fetchBoards(name, 1);
      });
    });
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
