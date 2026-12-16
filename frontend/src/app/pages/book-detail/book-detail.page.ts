import { DecimalPipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { BoardService } from '../../core/board.service';
import { BookService } from '../../core/book.service';
import { LibraryService } from '../../core/library.service';
import { BookDetail } from '../../core/models';
import { BoardCardComponent } from '../../shared/board-card.component';
import { BoardComponent } from '../../shared/board.component';
import { AddToCollectionComponent } from '../../shared/add-to-collection.component';
import { AvatarComponent } from '../../shared/avatar.component';
import { BookCommentsComponent } from '../../shared/book-comments.component';
import { BookStripComponent } from '../../shared/book-strip.component';
import { CoverComponent } from '../../shared/cover.component';
import { CompactNumberPipe } from '../../shared/pipes';
import { ShelfPanelComponent } from '../../shared/shelf-panel.component';
import { StarRatingComponent } from '../../shared/star-rating.component';

type DetailState = { status: 'loading' } | { status: 'ok'; book: BookDetail } | { status: 'notfound' } | { status: 'error' };

@Component({
  selector: 'app-book-detail-page',
  imports: [RouterLink, AddToCollectionComponent, AvatarComponent, BoardCardComponent, BoardComponent, BookCommentsComponent, CoverComponent, StarRatingComponent, ShelfPanelComponent, BookStripComponent, DecimalPipe, CompactNumberPipe],
  templateUrl: './book-detail.page.html',
  styleUrl: './book-detail.page.scss',
})
export class BookDetailPage {
  // Route parameter /books/:id, delivered as an input (withComponentInputBinding)
  readonly id = input.required<string>();
  // ?view=mine opens the reader's own board for the book. Everyone else, and everyone coming from Discover, gets the public page.
  readonly view = input<string>();

  private readonly books = inject(BookService);
  private readonly title = inject(Title);
  readonly auth = inject(AuthService);
  readonly library = inject(LibraryService);
  private readonly boardApi = inject(BoardService);

  readonly state = toSignal(
    toObservable(this.id).pipe(
      switchMap((id) =>
        this.books.get(Number(id)).pipe(
          map((book): DetailState => ({ status: 'ok', book })),
          catchError((err: HttpErrorResponse) => of<DetailState>(err.status === 404 || err.status === 400 ? { status: 'notfound' } : { status: 'error' })),
          startWith<DetailState>({ status: 'loading' }),
        ),
      ),
    ),
    { initialValue: { status: 'loading' } as DetailState },
  );

  readonly related = toSignal(
    toObservable(this.id).pipe(switchMap((id) => this.books.related(Number(id), 8).pipe(catchError(() => of([]))))),
    { initialValue: [] },
  );

  // Public reviews (only from readers whose shelf is public: the API decides)
  readonly reviews = toSignal(
    toObservable(this.id).pipe(switchMap((id) => this.books.reviews(Number(id)).pipe(catchError(() => of([]))))),
    { initialValue: [] },
  );

  // Public boards that other readers made for this book
  // (the API sends the 3 most liked ones; "total" tells if there are more)
  private readonly boardsPage = toSignal(
    toObservable(this.id).pipe(switchMap((id) => this.boardApi.forBook(Number(id)).pipe(catchError(() => of(null))))),
    { initialValue: null },
  );
  readonly bookBoards = computed(() => (this.boardsPage()?.data ?? []).slice(0, 3));
  readonly hasMoreBoards = computed(() => (this.boardsPage()?.total ?? 0) > 3);

  readonly expanded = signal(false);

  // The two ratings, each on its own: the one that comes with the catalogue (CSV) and the average of Curio readers.
  // (An older API only sends "rating", which then counts as the catalogue rating.)
  catalogueRating(b: BookDetail): number | null { return b.datasetRating !== undefined ? b.datasetRating : b.rating; }
  catalogueCount(b: BookDetail): number { return b.datasetRatingsCount ?? b.ratingsCount; }
  curioRating(b: BookDetail): number | null { return b.curioRating ?? null; }
  curioCount(b: BookDetail): number { return b.curioRatingsCount ?? 0; }

  // ----- "board mode" -----
  // The public book page (description, ratings, reviews, discussion, similar books) is what everybody sees when they open a book from Discover.
  // The reader's own board for a Reading / Read book opens only from their library (?view=mine). Leaving the shelves deletes the board.
  readonly bookId = computed(() => Number(this.id()));
  readonly entry = computed(() => this.library.entries().find((e) => e.book.id === this.bookId()));
  readonly onBoardShelf = computed(() => { const e = this.entry(); return !!e && (e.status === 'reading' || e.status === 'read'); });
  readonly boardMode = computed(() => this.onBoardShelf() && this.view() === 'mine');
  // while the library is loading we do not know yet which page to show
  readonly deciding = computed(() => this.auth.isLoggedIn() && !this.auth.isAdmin() && !this.library.loaded());
  private creating = false;

  constructor() {
    this.library.ensureLoaded();
    // Safety net: a reading / read book whose board is missing (old data) gets one created, then the library is refreshed.
    effect(() => {
      const e = this.entry();
      if (e && (e.status === 'reading' || e.status === 'read') && e.boardId === null && !this.creating) {
        this.creating = true;
        untracked(() => this.boardApi.create(e.id).subscribe({ next: () => this.library.load().subscribe({ complete: () => (this.creating = false) }), error: () => (this.creating = false) }));
      }
    });
    effect(() => {
      const s = this.state();
      if (s.status === 'ok') this.title.setTitle(`${s.book.title} · Curio`);
    });
  }

  // the first sentence of the description is used as the short blurb under the title
  blurb(text: string | null): string {
    if (!text) return '';
    const first = text.split(/(?<=[.!?])\s/)[0] ?? '';
    return first.length > 220 ? first.slice(0, 217).trimEnd() + '…' : first;
  }
  toggle(): void { this.expanded.update((v) => !v); }
}
