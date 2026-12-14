import { Component, computed, input, output, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Challenge } from '../core/models';
import { challengeMessage, daysLeftText } from './challenge-text';

// The big card of the challenge page: the year, the sentence about the pace, "5 of 71 books read | 349 days left" and the bar.
// When the goal is reached a little burst of confetti falls once.
@Component({
  selector: 'app-challenge-goal',
  imports: [ReactiveFormsModule],
  template: `
    <section class="card goal" [attr.aria-label]="c().year + ' reading challenge'">
      @if (c().completed) {
        <div class="confetti" aria-hidden="true">
          @for (p of pieces; track $index) { <i [style.left.%]="p.x" [style.background]="p.c" [style.animation-delay.s]="p.d" [style.--spin]="p.r + 'deg'"></i> }
        </div>
      }

      <div class="badge" aria-hidden="true">
        <span class="yr">{{ c().year }}</span>
        <svg viewBox="0 0 64 36"><path d="M32 8C26 4 16 4 6 7v21c10-3 20-3 26 1 6-4 16-4 26-1V7c-10-3-20-3-26 1z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" /><path d="M32 8v21" stroke="currentColor" stroke-width="2.4" /></svg>
      </div>

      <div class="main">
        <h2>{{ c().year }} reading challenge</h2>
        <p class="msg" [class.win]="c().completed">{{ message() }}</p>

        @if (c().goal !== null && !editing()) {
          <p class="count"><strong>{{ c().read }} of {{ c().goal }} books read</strong> <span aria-hidden="true">|</span> {{ daysLeft() }}</p>
          <div class="barrow">
            <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" [attr.aria-valuenow]="c().percent" [attr.aria-label]="'Progress: ' + c().percent + '%'"><i [style.width.%]="c().percent"></i></div>
            <span class="pct">{{ c().percent }}%</span>
          </div>
          @if (canEdit()) { <button type="button" class="link" (click)="startEdit()">Change your goal</button> }
        } @else if (canEdit()) {
          <form class="set" (submit)="save($event)" novalidate>
            <label for="goal" class="sr-only">Number of books</label>
            <input id="goal" class="input" type="number" min="1" max="1000" inputmode="numeric" [formControl]="goalCtrl" placeholder="40" />
            <span class="books">books in {{ c().year }}</span>
            <button type="submit" class="btn btn-primary btn-small" [disabled]="goalCtrl.invalid || busy()">{{ c().goal === null ? 'Start the challenge' : 'Save' }}</button>
            @if (c().goal !== null) {
              <button type="button" class="btn btn-ghost btn-small" (click)="editing.set(false)">Cancel</button>
              <button type="button" class="link danger" (click)="remove.emit()">Remove my goal</button>
            }
          </form>
          @if (goalCtrl.invalid && goalCtrl.dirty) { <p class="error-text">Choose a whole number between 1 and 1000.</p> }
        }
        @if (c().goal === null && !canEdit()) { <p class="count"><strong>{{ c().read }} {{ c().read === 1 ? 'book' : 'books' }} read</strong></p> }
      </div>
    </section>
  `,
  styles: `
    .goal { position: relative; overflow: hidden; display: flex; gap: 26px; align-items: center; padding: 26px 30px; }
    .badge { flex: none; width: 112px; height: 112px; border-radius: 14px; background: linear-gradient(160deg, #3f5f78, #2a4358); color: #efe6d0; display: grid; justify-items: center; align-content: center; gap: 6px; box-shadow: 0 10px 18px -10px rgba(20, 30, 40, 0.7); }
    .yr { font-family: var(--serif); font-size: 2.1rem; font-weight: 600; line-height: 1; }
    .badge svg { width: 58px; }
    .main { display: grid; gap: 8px; min-width: 0; flex: 1; }
    h2 { font-size: clamp(1.6rem, 3vw, 2.1rem); }
    .msg { color: var(--muted); }
    .msg.win { color: var(--olive); font-weight: 600; }
    .count { font-size: 0.98rem; }
    .count span { margin: 0 6px; color: var(--muted); }
    .barrow { display: flex; align-items: center; gap: 12px; }
    .bar { flex: 1; height: 20px; border-radius: 999px; border: 2px solid var(--ink); padding: 2px; background: var(--paper); }
    .bar i { display: block; height: 100%; min-width: 14px; border-radius: 999px; background: linear-gradient(90deg, #6f7c44, #4f5c2c); transition: width 0.8s cubic-bezier(0.2, 0.8, 0.2, 1); }
    .pct { font-size: 0.9rem; color: var(--muted); min-width: 3ch; }
    .link { justify-self: start; background: none; border: 0; padding: 0; color: var(--ink); font-weight: 600; text-decoration: underline; text-underline-offset: 3px; }
    .link.danger { color: var(--danger); font-weight: 500; }
    .set { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .set .input { width: 110px; }
    .books { color: var(--muted); }
    @media (max-width: 640px) { .goal { flex-direction: column; align-items: flex-start; padding: 22px 20px; } .badge { width: 88px; height: 88px; } .yr { font-size: 1.7rem; } .badge svg { width: 44px; } }

    /* a single burst of confetti when the goal is reached */
    .confetti { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
    .confetti i { position: absolute; top: -14px; width: 8px; height: 14px; opacity: 0; border-radius: 1px; animation: fall 3.6s ease-in forwards; }
    @keyframes fall { 0% { opacity: 1; transform: translateY(0) rotate(0); } 100% { opacity: 0; transform: translateY(260px) rotate(var(--spin)); } }
    @media (prefers-reduced-motion: reduce) { .confetti { display: none; } }
  `,
})
export class ChallengeGoalComponent {
  readonly c = input.required<Challenge>();
  readonly busy = input(false);
  readonly goalChange = output<number>();
  readonly remove = output<void>();

  readonly editing = signal(false);
  readonly goalCtrl = new FormControl<number | null>(null, { validators: [Validators.required, Validators.min(1), Validators.max(1000), Validators.pattern(/^\d+$/)] });

  readonly message = computed(() => challengeMessage(this.c()));
  readonly daysLeft = computed(() => daysLeftText(this.c()));
  // a goal can only be set for this year or the next one
  readonly canEdit = computed(() => this.c().year >= new Date().getFullYear());

  // fixed positions, so the burst always looks the same
  readonly pieces = Array.from({ length: 34 }, (_, i) => ({
    x: (i * 29) % 100,
    d: ((i * 7) % 10) / 10,
    r: 200 + ((i * 53) % 360),
    c: ['#4a6b86', '#6f7c44', '#c98f6a', '#7d3140', '#d9b25f', '#9db3d8'][i % 6],
  }));

  startEdit(): void { this.goalCtrl.setValue(this.c().goal); this.editing.set(true); }

  save(e: Event): void {
    e.preventDefault();
    this.goalCtrl.markAsDirty();
    const v = Number(this.goalCtrl.value);
    if (this.goalCtrl.invalid || !Number.isInteger(v)) return;
    this.goalChange.emit(v);
    this.editing.set(false);
  }
}
