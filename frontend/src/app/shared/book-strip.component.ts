import { Component, Input } from '@angular/core';
import { BookSummary } from '../core/models';
import { BookCardComponent } from './book-card/book-card.component';

// A shelf of books with a title ("Trending now", "More like this"...). The books stand on a wooden plank.
@Component({
  selector: 'app-book-strip',
  imports: [BookCardComponent],
  template: `
    @if (books.length) {
      <section class="strip" [attr.aria-label]="heading">
        <header>
          <h2 class="section-title">{{ heading }}</h2>
          @if (subtitle) { <p class="note">{{ subtitle }}</p> }
        </header>
        <div class="shelf">
          @for (b of books; track b.id) {
            <div class="slot"><app-book-card [book]="b" [showGenres]="false" /></div>
          }
        </div>
        <div class="plank" aria-hidden="true"></div>
      </section>
    }
  `,
  styles: `
    .strip { margin: 34px 0; }
    header { display: flex; align-items: baseline; gap: 16px; flex-wrap: wrap; margin-bottom: 18px; }
    .note { font-size: 0.95rem; color: var(--muted); }
    .shelf { display: flex; gap: 20px; overflow-x: auto; padding: 10px 8px 22px; scroll-snap-type: x proximity; }
    .slot { flex: 0 0 124px; scroll-snap-align: start; }
    .plank { height: 14px; margin-top: -14px; border-radius: 2px; position: relative; background: linear-gradient(#8a5a3a, #5c3622 70%, #3d2216); box-shadow: 0 6px 10px -2px rgba(30, 10, 6, 0.45), inset 0 1px 0 rgba(255, 230, 190, 0.35); }
    .shelf::-webkit-scrollbar { height: 8px; }
    .shelf::-webkit-scrollbar-thumb { background: var(--sand-dark); border-radius: 8px; }
  `,
})
export class BookStripComponent {
  @Input({ required: true }) heading = '';
  @Input() subtitle = '';
  @Input() books: BookSummary[] = [];
}
