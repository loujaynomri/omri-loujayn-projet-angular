function validateProfile(body) {
  const errors = []; const value = {};
  const b = body && typeof body === 'object' ? body : {};
  const fail = (field, message) => errors.push({ field, message });
  if (b.username !== undefined) {
    if (typeof b.username !== 'string' || !/^[A-Za-z0-9_]{3,30}$/.test(b.username.trim())) fail('username', 'username must be 3 to 30 characters: letters, digits or underscore');
    else value.username = b.username.trim();
  }
  if (b.bio !== undefined) {
    if (b.bio === null || b.bio === '') value.bio = null;
    else if (typeof b.bio !== 'string' || b.bio.length > 300) fail('bio', 'bio must be at most 300 characters');
    else value.bio = b.bio.trim();
  }
  for (const f of ['readVisibility', 'tbrVisibility', 'readingVisibility']) {
    if (b[f] === undefined) continue;
    if (!['private', 'public'].includes(b[f])) fail(f, `${f} must be private or public`); else value[f] = b[f];
  }
  if (!Object.keys(value).length && !errors.length) fail('body', 'send at least one field to update');
  return { errors, value };
}
function validatePasswordChange(body) {
  const b = body && typeof body === 'object' ? body : {};
  const errors = [];
  if (typeof b.currentPassword !== 'string' || !b.currentPassword) errors.push({ field: 'currentPassword', message: 'currentPassword is required' });
  const p = b.newPassword;
  if (typeof p !== 'string' || p.length < 8 || p.length > 72 || !/[A-Za-z]/.test(p) || !/\d/.test(p)) errors.push({ field: 'newPassword', message: 'password must be 8 to 72 characters with at least one letter and one digit' });
  return { errors, value: { currentPassword: b.currentPassword, newPassword: p } };
}
module.exports = { validateProfile, validatePasswordChange };
