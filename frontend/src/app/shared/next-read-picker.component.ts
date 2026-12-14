import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LibraryService } from '../core/library.service';
import { LibraryEntry } from '../core/models';
import { ToastService } from '../core/toast.service';
import { CoverComponent } from './cover.component';

type Mode = 'wheel' | 'vending';

// "Can't decide?" Two little games that choose the next book from the Want to read shelf: a spinning wheel and a vending machine.
@Component({
  selector: 'app-next-read-picker',
  imports: [RouterLink, CoverComponent],
  template: `
    <section aria-labelledby="pick-title">
      <div class="head">
        <div>
          <h2 id="pick-title">Pick your next read</h2>
          <p class="muted">Can't decide? Let the Want to read shelf choose for you.</p>
        </div>
        <div class="tabs" role="tablist" aria-label="How to choose">
          <button type="button" role="tab" [attr.aria-selected]="mode() === 'wheel'" [class.on]="mode() === 'wheel'" (click)="mode.set('wheel')">Spin the wheel</button>
          <button type="button" role="tab" [attr.aria-selected]="mode() === 'vending'" [class.on]="mode() === 'vending'" (click)="mode.set('vending')">Vending machine</button>
        </div>
      </div>

      @if (pool().length < 2) {
        <div class="card empty">
          <p>Add at least two books to your <strong>Want to read</strong> shelf and the game starts.</p>
          <a routerLink="/" class="btn btn-primary btn-small">Find books</a>
        </div>
      } @else {
        <div class="stage">
          @if (mode() === 'wheel') {
            <div class="wheelbox">
              <div class="pointer" aria-hidden="true"></div>
              <div class="wheel" [style.background]="wheelBg()" [style.transform]="'rotate(' + rotation() + 'deg)'" [class.spinning]="spinning()">
                @for (e of wheelBooks(); track e.id; let i = $index) {
                  <span class="slot" [style.transform]="'rotate(' + (i * seg() + seg() / 2) + 'deg) translateY(-' + radius() + 'px)'"><app-cover [url]="e.book.coverUrl" [title]="e.book.title" /></span>
                }
              </div>
              <button type="button" class="hub" [disabled]="spinning()" (click)="spin()" aria-label="Spin the wheel">{{ spinning() ? '…' : 'Spin' }}</button>
            </div>
          } @else {
            <div class="machine">
              <div class="glass">
                @for (e of vendBooks(); track e.id; let i = $index) {
                  <div class="cell">
                    <span class="item" [class.drop]="dropped() === i" [style.--fall]="(2 - Math.floor(i / 3)) * 112 + 150 + 'px'"><app-cover [url]="e.book.coverUrl" [title]="e.book.title" /></span>
                    <span class="num" aria-hidden="true">{{ i + 1 }}</span>
                  </div>
                }
              </div>
              <div class="panel">
                <div class="screen" aria-live="polite">{{ dropped() === null ? 'Choose' : '#' + (dropped()! + 1) }}</div>
                <div class="keys" role="group" aria-label="Choose a number">
                  @for (e of vendBooks(); track e.id; let i = $index) {
                    <button type="button" [disabled]="busy()" (click)="vend(i)" [attr.aria-label]="'Number ' + (i + 1)">{{ i + 1 }}</button>
                  }
                </div>
                <div class="tray" aria-hidden="true">@if (landed()) { <span class="landed"><app-cover [url]="landed()!.book.coverUrl" [title]="landed()!.book.title" /></span> }</div>
              </div>
            </div>
          }

          <div class="side">
            @if (picked(); as p) {
              <div class="result card" aria-live="polite">
                <div class="rc"><app-cover [url]="p.book.coverUrl" [title]="p.book.title" /></div>
                <div>
                  <p class="label">Your next read</p>
                  <h3>{{ p.book.title }}</h3>
                  <p class="muted">{{ p.book.author.name }}</p>
                  <div class="acts">
                    <button type="button" class="btn btn-primary btn-small" (click)="start(p)" [disabled]="starting()">Start reading</button>
                    <a [routerLink]="['/books', p.book.id]" class="btn btn-ghost btn-small">Open the book</a>
                  </div>
                </div>
              </div>
            } @else {
              <p class="hint-box">{{ mode() === 'wheel' ? 'Press Spin and see where the wheel stops.' : 'Press a number. The book drops into the tray.' }}</p>
            }
            <button type="button" class="link" [disabled]="busy()" (click)="shuffle()">{{ mode() === 'wheel' ? 'Put different books on the wheel' : 'Restock the machine' }}</button>
          </div>
        </div>
      }
    </section>
  `,
  styles: `
    .head { display: flex; justify-content: space-between; align-items: end; gap: 14px; flex-wrap: wrap; margin-bottom: 18px; }
    h2 { font-size: 1.5rem; }
    .tabs { display: inline-flex; padding: 4px; border-radius: 999px; background: var(--pill); }
    .tabs button { border: 0; background: none; padding: 7px 16px; border-radius: 999px; font-weight: 600; font-size: 0.88rem; color: var(--muted); }
    .tabs button.on { background: var(--btn); color: #fbf5e8; }
    .empty { padding: 22px; display: flex; gap: 16px; align-items: center; flex-wrap: wrap; }
    .stage { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 34px; align-items: center; }
    .side { display: grid; gap: 14px; justify-items: start; }
    .hint-box { color: var(--muted); font-size: 0.95rem; }
    .link { background: none; border: 0; padding: 0; color: var(--accent); font-weight: 600; text-decoration: underline; text-underline-offset: 3px; }
    .link:disabled { opacity: 0.5; }
    .result { display: flex; gap: 16px; padding: 16px; align-items: center; animation: pop 0.4s ease; }
    .result .rc { width: 72px; flex: none; }
    .label { font-size: 0.8rem; font-weight: 700; color: var(--burgundy); }
    .result h3 { font-size: 1.35rem; margin: 2px 0; }
    .acts { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 10px; }
    @keyframes pop { from { opacity: 0; transform: translateY(8px) scale(0.97); } }

    /* ---- the wheel ---- */
    .wheelbox { position: relative; width: 330px; height: 330px; }
    .wheel { position: absolute; inset: 0; border-radius: 50%; border: 8px solid #fbf5e8; box-shadow: 0 0 0 2px rgba(60, 50, 30, 0.25), 0 18px 30px -14px rgba(30, 25, 10, 0.55); }
    .wheel.spinning { transition: transform 4.2s cubic-bezier(0.12, 0.7, 0.12, 1); }
    .slot { position: absolute; left: 50%; top: 50%; width: 54px; margin: -40px 0 0 -27px; }
    .pointer { position: absolute; z-index: 3; left: 50%; top: -14px; width: 30px; height: 38px; margin-left: -15px; background: var(--burgundy); clip-path: polygon(0 0, 100% 0, 50% 100%); filter: drop-shadow(0 2px 2px rgba(0, 0, 0, 0.4)); }
    .hub { position: absolute; z-index: 2; left: 50%; top: 50%; width: 76px; height: 76px; margin: -38px 0 0 -38px; border-radius: 50%; border: 5px solid #fbf5e8; background: var(--btn); color: #fbf5e8; font-weight: 700; box-shadow: 0 6px 12px rgba(0, 0, 0, 0.35); }
    .hub:hover:not(:disabled) { background: var(--btn-hover); }

    /* ---- the vending machine ---- */
    .machine { display: grid; grid-template-columns: 1fr 120px; gap: 10px; width: 400px; max-width: 100%; padding: 14px; border-radius: 18px; background: linear-gradient(160deg, #4d6f8a, #2f4a62); box-shadow: 0 22px 32px -18px rgba(15, 25, 35, 0.8); }
    .glass { display: grid; grid-template-columns: repeat(3, 1fr); grid-auto-rows: 112px; align-content: start; min-height: 352px; gap: 0; padding: 8px; border-radius: 12px; background: #f1f1e6; overflow: hidden; position: relative; }
    .cell { position: relative; display: grid; justify-items: center; align-content: end; border-bottom: 5px solid #cfd2bf; padding-bottom: 4px; }
    .item { width: 46px; display: block; position: relative; z-index: 2; }
    .item.drop { animation: vend 1.5s cubic-bezier(0.5, 0, 0.9, 0.6) forwards; }
    @keyframes vend { 0% { transform: translateY(0); } 12% { transform: translateY(-5px) rotate(-3deg); } 100% { transform: translateY(var(--fall)) rotate(5deg); opacity: 0; } }
    .num { position: absolute; bottom: -2px; font-size: 0.7rem; font-weight: 700; color: #3b4e5e; background: #f1f1e6; padding: 0 6px; border-radius: 4px; z-index: 3; }
    .panel { display: grid; align-content: start; gap: 10px; }
    .screen { height: 40px; border-radius: 8px; background: #1d2a24; color: #a8d49a; display: grid; place-items: center; font-weight: 700; letter-spacing: 0.04em; font-size: 0.9rem; }
    .keys { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; padding: 8px; border-radius: 10px; background: #243b4e; }
    .keys button { aspect-ratio: 1; border: 0; border-radius: 6px; background: #f1f1e6; font-weight: 700; color: #243b4e; }
    .keys button:hover:not(:disabled) { background: #fff; transform: translateY(-1px); }
    .keys button:active:not(:disabled) { transform: translateY(1px); }
    .keys button:disabled { opacity: 0.5; cursor: wait; }
    .tray { margin-top: 8px; height: 118px; border-radius: 10px; background: #172531; display: grid; place-items: end center; padding-bottom: 8px; overflow: hidden; box-shadow: inset 0 4px 8px rgba(0, 0, 0, 0.6); }
    .landed { width: 54px; animation: land 0.6s cubic-bezier(0.3, 1.5, 0.5, 1) both; animation-delay: 1.15s; }
    @keyframes land { from { transform: translateY(-80px); opacity: 0; } to { transform: none; opacity: 1; } }
    @media (max-width: 760px) { .stage { grid-template-columns: 1fr; justify-items: center; } .side { justify-items: center; text-align: center; } .result { text-align: left; } .wheelbox { width: 290px; height: 290px; } }
  `,
})
export class NextReadPickerComponent {
  readonly entries = input.required<LibraryEntry[]>(); // the Want to read shelf
  private readonly library = inject(LibraryService);
  private readonly toasts = inject(ToastService);
  protected readonly Math = Math;

