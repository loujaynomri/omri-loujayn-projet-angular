// Image upload (multer): 2 MB max, only jpg / png / webp, random file names, files saved in /uploads (a Docker volume).
const multer = require('multer');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const HttpError = require('../utils/httpError');

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    // the name chosen by the user is never used on disk (no path tricks): random name + extension from the checked MIME type
    filename: (req, file, cb) => cb(null, crypto.randomBytes(16).toString('hex') + EXT[file.mimetype]),
  }),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => (EXT[file.mimetype] ? cb(null, true) : cb(new HttpError(400, 'Only jpg, png and webp images are allowed'))),
});

// The MIME type sent by the browser can lie, so we also check the first bytes ("magic numbers") of the saved file.
function looksLikeImage(file) {
  const fd = fs.openSync(file.path, 'r');
  const buf = Buffer.alloc(12);
  fs.readSync(fd, buf, 0, 12, 0);
  fs.closeSync(fd);
  const jpg = buf[0] === 0xff && buf[1] === 0xd8;
  const png = buf.toString('hex', 0, 4) === '89504e47';
  const webp = buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP';
  return jpg || png || webp;
}

// usage: router.post('/x', requireAuth, uploadOne('image'), handler)  -> req.file is checked and saved
const uploadOne = (field) => (req, res, next) => {
  upload.single(field)(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') return next(new HttpError(413, 'The image is larger than 2 MB'));
      if (err instanceof multer.MulterError) return next(new HttpError(400, err.message));
      return next(err);
    }
    if (!req.file) return next(new HttpError(400, `No file received: send it as multipart/form-data in the "${field}" field`));
    if (!looksLikeImage(req.file)) { fs.unlink(req.file.path, () => {}); return next(new HttpError(400, 'The file is not a valid jpg, png or webp image')); }
    next();
  });
};

module.exports = { uploadOne, UPLOAD_DIR };
