import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found-page',
  imports: [RouterLink],
  template: `
    <section class="container nf">
      <p class="eyebrow">Error 404</p>
      <h1>This page is not on our shelves.</h1>
      <p class="muted">The page you are looking for does not exist or has moved.</p>
      <a routerLink="/" class="btn btn-primary">Back to Discover</a>
    </section>
  `,
  styles: `
    .nf { text-align: center; padding: 110px 20px; display: grid; gap: 16px; justify-items: center; }
    h1 { font-size: clamp(2rem, 5vw, 3rem); max-width: 14em; }
  `,
})
export class NotFoundPage {}
