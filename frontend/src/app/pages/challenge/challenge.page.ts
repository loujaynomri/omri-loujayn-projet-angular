import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { catchError, of, switchMap, tap } from 'rxjs';
import { ChallengeService } from '../../core/challenge.service';
import { ConfirmService } from '../../core/confirm.service';
import { LibraryService } from '../../core/library.service';
import { Challenge } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { ChallengeAchievementsComponent } from '../../shared/challenge-achievements.component';
import { ChallengeGoalComponent } from '../../shared/challenge-goal.component';
import { ChallengePackComponent } from '../../shared/challenge-pack.component';
import { NextReadPickerComponent } from '../../shared/next-read-picker.component';

type State = { status: 'loading' } | { status: 'error' } | { status: 'ok'; data: Challenge };

// The reading challenge: a yearly goal, the books of the year in a starter pack, 15 achievements and two games to choose the next book.
@Component({
  selector: 'app-challenge-page',
  imports: [ChallengeGoalComponent, ChallengePackComponent, ChallengeAchievementsComponent, NextReadPickerComponent],
  template: `
    <section class="container page">
      <header class="head">
        <h1>Reading challenge</h1>
        @if (years().length > 1) {
          <label class="year">Year
            <select class="input" (change)="pickYear($any($event.target).value)" [value]="year()">
              @for (y of years(); track y) { <option [value]="y" [selected]="y === year()">{{ y }}</option> }
            </select>
          </label>
        }
      </header>

      @switch (state().status) {
        @case ('loading') { <div class="card skeleton" aria-busy="true"></div> }
        @case ('error') {
          <div class="card state"><p>We could not load your challenge.</p><button type="button" class="btn btn-primary" (click)="load(year())">Try again</button></div>
        }
        @default {
          @if (data(); as c) {
            <app-challenge-goal [c]="c" [busy]="busy()" (goalChange)="setGoal($event)" (remove)="removeGoal()" />

            <div class="two">
              <app-challenge-pack [year]="c.year" [books]="c.books" />
              <div class="right">
                <app-challenge-achievements [list]="c.achievements" />
                <section aria-labelledby="months-title" class="months">
                  <h2 id="months-title">Books per month</h2>
                  <ul>
                    @for (m of c.months; track m.month) {
                      <li [title]="m.name + ': ' + m.count"><span class="col"><i [style.height.%]="barHeight(m.count, c)"></i></span><span class="n">{{ m.count }}</span><span class="m">{{ m.name.slice(0, 3) }}</span></li>
                    }
                  </ul>
                </section>
              </div>
            </div>

            <app-next-read-picker [entries]="library.tbr()" />
          }
        }
      }
    </section>
  `,
  styles: `
    .page { padding-top: 30px; padding-bottom: 30px; display: grid; gap: 42px; }
    .head { display: flex; justify-content: space-between; align-items: end; gap: 14px; flex-wrap: wrap; margin-bottom: -14px; }
    h1 { font-size: clamp(2.2rem, 4vw, 3rem); }
    .year { display: inline-flex; align-items: center; gap: 10px; font-weight: 600; font-size: 0.9rem; }
    .year .input { width: auto; }
    .skeleton { height: 190px; background: linear-gradient(90deg, var(--sand) 25%, var(--shimmer) 50%, var(--sand) 75%); background-size: 200% 100%; animation: shimmer 1.4s infinite; }
    @keyframes shimmer { to { background-position: -200% 0; } }
    .state { padding: 40px 24px; text-align: center; display: grid; gap: 12px; justify-items: center; }
    .two { display: grid; grid-template-columns: minmax(300px, 440px) minmax(0, 1fr); gap: 34px; align-items: start; }
    .right { display: grid; gap: 34px; }
    .months h2 { font-size: 1.5rem; margin-bottom: 14px; }
    .months ul { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(12, 1fr); gap: 6px; align-items: end; }
    .months li { display: grid; justify-items: center; gap: 2px; font-size: 0.74rem; color: var(--muted); }
    .col { display: flex; align-items: flex-end; width: 100%; height: 84px; border-radius: 6px; background: var(--pill); overflow: hidden; }
    .col i { display: block; width: 100%; min-height: 3px; border-radius: 6px 6px 0 0; background: linear-gradient(#6f93ad, #36566f); transition: height 0.6s; }
    .n { font-weight: 700; color: var(--ink); }
    @media (max-width: 960px) { .two { grid-template-columns: 1fr; } }
  `,
})
export class ChallengePage {
  private readonly api = inject(ChallengeService);
  private readonly confirm = inject(ConfirmService);
  private readonly toasts = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  readonly library = inject(LibraryService);

  readonly year = signal(new Date().getFullYear());
  readonly state = signal<State>({ status: 'loading' });
  readonly busy = signal(false);
  readonly data = computed(() => { const s = this.state(); return s.status === 'ok' ? s.data : null; });
  readonly years = computed(() => this.data()?.years ?? []);

  constructor() {
    this.library.ensureLoaded();
    // load the challenge of the selected year (a new choice cancels the previous request)
    toObservable(this.year).pipe(
      tap(() => this.state.set({ status: 'loading' })),
      switchMap((y) => this.api.get(y).pipe(catchError(() => of(null)))),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe((c) => this.state.set(c ? { status: 'ok', data: c } : { status: 'error' }));
  }

  load(y: number): void {
    this.state.set({ status: 'loading' });
    this.api.get(y).subscribe({ next: (c) => this.state.set({ status: 'ok', data: c }), error: () => this.state.set({ status: 'error' }) });
  }

  pickYear(value: string): void { this.year.set(Number(value)); }

  setGoal(goal: number): void {
    this.busy.set(true);
    this.api.setGoal(this.year(), goal).subscribe({
      next: (c) => { this.state.set({ status: 'ok', data: c }); this.busy.set(false); this.toasts.show(`Goal saved: ${goal} ${goal === 1 ? 'book' : 'books'} in ${c.year}.`, 'success'); },
      error: () => { this.busy.set(false); this.toasts.show('Could not save your goal. Try again.', 'error'); },
    });
  }

  async removeGoal(): Promise<void> {
    const ok = await this.confirm.ask({ title: 'Remove your goal?', message: 'Your books stay in your library. Only the goal of this year is removed.', confirmLabel: 'Remove', cancelLabel: 'Keep it' });
    if (!ok) return;
    this.api.removeGoal(this.year()).subscribe({
      next: () => { this.load(this.year()); this.toasts.show('Goal removed.', 'success'); },
      error: () => this.toasts.show('Could not remove your goal.', 'error'),
    });
  }

  barHeight(count: number, c: Challenge): number {
    const max = Math.max(...c.months.map((m) => m.count), 1);
    return Math.round((count / max) * 100);
  }
}
