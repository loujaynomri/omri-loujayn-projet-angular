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
import { BookCommentsComponent } from '../../shared/book-comments.component';
import { BookStripComponent } from '../../shared/book-strip.component';
import { CoverComponent } from '../../shared/cover.component';
import { CompactNumberPipe, RatingLabelPipe } from '../../shared/pipes';
import { ShelfPanelComponent } from '../../shared/shelf-panel.component';
import { StarRatingComponent } from '../../shared/star-rating.component';

type DetailState = { status: 'loading' } | { status: 'ok'; book: BookDetail } | { status: 'notfound' } | { status: 'error' };

@Component({
  selector: 'app-book-detail-page',
  imports: [RouterLink, BoardCardComponent, BoardComponent, BookCommentsComponent, CoverComponent, StarRatingComponent, ShelfPanelComponent, BookStripComponent, DecimalPipe, RatingLabelPipe, CompactNumberPipe],
  templateUrl: './book-detail.page.html',
  styleUrl: './book-detail.page.scss',
})
export class BookDetailPage {
  // Route parameter /books/:id, delivered as an input (withComponentInputBinding)
  readonly id = input.required<string>();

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
  readonly bookBoards = toSignal(
    toObservable(this.id).pipe(switchMap((id) => this.boardApi.forBook(Number(id)).pipe(map((p) => p.data), catchError(() => of([]))))),
    { initialValue: [] },
  );

  readonly expanded = signal(false);

  // ----- "board mode" -----
  // A book on the Reading or Read shelf shows ITS BOARD (the reader's own page for the book) instead of the catalogue page.
  // A book on Want to read, or outside the library, shows the normal catalogue page. Leaving the shelves deletes the board.
  readonly bookId = computed(() => Number(this.id()));
  readonly entry = computed(() => this.library.entries().find((e) => e.book.id === this.bookId()));
  readonly boardMode = computed(() => { const e = this.entry(); return !!e && (e.status === 'reading' || e.status === 'read'); });
  // while the library is loading we do not know yet which page to show
  readonly deciding = computed(() => this.auth.isLoggedIn() && !this.library.loaded());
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

  toggle(): void { this.expanded.update((v) => !v); }
}
