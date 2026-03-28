'use client';

import { useEffect, useRef, useCallback, useState } from 'react';
import { io, Socket } from 'socket.io-client';

interface UseSocketOptions {
  roomCode?: string;
  userId?: string;
  enabled?: boolean;
}

interface UseSocketReturn {
  socket: Socket | null;
  connected: boolean;
  joinRoom: (roomCode: string, userId: string) => void;
  leaveRoom: (roomCode: string, userId: string) => void;
  emitOrderPlaced: (roomCode: string, order: unknown) => void;
  emitOrderUpdated: (roomCode: string, order: unknown) => void;
  emitDishAdded: (roomCode: string, dish: unknown) => void;
  emitDishUpdated: (roomCode: string, dish: unknown) => void;
  emitDishDeleted: (roomCode: string, dishId: string) => void;
  emitRoomLocked: (roomCode: string) => void;
  emitRoomConfirmed: (roomCode: string) => void;
}

export function useSocket(options: UseSocketOptions = {}): UseSocketReturn {
  const { roomCode, userId, enabled = true } = options;
  const socketRef = useRef<Socket | null>(null);
  const [connected, setConnected] = useState(false);

  // Initialize socket connection
  useEffect(() => {
    if (!enabled) return;

    // Create socket connection
    const socket = io({
      path: '/socket.io',
      transports: ['polling', 'websocket'],
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('[useSocket] Connected:', socket.id);
      setConnected(true);
    });

    socket.on('disconnect', () => {
      console.log('[useSocket] Disconnected');
      setConnected(false);
    });

    socket.on('connect_error', (error) => {
      console.error('[useSocket] Connection error:', error);
      setConnected(false);
    });

    // Auto-join room if roomCode and userId are provided
    if (roomCode && userId && enabled) {
      socket.emit('join-room', roomCode, userId);
    }

    return () => {
      if (roomCode && userId) {
        socket.emit('leave-room', roomCode, userId);
      }
      socket.disconnect();
      socketRef.current = null;
    };
  }, [enabled]);

  // Auto-join room when roomCode and userId become available
  useEffect(() => {
    if (!socketRef.current || !roomCode || !userId || !enabled) return;

    socketRef.current.emit('join-room', roomCode, userId);

    return () => {
      if (socketRef.current && roomCode && userId) {
        socketRef.current.emit('leave-room', roomCode, userId);
      }
    };
  }, [roomCode, userId, enabled]);

  const joinRoom = useCallback((code: string, uid: string) => {
    if (socketRef.current) {
      socketRef.current.emit('join-room', code, uid);
    }
  }, []);

  const leaveRoom = useCallback((code: string, uid: string) => {
    if (socketRef.current) {
      socketRef.current.emit('leave-room', code, uid);
    }
  }, []);

  const emitOrderPlaced = useCallback((code: string, order: unknown) => {
    if (socketRef.current) {
      socketRef.current.emit('order-placed', code, order);
    }
  }, []);

  const emitOrderUpdated = useCallback((code: string, order: unknown) => {
    if (socketRef.current) {
      socketRef.current.emit('order-updated', code, order);
    }
  }, []);

  const emitDishAdded = useCallback((code: string, dish: unknown) => {
    if (socketRef.current) {
      socketRef.current.emit('dish-added', code, dish);
    }
  }, []);

  const emitDishUpdated = useCallback((code: string, dish: unknown) => {
    if (socketRef.current) {
      socketRef.current.emit('dish-updated', code, dish);
    }
  }, []);

  const emitDishDeleted = useCallback((code: string, dishId: string) => {
    if (socketRef.current) {
      socketRef.current.emit('dish-deleted', code, dishId);
    }
  }, []);

  const emitRoomLocked = useCallback((code: string) => {
    if (socketRef.current) {
      socketRef.current.emit('room-locked', code);
    }
  }, []);

  const emitRoomConfirmed = useCallback((code: string) => {
    if (socketRef.current) {
      socketRef.current.emit('room-confirmed', code);
    }
  }, []);

  return {
    socket: socketRef.current,
    connected,
    joinRoom,
    leaveRoom,
    emitOrderPlaced,
    emitOrderUpdated,
    emitDishAdded,
    emitDishUpdated,
    emitDishDeleted,
    emitRoomLocked,
    emitRoomConfirmed,
  };
}
