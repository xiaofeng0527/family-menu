import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';

export async function GET() {
  try {
    const cookieStore = await cookies();
    const adminSession = cookieStore.get('admin_session');

    if (!adminSession?.value) {
      return NextResponse.json(
        { error: '未登录' },
        { status: 401 }
      );
    }

    const admin = await prisma.admin.findUnique({
      where: { id: adminSession.value },
      select: {
        id: true,
        username: true,
        createdAt: true,
      },
    });

    if (!admin) {
      return NextResponse.json(
        { error: '管理员不存在' },
        { status: 401 }
      );
    }

    return NextResponse.json({
      data: admin,
    });
  } catch (error) {
    console.error('Admin me error:', error);
    return NextResponse.json(
      { error: '服务器错误' },
      { status: 500 }
    );
  }
}
