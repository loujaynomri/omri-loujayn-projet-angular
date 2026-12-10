const { isUrl, text } = require('./common');

function validateBoard(body, create) {
  const errors = []; const value = {};
  const b = body && typeof body === 'object' ? body : {};
  const fail = (field, message) => errors.push({ field, message });
  if (b.title !== undefined) {
    if (!text(b.title, 150)) fail('title', 'title is required (max 150 characters)'); else value.title = b.title.trim();
  }
  if (b.description !== undefined) {
    if (b.description === null || b.description === '') value.description = null;
    else if (typeof b.description !== 'string' || b.description.length > 500) fail('description', 'description must be at most 500 characters');
    else value.description = b.description.trim();
  }
  if (b.pinterestUrl !== undefined) {
    if (b.pinterestUrl === null || b.pinterestUrl === '') value.pinterestUrl = null;
    else if (!isUrl(b.pinterestUrl, ['pinterest.com', 'pin.it'])) fail('pinterestUrl', 'pinterestUrl must be a pinterest.com link');
    else value.pinterestUrl = b.pinterestUrl;
  }
  if (b.visibility !== undefined) {
    if (!['private', 'public'].includes(b.visibility)) fail('visibility', 'visibility must be private or public'); else value.visibility = b.visibility;
  }
  if (b.commentsEnabled !== undefined) {
    if (typeof b.commentsEnabled !== 'boolean') fail('commentsEnabled', 'commentsEnabled must be true or false'); else value.commentsEnabled = b.commentsEnabled;
  }
  if (!create && !Object.keys(value).length && !errors.length) fail('body', 'send at least one field to update');
  return { errors, value };
}

const QUOTE_STYLES = ['parchment', 'wine', 'olive', 'night', 'gold'];
function validateQuote(body, create) {
  const errors = []; const value = {};
  const b = body && typeof body === 'object' ? body : {};
  const fail = (field, message) => errors.push({ field, message });
  if (b.quoteText !== undefined || create) {
    if (!text(b.quoteText, 2000)) fail('quoteText', 'quoteText is required (max 2000 characters)'); else value.quoteText = b.quoteText.trim();
  }
  if (b.pageNumber !== undefined) {
    if (b.pageNumber === null || b.pageNumber === '') value.pageNumber = null;
    else if (!Number.isInteger(b.pageNumber) || b.pageNumber < 1 || b.pageNumber > 100000) fail('pageNumber', 'pageNumber must be a positive integer');
    else value.pageNumber = b.pageNumber;
  }
  if (b.personalNote !== undefined) {
    if (b.personalNote === null || b.personalNote === '') value.personalNote = null;
    else if (typeof b.personalNote !== 'string' || b.personalNote.length > 500) fail('personalNote', 'personalNote must be at most 500 characters');
    else value.personalNote = b.personalNote.trim();
  }
  if (b.style !== undefined) {
    if (!QUOTE_STYLES.includes(b.style)) fail('style', `style must be one of: ${QUOTE_STYLES.join(', ')}`); else value.style = b.style;
  }
  if (!create && !Object.keys(value).length && !errors.length) fail('body', 'send at least one field to update');
  return { errors, value };
}

// Spotify link -> media type (track / album / playlist)
function validateSoundtrack(body, create) {
  const errors = []; const value = {};
  const b = body && typeof body === 'object' ? body : {};
  const fail = (field, message) => errors.push({ field, message });
  if (b.spotifyUrl !== undefined || create) {
    const m = typeof b.spotifyUrl === 'string' && b.spotifyUrl.match(/^https:\/\/open\.spotify\.com\/(?:intl-[a-z]+\/)?(track|album|playlist)\/([A-Za-z0-9]+)/);
    if (!m) fail('spotifyUrl', 'spotifyUrl must be a Spotify track, album or playlist link (https://open.spotify.com/...)');
    else { value.spotifyUrl = `https://open.spotify.com/${m[1]}/${m[2]}`; value.mediaType = m[1]; }
  }
  for (const [f, max] of [['title', 150], ['description', 300]]) {
    if (b[f] === undefined) continue;
    if (b[f] === null || b[f] === '') value[f] = null;
    else if (typeof b[f] !== 'string' || b[f].length > max) fail(f, `${f} must be at most ${max} characters`);
    else value[f] = b[f].trim();
  }
  if (!create && !Object.keys(value).length && !errors.length) fail('body', 'send at least one field to update');
  return { errors, value };
}

function validateComment(body) {
  const b = body && typeof body === 'object' ? body : {};
  if (!text(b.body, 1000)) return { errors: [{ field: 'body', message: 'comment is required (max 1000 characters)' }] };
  return { errors: [], value: { body: b.body.trim() } };
}
module.exports = { validateBoard, validateQuote, validateSoundtrack, validateComment };
