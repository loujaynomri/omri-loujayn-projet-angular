import { Component, inject } from '@angular/core';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-toasts',
  template: `
    <div class="toasts" aria-live="polite">
      @for (t of toastService.toasts(); track t.id) {
        <div class="toast" [class.error]="t.type === 'error'" [class.success]="t.type === 'success'" role="status">
          <span>{{ t.message }}</span>
          <button type="button" aria-label="Dismiss" (click)="toastService.dismiss(t.id)">×</button>
        </div>
      }
    </div>
  `,
  styles: `
    .toasts { position: fixed; right: 18px; bottom: 18px; display: grid; gap: 12px; z-index: 200; max-width: min(380px, calc(100vw - 36px)); }
    /* a paper slip with a perforated edge, typed on a typewriter */
    .toast { position: relative; display: flex; align-items: center; justify-content: space-between; gap: 14px; background: #f8f8ee; color: #2c2a22;
      padding: 13px 14px 13px 26px; border-radius: 3px; box-shadow: var(--shadow-lift); font-size: 0.92rem; transform: rotate(-0.6deg); }
    .toast::before { content: ''; position: absolute; left: 9px; top: 8px; bottom: 8px; border-left: 2px dotted #b08a3a; }
    .toast.error { background: #f8e1dc; }
    .toast.error::before { border-color: #a3261f; }
    .toast.success::before { border-color: #5b6b36; }
    button { background: none; border: 0; color: inherit; font-size: 1.3rem; line-height: 1; padding: 0 2px; opacity: 0.6; }
    button:hover { opacity: 1; }
  `,
})
export class ToastsComponent {
  readonly toastService = inject(ToastService);
}
