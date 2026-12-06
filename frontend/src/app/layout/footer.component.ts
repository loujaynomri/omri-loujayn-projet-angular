import { Component } from '@angular/core';

@Component({
  selector: 'app-footer',
  template: `
    <footer class="foot">
      <div class="container inner">
        <p class="brand">Curio de Literatura</p>
        <p class="muted">A cabinet of stories &amp; curiosities.</p>
        <p class="credits muted">
          Book data: <a href="https://github.com/zygmuntz/goodbooks-10k" target="_blank" rel="noopener">Goodbooks-10k</a> ·
          Covers: <a href="https://openlibrary.org" target="_blank" rel="noopener">Open Library</a> &amp; Google Books ·
          University project, Angular + REST API + Docker
        </p>
      </div>
    </footer>
  `,
  styles: `
    .foot { margin-top: 80px; border-top: 1px solid var(--sand); background: var(--parchment); padding: 34px 0; }
    .inner { display: grid; gap: 6px; text-align: center; }
    .brand { font-family: var(--serif); font-size: 1.3rem; color: var(--wine); font-weight: 700; }
    .credits { font-size: 0.82rem; margin-top: 8px; }
  `,
})
export class FooterComponent {}
