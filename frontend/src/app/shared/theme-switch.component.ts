import { LogoComponent } from './logo.component';
import { Component, inject } from '@angular/core';
import { ThemeService } from '../core/theme.service';

// The light / dark slider: a pill with the stack of books (and glasses) as the knob.
// Slide it to the right for the night, to the left for the day.
@Component({
  selector: 'app-theme-switch',
  imports: [LogoComponent],
  template: `
    <button type="button" class="switch" role="switch" [class.dark]="theme.isDark()" [attr.aria-checked]="theme.isDark()"
            aria-label="Dark mode" (click)="theme.toggle()">
      <span class="track" aria-hidden="true">
        <span class="layer day"><i class="cloud c1"></i><i class="cloud c2"></i></span>
        <span class="layer night">
          <i class="star s1"></i><i class="star s2"></i><i class="star s3"></i><i class="star s4"></i><i class="star s5"></i><i class="star s6"></i>
        </span>
        <span class="label to-dark">
          <svg viewBox="0 0 24 24" width="22" height="22"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" fill="currentColor"/></svg>
          Dark
        </span>
        <span class="label to-light">
          <svg viewBox="0 0 24 24" width="22" height="22"><circle cx="12" cy="12" r="4.5" fill="currentColor"/><g stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/></g></svg>
          Light
        </span>
      </span>
      <span class="thumb" aria-hidden="true"><app-logo [size]="46" /></span>
    </button>
  `,
  styles: `
    .switch { position: relative; display: block; width: 264px; height: 84px; margin: 14px 8px 6px; padding: 0; border: 0; background: none; cursor: pointer; border-radius: 42px; }
    .switch:focus-visible { outline: 3px solid var(--olive); outline-offset: 6px; border-radius: 42px; }
    .track { position: absolute; inset: 0; border-radius: 42px; overflow: hidden; box-shadow: inset 0 2px 7px rgba(0, 0, 0, 0.22), 0 2px 8px rgba(0, 0, 0, 0.12); }
    .layer { position: absolute; inset: 0; transition: opacity 0.45s ease; }
    .day { background: linear-gradient(180deg, #f6ebcd, #e3cc9c); }
    .night { background: linear-gradient(180deg, #3a2b21, #1a130e); opacity: 0; }
    .dark .night { opacity: 1; }
    .cloud { position: absolute; background: rgba(255, 255, 255, 0.75); border-radius: 999px; }
    .c1 { width: 34px; height: 12px; right: 78px; top: 14px; }
    .c2 { width: 24px; height: 9px; right: 20px; top: 60px; }
    .star { position: absolute; width: 4px; height: 4px; border-radius: 50%; background: #fff; box-shadow: 0 0 6px #fff; }
    .s1 { left: 24px; top: 16px; } .s2 { left: 66px; top: 56px; width: 3px; height: 3px; } .s3 { left: 110px; top: 20px; }
    .s4 { left: 150px; top: 62px; width: 3px; height: 3px; } .s5 { left: 188px; top: 18px; width: 3px; height: 3px; } .s6 { left: 230px; top: 50px; }
    .label { position: absolute; top: 50%; transform: translateY(-50%); display: flex; align-items: center; gap: 8px; font-weight: 700; font-size: 1.05rem; transition: opacity 0.3s ease; }
    .to-dark { right: 28px; color: #5b4a3a; }
    .to-light { left: 28px; color: #e8e4da; opacity: 0; }
    .dark .to-dark { opacity: 0; }
    .dark .to-light { opacity: 1; }
    .thumb { position: absolute; top: -10px; left: -4px; width: 104px; height: 104px; border-radius: 50%; display: grid; place-items: center;
      background: #d4e6f4; border: 4px solid #fffaf0; box-shadow: 0 8px 18px rgba(0, 0, 0, 0.28);
      transition: transform 0.55s cubic-bezier(0.5, -0.25, 0.3, 1.25), background 0.4s ease, border-color 0.4s ease; }
    .dark .thumb { transform: translateX(168px); background: #5a2a31; border-color: #c9a86a; }
    .thumb img { transition: transform 0.55s ease; }
    .dark .thumb img { transform: rotate(-9deg) scale(1.05); }
    .switch:active .thumb { filter: brightness(0.96); }
  `,
})
export class ThemeSwitchComponent {
  readonly theme = inject(ThemeService);
}
