import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found-page',
  imports: [RouterLink],
  template: `
    <section class="container nf">
      <div class="card box">
        <p class="num">404</p>
        <h1>This page is not on our shelves.</h1>
        <p class="muted">The page you are looking for does not exist or has moved.</p>
        <a routerLink="/" class="btn btn-primary">Back to Discover</a>
      </div>
    </section>
  `,
  styles: `
    .nf { display: grid; place-items: center; padding: 90px 20px 30px; }
    .box { width: min(560px, 100%); padding: 44px 40px 40px; display: grid; gap: 14px; justify-items: start; }
    .num { font-family: var(--logo); font-size: 5rem; line-height: 0.9; color: var(--accent); }
    h1 { font-size: clamp(1.9rem, 4vw, 2.6rem); }
  `,
})
export class NotFoundPage {}
