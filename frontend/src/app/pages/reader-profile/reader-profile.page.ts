import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { AuthService } from '../../core/auth.service';
import { BoardService } from '../../core/board.service';
import { CollectionService } from '../../core/collection.service';
import { BoardCard, CollectionCard, PublicShelf, ReaderProfile, Shelf } from '../../core/models';
import { ReaderService } from '../../core/reader.service';
import { AvatarComponent } from '../../shared/avatar.component';
import { BoardCardComponent } from '../../shared/board-card.component';
import { CollectionCardComponent } from '../../shared/collection-card.component';
import { CoverComponent } from '../../shared/cover.component';
import { OrnamentComponent } from '../../shared/ornament.component';
import { ReadDatePipe } from '../../shared/pipes';

// What a reader made public: their boards and the shelves they chose to show.
@Component({
  selector: 'app-reader-profile-page',
  imports: [RouterLink, DatePipe, AvatarComponent, BoardCardComponent, CollectionCardComponent, CoverComponent, ReadDatePipe, OrnamentComponent],
  template: `
    <div class="container page">
      @if (notFound()) {
        <div class="card state"><h1>We could not find this reader</h1><p class="muted">The account may have been deleted.</p><a routerLink="/community" class="btn btn-primary">Back to the community</a></div>
      } @else if (profile(); as p) {
        <h1 class="ptitle">{{ p.username }}</h1>
        @if (p.bio) { <p class="callout">{{ p.bio }}</p> } @else if (isMe()) { <p class="callout"><a routerLink="/settings">Add a bio</a> so other readers know what you like to read.</p> }
        <div class="dash">
          <header class="card me paper-object">
            <span class="clip" aria-hidden="true"><app-ornament kind="paperclip" /></span>
            <div class="top">
              <p class="mark"><span class="sc">curio</span><span class="type">Reader card</span></p>
              <div class="polaroid av"><app-avatar [username]="p.username" [size]="104" /><span class="cap">{{ p.username }}</span></div>
            </div>
            <dl class="fields">
              <div class="f"><dt>name</dt><dd><h1>{{ p.username }}</h1></dd></div>
              <div class="f"><dt>reader since</dt><dd>{{ p.createdAt | date: 'MMMM y' }}</dd></div>
              <div class="f"><dt>public boards</dt><dd>{{ p.publicBoards }}</dd></div>
              <div class="f"><dt>about me</dt><dd class="bio">@if (p.bio) { {{ p.bio }} } @else if (isMe()) { <a routerLink="/settings">Add a bio in your settings</a> } @else { Quietly reading. }</dd></div>
            </dl>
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

          <section class="card colls" aria-labelledby="h-colls">
            <h2 id="h-colls">Collections <span class="n">{{ collections().length }}</span></h2>
            <div class="scroll">
              @if (!collections().length) {
                <p class="muted empty">{{ isMe() ? 'None of your collections is public yet.' : p.username + ' has not shared any collection yet.' }}@if (isMe()) { <a routerLink="/collections" [queryParams]="{ tab: 'mine' }">Manage my collections</a> }</p>
              } @else {
                <div class="cgrid">@for (c of collections(); track c.id) { <app-collection-card [collection]="c" /> }</div>
              }
            </div>
          </section>

          <div class="shelves">
          @for (s of shelfTabs; track s.key) {
            @if (p.shelves[s.key].public) {
            <section class="card shelf" [class]="'shelf s-' + s.key" [attr.aria-label]="s.label">
              <h2>{{ s.label }} <span class="n">{{ p.shelves[s.key].count }}</span></h2>
              <div class="scroll">
                @if (shelves()[s.key]; as sh) {
                  @if (!sh.entries.length) { <p class="muted empty">Nothing here yet.</p> }
                  @else {
                    <ul class="books">
                      @for (e of sh.entries; track e.id) {
                        <li>
                          <a class="book" [routerLink]="['/books', e.book.id]" [queryParams]="isMe() ? { view: 'mine' } : {}" [attr.aria-label]="e.book.title + ' by ' + e.book.author">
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
          }
          </div>
        </div>
      } @else {
        <p class="muted" aria-busy="true">Loading…</p>
      }
    </div>
  `,
  styles: `
    .page { max-width: 1480px; padding-top: 20px; padding-bottom: 20px; }
    /* a dashboard: the boxes sit next to each other and on top of each other and fill the screen */
    .dash { display: grid; gap: 18px; grid-template-columns: 330px minmax(0, 1fr); grid-template-areas: 'me boards' 'me colls' 'me shelves'; align-items: start; }
    .me { grid-area: me; } .boards { grid-area: boards; } .colls { grid-area: colls; } .shelves { grid-area: shelves; display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 18px; align-items: start; }
    .ptitle { font-size: clamp(2.4rem, 5vw, 3.6rem); line-height: 1; margin: 0 0 10px; }
    .callout { margin: 0 0 22px; padding: 8px 14px; border-left: 3px solid var(--ink); background: color-mix(in srgb, var(--ink) 7%, transparent); font-family: var(--serif); font-size: 1.2rem; }
    .me { position: relative; display: flex; flex-direction: column; gap: 12px; padding: 26px 22px 22px; background: var(--sheet); overflow: auto; }
    .clip { position: absolute; z-index: 3; width: 22px; right: 30px; top: 2px; transform: rotate(6deg); filter: drop-shadow(0 2px 2px rgba(0,0,0,0.25)); }
    .top { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; }
    .mark { display: grid; gap: 4px; padding-top: 6px; }
    .sc { font-family: var(--logo); font-size: 1.8rem; line-height: 1; color: var(--accent); }
    .mark .type { font-size: 0.78rem; color: var(--muted); }
    .av { width: 132px; flex: none; transform: rotate(4deg); padding-bottom: 34px; display: grid; justify-items: center; background: #fdfcf6; padding-top: 10px; }
    .fields { margin: 6px 0 0; display: grid; border: 1.5px solid var(--sheet-ink); background: rgba(255, 253, 246, 0.8); }
    .f { padding: 5px 12px 7px; }
    .f + .f { border-top: 1.5px solid var(--sheet-ink); }
    dt { font-size: 0.74rem; color: var(--muted); }
    dd { margin: 0; font-family: var(--serif); font-size: 1.35rem; line-height: 1.15; font-weight: 500; color: var(--sheet-ink); overflow-wrap: anywhere; }
    dd h1 { font-weight: 600; font-size: 1.7rem; line-height: 1.05; }
    dd.bio { font-size: 1.05rem; font-weight: 400; white-space: pre-line; }
    h1 { font-size: 2rem; overflow-wrap: anywhere; }
    h2 { font-size: 1.9rem; margin: 0 0 12px; }
    .small { font-size: 0.86rem; margin: 0; }
    .tiny { font-size: 0.72rem; }
    .hint { margin-top: 0; }
    .back { margin-top: auto; padding-top: 12px; }
    .boards, .colls, .shelf { padding: 18px 20px; display: flex; flex-direction: column; min-height: 0; }
    .scroll { overflow: auto; min-height: 0; flex: 1; padding-right: 4px; }
    .n { background: color-mix(in srgb, currentColor 14%, transparent); border-radius: 999px; padding: 0 9px; margin-left: 4px; font-size: 0.8rem; font-family: var(--sans); }
    .cgrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 22px 16px; align-items: start; }
    .mason { columns: 3 220px; column-gap: 16px; }
    .mason > * { display: block; break-inside: avoid; margin-bottom: 16px; }
    .empty { margin: 0; padding: 16px; border: 2px dashed var(--sand-dark); border-radius: 6px; text-align: center; font-size: 0.95rem; }
    .books { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(86px, 1fr)); gap: 14px 12px; }
    .book { display: grid; gap: 3px; color: var(--ink); text-decoration: none; align-content: start; }
    .book:hover .t { text-decoration: underline; }
    .t { font-size: 0.76rem; font-weight: 600; line-height: 1.2; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .stars { color: #e0a22a; letter-spacing: 1px; font-size: 0.78rem; }
    .more { text-align: center; margin-top: 8px; }
    .state { padding: 40px 24px; text-align: center; display: grid; gap: 10px; justify-items: center; }
    .scroll { max-height: 460px; overflow: auto; }
    @media (max-width: 1100px) { .dash { grid-template-columns: 1fr; grid-template-areas: 'me' 'boards' 'colls' 'shelves'; } }
  `,
})
export class ReaderProfilePage {
  readonly username = input.required<string>();   // route parameter /readers/:username

  private readonly readers = inject(ReaderService);
  private readonly boardApi = inject(BoardService);
  private readonly collectionApi = inject(CollectionService);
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
  readonly collections = signal<CollectionCard[]>([]);
  readonly shelves = signal<Partial<Record<Shelf, PublicShelf>>>({});

  constructor() {
    effect(() => {
      const name = this.username();
      untracked(() => {
        this.profile.set(null); this.notFound.set(false); this.boards.set([]); this.collections.set([]); this.shelves.set({});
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
        this.collectionApi.ofReader(name).subscribe({ next: (l) => { if (name === this.username()) this.collections.set(l); } });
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
