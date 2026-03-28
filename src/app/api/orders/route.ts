import { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import prisma from '@/lib/prisma';
import { emitToRoom } from '@/lib/socket-server';
import type { Order } from '@/types';

interface CreateOrderInput {
  roomId: string;
  dishIds: string[];
}

// POST /api/orders - Create or update order
export async function POST(request: NextRequest) {
  try {
    const body: CreateOrderInput = await request.json();
    const { roomId, dishIds } = body;

    if (!roomId) {
      return NextResponse.json({
        data: null,
        error: '缺少房间ID',
        message: '请提供房间ID',
      }, { status: 400 });
    }

    if (!dishIds || !Array.isArray(dishIds)) {
      return NextResponse.json({
        data: null,
        error: '缺少菜品ID列表',
        message: '请选择要点的菜品',
      }, { status: 400 });
    }

    // Get user session
    const cookieStore = await cookies();
    const userId = cookieStore.get('fm_session')?.value;

    if (!userId) {
      return NextResponse.json({
        data: null,
        error: '未登录',
        message: '请先加入房间',
      }, { status: 401 });
    }

    // Check room status - cannot order if room is LOCKED or CONFIRMED
    const room = await prisma.room.findUnique({
      where: { id: roomId },
    });

    if (!room) {
      return NextResponse.json({
        data: null,
        error: '房间不存在',
        message: '未找到该房间',
      }, { status: 404 });
    }

    if (room.status === 'LOCKED') {
      return NextResponse.json({
        data: null,
        error: '房间已锁定',
        message: '点菜已截止，无法修改',
      }, { status: 403 });
    }

    if (room.status === 'CONFIRMED') {
      return NextResponse.json({
        data: null,
        error: '菜单已确认',
        message: '菜单已确认，无法修改',
      }, { status: 403 });
    }

    // Get user session for nickname
    const session = await prisma.userSession.findFirst({
      where: { userId },
    });

    if (!session) {
      return NextResponse.json({
        data: null,
        error: '会话不存在',
        message: '会话已过期，请刷新页面',
      }, { status: 404 });
    }

    // Find or create order
    let order = await prisma.order.findFirst({
      where: { roomId, userId },
      include: { OrderItem: true },
    });

    if (order) {
      // Delete existing order items
      await prisma.orderItem.deleteMany({
        where: { orderId: order.id },
      });

      // Update existing order
      order = await prisma.order.update({
        where: { id: order.id },
        data: {
          updatedAt: new Date(),
        },
        include: { OrderItem: true },
      });
    } else {
      // Create new order
      order = await prisma.order.create({
        data: {
          roomId,
          userId,
          userName: session.nickName,
          updatedAt: new Date(),
          OrderItem: {
            create: [], // Will be added below
          },
        },
        include: { OrderItem: true },
      });
    }

    // Create new order items (verify dishes exist and are available for this room)
    if (dishIds.length > 0) {
      // First verify all dishIds actually exist in database
      const existingDishes = await prisma.dish.findMany({
        where: { id: { in: dishIds } },
        select: { id: true, isPublic: true },
      });

      const existingDishIds = new Set(existingDishes.map(d => d.id));
      const validDishIds = dishIds.filter(id => existingDishIds.has(id));

      if (validDishIds.length === 0) {
        return NextResponse.json({
          data: null,
          error: '菜品不存在',
          message: '选择的菜品无效',
        }, { status: 400 });
      }

      await prisma.orderItem.createMany({
        data: validDishIds.map((dishId) => ({
          orderId: order!.id,
          dishId,
        })),
      });
    }

    // Fetch updated order with items
    const updatedOrder = await prisma.order.findUnique({
      where: { id: order.id },
      include: {
        OrderItem: {
          include: {
            Dish: true,
          },
        },
      },
    });

    // Transform to match frontend expected format (items instead of OrderItem)
    const transformedOrder = updatedOrder ? {
      ...updatedOrder,
      items: updatedOrder.OrderItem,
    } : null;

    // Emit socket event for real-time sync
    emitToRoom(room.displayCode, 'order-updated', transformedOrder);

    return NextResponse.json({
      data: transformedOrder as unknown as Order,
      error: null,
      message: dishIds.length > 0 ? '点单已保存' : '已清空点单',
    });

  } catch (err) {
    console.error('[orders:POST] 创建订单失败:', err);
    return NextResponse.json({
      data: null,
      error: err instanceof Error ? err.message : '未知错误',
      message: '点单失败，请稍后重试',
    }, { status: 500 });
  }
}

// GET /api/orders - Get orders by room
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const roomId = searchParams.get('roomId');

    if (!roomId) {
      return NextResponse.json({
        data: null,
        error: '缺少房间ID',
        message: '请提供房间ID',
      }, { status: 400 });
    }

    const orders = await prisma.order.findMany({
      where: { roomId },
      include: {
        OrderItem: {
          include: {
            Dish: true,
          },
        },
        UserSession: {
          select: { nickName: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    // Transform to match frontend expected format (items instead of OrderItem)
    const transformedOrders = orders.map((order) => ({
      ...order,
      items: order.OrderItem,
    }));

    return NextResponse.json({
      data: transformedOrders,
      error: null,
      message: '获取订单成功',
    });

  } catch (err) {
    console.error('[orders:GET] 获取订单失败:', err);
    return NextResponse.json({
      data: null,
      error: err instanceof Error ? err.message : '未知错误',
      message: '获取订单失败',
    }, { status: 500 });
  }
}