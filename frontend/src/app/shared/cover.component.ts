import { Component, Input, OnChanges, signal } from '@angular/core';

// A book cover. When the image is missing or fails to load, a burgundy "cloth cover" with the title is shown instead.
@Component({
  selector: 'app-cover',
  template: `
    @if (url && !failed()) {
      <img [src]="url" [alt]="'Cover of ' + title" loading="lazy" referrerpolicy="no-referrer" (error)="failed.set(true)" />
    } @else {
      <div class="placeholder" [class]="'placeholder tone-' + tone" role="img" [attr.aria-label]="'No cover available for ' + title">
        <span>{{ title }}</span>
      </div>
    }
  `,
  styles: `
    :host { display: block; position: relative; aspect-ratio: 2 / 3; border-radius: 3px 8px 8px 3px; overflow: hidden;
      background: var(--sand); box-shadow: 0 10px 18px -8px rgba(40, 18, 14, 0.55), 0 2px 3px rgba(40, 18, 14, 0.25); }
    /* the hinge of the book */
    :host::after { content: ''; position: absolute; inset: 0 auto 0 0; width: 10px;
      background: linear-gradient(90deg, rgba(0,0,0,0.32), rgba(255,255,255,0.14) 55%, transparent); pointer-events: none; }
    img { width: 100%; height: 100%; object-fit: cover; }
    /* no picture: a cloth cover with a paper label, in four fabrics */
    .placeholder { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; text-align: center; padding: 18px 12px 18px 20px; background: linear-gradient(155deg, #7a5640, #523829); }
    .placeholder.tone-1 { background: linear-gradient(155deg, #4a6b86, #2f4a62); }
    .placeholder.tone-2 { background: linear-gradient(155deg, #7c8a4c, #55612f); }
    .placeholder.tone-3 { background: linear-gradient(155deg, #8d4452, #5f2430); }
    .placeholder span { font-family: var(--serif); font-weight: 600; color: #2b1a1c; font-size: 1.02rem; line-height: 1.15; background: #f3eedb;
      border: 1px solid #b08a3a; outline: 1px solid #f3eedb; outline-offset: 2px; padding: 10px 8px; max-width: 100%; overflow-wrap: anywhere; box-shadow: 0 2px 4px rgba(0,0,0,0.3); }
  `,
})
export class CoverComponent implements OnChanges {
  @Input() url: string | null | undefined;
  @Input({ required: true }) title = '';
  readonly failed = signal(false);

  ngOnChanges(): void { this.failed.set(false); }

  // The same title always gets the same colour (4 fabrics: leather, navy plaid, linen stripes, brown plaid)
  get tone(): number {
    let h = 0;
    for (const c of this.title) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return h % 4;
  }
}
