import { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import prisma from '@/lib/prisma';
import { emitToRoom } from '@/lib/socket-server';

// DELETE /api/orders/:id - Cancel order
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json({
        data: null,
        error: '缺少订单ID',
        message: '请提供订单ID',
      }, { status: 400 });
    }

    // Get user session
    const cookieStore = await cookies();
    const userId = cookieStore.get('fm_session')?.value;

    // Check if order exists
    const order = await prisma.order.findUnique({
      where: { id },
      include: { Room: true },
    });

    if (!order) {
      return NextResponse.json({
        data: null,
        error: '订单不存在',
        message: '未找到该订单',
      }, { status: 404 });
    }

    // Check room status - cannot delete if room is LOCKED or CONFIRMED
    if (order.Room.status === 'LOCKED') {
      return NextResponse.json({
        data: null,
        error: '房间已锁定',
        message: '点菜已截止，无法取消',
      }, { status: 403 });
    }

    if (order.Room.status === 'CONFIRMED') {
      return NextResponse.json({
        data: null,
        error: '菜单已确认',
        message: '菜单已确认，无法取消',
      }, { status: 403 });
    }

    // Check permission - only order owner or admin can delete
    if (order.userId !== userId && order.Room.creatorId !== userId) {
      return NextResponse.json({
        data: null,
        error: '无权限',
        message: '只有点单人才能取消',
      }, { status: 403 });
    }

    await prisma.order.delete({
      where: { id },
    });

    // Emit socket event for real-time sync
    emitToRoom(order.Room.displayCode, 'order-updated', { userId: order.userId });

    return NextResponse.json({
      data: null,
      error: null,
      message: '订单已取消',
    });

  } catch (err) {
    console.error('[orders/:id:DELETE] 删除订单失败:', err);
    return NextResponse.json({
      data: null,
      error: err instanceof Error ? err.message : '未知错误',
      message: '取消订单失败',
    }, { status: 500 });
  }
}