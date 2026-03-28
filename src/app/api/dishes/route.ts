import { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import type { Dish, CreateDishInput } from '@/types';

// GET /api/dishes - Get all public dishes, optionally filtered by room
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const roomId = searchParams.get('roomId');

    let dishes;

    if (roomId) {
      // Get dishes for a specific room (public dishes + room-specific dishes via RoomDish)
      dishes = await prisma.dish.findMany({
        where: {
          OR: [
            { isPublic: true },
            { RoomDish: { some: { roomId } } },
          ],
        },
        orderBy: [{ category: 'asc' }, { sortOrder: 'asc' }],
      });
    } else {
      // Get all public dishes
      dishes = await prisma.dish.findMany({
        where: { isPublic: true },
        orderBy: [{ category: 'asc' }, { sortOrder: 'asc' }],
      });
    }

    return NextResponse.json({
      data: dishes as unknown as Dish[],
      error: null,
      message: '获取菜品成功',
    });

  } catch (err) {
    console.error('[dishes:GET] 获取菜品失败:', err);
    return NextResponse.json({
      data: null,
      error: err instanceof Error ? err.message : '未知错误',
      message: '获取菜品失败',
    }, { status: 500 });
  }
}

// POST /api/dishes - Create dish(es) - supports batch
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Support both single dish and batch dishes
    const dishes = Array.isArray(body.dishes) ? body.dishes : [body];

    if (dishes.length === 0) {
      return NextResponse.json({
        data: null,
        error: '没有菜品数据',
        message: '请提供菜品信息',
      }, { status: 400 });
    }

    // Validate required fields for each dish
    for (const dish of dishes) {
      if (!dish.name || !dish.category) {
        return NextResponse.json({
          data: null,
          error: '缺少必填字段',
          message: '请提供菜品名称和分类',
        }, { status: 400 });
      }
    }

    // Create dishes (public by default, can be set to private with isPublic: false)
    const createdDishes = await prisma.dish.createMany({
      data: dishes.map((dish: CreateDishInput) => ({
        name: dish.name,
        imageUrl: dish.imageUrl || null,
        localPath: dish.localPath || null,
        category: dish.category,
        tags: dish.tags || '',
        price: dish.price || null,
        isPublic: dish.isPublic ?? true,
        validFrom: dish.validFrom ? new Date(dish.validFrom) : null,
        validTo: dish.validTo ? new Date(dish.validTo) : null,
        sortOrder: dish.sortOrder || 0,
        updatedAt: new Date(),
      })),
    });

    // Fetch created dishes
    const newDishes = await prisma.dish.findMany({
      where: {
        name: { in: dishes.map((d: CreateDishInput) => d.name) },
      },
      orderBy: { createdAt: 'desc' },
      take: createdDishes.count,
    });

    return NextResponse.json({
      data: newDishes as unknown as Dish[],
      error: null,
      message: `成功创建 ${createdDishes.count} 个菜品`,
    }, { status: 201 });

  } catch (err) {
    console.error('[dishes:POST] 创建菜品失败:', err);
    return NextResponse.json({
      data: null,
      error: err instanceof Error ? err.message : '未知错误',
      message: '创建菜品失败，请稍后重试',
    }, { status: 500 });
  }
}
