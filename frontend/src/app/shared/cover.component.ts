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
    :host { display: block; position: relative; aspect-ratio: 2 / 3; border-radius: 4px 10px 10px 4px; overflow: hidden;
      background: var(--sand); box-shadow: 0 6px 16px rgba(60, 35, 25, 0.22); }
    :host::after { content: ''; position: absolute; inset: 0 auto 0 0; width: 9px;
      background: linear-gradient(90deg, rgba(0,0,0,0.28), rgba(255,255,255,0.12) 55%, transparent); pointer-events: none; }
    img { width: 100%; height: 100%; object-fit: cover; }
    .placeholder { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; text-align: center;
      padding: 18px 14px 18px 20px; background: linear-gradient(155deg, #8a2634, #5a1520); }
    .placeholder.tone-1 { background: linear-gradient(155deg, #7d8d45, #434d22); }
    .placeholder.tone-2 { background: linear-gradient(155deg, #4a3d45, #191414); }
    .placeholder.tone-3 { background: linear-gradient(155deg, #b8892b, #7d5a14); }
    .placeholder span { font-family: var(--serif); color: #f6efe0; font-size: 1.05rem; line-height: 1.25;
      border-top: 1px solid rgba(246,239,224,0.5); border-bottom: 1px solid rgba(246,239,224,0.5); padding: 12px 0; }
  `,
})
export class CoverComponent implements OnChanges {
  @Input() url: string | null | undefined;
  @Input({ required: true }) title = '';
  readonly failed = signal(false);

  ngOnChanges(): void { this.failed.set(false); }

  // The same title always gets the same colour (4 cloth colours: wine, olive, night, ochre)
  get tone(): number {
    let h = 0;
    for (const c of this.title) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return h % 4;
  }
}
