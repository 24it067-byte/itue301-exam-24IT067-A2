/**
 * Global error handler middleware.
 * Translates common database/auth errors into clean JSON responses without leaking stack traces.
 */
const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';

  // Mongoose invalid ObjectId
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    const messages = Object.values(err.errors).map((item) => item.message);
    message = messages[0] || 'Validation failed';
  }

  // MongoDB duplicate key error
  if (err.code === 11000) {
    if (err.keyPattern && err.keyPattern.email) {
      statusCode = 409;
      message = 'An account with this email already exists.';
    } else if (
      err.keyPattern &&
      err.keyPattern.doctorId &&
      err.keyPattern.date &&
      err.keyPattern.timeSlot
    ) {
      statusCode = 409;
      message = 'This time slot is already booked for the selected doctor and date.';
    } else {
      statusCode = 409;
      message = 'Duplicate record conflict.';
    }
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token.';
  }
  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Session expired. Please log in again.';
  }

  console.error(`[ERROR] ${statusCode} - ${message}`);

  res.status(statusCode).json({
    success: false,
    message,
  });
};

module.exports = errorHandler;

