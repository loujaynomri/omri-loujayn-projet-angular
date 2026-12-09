// Server-side validation for register and login.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME = /^[A-Za-z0-9_]{3,30}$/;

function validateRegister(body) {
  const errors = [];
  const b = body && typeof body === 'object' ? body : {};
  const fail = (field, message) => errors.push({ field, message });
  const value = {};

  if (typeof b.username !== 'string' || !USERNAME.test(b.username.trim())) fail('username', 'username must be 3 to 30 characters: letters, digits or underscore');
  else value.username = b.username.trim();

  if (typeof b.email !== 'string' || !EMAIL.test(b.email.trim()) || b.email.length > 120) fail('email', 'email must be a valid email address');
  else value.email = b.email.trim().toLowerCase();

  if (typeof b.password !== 'string' || b.password.length < 8 || b.password.length > 72 || !/[A-Za-z]/.test(b.password) || !/\d/.test(b.password)) {
    fail('password', 'password must be 8 to 72 characters with at least one letter and one digit');
  } else value.password = b.password;

  return { errors, value };
}

function validateLogin(body) {
  const errors = [];
  const b = body && typeof body === 'object' ? body : {};
  if (typeof b.email !== 'string' || !b.email.trim()) errors.push({ field: 'email', message: 'email is required' });
  if (typeof b.password !== 'string' || !b.password) errors.push({ field: 'password', message: 'password is required' });
  return { errors, value: { email: (b.email || '').trim().toLowerCase(), password: b.password } };
}

const strongPassword = (p) => typeof p === 'string' && p.length >= 8 && p.length <= 72 && /[A-Za-z]/.test(p) && /\d/.test(p);
const PASSWORD_RULE = 'password must be 8 to 72 characters with at least one letter and one digit';

// PATCH /api/me/username
function validateUsernameChange(body) {
  const b = body && typeof body === 'object' ? body : {};
  if (typeof b.username !== 'string' || !USERNAME.test(b.username.trim())) {
    return { errors: [{ field: 'username', message: 'username must be 3 to 30 characters: letters, digits or underscore' }], value: {} };
  }
  return { errors: [], value: { username: b.username.trim() } };
}

// PATCH /api/me/email (the current password proves it is really the owner)
function validateEmailChange(body) {
  const errors = [];
  const b = body && typeof body === 'object' ? body : {};
  const value = {};
  if (typeof b.email !== 'string' || !EMAIL.test(b.email.trim()) || b.email.length > 120) errors.push({ field: 'email', message: 'email must be a valid email address' });
  else value.email = b.email.trim().toLowerCase();
  if (typeof b.currentPassword !== 'string' || !b.currentPassword) errors.push({ field: 'currentPassword', message: 'enter your current password' });
  else value.currentPassword = b.currentPassword;
  return { errors, value };
}

// PUT /api/me/password
function validatePasswordChange(body) {
  const errors = [];
  const b = body && typeof body === 'object' ? body : {};
  const value = {};
  if (typeof b.currentPassword !== 'string' || !b.currentPassword) errors.push({ field: 'currentPassword', message: 'enter your current password' });
  else value.currentPassword = b.currentPassword;
  if (!strongPassword(b.newPassword)) errors.push({ field: 'newPassword', message: `new ${PASSWORD_RULE}` });
  else value.newPassword = b.newPassword;
  if (b.confirmPassword !== b.newPassword) errors.push({ field: 'confirmPassword', message: 'the two new passwords do not match' });
  if (!errors.length && value.currentPassword === value.newPassword) errors.push({ field: 'newPassword', message: 'the new password must be different from the current one' });
  return { errors, value };
}

// DELETE /api/me
function validateDeleteAccount(body) {
  const b = body && typeof body === 'object' ? body : {};
  if (typeof b.currentPassword !== 'string' || !b.currentPassword) return { errors: [{ field: 'currentPassword', message: 'enter your password to delete your account' }], value: {} };
  return { errors: [], value: { currentPassword: b.currentPassword } };
}

module.exports = { validateRegister, validateLogin, validateUsernameChange, validateEmailChange, validatePasswordChange, validateDeleteAccount };
