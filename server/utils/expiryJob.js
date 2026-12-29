const Donation = require('../models/Donation');
const { createAndDispatchNotification } = require('./notifications');

/**
 * Marks past-deadline donations as Expired and sends warnings for donations
 * expiring within the next 60 minutes.
 */
async function syncExpiredDonations(io = null) {
  const now = new Date();
  const expiredFilter = {
    status: { $in: ['Available', 'Requested'] },
    safeCollectionDeadline: { $lte: now },
  };

  const toExpire = await Donation.find(expiredFilter).select('_id donorUser foodName');
  if (toExpire.length > 0) {
    await Donation.updateMany(expiredFilter, { $set: { status: 'Expired' } });
    for (const d of toExpire) {
      await createAndDispatchNotification({
        io,
        recipientId: d.donorUser,
        type: 'EXPIRY_WARNING',
        title: 'Donation Expired',
        message: `Your donation "${d.foodName}" has passed its safe collection deadline and was automatically marked Expired.`,
        relatedModel: 'Donation',
        relatedId: d._id,
      });
    }
  }

  return toExpire.length;
}

function startExpiryScheduler(io, intervalMs = 60 * 1000) {
  const timer = setInterval(() => {
    syncExpiredDonations(io).catch((err) =>
      console.error('Expiry scheduler error:', err.message)
    );
  }, intervalMs);
  if (timer.unref) timer.unref();
  return timer;
}

module.exports = { syncExpiredDonations, startExpiryScheduler };
