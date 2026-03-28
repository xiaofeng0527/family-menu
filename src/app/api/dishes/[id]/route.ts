import { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import type { Dish, UpdateDishInput } from '@/types';

// GET /api/dishes/:id - Get single dish
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json({
        data: null,
        error: '缺少菜品ID',
        message: '请提供菜品ID',
      }, { status: 400 });
    }

    const dish = await prisma.dish.findUnique({
      where: { id },
      include: {
        _count: {
          select: { OrderItem: true },
        },
      },
    });

    if (!dish) {
      return NextResponse.json({
        data: null,
        error: '菜品不存在',
        message: '未找到该菜品',
      }, { status: 404 });
    }

    return NextResponse.json({
      data: dish as unknown as Dish,
      error: null,
      message: '获取菜品成功',
    });

  } catch (err) {
    console.error('[dishes/:id:GET] 获取菜品失败:', err);
    return NextResponse.json({
      data: null,
      error: err instanceof Error ? err.message : '未知错误',
      message: '获取菜品失败',
    }, { status: 500 });
  }
}

// PATCH /api/dishes/:id - Update dish
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body: UpdateDishInput = await request.json();

    if (!id) {
      return NextResponse.json({
        data: null,
        error: '缺少菜品ID',
        message: '请提供菜品ID',
      }, { status: 400 });
    }

    // Check if dish exists
    const existingDish = await prisma.dish.findUnique({ where: { id } });
    if (!existingDish) {
      return NextResponse.json({
        data: null,
        error: '菜品不存在',
        message: '未找到该菜品',
      }, { status: 404 });
    }

    // Build update data
    const updateData: UpdateDishInput = {};
    if (body.name !== undefined) updateData.name = body.name;
    if (body.imageUrl !== undefined) updateData.imageUrl = body.imageUrl;
    if (body.localPath !== undefined) updateData.localPath = body.localPath;
    if (body.category !== undefined) updateData.category = body.category;
    if (body.tags !== undefined) updateData.tags = body.tags;
    if (body.price !== undefined) updateData.price = body.price;
    if (body.isPublic !== undefined) updateData.isPublic = body.isPublic;
    if (body.validFrom !== undefined) updateData.validFrom = body.validFrom;
    if (body.validTo !== undefined) updateData.validTo = body.validTo;
    if (body.sortOrder !== undefined) updateData.sortOrder = body.sortOrder;

    // Add updatedAt
    const dish = await prisma.dish.update({
      where: { id },
      data: {
        ...updateData,
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({
      data: dish as unknown as Dish,
      error: null,
      message: '菜品更新成功',
    });

  } catch (err) {
    console.error('[dishes/:id:PATCH] 更新菜品失败:', err);
    return NextResponse.json({
      data: null,
      error: err instanceof Error ? err.message : '未知错误',
      message: '更新菜品失败，请稍后重试',
    }, { status: 500 });
  }
}

// DELETE /api/dishes/:id - Delete dish
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json({
        data: null,
        error: '缺少菜品ID',
        message: '请提供菜品ID',
      }, { status: 400 });
    }

    // Check if dish exists
    const existingDish = await prisma.dish.findUnique({ where: { id } });
    if (!existingDish) {
      return NextResponse.json({
        data: null,
        error: '菜品不存在',
        message: '未找到该菜品',
      }, { status: 404 });
    }

    await prisma.dish.delete({ where: { id } });

    return NextResponse.json({
      data: null,
      error: null,
      message: '菜品删除成功',
    });

  } catch (err) {
    console.error('[dishes/:id:DELETE] 删除菜品失败:', err);
    return NextResponse.json({
      data: null,
      error: err instanceof Error ? err.message : '未知错误',
      message: '删除菜品失败，请稍后重试',
    }, { status: 500 });
  }
}