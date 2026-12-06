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

module.exports = { validateRegister, validateLogin };
