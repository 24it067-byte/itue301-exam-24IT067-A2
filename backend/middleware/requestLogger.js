/**
 * Global request logger middleware.
 * Logs HTTP method, request path, response status code, and elapsed duration once the response finishes.
 */
const requestLogger = (req, res, next) => {
  const startTime = process.hrtime.bigint();

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startTime) / 1e6;
    console.log(
      `[${new Date().toISOString()}] ${req.method} ${req.originalUrl} ${res.statusCode} - ${durationMs.toFixed(2)}ms`
    );
  });

  next();
};

module.exports = requestLogger;

