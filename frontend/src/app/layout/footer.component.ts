import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LogoComponent } from '../shared/logo.component';

@Component({
  selector: 'app-footer',
  imports: [RouterLink, LogoComponent],
  template: `
    <footer class="foot">
      <div class="shelf" aria-hidden="true">
        <div class="spines">
          @for (s of spines; track $index) { <i [style.height.px]="s.h" [style.width.px]="s.w" [style.background]="s.c" [style.transform]="s.t"></i> }
        </div>
        <div class="plank"></div>
      </div>

      <div class="cloth">
        <div class="container inner">
          <a routerLink="/" class="brand" aria-label="Curio, home"><app-logo [size]="30" /> <span>curio</span></a>
          <p class="line">tea, love and far too many bookmarks.</p>
        </div>
      </div>
    </footer>
  `,
  styles: `
    .foot { margin-top: 90px; }
    .shelf { max-width: 1180px; margin: 0 auto; padding: 0 20px; position: relative; z-index: 1; }
    .spines { display: flex; align-items: flex-end; gap: 3px; height: 54px; padding-left: 4px; }
    .spines i { display: block; border-radius: 3px 3px 1px 1px; box-shadow: inset -3px 0 0 rgba(0, 0, 0, 0.16), inset 0 3px 0 rgba(255, 255, 255, 0.2), inset 0 -8px 0 -5px rgba(236, 208, 140, 0.5); transform-origin: bottom left; }
    .plank { height: 9px; border-radius: 2px; background: linear-gradient(#8a5a3a, #4e2c1d); box-shadow: 0 3px 5px rgba(0, 0, 0, 0.35); }
    /* the footer is a band of slate blue cloth with a row of stitches */
    .cloth { position: relative; margin-top: -2px; background: var(--plaid-navy); color: #f3e7d0; }
    .cloth::before { content: ''; position: absolute; left: 0; right: 0; top: 10px; border-top: 2px dashed rgba(243, 231, 208, 0.45); }
    .inner { display: grid; justify-items: center; gap: 6px; padding-top: 38px; padding-bottom: 34px; text-align: center; }
    .brand { display: inline-flex; align-items: center; gap: 10px; font-family: var(--logo); font-size: 1.7rem; color: var(--foil); text-decoration: none; line-height: 1; }
    .line { font-size: 0.95rem; color: #d9d3c0; }
  `,
})
export class FooterComponent {
  // [height, width, colour, tilt]: one book leans on its neighbour
  readonly spines = [
    { h: 42, w: 14, c: '#7d3140', t: '' }, { h: 50, w: 11, c: '#c9a85a', t: '' }, { h: 38, w: 16, c: '#5e6b35', t: '' }, { h: 52, w: 12, c: '#2f4a62', t: '' },
    { h: 44, w: 15, c: '#b9cad8', t: '' }, { h: 47, w: 10, c: '#5a3f30', t: 'rotate(7deg)' }, { h: 40, w: 13, c: '#e4dcc0', t: '' }, { h: 51, w: 14, c: '#4a6b86', t: '' },
    { h: 36, w: 12, c: '#b0694a', t: '' }, { h: 45, w: 16, c: '#8f9a4a', t: '' }, { h: 52, w: 11, c: '#34302a', t: '' }, { h: 40, w: 15, c: '#c98f6a', t: '' },
  ];
}
