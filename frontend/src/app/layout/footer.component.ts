import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LogoComponent } from '../shared/logo.component';

@Component({
  selector: 'app-footer',
  imports: [RouterLink, LogoComponent],
  template: `
    <footer class="foot">
      <!-- a little shelf of book spines (just for the fun of it) -->
      <div class="shelf" aria-hidden="true">
        <div class="spines">
          @for (s of spines; track $index) { <i [style.height.px]="s.h" [style.width.px]="s.w" [style.background]="s.c" [style.transform]="s.t"></i> }
        </div>
        <div class="plank"></div>
      </div>

      <div class="container inner">
        <a routerLink="/" class="brand" aria-label="Curio, home"><app-logo [size]="34" /> <span>Curio</span></a>
        <p class="line">Made with tea, love and far too many bookmarks.</p>

      </div>
    </footer>
  `,
  styles: `
    .foot { margin-top: 70px; background: var(--parchment); border-top: 1px solid var(--sand); }
    .shelf { max-width: 1180px; margin: 0 auto; padding: 0 20px; transform: translateY(-1px); }
    .spines { display: flex; align-items: flex-end; gap: 3px; margin-top: -52px; height: 52px; padding-left: 4px; }
    .spines i { display: block; border-radius: 3px 3px 1px 1px; box-shadow: inset -3px 0 0 rgba(0, 0, 0, 0.12), inset 0 3px 0 rgba(255, 255, 255, 0.18); transform-origin: bottom left; }
    .plank { height: 7px; border-radius: 2px; background: linear-gradient(var(--sand-dark), color-mix(in srgb, var(--sand-dark) 70%, var(--ink))); }
    .inner { display: grid; justify-items: center; gap: 8px; padding-top: 24px; padding-bottom: 30px; text-align: center; }
    .brand { display: inline-flex; align-items: center; gap: 10px; font-family: var(--serif); font-weight: 700; font-size: 1.5rem; color: var(--wine); text-decoration: none; }
    .line { margin: 0; color: var(--muted); font-style: italic; }
    .links { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 10px; margin-top: 4px; }
    .links a { color: var(--ink); font-weight: 500; }
    .links span { color: var(--gold); font-size: 0.8rem; }
    .tiny { margin: 6px 0 0; font-size: 0.78rem; color: var(--muted); opacity: 0.8; }
  `,
})
export class FooterComponent {
  // [height, width, colour, tilt]: one book leans on its neighbour
  readonly spines = [
    { h: 40, w: 14, c: '#8a2433', t: '' }, { h: 48, w: 11, c: '#d6a94a', t: '' }, { h: 36, w: 16, c: '#5f7a3f', t: '' }, { h: 50, w: 12, c: '#3f5f7a', t: '' },
    { h: 42, w: 15, c: '#c9856b', t: '' }, { h: 46, w: 10, c: '#6d4a73', t: 'rotate(7deg)' }, { h: 38, w: 13, c: '#e3d2a8', t: '' }, { h: 49, w: 14, c: '#2f5d5a', t: '' },
    { h: 35, w: 12, c: '#a8453a', t: '' }, { h: 44, w: 16, c: '#8f9a4a', t: '' }, { h: 51, w: 11, c: '#4a4a6a', t: '' }, { h: 39, w: 15, c: '#d98e5a', t: '' },
  ];
}
