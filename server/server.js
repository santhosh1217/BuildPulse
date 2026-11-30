import http from 'node:http';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { Server } from 'socket.io';
import { connectDB } from './config/db.js';
import { monitorEngine } from './services/monitorEngine.js';
import { formatTime } from './services/notifier.js';
import { Service } from './models/Service.js';

// Route imports
import authRoutes from './routes/authRoutes.js';
import serviceRoutes from './routes/serviceRoutes.js';
import historyRoutes from './routes/historyRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';

dotenv.config();

const app = express();
const server = http.createServer(app);

// Setup Socket.io for live updates
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH']
  }
});

monitorEngine.setIO(io);

// Middleware
app.use(cors());
app.use(express.json());

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/history', historyRoutes);
app.use('/api/settings', settingsRoutes);

const BUILD_TIME = process.env.BUILD_TIME || formatTime(new Date());

// Health check handler for direct server hits
async function healthHandler(req, res) {
  const isDbConnected = mongoose.connection.readyState === 1;
  const activeServices = isDbConnected
    ? await Service.countDocuments({ enabled: true }).catch(() => 0)
    : 0;

  const payload = {
    status: isDbConnected ? 'ok' : 'degraded',
    service: 'buildpulse-server',
    version: '1.0.0',
    buildTime: BUILD_TIME,
    timestamp: formatTime(new Date()),
    uptimeSeconds: Math.floor(process.uptime()),
    database: {
      status: isDbConnected ? 'connected' : 'disconnected',
      name: mongoose.connection.name || 'buildpulse'
    },
    monitoredServices: activeServices,
    nodeVersion: process.version,
    memory: {
      rssMB: Math.round(process.memoryUsage().rss / 1024 / 1024),
      heapUsedMB: Math.round(process.memoryUsage().heapUsed / 1024 / 1024)
    }
  };

  const statusCode = isDbConnected ? 200 : 503;
  res.status(statusCode).json(payload);
}

// Direct server root and health endpoints
app.get('/', healthHandler);
app.get('/health', healthHandler);
app.get('/api/health', healthHandler);

// Socket connection logger
io.on('connection', (socket) => {
  console.log(`🔌 WebSocket Client connected: ${socket.id}`);
  socket.on('disconnect', () => {
    console.log(`🔌 WebSocket Client disconnected: ${socket.id}`);
  });
});

const PORT = process.env.PORT || 5000;

// Connect to MongoDB and start server
async function startServer() {
  await connectDB();

  server.listen(PORT, () => {
    console.log(`\n======================================================`);
    console.log(`🚀 BuildPulse MERN API & WebSocket Server Running`);
    console.log(`   👉 Port: ${PORT}`);
    console.log(`   👉 Database: MongoDB connected`);
    console.log(`   👉 Real-time Engine: Socket.io active`);
    console.log(`======================================================\n`);

    // Start background monitor
    monitorEngine.start();
  });
}

startServer();
