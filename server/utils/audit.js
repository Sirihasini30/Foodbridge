const AuditLog = require('../models/AuditLog');

async function recordAudit({ actor, action, targetModel = '', targetId = null, details = {}, req = null }) {
  try {
    if (!actor) return null;
    const ipAddress = req
      ? req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket?.remoteAddress || ''
      : '';
    return await AuditLog.create({
      actor: actor._id || actor,
      actorRole: actor.role || 'SYSTEM',
      action,
      targetModel,
      targetId,
      details,
      ipAddress,
    });
  } catch (err) {
    console.error('Audit log error:', err.message);
    return null;
  }
}

module.exports = { recordAudit };
