import AppError from '../utils/AppError.js';

const errorHandler = (error, req, res, next) => {
  console.error('API Error:', {
    method: req.method,
    path: req.originalUrl,
    message: error.message,
  });

  if (res.headersSent) {
    return next(error);
  }

  const isOperational = error instanceof AppError;
  const isValidStatusCode =
    Number.isInteger(error.statusCode) &&
    error.statusCode >= 400 &&
    error.statusCode <= 599;

  const statusCode =
    isOperational && isValidStatusCode ? error.statusCode : 500;

  return res.status(statusCode).json({
    status: 'failed',
    message:
      isOperational && isValidStatusCode
        ? error.message
        : 'Terjadi kesalahan pada server',
    error: {
      code:
        isOperational && isValidStatusCode
          ? error.code || 'APPLICATION_ERROR'
          : 'INTERNAL_SERVER_ERROR',
    },
  });
};

export default errorHandler;