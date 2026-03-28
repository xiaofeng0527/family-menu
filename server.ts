import { createServer } from 'http';
import { parse } from 'url';
import { existsSync } from 'fs';
import { join } from 'path';
import next from 'next';
import { Server } from 'socket.io';

const dev = process.env.NODE_ENV !== 'production';
const hostname = 'localhost';
const port = parseInt(process.env.PORT || '3000', 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const httpServer = createServer((req, res) => {
    const parsedUrl = parse(req.url!, true);

    // Serve static files from /uploads/* path
    if (parsedUrl.pathname?.startsWith('/uploads/')) {
      const filePath = join(process.cwd(), parsedUrl.pathname);
      if (existsSync(filePath)) {
        // Let Next.js handle the static file
        parsedUrl.pathname = parsedUrl.pathname;
      }
    }

    handle(req, res, parsedUrl);
  });

  const io = new Server(httpServer, {
    path: '/socket.io',
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
  });

  // Store io instance globally for API routes
  (global as Record<string, unknown>).socketio = io;

  // Socket.io 事件处理
  io.on('connection', (socket) => {
    console.log('[Socket.io] Client connected:', socket.id);

    // 加入房间
    socket.on('join-room', (roomCode: string, userId: string) => {
      socket.join(roomCode);
      console.log(`[Socket.io] User ${userId} joined room ${roomCode}`);
      io.to(roomCode).emit('user-joined', { userId, socketId: socket.id });
    });

    // 离开房间
    socket.on('leave-room', (roomCode: string, userId: string) => {
      socket.leave(roomCode);
      console.log(`[Socket.io] User ${userId} left room ${roomCode}`);
      io.to(roomCode).emit('user-left', { userId, socketId: socket.id });
    });

    // 菜品添加
    socket.on('dish-added', (roomCode: string, dish: unknown) => {
      socket.to(roomCode).emit('dish-added', dish);
    });

    // 菜品更新
    socket.on('dish-updated', (roomCode: string, dish: unknown) => {
      socket.to(roomCode).emit('dish-updated', dish);
    });

    // 菜品删除
    socket.on('dish-deleted', (roomCode: string, dishId: string) => {
      socket.to(roomCode).emit('dish-deleted', dishId);
    });

    // 点单提交
    socket.on('order-placed', (roomCode: string, order: unknown) => {
      socket.to(roomCode).emit('order-placed', order);
    });

    // 点单更新
    socket.on('order-updated', (roomCode: string, order: unknown) => {
      socket.to(roomCode).emit('order-updated', order);
    });

    // 房间锁定
    socket.on('room-locked', (roomCode: string) => {
      io.to(roomCode).emit('room-locked');
    });

    // 房间确认
    socket.on('room-confirmed', (roomCode: string) => {
      io.to(roomCode).emit('room-confirmed');
    });

    // 断开连接
    socket.on('disconnect', () => {
      console.log('[Socket.io] Client disconnected:', socket.id);
    });
  });

  httpServer.listen(port, () => {
    console.log(`> Ready on http://${hostname}:${port}`);
  });
});
