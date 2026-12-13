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
    :host { display: block; }
    .quote { margin: 0; padding: 26px 24px 16px 30px; border-radius: 3px; box-shadow: var(--shadow); position: relative; height: 100%; display: grid; gap: 10px; align-content: start; transform: rotate(var(--tilt, 0deg)); }
    :host(:nth-child(odd)) { --tilt: -0.7deg; }
    :host(:nth-child(even)) { --tilt: 0.6deg; }
    .quote::before { content: '“'; position: absolute; top: -2px; left: 8px; font: 5rem/1 var(--serif); opacity: 0.25; }
    blockquote { margin: 0; font-family: var(--serif); font-weight: 500; font-size: 1.32rem; line-height: 1.4; white-space: pre-line; position: relative; }
    figcaption { font-size: 0.8rem; opacity: 0.8; }
    .note { margin: 0; font-family: var(--serif); font-style: italic; font-size: 1.05rem; line-height: 1.3; opacity: 0.95; border-top: 1px dashed currentColor; padding-top: 8px; }
    .actions { display: flex; gap: 12px; margin-top: 4px; }
    .act { background: none; border: 0; color: inherit; opacity: 0.85; text-decoration: underline; cursor: pointer; font: inherit; font-size: 0.82rem; padding: 0; }
    .act:hover { opacity: 1; }
    /* parchment: lined notebook paper with a margin */
    .s-parchment { background: linear-gradient(90deg, transparent 21px, rgba(160, 60, 70, 0.35) 21px 22px, transparent 22px), repeating-linear-gradient(180deg, transparent 0 31px, rgba(60, 90, 120, 0.18) 31px 32px), #fbf9ee; color: #2c2a22; }
    .s-wine { background: #6f2c39; color: #f6e9dc; }
    .s-olive { background: #5e6b35; color: #f6f3e2; }
    .s-night { background: #34505f; color: #f1ede0; }
    .s-gold { background: #d9c08a; color: #2c2a22; }
  `,
})
export class QuoteCardComponent {
  @Input({ required: true }) quote!: BoardQuote;
  @Input() editable = false;
  @Output() edit = new EventEmitter<BoardQuote>();
  @Output() remove = new EventEmitter<BoardQuote>();
}
