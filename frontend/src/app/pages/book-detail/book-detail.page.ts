import { DecimalPipe } from '@angular/common';
import { Component, effect, inject, input, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { BookService } from '../../core/book.service';
import { BookDetail } from '../../core/models';
import { BookStripComponent } from '../../shared/book-strip.component';
import { CoverComponent } from '../../shared/cover.component';
import { CompactNumberPipe, RatingLabelPipe } from '../../shared/pipes';
import { ShelfPanelComponent } from '../../shared/shelf-panel.component';
import { StarRatingComponent } from '../../shared/star-rating.component';

type DetailState = { status: 'loading' } | { status: 'ok'; book: BookDetail } | { status: 'notfound' } | { status: 'error' };

@Component({
  selector: 'app-book-detail-page',
  imports: [RouterLink, CoverComponent, StarRatingComponent, ShelfPanelComponent, BookStripComponent, DecimalPipe, RatingLabelPipe, CompactNumberPipe],
  templateUrl: './book-detail.page.html',
  styleUrl: './book-detail.page.scss',
})
export class BookDetailPage {
  // Route parameter /books/:id, delivered as an input (withComponentInputBinding)
  readonly id = input.required<string>();

  private readonly books = inject(BookService);
  private readonly title = inject(Title);
  readonly auth = inject(AuthService);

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

  readonly expanded = signal(false);

  constructor() {
    effect(() => {
      const s = this.state();
      if (s.status === 'ok') this.title.setTitle(`${s.book.title} · Curio`);
    });
  }

  toggle(): void { this.expanded.update((v) => !v); }
}
