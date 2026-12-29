const mongoose = require('mongoose');

let isTransactionSupported = null;

async function connectDB(uri) {
  const mongoUri = uri || process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error('MONGODB_URI is not defined in environment variables.');
  }
  const conn = await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 5000,
  });
  // Check whether deployment supports multi-document transactions (replica set / mongos)
  try {
    const admin = conn.connection.db.admin();
    const hello = await admin.command({ hello: 1 });
    isTransactionSupported = Boolean(hello.setName || hello.msg === 'isdbgrid');
  } catch {
    isTransactionSupported = false;
  }
  return conn;
}

/**
 * Runs work inside a MongoDB transaction when replica set / mongos is available.
 * On standalone local MongoDB instances, runs without a transaction while callers
 * still rely on atomic conditional MongoDB updates ($gte guards) to avoid race conditions.
 */
async function withOptionalTransaction(workFn) {
  if (!isTransactionSupported) {
    return workFn(null);
  }
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await workFn(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}

module.exports = { connectDB, withOptionalTransaction };
