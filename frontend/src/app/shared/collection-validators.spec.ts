import { FormControl } from '@angular/forms';
import { optionalHttpUrl } from './validators';

describe('optionalHttpUrl validator', () => {
  it('accepts an empty value (the cover picture is optional)', () => {
    expect(optionalHttpUrl(new FormControl(''))).toBeNull();
    expect(optionalHttpUrl(new FormControl('   '))).toBeNull();
  });
  it('accepts http and https links', () => {
    expect(optionalHttpUrl(new FormControl('https://example.com/cover.jpg'))).toBeNull();
    expect(optionalHttpUrl(new FormControl('http://example.com/a.png'))).toBeNull();
  });
  it('rejects anything else', () => {
    expect(optionalHttpUrl(new FormControl('not a link'))).toEqual({ notHttpUrl: true });
    expect(optionalHttpUrl(new FormControl('ftp://example.com/a.png'))).toEqual({ notHttpUrl: true });
    expect(optionalHttpUrl(new FormControl('javascript:alert(1)'))).toEqual({ notHttpUrl: true });
  });
});
