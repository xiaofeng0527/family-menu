'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ExportDialog } from '@/components/export-dialog';
import { CountdownTimer } from '@/components/countdown-timer';
import { useSocket } from '@/hooks/use-socket';
import type { Room } from '@/types';
import type { OrderSummary, OrderSummaryItem } from '@/app/api/orders/summary/route';

const CATEGORY_LABELS: Record<string, string> = {
  COLD: '凉菜',
  HOT: '热菜',
  SOUP: '汤羹',
  STAPLE: '主食',
  DRINK: '饮品',
  OTHER: '其他',
};

export default function AdminOrdersPage() {
  const searchParams = useSearchParams();
  const roomId = searchParams.get('roomId');

  const [room, setRoom] = useState<Room | null>(null);
  const [summary, setSummary] = useState<OrderSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [exportOpen, setExportOpen] = useState(false);
  const summaryRef = useRef<HTMLDivElement>(null);

  // Socket connection
  const { socket, connected, joinRoom, leaveRoom } = useSocket({
    enabled: !!room?.displayCode,
  });

  // Fetch room and summary data
  const fetchData = useCallback(async () => {
    if (!roomId) {
      setLoading(false);
      return;
    }

    try {
      // Fetch room data
      const roomRes = await fetch(`/api/rooms/id/${roomId}`);
      const roomData = await roomRes.json();

      if (roomData.error) {
        throw new Error(roomData.message || '获取房间信息失败');
      }

      setRoom(roomData.data);

      // Fetch order summary
      const summaryRes = await fetch(`/api/orders/summary?roomId=${roomId}`);
      const summaryData = await summaryRes.json();

      if (summaryData.error) {
        throw new Error(summaryData.message || '获取汇总失败');
      }

      setSummary(summaryData.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : '获取数据失败');
    } finally {
      setLoading(false);
    }
  }, [roomId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Join socket room
  useEffect(() => {
    if (room?.displayCode) {
      joinRoom(room.displayCode, 'admin');
    }
    return () => {
      if (room?.displayCode) {
        leaveRoom(room.displayCode, 'admin');
      }
    };
  }, [room?.displayCode, joinRoom, leaveRoom]);

  // Socket event listeners
  useEffect(() => {
    if (!socket || !room) return;

    // Listen for order placed
    socket.on('order-placed', () => {
      fetchData();
    });

    // Listen for order updated
    socket.on('order-updated', () => {
      fetchData();
    });

    // Listen for room locked
    socket.on('room-locked', () => {
      setRoom((prev) => prev ? { ...prev, status: 'LOCKED' } : prev);
    });

    // Listen for room confirmed
    socket.on('room-confirmed', () => {
      setRoom((prev) => prev ? { ...prev, status: 'CONFIRMED' } : prev);
    });

    return () => {
      socket.off('order-placed');
      socket.off('order-updated');
      socket.off('room-locked');
      socket.off('room-confirmed');
    };
  }, [socket, room, fetchData]);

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

  const groupedItems = summary?.items.reduce((acc, item) => {
    const category = item.dishCategory;
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(item);
    return acc;
  }, {} as Record<string, OrderSummaryItem[]>) || {};

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-gray-900">{room.name} - 点菜汇总</h1>
              <p className="text-sm text-gray-500">房间码: {room.displayCode}</p>
            </div>
            <div className="flex items-center gap-4">
              {room.deadline && room.status === 'OPEN' && (
                <div className="text-right">
                  <p className="text-xs text-gray-500">距截止</p>
                  <CountdownTimer deadline={room.deadline} />
                </div>
              )}
              <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                room.status === 'OPEN' ? 'bg-green-100 text-green-800' :
                room.status === 'LOCKED' ? 'bg-yellow-100 text-yellow-800' :
                'bg-blue-100 text-blue-800'
              }`}>
                {room.status === 'OPEN' ? '开放中' :
                 room.status === 'LOCKED' ? '已锁定' : '已确认'}
              </div>
              <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-sm ${
                connected ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-500'
              }`}>
                <div className={`w-2 h-2 rounded-full ${connected ? 'bg-green-500' : 'bg-gray-400'}`} />
                {connected ? '实时' : '离线'}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 py-8">
        {/* Action Buttons */}
        <div className="flex gap-3 mb-6">
          <button
            onClick={() => setExportOpen(true)}
            className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            导出汇总
          </button>
          <Link
            href={`/admin/settings?roomId=${roomId}`}
            className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50"
          >
            房间设置
          </Link>
          <Link
            href={`/admin?roomId=${roomId}`}
            className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50"
          >
            菜品管理
          </Link>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        {/* Summary Export Card */}
        <div
          ref={summaryRef}
          className="bg-white rounded-xl shadow-sm p-8"
          style={{ minHeight: '400px' }}
        >
          {/* Header */}
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-gray-900">{room.name}</h2>
            <p className="text-gray-500 mt-1">点菜汇总</p>
            <p className="text-sm text-gray-400 mt-1">
              共 {summary?.totalDishes || 0} 道菜，{summary?.totalOrders || 0} 人次点菜
            </p>
          </div>

          {/* Summary by Category */}
          {Object.entries(groupedItems).map(([category, items]) => (
            <div key={category} className="mb-8">
              <h3 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b border-gray-200">
                {CATEGORY_LABELS[category] || category} ({items.length})
              </h3>
              <div className="space-y-3">
                {items.map((item) => (
                  <div
                    key={item.dishId}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      {item.dishImageUrl && (
                        <img
                          src={item.dishImageUrl}
                          alt={item.dishName}
                          className="w-12 h-12 object-cover rounded-lg"
                        />
                      )}
                      <div>
                        <p className="font-medium text-gray-900">{item.dishName}</p>
                        {item.orderUsers.length > 0 && (
                          <p className="text-sm text-gray-500">
                            {item.orderUsers.join('、')}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className={`text-lg font-bold ${
                        item.orderCount > 0 ? 'text-red-600' : 'text-gray-400'
                      }`}>
                        {item.orderCount}
                      </span>
                      <span className="text-sm text-gray-500">人</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}

          {/* Empty State */}
          {summary?.items.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              暂无菜品或点菜数据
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
        targetRef={summaryRef}
        title="点菜汇总"
        open={exportOpen}
        onOpenChange={setExportOpen}
      />
    </div>
  );
}