  readonly mode = signal<Mode>('wheel');
  // a random order of the shelf, changed by the "different books" link
  private readonly seed = signal(0);
  readonly pool = computed(() => this.entries());
  private readonly shuffled = computed(() => {
    this.seed();
    const list = [...this.pool()];
    for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    return list;
  });
  readonly wheelBooks = computed(() => this.shuffled().slice(0, 8));
  readonly vendBooks = computed(() => this.shuffled().slice(0, 9));

  readonly picked = signal<LibraryEntry | null>(null);
  readonly starting = signal(false);

  // ---- wheel ----
  readonly rotation = signal(0);
  readonly spinning = signal(false);
  readonly seg = computed(() => 360 / Math.max(this.wheelBooks().length, 1));
  readonly radius = computed(() => (this.wheelBooks().length > 5 ? 108 : 88));
  readonly wheelBg = computed(() => {
    const n = this.wheelBooks().length; const s = 360 / n;
    const colors = ['#c9d6a8', '#b9ccdb', '#e0cfae'];
    // two colours take turns; with an odd number of slices the last one gets a third colour so it never touches the first
    return `conic-gradient(${Array.from({ length: n }, (_, i) => `${colors[n % 2 && i === n - 1 ? 2 : i % 2]} ${i * s}deg ${(i + 1) * s}deg`).join(', ')})`;
  });

