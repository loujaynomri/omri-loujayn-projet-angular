import { Component, Input } from '@angular/core';

// ★★★★☆ for a rating between 0 and 5.
@Component({
  selector: 'app-star-rating',
  template: `
    <span class="stars" role="img" [attr.aria-label]="rating === null ? 'Not rated yet' : rating.toFixed(1) + ' out of 5'">
      @for (n of [1, 2, 3, 4, 5]; track n) {
        <span class="star" [class.full]="fill(n) === 2" [class.half]="fill(n) === 1">★</span>
      }
    </span>
  `,
  styles: `
    .stars { display: inline-flex; gap: 2px; font-size: 1.1rem; line-height: 1; }
    .star { color: var(--sand-dark); position: relative; }
    .star.full { color: var(--gold); }
    .star.half { background: linear-gradient(90deg, var(--gold) 50%, var(--sand-dark) 50%); -webkit-background-clip: text; background-clip: text; color: transparent; }
  `,
})
export class StarRatingComponent {
  @Input() rating: number | null = null;

  // 2 = full star, 1 = half star, 0 = empty star
  fill(n: number): number {
    if (this.rating === null) return 0;
    if (this.rating >= n - 0.25) return 2;
    if (this.rating >= n - 0.75) return 1;
    return 0;
  }
}
