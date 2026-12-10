import { Component, EventEmitter, Input, Output } from '@angular/core';
import { BoardQuote } from '../core/models';

// One favourite passage. The background look comes from quote.style.
@Component({
  selector: 'app-quote-card',
  template: `
    <figure class="quote" [class]="'quote s-' + quote.style">
      <blockquote>{{ quote.quoteText }}</blockquote>
      @if (quote.pageNumber) { <figcaption>page {{ quote.pageNumber }}</figcaption> }
      @if (quote.personalNote) { <p class="note">{{ quote.personalNote }}</p> }
      @if (editable) {
        <div class="actions">
          <button type="button" class="act" (click)="edit.emit(quote)">Edit</button>
          <button type="button" class="act" (click)="remove.emit(quote)">Delete</button>
        </div>
      }
    </figure>
  `,
  styles: `
    .quote { margin: 0; padding: 22px 22px 16px; border-radius: 6px 14px 14px 6px; box-shadow: var(--shadow); position: relative; height: 100%; display: grid; gap: 10px; align-content: start; border-left: 6px solid rgba(0,0,0,0.2); }
    .quote::before { content: '“'; position: absolute; top: -6px; left: 12px; font: 4.4rem/1 var(--serif); opacity: 0.22; }
    blockquote { margin: 0; font-family: var(--serif); font-size: 1.12rem; line-height: 1.5; white-space: pre-line; position: relative; }
    figcaption { font-size: 0.8rem; letter-spacing: 0.1em; text-transform: uppercase; opacity: 0.75; }
    .note { margin: 0; font-size: 0.88rem; font-style: italic; opacity: 0.9; border-top: 1px dashed currentColor; padding-top: 8px; }
    .actions { display: flex; gap: 12px; margin-top: 4px; }
    .act { background: none; border: 0; color: inherit; opacity: 0.8; text-decoration: underline; cursor: pointer; font: inherit; font-size: 0.82rem; padding: 0; }
    .act:hover { opacity: 1; }
    .s-parchment { background: #fbf3df; color: #2b2024; }
    .s-wine { background: #7a1f2b; color: #f6efe0; }
    .s-olive { background: #6b7a3a; color: #fbf7ea; }
    .s-night { background: #1f2740; color: #f4ead2; }
    .s-gold { background: #e9c46a; color: #2b2024; }
  `,
})
export class QuoteCardComponent {
  @Input({ required: true }) quote!: BoardQuote;
  @Input() editable = false;
  @Output() edit = new EventEmitter<BoardQuote>();
  @Output() remove = new EventEmitter<BoardQuote>();
}
