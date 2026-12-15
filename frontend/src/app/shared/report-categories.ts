import { ReportTarget } from '../core/models';

// The reasons a reader can choose when reporting (the same list as the API).
export const REPORT_CATEGORIES: { value: string; label: string }[] = [
  { value: 'inappropriate_image', label: 'Inappropriate picture' },
  { value: 'hate_speech', label: 'Racist or hateful content' },
  { value: 'harassment', label: 'Harassment or bullying' },
  { value: 'violence', label: 'Violence or threats' },
  { value: 'sexual', label: 'Sexual content' },
  { value: 'spam', label: 'Spam or advertising' },
  { value: 'copyright', label: 'Copyright problem' },
  { value: 'other', label: 'Something else' },
];

export const TARGET_LABELS: Record<ReportTarget, string> = {
  board: 'Board',
  board_comment: 'Board comment',
  book_comment: 'Book comment',
  collection: 'Collection',
  image: 'Picture',
};