  spin(): void {
    if (this.spinning()) return;
    const n = this.wheelBooks().length;
    const idx = Math.floor(Math.random() * n);
    const within = 0.2 + Math.random() * 0.6;
    const turns = Math.ceil(this.rotation() / 360) + 5;
    this.picked.set(null);
    this.spinning.set(true);
    this.rotation.set(turns * 360 + (360 - (idx + within) * this.seg()));
    const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(() => { this.picked.set(this.wheelBooks()[idx]); this.spinning.set(false); }, reduced ? 0 : 4300);
  }

  // ---- vending machine ----
  readonly dropped = signal<number | null>(null);
  readonly landed = signal<LibraryEntry | null>(null);
  readonly busy = computed(() => this.spinning() || this.vending());
  private readonly vending = signal(false);

  vend(i: number): void {
    if (this.busy()) return;
    this.picked.set(null);
    this.landed.set(null);
    this.dropped.set(null);
    setTimeout(() => this.dropped.set(i));
    this.vending.set(true);
    this.landed.set(this.vendBooks()[i]);
    setTimeout(() => { this.picked.set(this.vendBooks()[i]); this.vending.set(false); }, 1800);
  }

  shuffle(): void {
    this.seed.update((v) => v + 1);
    this.picked.set(null); this.dropped.set(null); this.landed.set(null);
  }

  // moves the chosen book from Want to read to Currently reading
  start(entry: LibraryEntry): void {
    this.starting.set(true);
    this.library.update(entry.id, { status: 'reading' }).subscribe({
      next: () => { this.starting.set(false); this.picked.set(null); this.toasts.show(`"${entry.book.title}" is now in Currently reading.`, 'success'); },
      error: () => { this.starting.set(false); this.toasts.show('Could not start this book. Try again.', 'error'); },
    });
  }
}
