import { Component, DestroyRef, EventEmitter, Input, OnChanges, Output, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { debounceTime } from 'rxjs';
import { BookFilters, Genre, SortKey } from '../../core/models';
import { rangeOrder } from '../validators';

// The filters next to the book grid. It receives the current filters (@Input) and announces every change (@Output).
@Component({
  selector: 'app-filter-panel',
  imports: [ReactiveFormsModule],
  templateUrl: './filter-panel.component.html',
  styleUrl: './filter-panel.component.scss',
})
export class FilterPanelComponent implements OnChanges {
  @Input() genres: Genre[] = [];
  @Input() filters: BookFilters = {};
  @Output() filtersChange = new EventEmitter<BookFilters>();

  readonly form = new FormGroup(
    {
      genre: new FormControl('', { nonNullable: true }),
      year: new FormControl<number | null>(null),
      yearFrom: new FormControl<number | null>(null),
      yearTo: new FormControl<number | null>(null),
      minRating: new FormControl(0, { nonNullable: true }),
      sort: new FormControl<SortKey>('popular', { nonNullable: true }),
    },
    { validators: rangeOrder('yearFrom', 'yearTo') },
  );

  readonly sorts: { value: SortKey; label: string }[] = [
    { value: 'popular', label: 'Most popular' },
    { value: 'rating', label: 'Highest rated' },
    { value: 'year', label: 'Newest first' },
    { value: 'title', label: 'Title A to Z' },
  ];
  readonly ratings = [0, 3, 3.5, 4, 4.5];

  constructor() {
    // "exact year" and "from / to" exclude each other: typing in one empties the other
    const destroyRef = inject(DestroyRef);
    this.form.controls.year.valueChanges.pipe(takeUntilDestroyed(destroyRef)).subscribe((v) => {
      if (v != null) this.form.patchValue({ yearFrom: null, yearTo: null }, { emitEvent: false });
    });
    const clearYear = (v: number | null) => { if (v != null && this.form.controls.year.value != null) this.form.controls.year.setValue(null, { emitEvent: false }); };
    this.form.controls.yearFrom.valueChanges.pipe(takeUntilDestroyed(destroyRef)).subscribe(clearYear);
    this.form.controls.yearTo.valueChanges.pipe(takeUntilDestroyed(destroyRef)).subscribe(clearYear);

    this.form.valueChanges.pipe(debounceTime(350), takeUntilDestroyed(inject(DestroyRef))).subscribe(() => {
      if (this.form.invalid) return; // do not search with a nonsense year range
      const v = this.form.getRawValue();
      this.filtersChange.emit({
        genre: v.genre || undefined,
        year: v.year ?? undefined,
        yearFrom: v.year == null ? v.yearFrom ?? undefined : undefined, // an exact year wins over the range
        yearTo: v.year == null ? v.yearTo ?? undefined : undefined,
        minRating: v.minRating || undefined,
        sort: v.sort,
      });
    });
  }

  // When the URL changes (a genre chip was clicked, back button...), the form follows.
  ngOnChanges(): void {
    this.form.patchValue(
      {
        genre: this.filters.genre ?? '',
        year: this.filters.year ?? null,
        yearFrom: this.filters.yearFrom ?? null,
        yearTo: this.filters.yearTo ?? null,
        minRating: this.filters.minRating ?? 0,
        sort: this.filters.sort ?? 'popular',
      },
      { emitEvent: false },
    );
  }

  reset(): void {
    this.form.reset({ genre: '', year: null, yearFrom: null, yearTo: null, minRating: 0, sort: 'popular' });
  }
}
