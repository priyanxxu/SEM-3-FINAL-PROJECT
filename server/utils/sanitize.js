const xss = require('xss');

const stripMongoOperators = (obj) => {
  if (obj === null || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(stripMongoOperators);
  const clean = {};
  for (const [key, value] of Object.entries(obj)) {
    if (key.startsWith('$') || key.includes('.')) continue;
    clean[key] = stripMongoOperators(value);
  }
  return clean;
};

const cleanString = (value, maxLen = 5000) => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim().slice(0, maxLen);
  return xss(trimmed, {
    whiteList: {},
    stripIgnoreTag: true,
    stripIgnoreTagBody: ['script', 'style'],
  });
};

const sanitizeObjectStrings = (obj) => {
  if (typeof obj === 'string') return cleanString(obj);
  if (obj === null || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(sanitizeObjectStrings);
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    out[k] = sanitizeObjectStrings(v);
  }
  return out;
};

const sanitizeRequest = (req, _res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = stripMongoOperators(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = stripMongoOperators(req.query);
  }
  if (req.params && typeof req.params === 'object') {
    req.params = stripMongoOperators(req.params);
  }
  next();
};

const escapeRegex = (str = '') =>
  String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

module.exports = {
  stripMongoOperators,
  cleanString,
  sanitizeObjectStrings,
  sanitizeRequest,
  escapeRegex,
};
