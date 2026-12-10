// Small reusable validation helpers (server-side validation: the API never trusts the client).
const isDate = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
const isUrl = (v, hosts) => {
  if (typeof v !== 'string' || v.length > 500) return false;
  try {
    const u = new URL(v);
    if (!['http:', 'https:'].includes(u.protocol)) return false;
    return hosts ? hosts.some((h) => u.hostname === h || u.hostname.endsWith('.' + h)) : true;
  } catch { return false; }
};
const text = (v, max) => typeof v === 'string' && v.trim().length > 0 && v.trim().length <= max;
module.exports = { isDate, isUrl, text };
