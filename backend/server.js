import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import app from './src/app.js';
import { initializeSocket } from './src/socket/socket.js';
import connectDB from './src/config/db.js';

const PORT = process.env.PORT || 5000;

// Connect to database
connectDB();

// Create HTTP server
const server = createServer(app);

// Initialize Socket.IO
const io = initializeSocket(server);

// Make io available to routes
app.set('io', io);

// Start server
server.listen(PORT, () => {
  console.log(`Backend running on port ${PORT}`);
  console.log(`Socket.IO server initialized`);
});
