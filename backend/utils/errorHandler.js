function platformErrorHandler(platform, error) {
  const message = error.response?.data?.error?.message
    || error.response?.data?.message
    || error.message
    || 'Unknown error';

  const status = error.response?.status || 500;

  console.error(`[${platform}] API Error (${status}): ${message}`);

  return {
    platform,
    status: 'error',
    error: message,
    data: null,
  };
}

function globalErrorHandler(err, req, res, next) {
  console.error('Unhandled error:', err.message);
  res.status(500).json({
    error: 'Internal server error',
    message: err.message,
  });
}

module.exports = { platformErrorHandler, globalErrorHandler };
