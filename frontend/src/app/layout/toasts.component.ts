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
    .toasts { position: fixed; right: 18px; bottom: 18px; display: grid; gap: 10px; z-index: 200; max-width: min(380px, calc(100vw - 36px)); }
    .toast { display: flex; align-items: center; justify-content: space-between; gap: 14px; background: var(--night); color: #f6efe0;
      padding: 12px 16px; border-radius: 12px; box-shadow: var(--shadow-lift); font-size: 0.92rem; border-left: 4px solid var(--gold); }
    .toast.error { border-left-color: #e0584f; }
    .toast.success { border-left-color: #7fb069; }
    button { background: none; border: 0; color: inherit; font-size: 1.3rem; line-height: 1; padding: 0 2px; opacity: 0.7; }
    button:hover { opacity: 1; }
  `,
})
export class ToastsComponent {
  readonly toastService = inject(ToastService);
}
