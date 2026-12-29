const nodemailer = require('nodemailer');

function isMailerConfigured() {
  return Boolean(process.env.EMAIL_USER && process.env.EMAIL_PASS);
}

let transporter = null;

function getTransporter() {
  if (!isMailerConfigured()) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port: Number(process.env.EMAIL_PORT || 587),
      secure: Number(process.env.EMAIL_PORT) === 465,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });
  }
  return transporter;
}

async function sendNotificationEmail({ to, subject, text, html }) {
  const client = getTransporter();
  if (!client || !to) {
    return { sent: false, configured: isMailerConfigured() };
  }
  try {
    await client.sendMail({
      from: process.env.EMAIL_FROM || `FoodBridge <${process.env.EMAIL_USER}>`,
      to,
      subject,
      text,
      html: html || `<p>${text}</p>`,
    });
    return { sent: true, configured: true };
  } catch (err) {
    console.error('Email send failed:', err.message);
    return { sent: false, configured: true, error: err.message };
  }
}

module.exports = { isMailerConfigured, sendNotificationEmail };
