import { Pipe, PipeTransform } from '@angular/core';
import { formatReadDate } from './partial-date';

// 4.34 -> "Loved it". Used next to the star rating.
@Pipe({ name: 'ratingLabel' })
export class RatingLabelPipe implements PipeTransform {
  transform(rating: number | null | undefined): string {
    if (rating === null || rating === undefined) return 'Not rated yet';
    if (rating >= 4.5) return 'Outstanding';
    if (rating >= 4) return 'Loved it';
    if (rating >= 3.5) return 'Liked it';
    return 'Mixed feelings';
  }
}

// 4942365 -> "4.9M"
@Pipe({ name: 'compactNumber' })
export class CompactNumberPipe implements PipeTransform {
  private readonly format = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
  transform(value: number | null | undefined): string {
    return value === null || value === undefined ? '' : this.format.format(value);
  }
}

// 'tbr' -> "Want to read", 'reading' -> "Currently reading", 'read' -> "Read"
@Pipe({ name: 'readingStatus' })
export class ReadingStatusPipe implements PipeTransform {
  transform(status: string | null | undefined): string {
    switch (status) {
      case 'tbr': return 'Want to read';
      case 'reading': return 'Currently reading';
      case 'read': return 'Read';
      default: return '';
    }
  }
}

// '2026-03' -> "March 2026", '2026-03-15' -> "15 March 2026" (a reader may only remember the month)
@Pipe({ name: 'readDate' })
export class ReadDatePipe implements PipeTransform {
  transform(value: string | null | undefined): string { return formatReadDate(value); }
}
