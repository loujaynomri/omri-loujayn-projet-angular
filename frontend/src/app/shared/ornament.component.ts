import { Component, input } from '@angular/core';

export type OrnamentKind = 'binder' | 'paperclip' | 'star';

// The small scrapbook pieces that decorate the site: a brass binder clip, a paperclip, a silver star sticker,
// a key tag, a postage stamp and a lace doily. Pure decoration (aria-hidden); size them with CSS (width on the host).
//   <app-ornament kind="keytag" label="Trending" sub="Nº 1" />
@Component({
  selector: 'app-ornament',
  template: `
    @switch (kind()) {
      @case ('binder') {
        <svg viewBox="0 0 76 64" aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id="orn-brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4dc97" /><stop offset=".5" stop-color="#c99a3d" /><stop offset="1" stop-color="#8a6420" /></linearGradient>
          </defs>
          <path d="M30 17C14 9 3 14 3 26S14 40 30 33" fill="none" stroke="#b8893a" stroke-width="3" stroke-linecap="round" />
          <path d="M30 17C16 12 8 16 8 26S16 38 30 33" fill="none" stroke="#f6e4ad" stroke-width="1" stroke-linecap="round" opacity=".7" />
          <path d="M30 47C14 55 3 50 3 38" fill="none" stroke="#b8893a" stroke-width="3" stroke-linecap="round" opacity=".0" />
          <path d="M28 4h38a4 4 0 0 1 4 4v48a4 4 0 0 1-4 4H28z" fill="url(#orn-brass)" />
          <path d="M28 4h38a4 4 0 0 1 4 4v48a4 4 0 0 1-4 4H28z" fill="none" stroke="#7a5518" stroke-width="1" />
          <path d="M30 8h36" stroke="#fff3c4" stroke-width="1.4" opacity=".7" />
          <rect x="40" y="14" width="22" height="36" rx="2" fill="#6f4d14" opacity=".28" />
        </svg>
      }
      @case ('paperclip') {
        <svg viewBox="0 0 40 110" aria-hidden="true" focusable="false">
          <path d="M14 84V26a10 10 0 0 1 20 0v58a14 14 0 0 1-28 0V32a6 6 0 0 1 12 0v50" fill="none" stroke="#7d848f" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" />
          <path d="M14 84V26a10 10 0 0 1 20 0v58a14 14 0 0 1-28 0V32a6 6 0 0 1 12 0v50" fill="none" stroke="#dfe3ea" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      }
      @case ('star') {
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <defs><linearGradient id="orn-silver" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f6f9" /><stop offset=".55" stop-color="#c5cad3" /><stop offset="1" stop-color="#9aa1ad" /></linearGradient></defs>
          <path d="M12 1.8l3 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.4 5.7 21.2l1.5-7.1L1.8 9.2l7.2-.8z" fill="url(#orn-silver)" stroke="#7f8692" stroke-width=".7" stroke-linejoin="round" />
        </svg>
      }
    }
  `,
  styles: `
    :host { display: inline-block; line-height: 0; }
    svg { display: block; width: 100%; height: auto; overflow: visible; }
  `,
})
export class OrnamentComponent {
  readonly kind = input.required<OrnamentKind>();
}
