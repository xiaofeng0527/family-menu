'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import type { ApiResponse, Room, Dish } from '@/types';

interface OrderItem {
  id: string;
  dishId: string;
  dish: Dish;
}

interface Order {
  id: string;
  userName: string;
  userId: string;
  items: OrderItem[];
  createdAt: string;
}

interface OrderSummary {
  items: Array<{
    dishId: string;
    dishName: string;
    dishCategory: string;
    dishImageUrl: string | null;
    orderCount: number;
    orderUsers: string[];
  }>;
  totalDishes: number;
  totalOrders: number;
}

const CATEGORY_LABELS: Record<string, string> = {
  COLD: '凉菜',
  HOT: '热菜',
  SOUP: '汤羹',
  STAPLE: '主食',
  DRINK: '饮品',
  OTHER: '其他',
};

export default function MyOrderPage() {
  const params = useParams();
  const roomCode = params.roomCode as string;

  const [room, setRoom] = useState<Room | null>(null);
  const [myOrder, setMyOrder] = useState<Order | null>(null);
  const [summary, setSummary] = useState<OrderSummary | null>(null);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Get session
  const getSession = useCallback(async () => {
    try {
      const res = await fetch('/api/sessions');
      if (res.ok) {
        const data = await res.json();
        return data.data?.userId as string | undefined;
      }
      return undefined;
    } catch {
      return undefined;
    }
  }, []);

  // Fetch room info
  const fetchRoom = useCallback(async (code: string) => {
    try {
      const res = await fetch(`/api/rooms/${code}`);
      const data: ApiResponse<Room> = await res.json();

      if (data.error) {
        throw new Error(data.message || '获取房间信息失败');
      }

      return data.data;
    } catch (err) {
      throw err;
    }
  }, []);

  // Fetch dishes
  const fetchDishes = useCallback(async (roomId: string) => {
    try {
      const res = await fetch(`/api/dishes?roomId=${roomId}`);
      const data: ApiResponse<Dish[]> = await res.json();

      if (data.error) {
        throw new Error(data.message || '获取菜品失败');
      }

      return data.data || [];
    } catch (err) {
      throw err;
    }
  }, []);

  // Fetch order summary
  const fetchOrderSummary = useCallback(async (roomId: string) => {
    try {
      const res = await fetch(`/api/orders/summary?roomId=${roomId}`);
      const data: ApiResponse<OrderSummary> = await res.json();

      if (data.error) {
        throw new Error(data.message || '获取点菜汇总失败');
      }

      return data.data;
    } catch (err) {
      throw err;
    }
  }, []);

  // Initial data load
  useEffect(() => {
    const loadData = async () => {
      if (!roomCode) return;

      setLoading(true);
      setError(null);

      try {
        // Get session
        const uid = await getSession();
        if (!uid) {
          setError('请先加入房间');
          setLoading(false);
          return;
        }

        // Fetch room
        const roomData = await fetchRoom(roomCode);
        if (!roomData) {
          setError('房间不存在');
          setLoading(false);
          return;
        }
        setRoom(roomData);

        // Fetch dishes and summary
        const [dishesData, summaryData] = await Promise.all([
          fetchDishes(roomData.id),
          fetchOrderSummary(roomData.id),
        ]);

        setDishes(dishesData);
        setSummary(summaryData);

        // Also fetch the full order
        const ordersRes = await fetch(`/api/orders?roomId=${roomData.id}`);
        const ordersData = await ordersRes.json();
        const orders: Order[] = ordersData.data || [];
        const myOrderData = orders.find((o) => o.userId === uid);
        setMyOrder(myOrderData || null);
      } catch (err) {
        setError(err instanceof Error ? err.message : '加载失败');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [roomCode, fetchRoom, fetchDishes, fetchOrderSummary, getSession]);

  // Cancel entire order
  const handleCancelOrder = async () => {
    if (!myOrder || !room) return;
    if (!confirm('确定要取消全部点单吗？')) return;

    setDeleting(true);
    setError(null);

    try {
      const res = await fetch(`/api/orders/${myOrder.id}`, {
        method: 'DELETE',
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || '取消失败');
      }

      setMyOrder(null);

      // Refresh summary
      const summaryData = await fetchOrderSummary(room.id);
      setSummary(summaryData);
    } catch (err) {
      setError(err instanceof Error ? err.message : '取消失败');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-red-50 to-white">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-red-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-500">加载中...</p>
        </div>
      </div>
    );
  }

  if (error && !room) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-red-50 to-white">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <Link href="/" className="text-gray-600 hover:underline">
            返回首页
          </Link>
        </div>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-red-50 to-white">
        <div className="text-center">
          <p className="text-gray-500 mb-4">房间不存在</p>
          <Link href="/" className="text-gray-600 hover:underline">
            返回首页
          </Link>
        </div>
      </div>
    );
  }

  const isLocked = room.status !== 'OPEN';

  // Get my ordered dishes
  const myOrderedDishes = myOrder?.items?.map((item) => item.dish).filter(Boolean) || [];

  // Group by category
  const groupedDishes = myOrderedDishes.reduce((acc, dish) => {
    const category = dish.category;
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(dish);
    return acc;
  }, {} as Record<string, Dish[]>);

  return (
    <div className="min-h-screen bg-gradient-to-b from-red-50 to-white">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-gray-900">{room.name}</h1>
              <p className="text-sm text-gray-500">我的点单</p>
            </div>
            <div className="flex items-center gap-4">
              <Link
                href={`/menu/${roomCode}`}
                className="px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                返回菜单
              </Link>
              <span
                className={`px-3 py-1 rounded-full text-sm font-medium ${
                  room.status === 'OPEN'
                    ? 'bg-green-100 text-green-800'
                    : room.status === 'LOCKED'
                    ? 'bg-yellow-100 text-yellow-800'
                    : 'bg-blue-100 text-blue-800'
                }`}
              >
                {room.status === 'OPEN' ? '点菜中' : room.status === 'LOCKED' ? '已截止' : '已确认'}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 py-8">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        {/* Summary Card */}
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">点单概览</h2>
            {myOrder && !isLocked && (
              <button
                onClick={handleCancelOrder}
                disabled={deleting}
                className="px-4 py-2 text-sm text-red-600 border border-red-600 rounded-lg hover:bg-red-50 disabled:opacity-50"
              >
                {deleting ? '取消中...' : '取消全部'}
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="p-4 bg-gray-50 rounded-lg text-center">
              <p className="text-2xl font-bold text-red-600">{myOrderedDishes.length}</p>
              <p className="text-sm text-gray-500">已点菜品</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-lg text-center">
              <p className="text-2xl font-bold text-red-600">{summary?.totalOrders || 0}</p>
              <p className="text-sm text-gray-500">房间总人次</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-lg text-center">
              <p className="text-2xl font-bold text-red-600">{dishes.length}</p>
              <p className="text-sm text-gray-500">房间总菜品</p>
            </div>
          </div>
        </div>

        {/* My Dishes by Category */}
        {myOrderedDishes.length > 0 ? (
          Object.entries(groupedDishes).map(([category, categoryDishes]) => (
            <div key={category} className="mb-8">
              <h3 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b border-gray-200">
                {CATEGORY_LABELS[category] || category} ({categoryDishes.length})
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {categoryDishes.map((dish) => (
                  <div key={dish.id} className="bg-white rounded-lg shadow-sm overflow-hidden">
                    <div className="aspect-square bg-gray-100 relative">
                      {dish.imageUrl ? (
                        <img
                          src={dish.imageUrl}
                          alt={dish.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-400">
                          <svg
                            className="w-12 h-12"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={1}
                              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                            />
                          </svg>
                        </div>
                      )}
                      <div className="absolute top-2 right-2 w-6 h-6 bg-red-600 rounded-full flex items-center justify-center">
                        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                    </div>
                    <div className="p-3">
                      <p className="font-medium text-gray-900 truncate">{dish.name}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        ) : (
          <div className="bg-white rounded-xl shadow-sm p-12 text-center">
            <div className="w-16 h-16 mx-auto mb-4 text-gray-300">
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">还没有点菜</h3>
            <p className="text-gray-500 mb-4">快去菜单选择你喜欢的菜品吧</p>
            <Link
              href={`/menu/${roomCode}`}
              className="inline-block px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700"
            >
              去点菜
            </Link>
          </div>
        )}

        {/* Other diners */}
        {summary && summary.items.some((item) => item.orderCount > 0) && (
          <div className="mt-8">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b border-gray-200">
              其他人的点单
            </h3>
            <div className="space-y-3">
              {summary.items
                .filter((item) => item.orderCount > 0 && item.orderUsers.length > 0)
                .map((item) => (
                  <div
                    key={item.dishId}
                    className="flex items-center justify-between p-3 bg-white rounded-lg shadow-sm"
                  >
                    <div className="flex items-center gap-3">
                      {item.dishImageUrl && (
                        <img
                          src={item.dishImageUrl}
                          alt={item.dishName}
                          className="w-10 h-10 object-cover rounded"
                        />
                      )}
                      <div>
                        <p className="font-medium text-gray-900">{item.dishName}</p>
                        <p className="text-sm text-gray-500">
                          {item.orderUsers.join('、')}
                        </p>
                      </div>
                    </div>
                    <span className="text-lg font-bold text-red-600">
                      {item.orderCount}
                    </span>
                  </div>
                ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
