import { Component, effect, inject, input, signal, untracked } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { apiErrorMessages } from '../core/api-error';
import { AuthService } from '../core/auth.service';
import { BoardService } from '../core/board.service';
import { ConfirmService } from '../core/confirm.service';
import { Board, BoardImage, BoardQuote, BoardSoundtrack, QuoteStyle } from '../core/models';
import { ToastService } from '../core/toast.service';
import { BoardCommentsComponent } from './board-comments.component';
import { CoverComponent } from './cover.component';
import { LikeButtonComponent } from './like-button.component';
import { PlaylistCardComponent } from './playlist-card.component';
import { QuoteCardComponent } from './quote-card.component';
import { ReportButtonComponent } from './report-button.component';
import { pinterestLink, spotifyLink } from './spotify';

const MAX_IMAGES = 6;
const MAX_BYTES = 2 * 1024 * 1024;

// The scrapbook of one reader for one book: quotes, moodboard pictures, Spotify songs, Pinterest link.
// editable = true  -> the owner (book page): every section has its form
// editable = false -> a visitor (public board page): read only
@Component({
  selector: 'app-board',
  imports: [ReactiveFormsModule, RouterLink, BoardCommentsComponent, LikeButtonComponent, CoverComponent, QuoteCardComponent, PlaylistCardComponent, ReportButtonComponent],
  template: `
    @switch (state()) {
      @case ('loading') { <p class="muted" aria-busy="true">Opening the board…</p> }
      @case ('missing') {
        <div class="card state"><h2>This board does not exist</h2><p class="muted">It may be private, or it was deleted.</p><a routerLink="/" class="btn btn-ghost">Back to Discover</a></div>
      }
      @case ('error') { <div class="card state"><h2>Could not load the board</h2><p class="muted">Please try again in a moment.</p></div> }
      @case ('ok') {
        @if (board(); as b) {
          <div class="board">
            @if (!editable()) {
              <header class="visit card taped">
                <a [routerLink]="['/books', b.book.id]" class="vcover"><app-cover [url]="b.book.coverUrl" [title]="b.book.title" /></a>
                <div>
                  <p class="eyebrow">A board by <a [routerLink]="['/profile', b.owner.username]">{{ b.owner.username }}</a></p>
                  <h1>{{ b.title }}</h1>
                  <p class="muted">for <strong>{{ b.book.title }}</strong> by {{ b.book.author }}</p>
                  @if (b.description) { <p>{{ b.description }}</p> }
                  @if (b.reading.rating) { <p class="stars">{{ '★'.repeat(b.reading.rating) }}<span class="off">{{ '★'.repeat(5 - b.reading.rating) }}</span></p> }
                  @if (b.reading.review) { <p class="review">{{ b.reading.review }}</p> }
                  <div class="row">
                    <app-like-button [boardId]="b.id" [startLiked]="b.likedByMe" [startCount]="b.likeCount" />
                    @if (b.pinterestUrl) { <a class="btn btn-ghost btn-small" [href]="b.pinterestUrl" target="_blank" rel="noopener noreferrer">Open the Pinterest board</a> }
                    @if (b.isOwner) { <a class="btn btn-ghost btn-small" [routerLink]="['/books', b.book.id]" [queryParams]="{ view: 'mine' }">Edit this board</a> }
                    <app-report-button targetType="board" [targetId]="b.id" what="board" [mine]="b.isOwner" />
                    @if (auth.isAdmin()) { <button type="button" class="btn btn-ghost btn-small danger" (click)="removeAsAdmin(b.id)">Remove this board</button> }
                  </div>
                </div>
              </header>
            } @else {
              <section class="card head taped tape-left">
                <div class="head-top">
                  <h2>Your board</h2>
                  <span class="vis" [class.pub]="b.visibility === 'public'">{{ b.visibility === 'public' ? 'Public' : 'Private' }}</span>
                  @if (b.visibility === 'public') { <span class="muted small">{{ b.likeCount }} {{ b.likeCount === 1 ? 'like' : 'likes' }}</span> }
                </div>
                <form [formGroup]="headForm" (ngSubmit)="saveHead()" class="form">
                  <label class="field"><span>Board title</span><input class="input" formControlName="title" maxlength="150" /></label>
                  <label class="field"><span>A few words about this board (optional)</span><textarea class="input" rows="2" maxlength="500" formControlName="description"></textarea></label>
                  <label class="field">
                    <span>Pinterest board link (optional)</span>
                    <input class="input" type="url" formControlName="pinterestUrl" placeholder="https://www.pinterest.com/…" [class.invalid]="headForm.controls.pinterestUrl.invalid" />
                  </label>
                  @if (headForm.controls.pinterestUrl.hasError('pinterestLink')) { <p class="error-text">This must be a pinterest.com (or pin.it) link.</p> }
                  <div class="row">
                    <button class="btn btn-primary btn-small" type="submit" [disabled]="headForm.invalid || headForm.pristine || busy()">Save</button>
                    @if (b.pinterestUrl) { <a class="btn btn-ghost btn-small" [href]="b.pinterestUrl" target="_blank" rel="noopener noreferrer">Open Pinterest</a> }
                  </div>
                </form>

                <div class="switches">
                  <button type="button" class="switch" role="switch" [attr.aria-checked]="b.visibility === 'public'" [disabled]="busy()" (click)="toggleVisibility()">
                    <span class="knob"></span>
                    <span>{{ b.visibility === 'public' ? 'Public: everyone can see this board' : 'Private: only you can see this board' }}</span>
                  </button>
                  <label class="check" [class.dim]="b.visibility !== 'public'">
                    <input type="checkbox" [checked]="b.commentsEnabled" [disabled]="busy()" (change)="toggleComments($any($event.target).checked)" />
                    Allow comments when the board is public
                  </label>
                </div>
              </section>
            }

            @for (m of errors(); track m) { <p class="error-text">{{ m }}</p> }

            <!-- QUOTES -->
            <section class="sec" aria-labelledby="h-quotes">
              <div class="sec-head">
                <h2 id="h-quotes">Favourite quotes</h2>
                @if (editable() && !quoteOpen()) { <button type="button" class="btn btn-ghost btn-small" (click)="openQuote()">Add a quote</button> }
              </div>
              @if (editable() && quoteOpen()) {
                <form class="card form" [formGroup]="quoteForm" (ngSubmit)="saveQuote()">
                  <label class="field"><span>The passage</span><textarea class="input" rows="4" maxlength="2000" formControlName="quoteText"></textarea></label>
                  <div class="two">
                    <label class="field"><span>Page (optional)</span><input class="input" type="number" min="1" formControlName="pageNumber" /></label>
                    <label class="field"><span>Your note (optional)</span><input class="input" maxlength="500" formControlName="personalNote" /></label>
                  </div>
                  <fieldset class="styles">
                    <legend>Card look</legend>
                    @for (s of quoteStyles; track s) {
                      <label class="swatch" [class]="'swatch s-' + s" [class.on]="quoteForm.value.style === s">
                        <input type="radio" formControlName="style" [value]="s" /><span class="sr-only">{{ s }}</span>
                      </label>
                    }
                  </fieldset>
                  <div class="row">
                    <button class="btn btn-primary btn-small" type="submit" [disabled]="quoteForm.invalid || busy()">{{ editingQuote() ? 'Save changes' : 'Add quote' }}</button>
                    <button class="btn btn-ghost btn-small" type="button" (click)="closeQuote()">Cancel</button>
                  </div>
                </form>
              }
              @if (b.quotes.length) {
                <div class="quotes">
                  @for (q of b.quotes; track q.id) { <app-quote-card [quote]="q" [editable]="editable()" (edit)="openQuote($event)" (remove)="removeQuote($event)" /> }
                </div>
              } @else if (!quoteOpen()) {
                <p class="muted empty">{{ editable() ? 'No quotes yet. Add the line you keep thinking about.' : 'No quotes on this board.' }}</p>
              }
            </section>

            <!-- MOODBOARD -->
            <section class="sec" aria-labelledby="h-mood">
              <div class="sec-head">
                <h2 id="h-mood">Moodboard</h2>
                @if (editable()) { <span class="muted small">{{ b.images.length }} / {{ maxImages }} pictures</span> }
              </div>
              @if (editable() && b.images.length < maxImages) {
                <form class="card form" [formGroup]="imageForm" (ngSubmit)="upload()">
                  <label class="field">
                    <span>Add a picture (jpg, png or webp, 2 MB max)</span>
                    <input class="input" type="file" accept="image/jpeg,image/png,image/webp" (change)="pickFile($any($event.target))" />
                  </label>
                  <div class="two">
                    <label class="field"><span>Description for screen readers</span><input class="input" maxlength="200" formControlName="altText" /></label>
                    <label class="field"><span>Caption (optional)</span><input class="input" maxlength="200" formControlName="caption" /></label>
                  </div>
                  <div class="row"><button class="btn btn-primary btn-small" type="submit" [disabled]="!file() || busy()">{{ busy() ? 'Uploading…' : 'Upload' }}</button></div>
                </form>
              }
              @if (b.images.length) {
                <ul class="mood">
                  @for (img of b.images; track img.id) {
                    <li>
                      <figure>
                        <img [src]="img.filePath" [alt]="img.altText || 'Moodboard picture'" loading="lazy" />
                        @if (img.caption) { <figcaption>{{ img.caption }}</figcaption> }
                      </figure>
                      @if (editable()) { <button type="button" class="del" (click)="removeImage(img)" [attr.aria-label]="'Delete picture ' + (img.caption || '')">Delete</button> }
                      @else { <app-report-button targetType="image" [targetId]="img.id" what="picture" [mine]="board()?.isOwner ?? false" /> }
                    </li>
                  }
                </ul>
              } @else {
                <p class="muted empty">{{ editable() ? 'No pictures yet: places, outfits, colours, anything the story made you imagine.' : 'No pictures on this board.' }}</p>
              }
            </section>

            <!-- SOUNDTRACK -->
            <section class="sec" aria-labelledby="h-sound">
              <div class="sec-head">
                <h2 id="h-sound">Soundtrack</h2>
                @if (editable() && !soundOpen()) { <button type="button" class="btn btn-ghost btn-small" (click)="soundOpen.set(true)">Add a song or playlist</button> }
              </div>
              @if (editable() && soundOpen()) {
                <form class="card form" [formGroup]="soundForm" (ngSubmit)="saveSound()">
                  <label class="field">
                    <span>Spotify link (track, album or playlist)</span>
                    <input class="input" type="url" formControlName="spotifyUrl" placeholder="https://open.spotify.com/…" [class.invalid]="soundForm.controls.spotifyUrl.invalid && soundForm.controls.spotifyUrl.dirty" />
                  </label>
                  @if (soundForm.controls.spotifyUrl.hasError('spotifyLink')) { <p class="error-text">This is not a Spotify track, album or playlist link.</p> }
                  <div class="two">
                    <label class="field"><span>Title (optional)</span><input class="input" maxlength="150" formControlName="title" placeholder="Songs that feel like chapter 17" /></label>
                    <label class="field"><span>Description (optional)</span><input class="input" maxlength="300" formControlName="description" /></label>
                  </div>
                  <div class="row">
                    <button class="btn btn-primary btn-small" type="submit" [disabled]="soundForm.invalid || busy()">Add to the board</button>
                    <button class="btn btn-ghost btn-small" type="button" (click)="closeSound()">Cancel</button>
                  </div>
                </form>
              }
              @if (b.soundtracks.length) {
                <div class="songs">
                  @for (s of b.soundtracks; track s.id) { <app-playlist-card [soundtrack]="s" [editable]="editable()" (remove)="removeSound($event)" /> }
                </div>
              } @else if (!soundOpen()) {
                <p class="muted empty">{{ editable() ? 'No music yet. Paste a Spotify link and the player appears here.' : 'No music on this board.' }}</p>
              }
            </section>

            <!-- COMMENTS (public boards only) -->
            @if (b.visibility === 'public') { <app-board-comments [boardId]="b.id" [enabled]="b.commentsEnabled" /> }
          </div>
        }
      }
    }
  `,
  styles: `
    .btn.danger { color: var(--danger); }
    .board { display: grid; gap: 32px; }
    .state { padding: 40px 24px; text-align: center; display: grid; gap: 12px; justify-items: center; }
    .visit { display: grid; grid-template-columns: 150px 1fr; gap: 24px; padding: 24px; align-items: start; }
    .visit h1 { font-size: clamp(2.2rem, 4.6vw, 3.4rem); margin: 2px 0 4px; line-height: 1.02; }
    .stars { color: #e0a22a; letter-spacing: 2px; margin: 8px 0 0; }
    .stars .off { color: var(--sand-dark); }
    .review { white-space: pre-line; }
    .head { padding: 28px 24px 22px; display: grid; gap: 16px; }
    .head-top { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
    .vis { font-size: 0.78rem; font-weight: 600; padding: 2px 12px; border-radius: 999px; background: var(--sand); color: var(--muted); }
    .vis.pub { background: var(--olive-soft); color: var(--olive); }
    .form { display: grid; gap: 12px; }
    .card.form { padding: 18px; margin-bottom: 18px; }
    .field { display: grid; gap: 4px; font-size: 0.86rem; font-weight: 600; }
    .two { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .row { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
    .switches { display: grid; gap: 10px; padding-top: 12px; border-top: 1px solid var(--sand); }
    .switch { display: flex; align-items: center; gap: 12px; background: none; border: 0; padding: 0; font: inherit; font-weight: 600; cursor: pointer; text-align: left; color: var(--ink); }
    .knob { flex: none; width: 46px; height: 26px; border-radius: 999px; background: var(--sand-dark); position: relative; transition: background 0.2s; }
    .knob::after { content: ''; position: absolute; top: 3px; left: 3px; width: 20px; height: 20px; border-radius: 50%; background: #fff; transition: transform 0.2s; box-shadow: 0 1px 3px rgba(0,0,0,0.3); }
    .switch[aria-checked='true'] .knob { background: var(--olive); }
    .switch[aria-checked='true'] .knob::after { transform: translateX(20px); }
    .check { display: flex; gap: 8px; align-items: center; font-size: 0.9rem; }
    .check.dim { opacity: 0.55; }
    .sec-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 18px; flex-wrap: wrap; }
    .sec-head h2 { font-size: 2.3rem; }
    .small { font-size: 0.85rem; }
    .empty { margin: 0; padding: 22px; border: 2px dashed var(--sand-dark); border-radius: 6px; text-align: center; font-size: 1rem; }
    .quotes { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 18px; }
    .songs { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 18px; align-items: start; }
    .styles { border: 0; padding: 0; margin: 0; display: flex; gap: 10px; align-items: center; }
    .styles legend { float: left; font-size: 0.86rem; font-weight: 600; margin-right: 12px; padding: 0; line-height: 30px; }
    .swatch { width: 30px; height: 30px; border-radius: 50%; border: 3px solid transparent; box-shadow: 0 0 0 1px var(--sand-dark); cursor: pointer; display: inline-block; position: relative; }
    .swatch.on { border-color: var(--paper); box-shadow: 0 0 0 3px var(--accent); }
    .swatch input { position: absolute; opacity: 0; inset: 0; cursor: pointer; }
    .swatch:focus-within { outline: 3px solid var(--olive); outline-offset: 2px; }
    .swatch.s-parchment { background: #fbf9ee; } .swatch.s-wine { background: #6f2c39; } .swatch.s-olive { background: #5e6b35; }
    .swatch.s-night { background: #1f2740; } .swatch.s-gold { background: #e9c46a; }
    .mood { list-style: none; padding: 0; margin: 0; columns: 3 220px; column-gap: 16px; }
    .mood li { break-inside: avoid; margin-bottom: 22px; position: relative; }
    .mood li:nth-child(3n + 1) figure { transform: rotate(-1.6deg); }
    .mood li:nth-child(3n + 2) figure { transform: rotate(1.2deg); }
    .mood li:nth-child(3n) figure { transform: rotate(-0.5deg); }
    .mood li::before { content: ''; position: absolute; z-index: 2; top: -9px; left: 50%; width: 70px; height: 22px; margin-left: -35px; background: color-mix(in srgb, var(--tape) 80%, transparent); transform: rotate(-3deg); box-shadow: 0 1px 2px rgba(60,30,20,0.18); clip-path: polygon(0 0, 100% 0, calc(100% - 4px) 25%, 100% 50%, calc(100% - 4px) 75%, 100% 100%, 0 100%, 4px 75%, 0 50%, 4px 25%); }
    .mood figure { margin: 0; background: #fffdf6; padding: 9px 9px 12px; border-radius: 2px; box-shadow: 0 14px 22px -10px rgba(30, 12, 8, 0.5), 0 2px 4px rgba(30, 12, 8, 0.2); color: #3b2a28; }
    .mood img { width: 100%; display: block; border-radius: 2px; }
    .mood figcaption { font-family: var(--serif); font-style: italic; font-size: 1rem; line-height: 1.2; color: #3a362a; padding: 8px 4px 0; }
    .del { position: absolute; top: 14px; right: 14px; background: rgba(20, 10, 10, 0.72); color: #fff; border: 0; border-radius: 999px; padding: 4px 12px; font-size: 0.78rem; cursor: pointer; }
    .del:hover { background: var(--danger); }
    .sr-only { position: absolute; left: -999px; }
    @media (max-width: 640px) { .visit { grid-template-columns: 1fr; } .two { grid-template-columns: 1fr; } .vcover { max-width: 140px; } }
  `,
})
export class BoardComponent {
  readonly boardId = input.required<number>();
  readonly editable = input(false);

  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly boards = inject(BoardService);
  private readonly confirm = inject(ConfirmService);
  private readonly toasts = inject(ToastService);
  private readonly fb = inject(FormBuilder).nonNullable;

