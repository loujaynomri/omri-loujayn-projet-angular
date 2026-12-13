import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BehaviorSubject, catchError, combineLatest, map, of, startWith, switchMap } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { BookService } from '../../core/book.service';
import { LibraryService } from '../../core/library.service';
import { filtersFromParams, filtersToParams, hasActiveFilters } from '../../core/filters';
import { BookFilters, BookPage } from '../../core/models';
import { BookCardComponent } from '../../shared/book-card/book-card.component';
import { BookStripComponent } from '../../shared/book-strip.component';
import { CoverComponent } from '../../shared/cover.component';
import { OrnamentComponent } from '../../shared/ornament.component';
import { FilterPanelComponent } from '../../shared/filter-panel/filter-panel.component';
import { SearchBarComponent } from '../../shared/search-bar.component';

interface ResultState { loading: boolean; page: BookPage | null; error: boolean; }

@Component({
  selector: 'app-discover-page',
  imports: [SearchBarComponent, FilterPanelComponent, BookCardComponent, BookStripComponent, CoverComponent, OrnamentComponent, RouterLink],
  templateUrl: './discover.page.html',
  styleUrl: './discover.page.scss',
})
export class DiscoverPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly books = inject(BookService);
  private readonly auth = inject(AuthService);
  private readonly library = inject(LibraryService);

  constructor() { if (this.auth.isLoggedIn()) this.library.ensureLoaded(); }

  // The URL is the single source of truth for the filters: ?q=...&genre=...&page=2
  private readonly params$ = this.route.queryParamMap.pipe(map(filtersFromParams));
  readonly filters = toSignal(this.params$, { initialValue: filtersFromParams(this.route.snapshot.queryParamMap) });
  readonly hasFilters = computed(() => hasActiveFilters(this.filters()));

  private readonly retry$ = new BehaviorSubject(0);
  readonly results = toSignal(
    combineLatest([this.params$, this.retry$]).pipe(
      switchMap(([f]) =>
        this.books.list(f).pipe(
          map((page): ResultState => ({ loading: false, page, error: false })),
          catchError(() => of<ResultState>({ loading: false, page: null, error: true })),
          startWith<ResultState>({ loading: true, page: null, error: false }),
        ),
      ),
    ),
    { initialValue: { loading: true, page: null, error: false } as ResultState },
  );

  readonly genres = toSignal(this.books.genres().pipe(catchError(() => of([]))), { initialValue: [] });
  readonly topGenres = computed(() => this.genres().filter((g) => g.name !== 'Fiction').slice(0, 8));

  readonly trending = toSignal(this.books.trending(12).pipe(catchError(() => of([]))), { initialValue: [] });
  readonly topRated = toSignal(
    this.books.list({ sort: 'rating', limit: 12 }).pipe(map((p) => p.data), catchError(() => of([]))),
    { initialValue: [] },
  );
  readonly newReleases = toSignal(
    this.books.list({ sort: 'year', limit: 12 }).pipe(map((p) => p.data), catchError(() => of([]))),
    { initialValue: [] },
  );
  readonly heroBooks = computed(() => this.trending().slice(0, 3));

  // "Books you read last": the reader's own shelves when logged in, otherwise what is trending
  readonly nowReading = computed(() => this.library.reading()[0] ?? null);
  private readonly recentEntries = computed(() => this.library.entries().filter((e) => e.status !== 'tbr').slice(0, 3));
  readonly lastTitle = computed(() => (this.recentEntries().length ? 'Books you read last' : 'Popular right now'));
  readonly lastCards = computed(() => {
    const mine = this.recentEntries();
    if (mine.length) {
      return mine.map((e) => ({ id: e.book.id, title: e.book.title, author: e.book.author.name, coverUrl: e.book.coverUrl, mine: true, note: e.status === 'reading' ? 'Currently reading' : 'Finished' }));
    }
    return this.trending().slice(0, 3).map((b) => ({ id: b.id, title: b.title, author: b.author.name, coverUrl: b.coverUrl, mine: false, note: b.rating ? `★ ${b.rating.toFixed(1)} · trending` : 'Trending now' }));
  });
  // "Famous authors": the most rated authors, with their real number of books (the API counts them; if it is unreachable we only list the names)
  private readonly topAuthors = toSignal(this.books.topAuthors(5).pipe(catchError(() => of(null))), { initialValue: null });
  readonly authors = computed(() => {
    const api = this.topAuthors();
    if (api) return api.map((a) => ({ name: a.name, count: a.bookCount as number | null }));
    const names = new Set<string>();
    for (const b of [...this.trending(), ...this.topRated(), ...this.newReleases()]) names.add(b.author.name);
    return [...names].slice(0, 5).map((name) => ({ name, count: null as number | null }));
  });

  readonly skeletons = Array.from({ length: 8 }, (_, i) => i);

  onSearch(q: string): void { this.go({ ...this.filters(), q: q || undefined, page: 1 }); }

  toggleGenre(name: string): void {
    const genre = this.filters().genre === name ? undefined : name;
    this.go({ ...this.filters(), genre, page: 1 });
  }

  // Filters coming from the panel (genre, years, rating, sort). The search text and the page are kept / reset here.
  applyFilters(f: BookFilters): void { this.go({ ...f, q: this.filters().q, page: 1 }, false); }

  changePage(page: number): void { this.go({ ...this.filters(), page }); }

  clearAll(): void { this.go({}, false); }

  reload(): void { this.retry$.next(this.retry$.value + 1); }

  private go(f: BookFilters, scroll = true): void {
    this.router.navigate([], { relativeTo: this.route, queryParams: filtersToParams(f) });
    if (scroll) setTimeout(() => document.getElementById('browse')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  }
}
