class AppError extends Error {
  constructor(message, statusCode = 500, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.isOperational = true;
    this.details = details;

    Error.captureStackTrace(this, this.constructor);
  }
}

const toPlainTextMessage = (err) => {
  if (!err) return 'An error occurred';

  const issues = err.issues || err.errors;
  if (Array.isArray(issues) && issues.length > 0) {
    return issues
      .map(issue => {
        const field = Array.isArray(issue.path)
          ? issue.path.filter(p => !['body', 'query', 'params'].includes(p)).join('.')
          : '';
        return field ? `${field}: ${issue.message}` : issue.message;
      })
      .join(', ');
  }

  const rawMsg = err.message || `${err}`;
  if (typeof rawMsg === 'string') {
    const trimmed = rawMsg.trim();
    if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed
            .map(item => {
              const field = Array.isArray(item.path)
                ? item.path.filter(p => !['body', 'query', 'params'].includes(p)).join('.')
                : '';
              return field ? `${field}: ${item.message || JSON.stringify(item)}` : (item.message || JSON.stringify(item));
            })
            .join(', ');
        }
        if (parsed && typeof parsed === 'object') {
          return parsed.message || JSON.stringify(parsed);
        }
      } catch {
        // keep rawMsg
      }
    }
    return rawMsg;
  }

  return 'An error occurred';
};

const errorHandler = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.status = err.status || 'error';

  if (err.name === 'ZodError' || Array.isArray(err.issues) || Array.isArray(err.errors)) {
    return res.status(400).json({
      success: false,
      message: toPlainTextMessage(err)
    });
  }

  if (err.code === '23505') {
    return res.status(409).json({
      success: false,
      message: err.detail || 'Duplicate record error: A record with this identifier already exists.'
    });
  }

  if (err.code === '23503') {
    return res.status(400).json({
      success: false,
      message: err.detail || 'Foreign key constraint violation: Referenced record does not exist.'
    });
  }

  if (err.code === '23514') {
    return res.status(400).json({
      success: false,
      message: 'Database check constraint failed: Operation rejected due to negative stock or invalid value.'
    });
  }

  if (err.isOperational) {
    return res.status(err.statusCode).json({
      success: false,
      message: toPlainTextMessage(err)
    });
  }

  console.error('UNEXPECTED ERROR:', err);
  return res.status(err.statusCode || 500).json({
    success: false,
    message: toPlainTextMessage(err)
  });
};

module.exports = {
  AppError,
  errorHandler
};
