const formatZodIssues = (issues) => {
  if (!Array.isArray(issues) || issues.length === 0) return 'Validation failed';
  return issues
    .map(err => {
      const field = Array.isArray(err.path)
        ? err.path.filter(p => !['body', 'query', 'params'].includes(p)).join('.')
        : '';
      return field ? `${field}: ${err.message}` : err.message;
    })
    .join(', ');
};

const validate = (schema) => async (req, res, next) => {
  try {
    const parsed = await schema.parseAsync({
      body: req.body,
      query: req.query,
      params: req.params
    });

    if (parsed.body) req.body = parsed.body;
    if (parsed.query) req.query = parsed.query;
    if (parsed.params) req.params = parsed.params;

    next();
  } catch (error) {
    const issues = error.issues || error.errors;
    if (issues && Array.isArray(issues)) {
      return res.status(400).json({
        success: false,
        message: formatZodIssues(issues)
      });
    }
    next(error);
  }
};

module.exports = validate;
