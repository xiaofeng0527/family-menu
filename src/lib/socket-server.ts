import { Server } from 'socket.io';

export function getSocketServer(): Server | null {
  if (process.env.NODE_ENV === 'production') {
    return (global as Record<string, unknown>).socketio as Server | null;
  }
  return (global as Record<string, unknown>).socketio as Server | null;
}

export function emitToRoom(roomCode: string, event: string, data?: unknown): void {
  const io = getSocketServer();
  if (io) {
    if (data !== undefined) {
      io.to(roomCode).emit(event, data);
    } else {
      io.to(roomCode).emit(event);
    }
  }
}