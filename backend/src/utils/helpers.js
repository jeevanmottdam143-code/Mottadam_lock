export class HttpError extends Error {
  constructor(status, message, code) { super(message); this.status = status; this.code = code; }
}
export const httpError = (status, message, code) => new HttpError(status, message, code);
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export const isoDate = (d = new Date()) => d.toISOString().slice(0, 10);
export const addDays = (d, n) => { const x = new Date(d); x.setUTCDate(x.getUTCDate() + n); return x; };
export const daysBetween = (isoA, isoB) => Math.round((Date.parse(isoA) - Date.parse(isoB)) / 86400000);

/** Strip characters that have meaning inside a PostgREST filter string. */
export const searchTerm = (q) => String(q || '').replace(/[%,()*\\"'`;:]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);

/** Multipart / form values arrive as strings: turn '' into null. */
export const cleanBody = (b = {}) => Object.fromEntries(Object.entries(b).map(([k, v]) => [k, typeof v === 'string' && v.trim() === '' ? null : v]));

export const pick = (obj, keys) => Object.fromEntries(keys.filter((k) => obj[k] !== undefined).map((k) => [k, obj[k]]));
