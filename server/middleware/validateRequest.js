const ALLOWED_CREATE_FIELDS = [
  'name',
  'gpuType',
  'region',
  'hourlyRate',
  'status',
  'tags',
];

const ALLOWED_UPDATE_FIELDS = [...ALLOWED_CREATE_FIELDS];

/**
 * Normalizes and validates incoming request bodies before controller execution.
 * Schema-level constraints (enums, min/max, required) are enforced by Mongoose
 * and formatted by errorHandler.
 */
const validateInstancePayload = (mode = 'create') => (req, res, next) => {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    return res.status(400).json({
      success: false,
      message: 'Request body must be a JSON object',
      errors: [{ field: 'body', message: 'Invalid request payload' }],
    });
  }

  const allowed = mode === 'create' ? ALLOWED_CREATE_FIELDS : ALLOWED_UPDATE_FIELDS;
  const filtered = {};

  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      filtered[key] = req.body[key];
    }
  }

  if (mode === 'update' && Object.keys(filtered).length === 0) {
    return res.status(400).json({
      success: false,
      message: 'At least one valid field is required to update an instance',
      errors: [{ field: 'body', message: 'Empty update payload' }],
    });
  }

  if (typeof filtered.tags === 'string') {
    filtered.tags = filtered.tags
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean);
  } else if (Array.isArray(filtered.tags)) {
    filtered.tags = filtered.tags
      .map((tag) => (typeof tag === 'string' ? tag.trim() : tag))
      .filter((tag) => tag !== '');
  }

  if (filtered.hourlyRate !== undefined && filtered.hourlyRate !== '') {
    const parsedRate = Number(filtered.hourlyRate);
    if (Number.isNaN(parsedRate)) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: [{ field: 'hourlyRate', message: 'Hourly rate must be a valid number' }],
      });
    }
    filtered.hourlyRate = parsedRate;
  }

  req.body = filtered;
  return next();
};

module.exports = { validateInstancePayload };
