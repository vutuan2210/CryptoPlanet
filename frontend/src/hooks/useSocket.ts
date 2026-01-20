import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';

export const useSocket = (userRole: string) => {
    const socketRef = useRef<Socket | null>(null);

    useEffect(() => {
        // Initialize socket connection
        socketRef.current = io('http://localhost:5000', {
            transports: ['websocket', 'polling']
        });

        const socket = socketRef.current;

        // Connect event
        socket.on('connect', () => {
            console.log('🔌 Connected to server:', socket.id);

            // Join admin room if user is admin
            if (userRole === 'admin') {
                socket.emit('join-admin', 'admin');
                console.log('👑 Joined admin room');
            }
        });

        // Disconnect event
        socket.on('disconnect', () => {
            console.log('❌ Disconnected from server');
        });

        // Error handling
        socket.on('connect_error', (error) => {
            console.error('🔌 Socket connection error:', error);
        });

        // Cleanup on unmount
        return () => {
            if (socketRef.current) {
                socketRef.current.emit('leave-admin');
                socketRef.current.disconnect();
            }
        };
    }, [userRole]);

    return socketRef.current;
};
