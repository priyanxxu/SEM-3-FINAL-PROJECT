const nodemailer = require('nodemailer');
const env = require('../config/env');

const isSmtpConfigured = Boolean(env.smtp.host && env.smtp.user && env.smtp.pass);

let transporter = null;
if (isSmtpConfigured) {
  transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    auth: {
      user: env.smtp.user,
      pass: env.smtp.pass,
    },
  });
}

const sendPasswordResetEmail = async ({ to, name, resetUrl }) => {
  if (!transporter) {
    console.log(`[email:dev] Password reset link for ${to}: ${resetUrl}`);
    return { delivered: false, devPreview: true };
  }

  await transporter.sendMail({
    from: env.smtp.from,
    to,
    subject: 'Reset your FocusMate password',
    html: `
      <div style="font-family: Arial, sans-serif; background:#0B1020; color:#F8FAFC; padding:32px; border-radius:12px;">
        <h2 style="color:#7C5CFC; margin:0 0 12px;">FocusMate Password Reset</h2>
        <p>Hi ${name},</p>
        <p>We received a request to reset your FocusMate password. Click the button below within 15 minutes:</p>
        <p style="margin:24px 0;">
          <a href="${resetUrl}" style="background:#7C5CFC; color:#fff; padding:12px 24px; border-radius:8px; text-decoration:none; font-weight:600;">Reset Password</a>
        </p>
        <p style="color:#94A3B8; font-size:13px;">If you did not request this, you can safely ignore this email.</p>
      </div>
    `,
  });

  return { delivered: true, devPreview: false };
};

module.exports = { sendPasswordResetEmail, isSmtpConfigured };