  readonly maxImages = MAX_IMAGES;
  readonly quoteStyles: QuoteStyle[] = ['parchment', 'wine', 'olive', 'night', 'gold'];

  readonly state = signal<'loading' | 'ok' | 'missing' | 'error'>('loading');
  readonly board = signal<Board | null>(null);
  readonly busy = signal(false);
  readonly errors = signal<string[]>([]);

  readonly quoteOpen = signal(false);
  readonly editingQuote = signal<BoardQuote | null>(null);
  readonly soundOpen = signal(false);
  readonly file = signal<File | null>(null);
  private fileInput: HTMLInputElement | null = null;

  readonly headForm = this.fb.group({
    title: ['', [Validators.required, Validators.maxLength(150)]],
    description: ['', Validators.maxLength(500)],
    pinterestUrl: ['', pinterestLink],
  });
  readonly quoteForm = this.fb.group({
    quoteText: ['', [Validators.required, Validators.maxLength(2000)]],
    pageNumber: this.fb.control<number | null>(null, Validators.min(1)),
    personalNote: ['', Validators.maxLength(500)],
    style: this.fb.control<QuoteStyle>('parchment'),
  });
  readonly soundForm = this.fb.group({
    spotifyUrl: ['', [Validators.required, spotifyLink]],
    title: ['', Validators.maxLength(150)],
    description: ['', Validators.maxLength(300)],
  });
  readonly imageForm = this.fb.group({ altText: ['', Validators.maxLength(200)], caption: ['', Validators.maxLength(200)] });

