import { Component, computed, input } from '@angular/core';
import { Achievement } from '../core/models';

// The 15 achievements of a year, drawn as bookmark ribbons: colourful when earned, pale when not yet.
@Component({
  selector: 'app-challenge-achievements',
  template: `
    <section aria-labelledby="ach-title">
      <h2 id="ach-title">{{ earned() }} of {{ list().length }} achievements collected</h2>
      <ul class="row">
        @for (a of list(); track a.key; let i = $index) {
          <li [class.on]="a.earned" [title]="a.description">
            <span class="ribbon" [class]="'ribbon c' + (i % 6)" aria-hidden="true"><i></i></span>
            <span class="name">{{ a.label }}</span>
            <span class="sr-only">{{ a.earned ? 'Earned' : 'Not earned yet' }}. {{ a.description }}</span>
          </li>
        }
      </ul>
    </section>
  `,
  styles: `
    h2 { font-size: 1.5rem; margin-bottom: 18px; }
    .row { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(98px, 1fr)); gap: 22px 10px; }
    li { display: grid; justify-items: center; gap: 8px; text-align: center; }
    .ribbon { position: relative; width: 48px; height: 92px; background: var(--shimmer); clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 86%, 0 100%); opacity: 0.8; transition: transform 0.2s; }
    .ribbon i { position: absolute; top: 9px; left: 50%; width: 9px; height: 9px; margin-left: -4.5px; border-radius: 50%; background: var(--parchment); box-shadow: inset 0 1px 1px rgba(0, 0, 0, 0.25); }
    .on .ribbon { opacity: 1; box-shadow: none; }
    .on:hover .ribbon { transform: translateY(-4px) rotate(-2deg); }
    .on .c0 { background: linear-gradient(170deg, #6f93ad, #36566f); }
    .on .c1 { background: linear-gradient(170deg, #9aa85e, #5e6b35); }
    .on .c2 { background: linear-gradient(170deg, #b08566, #6a4a37); }
    .on .c3 { background: linear-gradient(170deg, #b86576, #7d3140); }
    .on .c4 { background: linear-gradient(170deg, #d9b25f, #a07e2e); }
    .on .c5 { background: linear-gradient(170deg, #8fb4c4, #4a7388); }
    .name { font-size: 0.84rem; font-weight: 600; line-height: 1.2; color: var(--muted); }
    .on .name { color: var(--ink); }
  `,
})
export class ChallengeAchievementsComponent {
  readonly list = input.required<Achievement[]>();
  readonly earned = computed(() => this.list().filter((a) => a.earned).length);
}
