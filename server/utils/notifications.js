const Notification = require('../models/Notification');
const User = require('../models/User');
const { sendNotificationEmail } = require('../config/mailer');

/**
 * Creates a persisted Notification, emits real-time Socket.IO event if user is connected,
 * and sends an email notification if Nodemailer SMTP is configured.
 */
async function createAndDispatchNotification({
  io,
  recipientId,
  type,
  title,
  message,
  relatedModel = '',
  relatedId = null,
  sendEmail = false,
}) {
  if (!recipientId) return null;

  let emailSent = false;
  if (sendEmail) {
    const user = await User.findById(recipientId).select('email fullName');
    if (user?.email) {
      const emailRes = await sendNotificationEmail({
        to: user.email,
        subject: `[FoodBridge] ${title}`,
        text: `Hello ${user.fullName || 'User'},\n\n${message}\n\n— FoodBridge Team`,
      });
      emailSent = Boolean(emailRes.sent);
    }
  }

  const notification = await Notification.create({
    recipient: recipientId,
    type,
    title,
    message,
    relatedModel,
    relatedId,
    emailSent,
  });

  if (io) {
    io.to(`user:${recipientId.toString()}`).emit('notification:new', notification);
  }

  return notification;
}

async function notifyRoleUsers({ io, role, type, title, message, relatedModel = '', relatedId = null, excludeUserId = null }) {
  const filter = { role, isSuspended: false };
  if (excludeUserId) {
    filter._id = { $ne: excludeUserId };
  }
  const users = await User.find(filter).select('_id').limit(100);
  const docs = users.map((u) => ({
    recipient: u._id,
    type,
    title,
    message,
    relatedModel,
    relatedId,
  }));
  if (!docs.length) return [];

  const created = await Notification.insertMany(docs);
  if (io) {
    created.forEach((n) => {
      io.to(`user:${n.recipient.toString()}`).emit('notification:new', n);
    });
  }
  return created;
}

module.exports = { createAndDispatchNotification, notifyRoleUsers };
