const jwt = require('jsonwebtoken');
const { getJwtSecret } = require('../middleware/auth');

function setupSockets(io) {
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (token) {
        const decoded = jwt.verify(token, getJwtSecret());
        socket.userId = decoded.id;
        socket.userRole = decoded.role;
      }
    } catch {
      // Allow public socket connection for disaster alerts / read-only updates
    }
    next();
  });

  io.on('connection', (socket) => {
    if (socket.userId) {
      socket.join(`user:${socket.userId}`);
    }
    if (socket.userRole) {
      socket.join(`role:${socket.userRole}`);
    }

    socket.on('pickup:join', (pickupId) => {
      if (pickupId) socket.join(`pickup:${pickupId}`);
    });

    socket.on('pickup:leave', (pickupId) => {
      if (pickupId) socket.leave(`pickup:${pickupId}`);
    });
  });
}

module.exports = { setupSockets };
