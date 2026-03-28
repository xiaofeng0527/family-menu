import { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import type { DishCategory } from '@/types';

export interface OrderSummaryItem {
  dishId: string;
  dishName: string;
  dishCategory: DishCategory;
  dishImageUrl: string | null;
  orderCount: number;
  orderUsers: string[];
}

export interface OrderSummary {
  roomId: string;
  roomName: string;
  roomStatus: string;
  totalDishes: number;
  totalOrders: number;
  items: OrderSummaryItem[];
}

// GET /api/orders/summary - Get order summary for a room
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

    // Get room info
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

    // Get dishes associated with this room (via RoomDish or isPublic)
    const dishes = await prisma.dish.findMany({
      where: {
        OR: [
          { isPublic: true },
          { RoomDish: { some: { roomId } } },
        ],
      },
      include: {
        OrderItem: {
          include: {
            Order: {
              select: { userName: true, userId: true },
            },
          },
        },
      },
      orderBy: [
        { category: 'asc' },
        { sortOrder: 'asc' },
      ],
    });

    // Build summary
    const summary: OrderSummary = {
      roomId,
      roomName: room.name,
      roomStatus: room.status,
      totalDishes: dishes.length,
      totalOrders: 0,
      items: [],
    };

    dishes.forEach((dish) => {
      const orderUsers = dish.OrderItem
        .map((item) => item.Order.userName)
        .filter((name, index, arr) => arr.indexOf(name) === index); // Deduplicate

      summary.items.push({
        dishId: dish.id,
        dishName: dish.name,
        dishCategory: dish.category as DishCategory,
        dishImageUrl: dish.imageUrl,
        orderCount: dish.OrderItem.length,
        orderUsers,
      });

      summary.totalOrders += dish.OrderItem.length;
    });

    return NextResponse.json({
      data: summary,
      error: null,
      message: '获取汇总成功',
    });

  } catch (err) {
    console.error('[orders/summary:GET] 获取汇总失败:', err);
    return NextResponse.json({
      data: null,
      error: err instanceof Error ? err.message : '未知错误',
      message: '获取汇总失败',
    }, { status: 500 });
  }
}
