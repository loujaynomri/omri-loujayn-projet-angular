import { TestBed } from '@angular/core/testing';
import { ConfirmService } from './confirm.service';

describe('ConfirmService', () => {
  let service: ConfirmService;
  beforeEach(() => { TestBed.configureTestingModule({}); service = TestBed.inject(ConfirmService); });

  it('opens the dialog and resolves true when the reader confirms', async () => {
    const p = service.ask({ title: 'Remove?', message: 'Sure?' });
    expect(service.state()?.title).toBe('Remove?');
    service.answer(true);
    expect(await p).toBe(true);
    expect(service.state()).toBeNull();
  });

  it('resolves false when the reader cancels', async () => {
    const p = service.ask({ title: 'Remove?', message: 'Sure?' });
    service.answer(false);
    expect(await p).toBe(false);
  });

  it('cancels the previous question when a new one is asked', async () => {
    const first = service.ask({ title: 'A', message: 'a' });
    service.ask({ title: 'B', message: 'b' });
    expect(await first).toBe(false);
    expect(service.state()?.title).toBe('B');
  });
});
