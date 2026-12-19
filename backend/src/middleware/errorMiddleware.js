const errorMiddleware = (err, req, res, next) => {
  console.error(err);

  if (err.code === '23505') {
    return res.status(409).json({ message: 'Duplicate record already exists.' });
  }
  if (err.code === '23503') {
    return res.status(400).json({ message: 'Invalid reference ID provided.' });
  }
  if (err.code === '22P02') {
    return res.status(400).json({ message: 'Invalid input syntax.' });
  }

  const statusCode = err.statusCode || err.status || 500;
  res.status(statusCode).json({
    message: err.message || 'Internal server error',
  });
};

const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

errorMiddleware.asyncHandler = asyncHandler;

module.exports = errorMiddleware;
module.exports.asyncHandler = asyncHandler;
