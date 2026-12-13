import { Component, input } from '@angular/core';

// The Curio logo: three books standing in an arched alcove, like a small curiosity cabinet. (The same drawing is public/favicon.svg.)
@Component({
  selector: 'app-logo',
  template: `
    <svg viewBox="0 0 64 64" [attr.width]="size()" [attr.height]="size()" aria-hidden="true" focusable="false">
      <rect width="64" height="64" rx="18" fill="#2f4a62" />
      <path d="M15 51V30a17 17 0 0 1 34 0v21" fill="none" stroke="#efe6d0" stroke-width="2.4" stroke-linecap="round" />
      <rect x="20.5" y="27" width="7" height="23" rx="1.2" fill="#efe6d0" />
      <rect x="28.8" y="19" width="7" height="31" rx="1.2" fill="#a8b46f" />
      <rect x="37.2" y="30" width="6.4" height="20" rx="1.2" fill="#c98f6a" />
      <path d="M30.6 19v12.5l1.7-1.7 1.7 1.7V19z" fill="#7d3140" />
      <path d="M12 51h40" stroke="#efe6d0" stroke-width="2.4" stroke-linecap="round" />
    </svg>
  `,
  styles: `:host { display: inline-flex; } svg { display: block; }`,
})
export class LogoComponent {
  readonly size = input(36);
}
