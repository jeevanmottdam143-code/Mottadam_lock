export const ALLOWED_EXT = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};

export const EXT_FILTERS = {
  pdf: ['pdf'],
  image: ['jpg', 'jpeg', 'png'],
  word: ['doc', 'docx'],
  sheet: ['xls', 'xlsx'],
  slides: ['ppt', 'pptx'],
};

const startsWith = (buf, bytes) => bytes.every((b, i) => buf[i] === b);

/** Check the first bytes of the file really match the claimed extension (never trust the browser's MIME type). */
export function signatureMatches(ext, buf) {
  if (!buf || buf.length < 8) return false;
  switch (ext) {
    case 'pdf': return buf.subarray(0, 1024).includes('%PDF-');
    case 'jpg': case 'jpeg': return startsWith(buf, [0xff, 0xd8, 0xff]);
    case 'png': return startsWith(buf, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case 'docx': case 'xlsx': case 'pptx': return startsWith(buf, [0x50, 0x4b, 0x03, 0x04]);
    case 'doc': case 'xls': case 'ppt': return startsWith(buf, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
    default: return false;
  }
}

/** multer decodes file names as latin1; restore UTF-8 (Telugu etc.). */
export const fixFileName = (name) => {
  try { return Buffer.from(name, 'latin1').toString('utf8'); } catch { return name; }
};
