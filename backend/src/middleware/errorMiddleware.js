const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err)
  }

  const statusCode = err.statusCode || 500

  return res.status(statusCode).json({
    message: err.message || 'Internal server error',
    details: err.details || null,
    stack: process.env.NODE_ENV === 'production' ? undefined : err.stack,
  })
}

module.exports = { errorHandler }
