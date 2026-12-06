import { HttpErrorResponse } from '@angular/common/http';

// Turns an API error into messages a reader can understand.
// The API answers { message, errors?: [{ field, message }] }.
export function apiErrorMessages(err: unknown): string[] {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return ['Cannot reach the server. Please try again in a moment.'];
    const body = err.error as { message?: string; errors?: { field: string; message: string }[] } | null;
    if (body?.errors?.length) return body.errors.map((e) => e.message);
    if (body?.message) return [body.message];
  }
  return ['Something went wrong. Please try again.'];
}
