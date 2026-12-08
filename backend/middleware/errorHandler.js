// Global error handler - registered LAST in app.js.
// Maps database errors to meaningful JSON and never exposes a stack trace.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || 'Internal server error';
  let errors;

  if (err.name === 'ValidationError') {
    // Mongoose schema validation -> 400 with a list of messages
    statusCode = 400;
    message = 'Validation failed';
    errors = Object.values(err.errors).map((e) => e.message);
  } else if (err.code === 11000) {
    // Duplicate key (unique index) -> 409
    statusCode = 409;
    const field = Object.keys(err.keyValue || err.keyPattern || {})[0] || 'field';
    message = field === 'email' ? 'Email already registered' : `Duplicate value for ${field}`;
  } else if (err.name === 'CastError') {
    // Invalid ObjectId (or other cast problem) -> 400
    statusCode = 400;
    const field = err.path === '_id' ? 'id' : err.path;
    message = `Invalid ${field}: ${JSON.stringify(err.value)}`;
  } else if (err.type === 'entity.parse.failed') {
    // Malformed JSON body
    statusCode = 400;
    message = 'Malformed JSON in request body';
  }

  if (statusCode >= 500) {
    console.error('[ERROR]', err); // full details stay in the server log only
    message = 'Internal server error';
  }

  const body = { success: false, message };
  if (errors) body.errors = errors;
  res.status(statusCode).json(body);
}

module.exports = errorHandler;
