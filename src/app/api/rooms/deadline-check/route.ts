import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// GET /api/rooms/deadline-check - Check and lock rooms with passed deadlines
// This should be called periodically (e.g., every minute) by a cron job or on page load
export async function GET() {
  try {
    const now = new Date();

    // Find all OPEN rooms with deadline that has passed
    const roomsToLock = await prisma.room.findMany({
      where: {
        status: 'OPEN',
        deadline: {
          not: null,
          lt: now,
        },
      },
    });

    // Lock each room
    const lockedCount = await Promise.all(
      roomsToLock.map((room) =>
        prisma.room.update({
          where: { id: room.id },
          data: { status: 'LOCKED' },
        })
      )
    );

    return NextResponse.json({
      data: {
        lockedCount: lockedCount.length,
        lockedRooms: roomsToLock.map((r) => r.id),
      },
      error: null,
      message: `已锁定 ${lockedCount.length} 个已过截止时间的房间`,
    });
  } catch (err) {
    console.error('[rooms:deadline-check] 检查截止时间失败:', err);
    return NextResponse.json({
      data: null,
      error: err instanceof Error ? err.message : '未知错误',
      message: '检查截止时间失败',
    }, { status: 500 });
  }
}