  constructor() {
    effect(() => {
      const id = this.boardId();
      untracked(() => this.load(id));
    });
  }

  private load(id: number): void {
    this.state.set('loading');
    this.boards.get(id).subscribe({
      next: (b) => { this.board.set(b); this.headForm.reset({ title: b.title, description: b.description ?? '', pinterestUrl: b.pinterestUrl ?? '' }); this.state.set('ok'); },
      error: (e) => this.state.set(e.status === 404 || e.status === 403 || e.status === 400 ? 'missing' : 'error'),
    });
  }

  // Runs an API call with the "busy" flag and shows the errors in a readable way
  private run<T>(call: import('rxjs').Observable<T>, done: (r: T) => void, success?: string): void {
    this.busy.set(true);
    this.errors.set([]);
    call.subscribe({
      next: (r) => { this.busy.set(false); done(r); if (success) this.toasts.show(success, 'success', 2200); },
      error: (e) => { this.busy.set(false); this.errors.set(apiErrorMessages(e)); },
    });
  }
  private patch(fn: (b: Board) => Board): void { this.board.update((b) => (b ? fn(b) : b)); }

  // ----- board header -----
  saveHead(): void {
    const b = this.board(); if (!b || this.headForm.invalid) return;
    const v = this.headForm.getRawValue();
    this.run(this.boards.update(b.id, { title: v.title.trim(), description: v.description.trim() || null, pinterestUrl: v.pinterestUrl.trim() || null }),
      (nb) => { this.patch((x) => ({ ...x, title: nb.title, description: nb.description, pinterestUrl: nb.pinterestUrl })); this.headForm.markAsPristine(); }, 'Board saved');
  }

