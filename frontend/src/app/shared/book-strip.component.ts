import { Component, Input } from '@angular/core';
import { BookSummary } from '../core/models';
import { BookCardComponent } from './book-card/book-card.component';

// A horizontal shelf of books with a title ("Trending now", "More like this"...).
@Component({
  selector: 'app-book-strip',
  imports: [BookCardComponent],
  template: `
    @if (books.length) {
      <section class="strip" [attr.aria-label]="heading">
        <header>
          <h2 class="section-title">{{ heading }}</h2>
          @if (subtitle) { <p class="muted">{{ subtitle }}</p> }
        </header>
        <div class="shelf">
          @for (b of books; track b.id) {
            <div class="slot"><app-book-card [book]="b" [showGenres]="false" /></div>
          }
        </div>
      </section>
    }
  `,
  styles: `
    .strip { margin: 44px 0; }
    header { display: flex; align-items: baseline; gap: 14px; flex-wrap: wrap; margin-bottom: 20px; }
    .shelf { display: flex; gap: 22px; overflow-x: auto; padding: 8px 4px 22px; scroll-snap-type: x proximity;
      border-bottom: 10px solid var(--sand); border-radius: 0 0 4px 4px; }
    .slot { flex: 0 0 160px; scroll-snap-align: start; }
    .shelf::-webkit-scrollbar { height: 8px; }
    .shelf::-webkit-scrollbar-thumb { background: var(--sand-dark); border-radius: 8px; }
  `,
})
export class BookStripComponent {
  @Input({ required: true }) heading = '';
  @Input() subtitle = '';
  @Input() books: BookSummary[] = [];
}
