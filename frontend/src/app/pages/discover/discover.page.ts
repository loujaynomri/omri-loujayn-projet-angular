import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { BehaviorSubject, catchError, combineLatest, map, of, startWith, switchMap } from 'rxjs';
import { BookService } from '../../core/book.service';
import { filtersFromParams, filtersToParams, hasActiveFilters } from '../../core/filters';
import { BookFilters, BookPage } from '../../core/models';
import { BookCardComponent } from '../../shared/book-card/book-card.component';
import { BookStripComponent } from '../../shared/book-strip.component';
import { CoverComponent } from '../../shared/cover.component';
import { FilterPanelComponent } from '../../shared/filter-panel/filter-panel.component';
import { SearchBarComponent } from '../../shared/search-bar.component';

interface ResultState { loading: boolean; page: BookPage | null; error: boolean; }

@Component({
  selector: 'app-discover-page',
  imports: [SearchBarComponent, FilterPanelComponent, BookCardComponent, BookStripComponent, CoverComponent],
  templateUrl: './discover.page.html',
  styleUrl: './discover.page.scss',
})
export class DiscoverPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly books = inject(BookService);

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
