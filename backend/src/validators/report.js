// Server-side validation for reports and for the admin's decision (the API never trusts the client).
const TARGET_TYPES = ['board', 'board_comment', 'book_comment', 'collection', 'image'];

// the reasons a reader can pick (the label is what the admin sees)
const CATEGORIES = {
  inappropriate_image: 'Inappropriate picture',
  hate_speech: 'Racist or hateful content',
  harassment: 'Harassment or bullying',
  violence: 'Violence or threats',
  sexual: 'Sexual content',
  spam: 'Spam or advertising',
  copyright: 'Copyright problem',
  other: 'Something else',
};

function validateReport(body) {
  const errors = []; const value = {};
  const b = body && typeof body === 'object' ? body : {};
  const fail = (field, message) => errors.push({ field, message });
  if (!TARGET_TYPES.includes(b.targetType)) fail('targetType', `targetType must be one of: ${TARGET_TYPES.join(', ')}`); else value.targetType = b.targetType;
  if (!Number.isInteger(b.targetId) || b.targetId < 1) fail('targetId', 'targetId must be a positive integer'); else value.targetId = b.targetId;
  if (!Object.keys(CATEGORIES).includes(b.category)) fail('category', 'choose a reason from the list'); else value.category = b.category;
  const details = b.details === undefined || b.details === null ? '' : b.details;
  if (typeof details !== 'string' || details.length > 500) fail('details', 'details must be text of at most 500 characters');
  else {
    value.details = details.trim();
    if (value.category === 'other' && value.details.length < 5) fail('details', 'please explain what is wrong (at least 5 characters)');
  }
  return { errors, value };
}

function validateResolve(body) {
  const errors = []; const value = {};
  const b = body && typeof body === 'object' ? body : {};
  if (!['dismiss', 'remove_content'].includes(b.action)) errors.push({ field: 'action', message: 'action must be dismiss or remove_content' }); else value.action = b.action;
  if (b.note !== undefined && b.note !== null && b.note !== '') {
    if (typeof b.note !== 'string' || b.note.length > 500) errors.push({ field: 'note', message: 'note must be text of at most 500 characters' }); else value.note = b.note.trim();
  } else value.note = null;
  return { errors, value };
}

module.exports = { validateReport, validateResolve, TARGET_TYPES, CATEGORIES };
