import { Component, Input } from '@angular/core';

// ★★★★☆ for a rating between 0 and 5, drawn as little gold stars on a cream bar.
@Component({
  selector: 'app-star-rating',
  template: `
    <span class="bar" role="img" [attr.aria-label]="rating === null ? 'Not rated yet' : rating.toFixed(1) + ' out of 5'">
      @for (n of [1, 2, 3, 4, 5]; track n) {
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path class="off" d="M12 2.2l2.9 6.5 7.1.7-5.3 4.8 1.5 7L12 17.6l-6.2 3.6 1.5-7L2 9.4l7.1-.7z" />
          @if (fill(n) > 0) {
            <path class="on" [attr.clip-path]="fill(n) === 1 ? 'inset(0 50% 0 0)' : null" d="M12 2.2l2.9 6.5 7.1.7-5.3 4.8 1.5 7L12 17.6l-6.2 3.6 1.5-7L2 9.4l7.1-.7z" />
          }
        </svg>
      }
    </span>
  `,
  styles: `
    :host { display: inline-flex; }
    .bar { display: inline-flex; gap: 3px; align-items: center; background: var(--pill); border-radius: 999px; padding: 5px 12px; }
    svg { width: 22px; height: 22px; display: block; overflow: visible; }
    .off { fill: var(--star-off); }
    .on { fill: #e6ac2c; stroke: #c98a14; stroke-width: 0.8; stroke-linejoin: round; filter: drop-shadow(0 1px 0 rgba(120, 70, 0, 0.35)); }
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
