const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const parseOrigins = (val) => {
  if (!val) return ['http://localhost:5173'];
  return val
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
};

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: parseInt(process.env.PORT, 10) || 5000,
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/focusmate',
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrls: parseOrigins(process.env.CLIENT_URL),
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: parseInt(process.env.SMTP_PORT, 10) || 587,
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.EMAIL_FROM || 'FocusMate <noreply@focusmate.app>',
  },
  minStreakSessionMinutes: parseInt(process.env.MIN_STREAK_SESSION_MINUTES, 10) || 15,
};

if (!env.jwtSecret) {
  if (env.isProd) {
    throw new Error('FATAL: JWT_SECRET environment variable must be set in production.');
  }
  console.warn('[env] Warning: JWT_SECRET not set; using temporary development fallback.');
  env.jwtSecret = 'dev-only-focusmate-secret-change-me';
}

module.exports = env;
