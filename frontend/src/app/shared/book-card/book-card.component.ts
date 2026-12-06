import { DecimalPipe } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BookSummary } from '../../core/models';
import { CoverComponent } from '../cover.component';
import { CompactNumberPipe } from '../pipes';

// A reusable book card.
//  - @Input  : the book to show (the parent gives us the data)
//  - @Output : events the parent can listen to (the card tells the parent what the reader did)
@Component({
  selector: 'app-book-card',
  imports: [RouterLink, CoverComponent, DecimalPipe, CompactNumberPipe],
  templateUrl: './book-card.component.html',
  styleUrl: './book-card.component.scss',
})
export class BookCardComponent {
  @Input({ required: true }) book!: BookSummary;
  @Input() showGenres = true;
  @Input() showActions = false;

  @Output() bookOpen = new EventEmitter<BookSummary>();
  @Output() bookAdd = new EventEmitter<BookSummary>();
  @Output() bookRate = new EventEmitter<BookSummary>();
}
