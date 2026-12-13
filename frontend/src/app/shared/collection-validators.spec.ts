import { FormControl } from '@angular/forms';
import { imageFile } from './validators';

describe('imageFile validator', () => {
  it('accepts no file (the cover picture is optional)', () => {
    expect(imageFile(new FormControl(null))).toBeNull();
  });
  it('accepts a jpg, png or webp of 2 MB or less', () => {
    expect(imageFile(new FormControl(new File(['x'], 'a.png', { type: 'image/png' })))).toBeNull();
    expect(imageFile(new FormControl(new File(['x'], 'a.jpg', { type: 'image/jpeg' })))).toBeNull();
    expect(imageFile(new FormControl(new File(['x'], 'a.webp', { type: 'image/webp' })))).toBeNull();
  });
  it('rejects another type of file', () => {
    expect(imageFile(new FormControl(new File(['x'], 'a.gif', { type: 'image/gif' })))).toEqual({ badType: true });
    expect(imageFile(new FormControl(new File(['x'], 'a.pdf', { type: 'application/pdf' })))).toEqual({ badType: true });
  });
  it('rejects a file larger than 2 MB', () => {
    const big = new File([new Uint8Array(2 * 1024 * 1024 + 1)], 'big.png', { type: 'image/png' });
    expect(imageFile(new FormControl(big))).toEqual({ tooBig: true });
  });
});
