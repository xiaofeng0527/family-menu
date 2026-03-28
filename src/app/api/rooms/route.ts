import { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { nanoid } from 'nanoid';
import prisma from '@/lib/prisma';
import type { Room, CreateRoomInput } from '@/types';

// POST /api/rooms - Create a new room
export async function POST(request: NextRequest) {
  try {
    const body: CreateRoomInput = await request.json();

    if (!body.name || !body.creatorId) {
      return NextResponse.json({
        data: null,
        error: '缺少必填字段',
        message: '请提供房间名称和创建者ID',
      }, { status: 400 });
    }

    // Generate unique display code (6 characters)
    const displayCode = nanoid(6).toUpperCase();

    // Generate unique code using cuid
    const code = `${nanoid(10)}${Date.now()}`;

    const room = await prisma.room.create({
      data: {
        name: body.name,
        code,
        displayCode,
        creatorId: body.creatorId,
        isAdmin: body.creatorId, // Creator is initially the admin
        status: 'OPEN',
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({
      data: room as unknown as Room,
      error: null,
      message: '房间创建成功',
    }, { status: 201 });

  } catch (err) {
    console.error('[rooms:POST] 创建房间失败:', err);
    return NextResponse.json({
      data: null,
      error: err instanceof Error ? err.message : '未知错误',
      message: '创建房间失败，请稍后重试',
    }, { status: 500 });
  }
}

// GET /api/rooms - List all rooms (for admin)
export async function GET() {
  try {
    const rooms = await prisma.room.findMany({
      orderBy: { createdAt: 'desc' },
    });

    // Get counts manually
    const roomsWithCounts = await Promise.all(
      rooms.map(async (room) => {
        const [dishCount, orderCount] = await Promise.all([
          prisma.roomDish.count({ where: { roomId: room.id } }),
          prisma.order.count({ where: { roomId: room.id } }),
        ]);
        return {
          ...room,
          _count: {
            RoomDish: dishCount,
            orders: orderCount,
          },
        };
      })
    );

    return NextResponse.json({
      data: roomsWithCounts,
      error: null,
      message: '获取房间列表成功',
    });

  } catch (err) {
    console.error('[rooms:GET] 获取房间列表失败:', err);
    return NextResponse.json({
      data: null,
      error: err instanceof Error ? err.message : '未知错误',
      message: '获取房间列表失败',
    }, { status: 500 });
  }
}