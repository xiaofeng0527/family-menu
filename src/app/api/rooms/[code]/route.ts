import { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import type { Room } from '@/types';

// GET /api/rooms/:code - Get room by displayCode
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await params;

    if (!code) {
      return NextResponse.json({
        data: null,
        error: '缺少房间码',
        message: '请提供房间码',
      }, { status: 400 });
    }

    const room = await prisma.room.findUnique({
      where: { displayCode: code.toUpperCase() },
      include: {
        RoomDish: {
          include: {
            Dish: true,
          },
          orderBy: {
            Dish: { sortOrder: 'asc' },
          },
        },
        _count: {
          select: { Order: true },
        },
      },
    });

    if (!room) {
      return NextResponse.json({
        data: null,
        error: '房间不存在',
        message: '未找到该房间，请检查房间码是否正确',
      }, { status: 404 });
    }

    return NextResponse.json({
      data: room as unknown as Room,
      error: null,
      message: '获取房间信息成功',
    });

  } catch (err) {
    console.error('[rooms/:code:GET] 获取房间失败:', err);
    return NextResponse.json({
      data: null,
      error: err instanceof Error ? err.message : '未知错误',
      message: '获取房间信息失败',
    }, { status: 500 });
  }
}
