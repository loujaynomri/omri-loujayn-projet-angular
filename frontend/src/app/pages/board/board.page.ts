import { Component, computed, input } from '@angular/core';
import { BoardComponent } from '../../shared/board.component';

// /boards/:id  ->  the public, read-only view of someone's board (private boards answer "does not exist")
@Component({
  selector: 'app-board-page',
  imports: [BoardComponent],
  template: `<div class="container page"><app-board [boardId]="boardId()" [editable]="false" /></div>`,
  styles: `.page { padding-top: 28px; padding-bottom: 60px; }`,
})
export class BoardPage {
  readonly id = input.required<string>(); // route parameter
  readonly boardId = computed(() => Number(this.id()));
}
