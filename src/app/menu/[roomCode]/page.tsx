'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import type { Room, Dish, ApiResponse } from '@/types';
import { useSocket } from '@/hooks/use-socket';
import { CountdownTimer } from '@/components/countdown-timer';
import { DishCard } from '@/components/dish-card';

interface OrderSummary {
  items: Array<{
    dishId: string;
    orderCount: number;
  }>;
}

const CATEGORY_LABELS: Record<string, string> = {
  COLD: '凉菜',
  HOT: '热菜',
  SOUP: '汤羹',
  STAPLE: '主食',
  DRINK: '饮品',
  OTHER: '其他',
};

export default function MenuPage() {
  const params = useParams();
  const roomCode = params.roomCode as string;

  const [room, setRoom] = useState<Room | null>(null);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [orderCounts, setOrderCounts] = useState<Record<string, number>>({});
  const [myOrderedDishIds, setMyOrderedDishIds] = useState<Set<string>>(new Set());
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [ordering, setOrdering] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showNickModal, setShowNickModal] = useState(false);
  const [nickName, setNickName] = useState('');

  // Socket connection
  const { socket, connected } = useSocket({
    roomCode,
    userId: userId || undefined,
    enabled: !!roomCode,
  });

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

      return data.data?.items || [];
    } catch (err) {
      throw err;
    }
  }, []);

  // Get user session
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

  // Create session with nickname
  const createSession = useCallback(async (nick: string) => {
    try {
      const res = await fetch('/api/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nickName: nick }),
      });

      if (!res.ok) {
        throw new Error('创建会话失败');
      }

      const data = await res.json();
      return data.data?.userId as string;
    } catch (err) {
      throw err;
    }
  }, []);

  // Fetch my orders
  const fetchMyOrders = useCallback(async (roomId: string, uid: string): Promise<Set<string>> => {
    try {
      const res = await fetch(`/api/orders?roomId=${roomId}`);
      const data = await res.json();

      if (data.error) return new Set<string>();

      const orders = data.data || [];
      const myOrder = orders.find((o: { userId: string }) => o.userId === uid);
      if (myOrder && myOrder.items && Array.isArray(myOrder.items)) {
        return new Set<string>(myOrder.items.map((item: { dishId: string }) => item.dishId));
      }
      return new Set<string>();
    } catch {
      return new Set<string>();
    }
  }, []);

  // Initial data load
  useEffect(() => {
    const loadData = async () => {
      if (!roomCode) return;

      setLoading(true);
      setError(null);

      try {
        // Get or create session
        const uid = await getSession();
        if (!uid) {
          setShowNickModal(true);
          setLoading(false);
          return;
        }
        setUserId(uid);

        // Fetch room
        const roomData = await fetchRoom(roomCode);
        if (!roomData) {
          setError('房间不存在');
          setLoading(false);
          return;
        }
        setRoom(roomData);

        // Fetch dishes and order counts
        const [dishesData, summaryItems, myOrders] = await Promise.all([
          fetchDishes(roomData.id),
          fetchOrderSummary(roomData.id),
          fetchMyOrders(roomData.id, uid),
        ]);

        setDishes(dishesData);
        setMyOrderedDishIds(myOrders);

        // Build order counts map
        const counts: Record<string, number> = {};
        summaryItems.forEach((item: { dishId: string; orderCount: number }) => {
          counts[item.dishId] = item.orderCount;
        });
        setOrderCounts(counts);
      } catch (err) {
        setError(err instanceof Error ? err.message : '加载失败');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [roomCode, fetchRoom, fetchDishes, fetchOrderSummary, fetchMyOrders, getSession]);

  // Socket event listeners
  useEffect(() => {
    if (!socket || !room) return;

    // Listen for order placed
    socket.on('order-placed', (order: unknown) => {
      const orderData = order as { items?: Array<{ dishId: string }> };
      if (orderData.items) {
        setOrderCounts((prev) => {
          const newCounts = { ...prev };
          orderData.items!.forEach((item) => {
            newCounts[item.dishId] = (newCounts[item.dishId] || 0) + 1;
          });
          return newCounts;
        });
      }
    });

    // Listen for order updated
    socket.on('order-updated', (order: unknown) => {
      const orderData = order as { userId?: string; items?: Array<{ dishId: string; dish?: { id: string } }> };
      if (orderData.userId === userId) {
        // Refresh my orders
        fetchMyOrders(room.id, userId).then(setMyOrderedDishIds);
      }
      // Refresh order counts
      fetchOrderSummary(room.id).then((items) => {
        const counts: Record<string, number> = {};
        items.forEach((item: { dishId: string; orderCount: number }) => {
          counts[item.dishId] = item.orderCount;
        });
        setOrderCounts(counts);
      });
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
  }, [socket, room, userId, fetchMyOrders, fetchOrderSummary]);

  // Handle nickname submit
  const handleNickSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nickName.trim()) return;

    try {
      const uid = await createSession(nickName.trim());
      setUserId(uid);
      setShowNickModal(false);

      // Reload data
      if (roomCode) {
        const roomData = await fetchRoom(roomCode);
        if (roomData) {
          setRoom(roomData);
          const [dishesData, summaryItems, myOrders] = await Promise.all([
            fetchDishes(roomData.id),
            fetchOrderSummary(roomData.id),
            fetchMyOrders(roomData.id, uid),
          ]);
          setDishes(dishesData);
          setMyOrderedDishIds(myOrders);
          const counts: Record<string, number> = {};
          summaryItems.forEach((item: { dishId: string; orderCount: number }) => {
            counts[item.dishId] = item.orderCount;
          });
          setOrderCounts(counts);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '创建会话失败');
    }
  };

  // Handle dish click (toggle order)
  const handleDishClick = async (dishId: string) => {
    if (!room || !userId) return;
    if (room.status !== 'OPEN') return;

    setOrdering(true);
    try {
      const newOrderedIds = new Set(myOrderedDishIds);
      if (newOrderedIds.has(dishId)) {
        newOrderedIds.delete(dishId);
      } else {
        newOrderedIds.add(dishId);
      }

      // Optimistic update
      setMyOrderedDishIds(newOrderedIds);

      // Submit order
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomId: room.id,
          dishIds: Array.from(newOrderedIds),
        }),
      });

      const data = await res.json();

      if (data.error) {
        throw new Error(data.message || '提交失败');
      }

      // Update order counts
      const summaryItems = await fetchOrderSummary(room.id);
      const counts: Record<string, number> = {};
      summaryItems.forEach((item: { dishId: string; orderCount: number }) => {
        counts[item.dishId] = item.orderCount;
      });
      setOrderCounts(counts);
    } catch (err) {
      setError(err instanceof Error ? err.message : '提交失败');
      // Revert optimistic update
      const currentOrder = await fetchMyOrders(room.id, userId);
      setMyOrderedDishIds(currentOrder);
    } finally {
      setOrdering(false);
    }
  };

  // Group dishes by category
  const groupedDishes = dishes.reduce((acc, dish) => {
    const category = dish.category;
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(dish);
    return acc;
  }, {} as Record<string, Dish[]>);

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

  return (
    <div className="min-h-screen bg-gradient-to-b from-red-50 to-white">
      {/* Nickname Modal */}
      {showNickModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-sm mx-4">
            <h2 className="text-xl font-bold text-gray-900 mb-4">请输入您的昵称</h2>
            <form onSubmit={handleNickSubmit}>
              <input
                type="text"
                value={nickName}
                onChange={(e) => setNickName(e.target.value)}
                placeholder="例如：张三"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg mb-4 focus:ring-2 focus:ring-red-500 focus:border-transparent"
                autoFocus
              />
              {error && <p className="text-red-500 text-sm mb-4">{error}</p>}
              <button
                type="submit"
                disabled={!nickName.trim()}
                className="w-full py-3 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 disabled:opacity-50"
              >
                开始点菜
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-gray-900">{room.name}</h1>
              <p className="text-sm text-gray-500">房间码: {room.displayCode}</p>
            </div>
            <div className="flex items-center gap-4">
              {room.deadline && room.status === 'OPEN' && (
                <div className="text-right">
                  <p className="text-xs text-gray-500">距截止</p>
                  <CountdownTimer deadline={room.deadline} />
                </div>
              )}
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
              <Link
                href={`/my-order/${roomCode}`}
                className="px-4 py-2 text-sm text-red-600 border border-red-600 rounded-lg hover:bg-red-50"
              >
                我的点单
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 py-8">
        {isLocked && (
          <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded-lg mb-6">
            {room.status === 'LOCKED' ? '点菜已截止，请等待管理员确认' : '菜单已确认，无法修改'}
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        {/* Dishes by Category */}
        {Object.entries(groupedDishes).map(([category, categoryDishes]) => (
          <div key={category} className="mb-8">
            <h2 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b border-gray-200">
              {CATEGORY_LABELS[category] || category} ({categoryDishes.length})
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {categoryDishes.map((dish) => {
                const isOrdered = myOrderedDishIds.has(dish.id);
                return (
                  <div
                    key={dish.id}
                    onClick={() => !ordering && handleDishClick(dish.id)}
                    className={`relative ${isLocked ? 'cursor-not-allowed opacity-75' : 'cursor-pointer'}`}
                  >
                    <DishCard
                      dish={dish}
                      orderCount={orderCounts[dish.id] || 0}
                    />
                    {isOrdered && !isLocked && (
                      <div className="absolute top-2 left-2 w-6 h-6 bg-red-600 rounded-full flex items-center justify-center">
                        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}

        {/* Empty State */}
        {dishes.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            <p>暂无菜品</p>
            <p className="text-sm mt-2">请等待管理员添加菜品</p>
          </div>
        )}

        {/* Connection Status */}
        <div className="fixed bottom-4 right-4">
          <div className={`flex items-center gap-2 px-3 py-2 rounded-full text-sm ${
            connected ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-500'
          }`}>
            <div className={`w-2 h-2 rounded-full ${connected ? 'bg-green-500' : 'bg-gray-400'}`} />
            {connected ? '在线' : '离线'}
          </div>
        </div>
      </main>
    </div>
  );
}
