'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ExportDialog } from '@/components/export-dialog';
import type { Room, Dish, ApiResponse } from '@/types';

const CATEGORY_LABELS: Record<string, string> = {
  COLD: '凉菜',
  HOT: '热菜',
  SOUP: '汤羹',
  STAPLE: '主食',
  DRINK: '饮品',
  OTHER: '其他',
};

export default function MenuExportPage() {
  const searchParams = useSearchParams();
  const roomId = searchParams.get('roomId');

  const [room, setRoom] = useState<Room | null>(null);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [exportOpen, setExportOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Fetch room and dishes data
  const fetchData = useCallback(async () => {
    if (!roomId) {
      setLoading(false);
      return;
    }

    try {
      // Fetch room data
      const roomRes = await fetch(`/api/rooms/id/${roomId}`);
      const roomData: ApiResponse<Room> = await roomRes.json();

      if (roomData.error) {
        throw new Error(roomData.message || '获取房间信息失败');
      }

      setRoom(roomData.data);

      // Fetch dishes
      const dishesRes = await fetch(`/api/dishes?roomId=${roomId}`);
      const dishesData: ApiResponse<Dish[]> = await dishesRes.json();

      if (dishesData.error) {
        throw new Error(dishesData.message || '获取菜品失败');
      }

      setDishes(dishesData.data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : '获取数据失败');
    } finally {
      setLoading(false);
    }
  }, [roomId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-gray-500">加载中...</div>
      </div>
    );
  }

  if (!roomId || !room) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <p className="text-gray-500 mb-4">未指定房间</p>
          <Link href="/" className="text-red-600 hover:underline">
            返回首页
          </Link>
        </div>
      </div>
    );
  }

  // Group dishes by category
  const groupedDishes = dishes.reduce((acc, dish) => {
    const category = dish.category;
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(dish);
    return acc;
  }, {} as Record<string, Dish[]>);

  const categoryOrder = ['COLD', 'HOT', 'SOUP', 'STAPLE', 'DRINK', 'OTHER'];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-5xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-gray-900">{room.name} - 菜单</h1>
              <p className="text-sm text-gray-500">房间码: {room.displayCode}</p>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={() => setExportOpen(true)}
                className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                导出菜单
              </button>
              <Link
                href={`/admin/orders?roomId=${roomId}`}
                className="text-sm text-gray-500 hover:text-gray-700"
              >
                查看汇总
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 py-8">
        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        {/* Menu Export Card */}
        <div
          ref={menuRef}
          className="bg-white rounded-xl shadow-sm p-8"
          style={{ minHeight: '600px' }}
        >
          {/* Header */}
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-gray-900">{room.name}</h2>
            <p className="text-gray-500 mt-1">菜单</p>
            <p className="text-sm text-gray-400 mt-1">
              共 {dishes.length} 道菜
            </p>
          </div>

          {/* Menu by Category */}
          {categoryOrder.map((category) => {
            const categoryDishes = groupedDishes[category];
            if (!categoryDishes || categoryDishes.length === 0) return null;

            return (
              <div key={category} className="mb-8">
                <h3 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b border-gray-200">
                  {CATEGORY_LABELS[category] || category} ({categoryDishes.length})
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {categoryDishes.map((dish) => (
                    <div
                      key={dish.id}
                      className="p-3 bg-gray-50 rounded-lg"
                    >
                      {dish.imageUrl && (
                        <img
                          src={dish.imageUrl}
                          alt={dish.name}
                          className="w-full h-32 object-cover rounded-lg mb-2"
                        />
                      )}
                      <p className="font-medium text-gray-900 text-center">{dish.name}</p>
                      {dish.tags && dish.tags.split(',').length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1 justify-center">
                          {dish.tags.split(',').map((tag, i) => (
                            <span
                              key={i}
                              className="text-xs px-2 py-0.5 bg-red-100 text-red-600 rounded"
                            >
                              {tag.trim()}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}

          {/* Empty State */}
          {dishes.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              暂无菜品
            </div>
          )}

          {/* Footer */}
          <div className="text-center text-sm text-gray-400 mt-8 pt-4 border-t border-gray-200">
            导出自 家庭点菜系统
          </div>
        </div>
      </main>

      {/* Export Dialog */}
      <ExportDialog
        targetRef={menuRef}
        title="菜单"
        open={exportOpen}
        onOpenChange={setExportOpen}
      />
    </div>
  );
}