  async toggleVisibility(): Promise<void> {
    const b = this.board(); if (!b) return;
    if (b.visibility === 'private') {
      const ok = await this.confirm.ask({
        title: 'Make this board public?',
        message: 'Anyone can then see your quotes, pictures, songs, and your rating and review of this book. You can make it private again at any time.',
        confirmLabel: 'Make public',
      });
      if (!ok) return;
    }
    this.run(this.boards.update(b.id, { visibility: b.visibility === 'public' ? 'private' : 'public' }),
      (nb) => this.patch((x) => ({ ...x, visibility: nb.visibility })), b.visibility === 'public' ? 'The board is private again' : 'The board is now public');
  }

  toggleComments(on: boolean): void {
    const b = this.board(); if (!b) return;
    this.run(this.boards.update(b.id, { commentsEnabled: on }), (nb) => this.patch((x) => ({ ...x, commentsEnabled: nb.commentsEnabled })), on ? 'Comments allowed' : 'Comments turned off');
  }

  // ----- quotes -----
  openQuote(q?: BoardQuote): void {
    this.editingQuote.set(q ?? null);
    this.quoteForm.reset({ quoteText: q?.quoteText ?? '', pageNumber: q?.pageNumber ?? null, personalNote: q?.personalNote ?? '', style: q?.style ?? 'parchment' });
    this.quoteOpen.set(true);
  }
  closeQuote(): void { this.quoteOpen.set(false); this.editingQuote.set(null); }

