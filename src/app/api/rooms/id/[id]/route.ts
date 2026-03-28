import { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { emitToRoom } from '@/lib/socket-server';
import type { Room, UpdateRoomInput } from '@/types';

// GET /api/rooms/id/:id - Get room by ID
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json({
        data: null,
        error: '缺少房间ID',
        message: '请提供房间ID',
      }, { status: 400 });
    }

    const room = await prisma.room.findUnique({
      where: { id },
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
        message: '未找到该房间',
      }, { status: 404 });
    }

    return NextResponse.json({
      data: room as unknown as Room,
      error: null,
      message: '获取房间信息成功',
    });

  } catch (err) {
    console.error('[rooms/id/:id:GET] 获取房间失败:', err);
    return NextResponse.json({
      data: null,
      error: err instanceof Error ? err.message : '未知错误',
      message: '获取房间信息失败',
    }, { status: 500 });
  }
}

// PATCH /api/rooms/id/:id - Update room
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body: UpdateRoomInput = await request.json();

    if (!id) {
      return NextResponse.json({
        data: null,
        error: '缺少房间ID',
        message: '请提供房间ID',
      }, { status: 400 });
    }

    // Check if room exists
    const existingRoom = await prisma.room.findUnique({ where: { id } });
    if (!existingRoom) {
      return NextResponse.json({
        data: null,
        error: '房间不存在',
        message: '未找到该房间',
      }, { status: 404 });
    }

    // Build update data
    const updateData: UpdateRoomInput = {};
    if (body.name !== undefined) updateData.name = body.name;
    if (body.deadline !== undefined) updateData.deadline = body.deadline;
    if (body.status !== undefined) updateData.status = body.status;
    if (body.isAdmin !== undefined) updateData.isAdmin = body.isAdmin;

    const room = await prisma.room.update({
      where: { id },
      data: updateData,
    });

    // Emit socket event for real-time sync when status changes
    if (body.status === 'LOCKED') {
      emitToRoom(existingRoom.displayCode, 'room-locked');
    } else if (body.status === 'CONFIRMED') {
      emitToRoom(existingRoom.displayCode, 'room-confirmed');
    }

    return NextResponse.json({
      data: room as unknown as Room,
      error: null,
      message: '房间更新成功',
    });

  } catch (err) {
    console.error('[rooms/id/:id:PATCH] 更新房间失败:', err);
    return NextResponse.json({
      data: null,
      error: err instanceof Error ? err.message : '未知错误',
      message: '更新房间失败，请稍后重试',
    }, { status: 500 });
  }
}

// DELETE /api/rooms/id/:id - Delete room
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json({
        data: null,
        error: '缺少房间ID',
        message: '请提供房间ID',
      }, { status: 400 });
    }

    // Check if room exists
    const existingRoom = await prisma.room.findUnique({ where: { id } });
    if (!existingRoom) {
      return NextResponse.json({
        data: null,
        error: '房间不存在',
        message: '未找到该房间',
      }, { status: 404 });
    }

    await prisma.room.delete({ where: { id } });

    return NextResponse.json({
      data: null,
      error: null,
      message: '房间删除成功',
    });

  } catch (err) {
    console.error('[rooms/id/:id:DELETE] 删除房间失败:', err);
    return NextResponse.json({
      data: null,
      error: err instanceof Error ? err.message : '未知错误',
      message: '删除房间失败，请稍后重试',
    }, { status: 500 });
  }
}
