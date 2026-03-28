import { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { nanoid } from 'nanoid';
import prisma from '@/lib/prisma';
import type { UserSession } from '@/types';

const COOKIE_NAME = 'fm_session';
const COOKIE_MAX_AGE = 30 * 24 * 60 * 60; // 30 days

// POST /api/sessions - Create or get session
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const nickName = body.nickName?.trim();

    if (!nickName) {
      return NextResponse.json({
        data: null,
        error: '昵称不能为空',
        message: '请输入您的昵称',
      }, { status: 400 });
    }

    // Check for existing cookie
    const cookieStore = await cookies();
    const existingUserId = cookieStore.get(COOKIE_NAME)?.value;

    let userId: string;
    let session: Awaited<ReturnType<typeof prisma.userSession.findFirst>>;

    if (existingUserId) {
      // Existing user - update lastSeenAt
      session = await prisma.userSession.findFirst({
        where: { userId: existingUserId },
      });

      if (session) {
        userId = existingUserId;
        await prisma.userSession.update({
          where: { id: session.id },
          data: { nickName, lastSeenAt: new Date() },
        });
      } else {
        // Cookie exists but session not found - create new
        userId = existingUserId;
        session = await prisma.userSession.create({
          data: { userId, nickName, lastSeenAt: new Date() },
        });
      }
    } else {
      // New user - create session
      userId = nanoid();
      session = await prisma.userSession.create({
        data: { userId, nickName, lastSeenAt: new Date() },
      });
    }

    // Set cookie
    const response = NextResponse.json({
      data: { userId, session: session as unknown as UserSession },
      error: null,
      message: nickName ? `欢迎，${nickName}！` : '会话创建成功',
    });

    response.cookies.set(COOKIE_NAME, userId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: COOKIE_MAX_AGE,
      path: '/',
    });

    return response;

  } catch (err) {
    console.error('[sessions:POST] 创建会话失败:', err);
    return NextResponse.json({
      data: null,
      error: err instanceof Error ? err.message : '未知错误',
      message: '创建会话失败，请稍后重试',
    }, { status: 500 });
  }
}

// GET /api/sessions - Get current session
export async function GET() {
  try {
    const cookieStore = await cookies();
    const userId = cookieStore.get(COOKIE_NAME)?.value;

    if (!userId) {
      return NextResponse.json({
        data: null,
        error: '未找到会话',
        message: '请先创建会话',
      }, { status: 404 });
    }

    const session = await prisma.userSession.findFirst({
      where: { userId },
    });

    if (!session) {
      return NextResponse.json({
        data: null,
        error: '会话不存在',
        message: '会话已过期，请重新创建',
      }, { status: 404 });
    }

    return NextResponse.json({
      data: session as unknown as UserSession,
      error: null,
      message: '获取会话成功',
    });

  } catch (err) {
    console.error('[sessions:GET] 获取会话失败:', err);
    return NextResponse.json({
      data: null,
      error: err instanceof Error ? err.message : '未知错误',
      message: '获取会话失败',
    }, { status: 500 });
  }
}