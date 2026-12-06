// An error that carries an HTTP status code. The central error handler in server.js turns it into a JSON response.
class HttpError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors; // optional list of { field, message }
  }
}
module.exports = HttpError;
