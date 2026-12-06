// Small helpers to read and validate query / path parameters.
const HttpError = require('./httpError');

function intParam(value, { name, def, min = 1, max = 1_000_000 }) {
  if (value === undefined || value === '') return def;
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) {
    throw new HttpError(400, `"${name}" must be an integer between ${min} and ${max}`);
  }
  return n;
}

function numberParam(value, { name, min, max }) {
  if (value === undefined || value === '') return undefined;
  const n = Number(value);
  if (Number.isNaN(n) || n < min || n > max) throw new HttpError(400, `"${name}" must be a number between ${min} and ${max}`);
  return n;
}

function idParam(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) throw new HttpError(400, '"id" must be a positive integer');
  return n;
}

module.exports = { intParam, numberParam, idParam };
