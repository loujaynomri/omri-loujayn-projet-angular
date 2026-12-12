import { Component, input } from '@angular/core';

// The Curio logo: an open book with a golden spark. (The same drawing is public/favicon.svg.)
@Component({
  selector: 'app-logo',
  template: `
    <svg viewBox="0 0 64 64" [attr.width]="size()" [attr.height]="size()" aria-hidden="true" focusable="false">
      <defs><linearGradient id="curio-logo-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a02f41" /><stop offset="1" stop-color="#561120" /></linearGradient></defs>
      <rect width="64" height="64" rx="16" fill="url(#curio-logo-bg)"/>
  <!-- little stars popping out of the book -->
  <path d="M32 7l3.4 9.6 9.6 3.4-9.6 3.4L32 33l-3.4-9.6L19 20l9.6-3.4z" fill="#f6c96b"/>
  <circle cx="47.5" cy="14" r="2.3" fill="#f6c96b"/>
  <circle cx="15.5" cy="29" r="1.9" fill="#f6c96b" opacity=".85"/>
  <circle cx="51" cy="29" r="1.4" fill="#f6c96b" opacity=".7"/>
  <!-- open book -->
  <path d="M7 41.5Q19.5 36 32 42.5V57Q19.5 51 7 56.5z" fill="#f8f1e1"/>
  <path d="M57 41.5Q44.5 36 32 42.5V57Q44.5 51 57 56.5z" fill="#e8d4ae"/>
  <path d="M32 42.5V57" stroke="#7a1f2b" stroke-width="1.8" stroke-linecap="round"/>
  <g stroke="#c4a173" stroke-width="1.3" fill="none" stroke-linecap="round">
    <path d="M12.5 45.8Q19.5 43.2 27 46.2M12.5 50Q19.5 47.4 27 50.4"/>
    <path d="M37 46.2Q44.5 43.2 51.5 45.8M37 50.4Q44.5 47.4 51.5 50"/>
  </g>
    </svg>
  `,
  styles: `:host { display: inline-flex; } svg { display: block; }`,
})
export class LogoComponent {
  readonly size = input(36);
}
