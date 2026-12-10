import { Injectable, signal } from '@angular/core';

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean; // red confirm button (for deletions)
}

interface ConfirmState extends Required<ConfirmOptions> { resolve: (ok: boolean) => void; }

// In-app replacement for the browser's confirm(). Usage:  if (await this.confirm.ask({ title, message })) { ... }
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  readonly state = signal<ConfirmState | null>(null);
  private opener: HTMLElement | null = null;

  ask(options: ConfirmOptions): Promise<boolean> {
    this.state()?.resolve(false); // a new question cancels the previous one
    this.opener = document.activeElement as HTMLElement | null;
    return new Promise<boolean>((resolve) => {
      this.state.set({ confirmLabel: 'Confirm', cancelLabel: 'Cancel', danger: false, ...options, resolve });
    });
  }

  answer(ok: boolean): void {
    const s = this.state();
    if (!s) return;
    this.state.set(null);
    s.resolve(ok);
    this.opener?.focus(); // give the keyboard focus back to the button that opened the dialog
  }
}
