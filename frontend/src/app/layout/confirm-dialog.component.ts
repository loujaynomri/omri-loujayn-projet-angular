import { Component, ElementRef, HostListener, ViewChild, inject } from '@angular/core';
import { ConfirmService } from '../core/confirm.service';

// The confirmation pop-up. Added once in app.html; opened through ConfirmService.ask().
@Component({
  selector: 'app-confirm-dialog',
  template: `
    @if (confirm.state(); as s) {
      <div class="backdrop" (click)="confirm.answer(false)">
        <div class="dialog card taped" role="alertdialog" aria-modal="true" aria-labelledby="cd-title" aria-describedby="cd-msg"
             (click)="$event.stopPropagation()" (keydown.tab)="trapTab($event)">
          <h2 id="cd-title">{{ s.title }}</h2>
          <p id="cd-msg">{{ s.message }}</p>
          <div class="actions">
            <button #cancelBtn type="button" class="btn btn-ghost" (click)="confirm.answer(false)">{{ s.cancelLabel }}</button>
            <button #okBtn type="button" class="btn" [class.btn-primary]="!s.danger" [class.btn-danger]="s.danger" (click)="confirm.answer(true)">{{ s.confirmLabel }}</button>
          </div>
        </div>
      </div>
    }
  `,
  styles: `
    .backdrop { position: fixed; inset: 0; z-index: 300; background: rgba(30, 8, 12, 0.62); backdrop-filter: blur(2px);
      display: grid; place-items: center; padding: 20px; animation: fade 0.15s ease-out; }
    .dialog { width: min(440px, 100%); padding: 30px 28px 24px; display: grid; gap: 10px; box-shadow: var(--shadow-lift); animation: pop 0.18s ease-out; }
    h2 { font-size: 1.7rem; }
    p { margin: 0; color: var(--muted); }
    .actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 14px; }
    .btn-danger { background: var(--danger); color: #fff; box-shadow: 0 4px 14px rgba(163, 38, 31, 0.25); }
    .btn-danger:hover { background: #82201a; }
    @keyframes fade { from { opacity: 0; } }
    @keyframes pop { from { opacity: 0; transform: translateY(8px) scale(0.97); } }
    @media (prefers-reduced-motion: reduce) { .backdrop, .dialog { animation: none; } }
  `,
})
export class ConfirmDialogComponent {
  readonly confirm = inject(ConfirmService);
  private cancel?: ElementRef<HTMLButtonElement>;
  private ok?: ElementRef<HTMLButtonElement>;

  // focus the safe button (Cancel) as soon as the dialog appears
  @ViewChild('cancelBtn') set cancelBtn(el: ElementRef<HTMLButtonElement> | undefined) { this.cancel = el; el?.nativeElement.focus(); }
  @ViewChild('okBtn') set okBtn(el: ElementRef<HTMLButtonElement> | undefined) { this.ok = el; }

  @HostListener('document:keydown.escape')
  onEscape(): void { if (this.confirm.state()) this.confirm.answer(false); }

  // keep Tab inside the dialog (accessibility): it only has two buttons
  trapTab(e: Event): void {
    const ev = e as KeyboardEvent;
    const first = this.cancel?.nativeElement, last = this.ok?.nativeElement;
    if (!first || !last) return;
    if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
    else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
  }
}
