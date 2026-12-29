const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const http = require('http');
const { Server } = require('socket.io');
const { connectDB } = require('./config/db');
const { createApp } = require('./app');
const { setupSockets } = require('./sockets');
const { startExpiryScheduler } = require('./utils/expiryJob');

const PORT = Number(process.env.PORT || 5000);
const useMemoryDb = process.argv.includes('--memory') || process.env.USE_IN_MEMORY_DB === 'true';

async function startServer() {
  let memoryServer = null;
  try {
    if (useMemoryDb) {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      console.warn('======================================================================');
      console.warn('[DEMO IN-MEMORY DB MODE] Starting temporary in-memory MongoDB...');
      console.warn('Data created in this session will NOT persist after server shutdown.');
      console.warn('Configure MONGODB_URI in server/.env for persistent MongoDB.');
      console.warn('======================================================================');
      memoryServer = await MongoMemoryServer.create();
      await connectDB(memoryServer.getUri());
      const { seedDemoRecords } = require('./seeds/seedDemoData');
      await seedDemoRecords();
    } else {
      await connectDB(process.env.MONGODB_URI);
      console.log('Connected to MongoDB successfully.');
    }

    const app = createApp();
    const server = http.createServer(app);

    const io = new Server(server, {
      cors: {
        origin: [
          process.env.CLIENT_URL || 'http://localhost:5173',
          'http://localhost:5173',
          'http://127.0.0.1:5173',
        ],
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
        credentials: true,
      },
    });

    app.set('io', io);
    setupSockets(io);
    startExpiryScheduler(io);

    server.listen(PORT, () => {
      console.log(`FoodBridge server listening on http://localhost:${PORT}`);
    });

    const shutdown = async () => {
      server.close(async () => {
        if (memoryServer) await memoryServer.stop();
        process.exit(0);
      });
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('Failed to start FoodBridge server:', err.message);
    console.error(
      'Ensure MongoDB is running and MONGODB_URI is configured in server/.env, or run "npm run dev:demo" for temporary in-memory demo mode.'
    );
    if (memoryServer) await memoryServer.stop().catch(() => {});
    process.exit(1);
  }
}

startServer();
