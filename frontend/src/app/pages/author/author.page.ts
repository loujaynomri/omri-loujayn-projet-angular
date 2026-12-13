import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { BookService } from '../../core/book.service';
import { OrnamentComponent } from '../../shared/ornament.component';
import { WikiSummary, WikipediaService } from '../../core/wikipedia.service';
import { BookCardComponent } from '../../shared/book-card/book-card.component';
import { AuthorFacts, authorFacts } from '../../shared/author-facts';

const PAGE = 24;

// /authors/Suzanne%20Collins  ->  facts from our catalogue, a photo and short bio from Wikipedia (when it knows the writer), and all their books.
@Component({
  selector: 'app-author-page',
  imports: [RouterLink, BookCardComponent, OrnamentComponent],
  template: `
    <div class="container page">
      @if (state() === 'loading') {
        <p class="muted" aria-busy="true">Opening the author’s page…</p>
      } @else if (state() === 'missing') {
        <div class="card state"><h1>No book by “{{ name() }}”</h1><p class="muted">Check the spelling, or search for the author on Discover.</p><a routerLink="/" class="btn btn-ghost">Back to Discover</a></div>
      } @else if (state() === 'error') {
        <div class="card state"><h1>Could not load this author</h1><p class="muted">Please try again in a moment.</p></div>
      } @else if (facts(); as f) {
        <div class="dash">
          <aside class="card side paper-object">
            <span class="clip" aria-hidden="true"><app-ornament kind="paperclip" /></span>
            <div class="polaroid portrait">
              @if (wiki()?.thumbnail; as src) { <img [src]="src" [alt]="'Portrait of ' + displayName()" referrerpolicy="no-referrer" /> }
              @else { <span class="initials" aria-hidden="true">{{ initials() }}</span> }
              <span class="cap">{{ displayName() }}</span>
            </div>
            <h1>{{ displayName() }}</h1>
            <dl class="fields">
              <div class="f"><dt>books here</dt><dd>{{ f.books.length }}</dd></div>
              @if (f.firstYear) { <div class="f"><dt>published</dt><dd>{{ f.firstYear }}{{ f.lastYear && f.lastYear !== f.firstYear ? ' – ' + f.lastYear : '' }}</dd></div> }
              @if (f.averageRating) { <div class="f"><dt>average rating</dt><dd>{{ f.averageRating }}</dd></div> }
            </dl>
            @if (f.topGenres.length) {
              <ul class="genres" aria-label="Main genres">
                @for (g of f.topGenres; track g) { <li><a class="chip" routerLink="/" [queryParams]="{ genre: g }">{{ g }}</a></li> }
              </ul>
            }
            @if (wiki(); as w) {
              <p class="bio">{{ w.extract }}</p>
              <p class="muted small">From <a [href]="w.url" target="_blank" rel="noopener noreferrer">Wikipedia</a></p>
            }
          </aside>

          <section class="books" aria-labelledby="h-books">
            <h2 id="h-books">Books by {{ displayName() }}</h2>
            <div class="book-grid">
              @for (b of shown(); track b.id) { <app-book-card [book]="b" /> }
            </div>
            @if (shown().length < f.books.length) {
              <div class="more"><button type="button" class="btn btn-ghost" (click)="count.set(count() + PAGE)">Show more books</button></div>
            }
          </section>
        </div>
      }
    </div>
  `,
  styles: `
    .page { padding-top: 30px; padding-bottom: 50px; }
    .dash { display: grid; grid-template-columns: 340px minmax(0, 1fr); gap: 36px; align-items: start; }
    .side { padding: 30px 24px 24px; display: grid; gap: 14px; justify-items: center; text-align: center; position: sticky; top: 98px;
      background: var(--sheet); }
    .clip { position: absolute; z-index: 3; width: 22px; right: 34px; top: -12px; transform: rotate(6deg); filter: drop-shadow(0 2px 2px rgba(0,0,0,0.25)); }
    .portrait { width: 190px; padding-bottom: 38px; transform: rotate(-2.5deg); }
    .portrait img { width: 100%; aspect-ratio: 1; object-fit: cover;  }
    .initials { display: grid; place-items: center; aspect-ratio: 1; background: var(--navy); font-family: var(--serif); font-size: 3.6rem; color: #f3ead6; }
    h1 { font-size: 2.3rem; overflow-wrap: anywhere; }
    .fields { margin: 0; width: 100%; display: grid; border: 1.5px solid var(--sheet-ink); background: rgba(255, 253, 246, 0.8); text-align: left; }
    .f { padding: 5px 12px 7px; }
    .f + .f { border-top: 1.5px solid var(--sheet-ink); }
    dt { font-size: 0.74rem; color: var(--muted); }
    dd { margin: 0; font-family: var(--serif); font-weight: 500; font-size: 1.4rem; line-height: 1.1; color: var(--sheet-ink); }
    .genres { list-style: none; padding: 0; margin: 0; display: flex; gap: 8px 4px; flex-wrap: wrap; justify-content: center; }
    .bio { margin: 4px 0 0; text-align: left; font-size: 0.95rem; }
    .small { font-size: 0.8rem; margin: 0; }
    .books h2 { font-size: 2.4rem; margin-bottom: 22px; }
    .book-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 34px 20px; }
    .more { text-align: center; margin-top: 30px; }
    .state { padding: 44px 24px; text-align: center; display: grid; gap: 12px; justify-items: center; }
    @media (max-width: 900px) { .dash { grid-template-columns: 1fr; } .side { position: static; } }
  `,
})
export class AuthorPage {
  private readonly bookApi = inject(BookService);
  private readonly wikipedia = inject(WikipediaService);
  private readonly title = inject(Title);

  readonly name = input.required<string>(); // route parameter /authors/:name
  readonly PAGE = PAGE;

  readonly state = signal<'loading' | 'ok' | 'missing' | 'error'>('loading');
  readonly facts = signal<AuthorFacts | null>(null);
  readonly wiki = signal<WikiSummary | null>(null);
  readonly count = signal(PAGE);

  readonly displayName = computed(() => this.facts()?.books[0]?.author.name ?? this.name());
  readonly initials = computed(() => this.displayName().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase());
  readonly shown = computed(() => this.facts()?.books.slice(0, this.count()) ?? []);

  constructor() {
    effect(() => {
      const name = this.name();
      untracked(() => { this.state.set('loading'); this.wiki.set(null); this.count.set(PAGE); this.load(name); });
    });
  }

  // the catalogue search returns up to 50 books per page; an author rarely has more than 150
  private load(name: string): void {
    const found: import('../../core/models').BookSummary[] = [];
    const next = (page: number): void => {
      this.bookApi.list({ author: name, limit: 50, page }).subscribe({
        next: (p) => {
          if (name !== this.name()) return;
          found.push(...p.data);
          if (page < p.totalPages && page < 3) return next(page + 1);
          const f = authorFacts(found, name);
          if (!f.books.length) { this.state.set('missing'); return; }
          this.facts.set(f); this.state.set('ok');
          this.title.setTitle(`${f.books[0].author.name} · Curio`);
          this.wikipedia.lookup(f.books[0].author.name).then((w) => { if (name === this.name()) this.wiki.set(w); }); // optional extra, never blocks the page
        },
        error: () => this.state.set('error'),
      });
    };
    next(1);
  }
}
