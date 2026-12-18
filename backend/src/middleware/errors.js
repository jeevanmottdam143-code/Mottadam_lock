import multer from 'multer';
import { ZodError } from 'zod';
import { HttpError } from '../utils/helpers.js';
import { env } from '../config/env.js';

export const recentErrors = []; // in-memory ring buffer, shown on the admin health page

export const notFound = (req, res) => res.status(404).json({ error: `No route for ${req.method} ${req.path}` });

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  if (err instanceof ZodError) {
    const first = err.issues[0];
    return res.status(400).json({ error: `${first.path.join('.') || 'input'}: ${first.message}`, issues: err.issues.map((i) => ({ field: i.path.join('.'), message: i.message })) });
  }
  if (err instanceof multer.MulterError) {
    const msg = err.code === 'LIMIT_FILE_SIZE' ? `This file is larger than the ${env.maxFileBytes / 1048576} MB limit.` : `Upload problem: ${err.message}`;
    return res.status(err.code === 'LIMIT_FILE_SIZE' ? 413 : 400).json({ error: msg });
  }
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message, code: err.code });
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Malformed JSON body.' });

  console.error('[error]', req.method, req.originalUrl, err);
  recentErrors.unshift({ at: new Date().toISOString(), method: req.method, path: req.path, message: String(err?.message || err).slice(0, 200) });
  recentErrors.length = Math.min(recentErrors.length, 50);
  res.status(500).json({ error: 'Something went wrong on our side. Please try again.' });
}
