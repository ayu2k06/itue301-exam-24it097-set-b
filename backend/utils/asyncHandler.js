// Express 4 does not catch errors thrown inside async handlers.
// This wrapper forwards any rejected promise to next(err) -> global errorHandler.
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
