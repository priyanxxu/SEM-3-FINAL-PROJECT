const jwt = require('jsonwebtoken');
const env = require('../config/env');

const signToken = (payload) =>
  jwt.sign(payload, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

const verifyToken = (token) => jwt.verify(token, env.jwtSecret);

const sendAuthCookie = (res, token) => {
  const maxAgeMs = 7 * 24 * 60 * 60 * 1000;
  res.cookie('fm_token', token, {
    httpOnly: true,
    sameSite: env.isProd ? 'none' : 'lax',
    secure: env.isProd,
    maxAge: maxAgeMs,
  });
};

const clearAuthCookie = (res) => {
  res.clearCookie('fm_token', {
    httpOnly: true,
    sameSite: env.isProd ? 'none' : 'lax',
    secure: env.isProd,
  });
};

module.exports = { signToken, verifyToken, sendAuthCookie, clearAuthCookie };
