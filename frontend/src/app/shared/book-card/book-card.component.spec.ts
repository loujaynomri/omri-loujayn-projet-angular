import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BookSummary } from '../../core/models';
import { BookCardComponent } from './book-card.component';

const book: BookSummary = {
  id: 1, title: 'The Hunger Games', author: { id: 1, name: 'Suzanne Collins' }, publicationYear: 2008, language: 'English',
  coverUrl: 'https://example.com/cover.jpg', isTrending: true, rating: 4.34, ratingsCount: 4942365, genres: ['Fantasy', 'Young Adult', 'Fiction'],
};

describe('BookCardComponent', () => {
  let fixture: ComponentFixture<BookCardComponent>;
  const el = () => fixture.nativeElement as HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [BookCardComponent], providers: [provideRouter([{ path: 'books/:id', children: [] }])] }).compileComponents();
    fixture = TestBed.createComponent(BookCardComponent);
    fixture.componentRef.setInput('book', book); // the @Input
    await fixture.whenStable();
  });

  it('shows the title, the author, the rating and two genres', () => {
    expect(el().querySelector('.title')?.textContent).toContain('The Hunger Games');
    expect(el().querySelector('.author')?.textContent).toContain('Suzanne Collins');
    expect(el().querySelector('.rating')?.textContent).toContain('4.3');
    expect(el().querySelector('.rating')?.textContent).toContain('4.9M');
    expect(el().querySelector('.genres')?.textContent).toContain('Fantasy · Young Adult');
    expect(el().querySelector('.genres')?.textContent).not.toContain('Fiction');
  });

  it('shows the trending badge', () => expect(el().querySelector('.badge')?.textContent).toContain('Trending'));

  it('emits bookOpen with the book when the cover is clicked (the @Output)', async () => {
    const emitted: BookSummary[] = [];
    fixture.componentInstance.bookOpen.subscribe((b) => emitted.push(b));
    (el().querySelector('.cover-link') as HTMLElement).click();
    await fixture.whenStable();
    expect(emitted).toEqual([book]);
  });

  it('shows the add and rate buttons only when showActions is on, and emits', async () => {
    expect(el().querySelector('.actions')).toBeNull();

    fixture.componentRef.setInput('showActions', true);
    await fixture.whenStable();

    const added: BookSummary[] = [];
    fixture.componentInstance.bookAdd.subscribe((b) => added.push(b));
    (el().querySelector('.actions button') as HTMLButtonElement).click();
    expect(added).toEqual([book]);
  });

  it('falls back to a placeholder when the book has no cover', async () => {
    fixture.componentRef.setInput('book', { ...book, coverUrl: null, rating: null, isTrending: false });
    await fixture.whenStable();
    expect(el().querySelector('app-cover .placeholder')?.textContent).toContain('The Hunger Games');
    expect(el().querySelector('.rating')?.textContent).toContain('New in the catalogue');
  });
});