  saveQuote(): void {
    const b = this.board(); if (!b || this.quoteForm.invalid) return;
    const v = this.quoteForm.getRawValue();
    const input = { quoteText: v.quoteText.trim(), pageNumber: v.pageNumber ? Number(v.pageNumber) : null, personalNote: v.personalNote.trim() || null, style: v.style };
    const editing = this.editingQuote();
    if (editing) {
      this.run(this.boards.updateQuote(editing.id, input), (q) => { this.patch((x) => ({ ...x, quotes: x.quotes.map((o) => (o.id === q.id ? q : o)) })); this.closeQuote(); }, 'Quote saved');
    } else {
      this.run(this.boards.addQuote(b.id, input), (q) => { this.patch((x) => ({ ...x, quotes: [...x.quotes, q] })); this.closeQuote(); }, 'Quote added');
    }
  }

  async removeQuote(q: BoardQuote): Promise<void> {
    const ok = await this.confirm.ask({ title: 'Delete this quote?', message: 'It will disappear from your board.', confirmLabel: 'Delete', danger: true });
    if (ok) this.run(this.boards.deleteQuote(q.id), () => this.patch((x) => ({ ...x, quotes: x.quotes.filter((o) => o.id !== q.id) })), 'Quote deleted');
  }

  // ----- soundtrack -----
  closeSound(): void { this.soundOpen.set(false); this.soundForm.reset({ spotifyUrl: '', title: '', description: '' }); }

