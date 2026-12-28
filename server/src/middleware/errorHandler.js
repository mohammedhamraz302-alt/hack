export function errorHandler(err, req, res, next) {
  if (err?.issues) {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Please check the entered values', details: err.issues } });
  }
  console.error(err);
  res.status(err.status || 500).json({ error: { code: err.code || 'INTERNAL_ERROR', message: err.message || 'Unexpected server error', details: err.details || null } });
}
