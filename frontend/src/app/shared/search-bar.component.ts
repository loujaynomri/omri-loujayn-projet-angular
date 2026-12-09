import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'app-search-bar',
  imports: [ReactiveFormsModule],
  template: `
    <form class="search" role="search" (submit)="submit($event)">
      <label for="search-input" class="sr-only">Search books</label>
      <input id="search-input" class="field-input" type="search" [formControl]="control" [placeholder]="placeholder" autocomplete="off" />
      <button type="submit" class="btn btn-primary">Search</button>
    </form>
  `,
  styles: `
    :host { display: block; width: 100%; max-width: 560px; }
    .search { width: 100%; display: flex; gap: 8px; background: var(--paper); border: 1.5px solid var(--sand-dark); border-radius: 999px;
      padding: 6px 6px 6px 22px; box-shadow: var(--shadow); }
    .search:focus-within { border-color: var(--wine); box-shadow: 0 0 0 3px rgba(122, 31, 43, 0.15); }
    .field-input { flex: 1; min-width: 0; border: 0; background: transparent; font: inherit; color: var(--ink); outline: none; }
  `,
})
export class SearchBarComponent implements OnChanges {
  @Input() value = '';
  @Input() placeholder = 'Search by title, author or ISBN';
  @Output() searched = new EventEmitter<string>();

  readonly control = new FormControl('', { nonNullable: true });

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['value']) this.control.setValue(this.value, { emitEvent: false });
  }

  // (submit) + preventDefault: the browser must not reload the page, Angular handles the search
  submit(event: Event): void {
    event.preventDefault();
    this.searched.emit(this.control.value.trim());
  }
}
