// Server-side validation for collections (the API never trusts the client).
const { isUrl, text } = require('./common');

function validateCollection(body, create) {
  const errors = []; const value = {};
  const b = body && typeof body === 'object' ? body : {};
  const fail = (field, message) => errors.push({ field, message });
  if (b.title !== undefined || create) {
    if (!text(b.title, 150)) fail('title', 'title is required (max 150 characters)'); else value.title = b.title.trim();
  }
  if (b.description !== undefined) {
    if (b.description === null || b.description === '') value.description = null;
    else if (typeof b.description !== 'string' || b.description.length > 500) fail('description', 'description must be at most 500 characters');
    else value.description = b.description.trim();
  }
  if (b.coverUrl !== undefined) {
    if (b.coverUrl === null || b.coverUrl === '') value.coverUrl = null;
    else if (!isUrl(b.coverUrl)) fail('coverUrl', 'coverUrl must be an http(s) link');
    else value.coverUrl = b.coverUrl;
  }
  if (b.visibility !== undefined) {
    if (!['private', 'public'].includes(b.visibility)) fail('visibility', 'visibility must be private or public'); else value.visibility = b.visibility;
  }
  if (!create && !Object.keys(value).length && !errors.length) fail('body', 'send at least one field to update');
  return { errors, value };
}

function validateBookRef(body) {
  const b = body && typeof body === 'object' ? body : {};
  if (!Number.isInteger(b.bookId) || b.bookId < 1) return { errors: [{ field: 'bookId', message: 'bookId must be a positive integer' }] };
  return { errors: [], value: { bookId: b.bookId } };
}

function validateOrder(body) {
  const b = body && typeof body === 'object' ? body : {};
  const ids = b.bookIds;
  if (!Array.isArray(ids) || !ids.length || ids.length > 200 || !ids.every((n) => Number.isInteger(n) && n > 0)) {
    return { errors: [{ field: 'bookIds', message: 'bookIds must be a list of book ids' }] };
  }
  return { errors: [], value: { bookIds: ids } };
}

module.exports = { validateCollection, validateBookRef, validateOrder };
