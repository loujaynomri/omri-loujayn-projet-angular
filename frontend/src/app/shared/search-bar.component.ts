import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

// The search box is a library index card: a ruled line, typed on a typewriter.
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
    .search { width: 100%; display: flex; gap: 10px; align-items: center; background: var(--paper); border: 1.5px solid color-mix(in srgb, var(--ink) 70%, transparent); border-radius: 4px;
      padding: 6px 6px 6px 18px; box-shadow: 3px 3px 0 color-mix(in srgb, var(--ink) 22%, transparent); }
    .search:focus-within { border-color: var(--accent); box-shadow: 3px 3px 0 color-mix(in srgb, var(--accent) 35%, transparent); }
    .field-input { flex: 1; min-width: 0; border: 0; background: transparent; font-family: var(--type); font-size: 0.95rem; color: var(--ink); outline: none; padding: 8px 0; }
    .field-input::placeholder { color: var(--muted); opacity: 0.85; }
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
