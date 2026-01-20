import { Server } from 'socket.io';

export const initializeSocket = (httpServer) => {
    const io = new Server(httpServer, {
        cors: {
            origin: ["http://localhost:3000", "http://localhost:3001", "http://localhost:3002", "http://localhost:5173", "http://127.0.0.1:5173"],
            methods: ["GET", "POST"]
        }
    });

    // Store connected admin users
    const connectedAdmins = new Set();

    io.on('connection', (socket) => {
        console.log('🔌 Socket connected:', socket.id);

        // Join admin room if user is admin
        socket.on('join-admin', (userRole) => {
            if (userRole === 'admin') {
                socket.join('admin-room');
                connectedAdmins.add(socket.id);
                console.log('👑 Admin joined admin room. Total admins:', connectedAdmins.size);
            }
        });

        // Leave admin room
        socket.on('leave-admin', () => {
            socket.leave('admin-room');
            connectedAdmins.delete(socket.id);
            console.log('👋 Admin left admin room. Total admins:', connectedAdmins.size);
        });

        // Handle disconnect
        socket.on('disconnect', () => {
            connectedAdmins.delete(socket.id);
            console.log('❌ Socket disconnected:', socket.id);
        });
    });

    return io;
};

// Helper function to emit to admins
export const emitToAdmins = (io, event, data) => {
    io.to('admin-room').emit(event, data);
    console.log('📡 Emitted to admins:', event, data);
};

// Helper function to emit cryptocurrency updates
export const emitCryptocurrencyUpdate = (io, data) => {
    io.emit('cryptocurrencyUpdate', data);
    console.log('📈 Emitted cryptocurrency update:', data);
};

// Helper function to emit trade updates
export const emitTradeUpdate = (io, data) => {
    io.emit('tradeUpdate', data);
    console.log('💰 Emitted trade update:', data);
};