  saveSound(): void {
    const b = this.board(); if (!b || this.soundForm.invalid) return;
    const v = this.soundForm.getRawValue();
    this.run(this.boards.addSoundtrack(b.id, { spotifyUrl: v.spotifyUrl.trim(), title: v.title.trim() || null, description: v.description.trim() || null }),
      (s) => { this.patch((x) => ({ ...x, soundtracks: [...x.soundtracks, s] })); this.closeSound(); }, 'Added to the soundtrack');
  }

  async removeSound(s: BoardSoundtrack): Promise<void> {
    const ok = await this.confirm.ask({ title: 'Remove this from the soundtrack?', message: s.title || 'The Spotify player will disappear from your board.', confirmLabel: 'Remove', danger: true });
    if (ok) this.run(this.boards.deleteSoundtrack(s.id), () => this.patch((x) => ({ ...x, soundtracks: x.soundtracks.filter((o) => o.id !== s.id) })), 'Removed');
  }

  // ----- moodboard -----
  // Checked here too for a quick answer; the API checks again (it never trusts the browser)
  pickFile(input: HTMLInputElement): void {
    this.fileInput = input;
    const f = input.files?.[0] ?? null;
    this.errors.set([]);
    if (f && !['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) { this.errors.set(['Only jpg, png and webp pictures are allowed.']); input.value = ''; this.file.set(null); return; }
    if (f && f.size > MAX_BYTES) { this.errors.set(['This picture is larger than 2 MB.']); input.value = ''; this.file.set(null); return; }
    this.file.set(f);
  }

  upload(): void {
    const b = this.board(); const f = this.file(); if (!b || !f) return;
    const v = this.imageForm.getRawValue();
    this.run(this.boards.uploadImage(b.id, f, v.altText.trim(), v.caption.trim()),
      (img: BoardImage) => { this.patch((x) => ({ ...x, images: [...x.images, img] })); this.file.set(null); if (this.fileInput) this.fileInput.value = ''; this.imageForm.reset({ altText: '', caption: '' }); }, 'Picture added');
  }

  // moderation: an administrator removes a reader's public board
  async removeAsAdmin(id: number): Promise<void> {
    const ok = await this.confirm.ask({ title: 'Remove this board?', message: 'The board, its pictures, quotes, songs and comments will be deleted for good.', confirmLabel: 'Remove it', cancelLabel: 'Cancel' });
    if (!ok) return;
    this.boards.deleteBoard(id).subscribe({
      next: () => { this.toasts.show('Board removed.', 'success'); this.router.navigate(['/community']); },
      error: () => this.toasts.show('Could not remove this board.', 'error'),
    });
  }

  async removeImage(img: BoardImage): Promise<void> {
    const ok = await this.confirm.ask({ title: 'Delete this picture?', message: 'The file is removed for good.', confirmLabel: 'Delete', danger: true });
    if (ok) this.run(this.boards.deleteImage(img.id), () => this.patch((x) => ({ ...x, images: x.images.filter((o) => o.id !== img.id) })), 'Picture deleted');
  }
}
