'use client';

import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import { AdminAuthProvider, useAdminAuth } from '@/components/admin-auth-provider';

const LAST_ROOM_KEY = 'lastSelectedRoomId';

function AdminHeader() {
  const { admin, logout, loading } = useAdminAuth();
  const [lastRoomId, setLastRoomId] = useState<string | null>(null);

  useEffect(() => {
    // Get last selected room from localStorage
    const saved = localStorage.getItem(LAST_ROOM_KEY);
    if (saved) setLastRoomId(saved);
  }, []);

  const handleRoomChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const roomId = e.target.value;
    if (roomId) {
      localStorage.setItem(LAST_ROOM_KEY, roomId);
      setLastRoomId(roomId);
    }
  };

  const ordersUrl = lastRoomId ? `/admin/orders?roomId=${lastRoomId}` : '/admin';
  const menuExportUrl = lastRoomId ? `/admin/menu-export?roomId=${lastRoomId}` : '/admin';
  const settingsUrl = lastRoomId ? `/admin/settings?roomId=${lastRoomId}` : '/admin';

  return (
    <header className="bg-white shadow-sm">
      <div className="max-w-7xl mx-auto px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-red-600">家庭点菜 · 管理端</h1>
          <nav className="flex gap-6 items-center">
            <Link href="/admin" className="text-gray-600 hover:text-red-600">
              仪表盘
            </Link>
            <Link href="/admin/dishes" className="text-gray-600 hover:text-red-600">
              菜品管理
            </Link>
            <Link href={ordersUrl} className="text-gray-600 hover:text-red-600">
              点菜汇总
            </Link>
            <Link href={menuExportUrl} className="text-gray-600 hover:text-red-600">
              菜单导出
            </Link>
            <Link href={settingsUrl} className="text-gray-600 hover:text-red-600">
              房间设置
            </Link>
            {!loading && admin && (
              <div className="flex items-center gap-4 ml-4 pl-4 border-l border-gray-200">
                <span className="text-sm text-gray-600">{admin.username}</span>
                <button
                  onClick={logout}
                  className="text-sm text-gray-500 hover:text-red-600"
                >
                  登出
                </button>
              </div>
            )}
          </nav>
        </div>
      </div>
    </header>
  );
}

function AdminLayoutContent({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-50">
      <AdminHeader />
      <main className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <Suspense fallback={<div className="text-gray-500">加载中...</div>}>
          {children}
        </Suspense>
      </main>
    </div>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AdminAuthProvider>
      <AdminLayoutContent>{children}</AdminLayoutContent>
    </AdminAuthProvider>
  );
}
