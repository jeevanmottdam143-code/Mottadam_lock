import rateLimit from 'express-rate-limit';

const make = (windowMs, limit, message) =>
  rateLimit({ windowMs, limit, standardHeaders: true, legacyHeaders: false, message: { error: message } });

export const apiLimiter = make(15 * 60 * 1000, 600, 'Too many requests. Please wait a few minutes and try again.');
export const uploadLimiter = make(60 * 60 * 1000, 300, 'Upload limit reached for this hour. Please try again later.');
export const authEventLimiter = make(15 * 60 * 1000, 30, 'Too many attempts. Please wait a few minutes.');
export const publicShareLimiter = make(15 * 60 * 1000, 40, 'Too many attempts on this link. Please wait a few minutes.');
export const healthLimiter = make(60 * 1000, 60, 'Too many health checks.');
