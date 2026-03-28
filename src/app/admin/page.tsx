'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import type { Room } from '@/types';

interface RoomWithCounts extends Room {
  _count?: {
    RoomDish: number;
    orders: number;
  };
}

export default function AdminDashboard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRoomId = searchParams.get('roomId');
  const [rooms, setRooms] = useState<RoomWithCounts[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<RoomWithCounts | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check and lock expired rooms on load
    fetch('/api/rooms/deadline-check').catch(console.error);
    fetchRooms();
  }, []);

  useEffect(() => {
    if (rooms.length > 0 && initialRoomId) {
      const room = rooms.find((r) => r.id === initialRoomId);
      if (room) {
        setSelectedRoom(room);
        localStorage.setItem('lastSelectedRoomId', room.id);
      }
    } else if (rooms.length > 0 && !selectedRoom) {
      // Try to use last selected room from localStorage
      const lastRoomId = localStorage.getItem('lastSelectedRoomId');
      const lastRoom = rooms.find((r) => r.id === lastRoomId);
      const roomToSelect = lastRoom || rooms[0];
      setSelectedRoom(roomToSelect);
      // Update URL
      const url = new URL(window.location.href);
      url.searchParams.set('roomId', roomToSelect.id);
      router.replace(url.pathname + url.search);
    }
  }, [rooms, initialRoomId, selectedRoom, router]);

  const handleSelectRoom = useCallback((room: RoomWithCounts) => {
    setSelectedRoom(room);
    // Save to localStorage
    localStorage.setItem('lastSelectedRoomId', room.id);
    // Update URL with selected roomId
    const url = new URL(window.location.href);
    url.searchParams.set('roomId', room.id);
    router.replace(url.pathname + url.search);
  }, [router]);

  const fetchRooms = async () => {
    try {
      const res = await fetch('/api/rooms');
      const data = await res.json();
      if (data.data) {
        setRooms(data.data);
        if (data.data.length > 0 && !selectedRoom) {
          setSelectedRoom(data.data[0]);
        }
      }
    } catch (err) {
      console.error('获取房间列表失败:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteRoom = async (roomId: string) => {
    if (!confirm('确定要删除这个房间吗？此操作不可恢复。')) return;

    try {
      const res = await fetch(`/api/rooms/id/${roomId}`, { method: 'DELETE' });
      if (res.ok) {
        setRooms((prev) => prev.filter((r) => r.id !== roomId));
        if (selectedRoom?.id === roomId) {
          setSelectedRoom(rooms.find((r) => r.id !== roomId) || null);
        }
      }
    } catch (err) {
      console.error('删除房间失败:', err);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">加载中...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">房间管理</h2>
        <Link
          href="/"
          className="px-4 py-2 text-sm text-red-600 border border-red-600 rounded-lg hover:bg-red-50"
        >
          创建新房
        </Link>
      </div>

      {rooms.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-8 text-center">
          <p className="text-gray-500 mb-4">还没有创建房间</p>
          <Link
            href="/"
            className="inline-block px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            立即创建
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Room List */}
          <div className="bg-white rounded-lg shadow">
            <div className="p-4 border-b">
              <h3 className="font-medium text-gray-900">房间列表</h3>
            </div>
            <ul className="divide-y">
              {rooms.map((room) => (
                <li
                  key={room.id}
                  className={`p-4 cursor-pointer hover:bg-gray-50 ${
                    selectedRoom?.id === room.id ? 'bg-red-50' : ''
                  }`}
                  onClick={() => handleSelectRoom(room)}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-gray-900">{room.name}</p>
                      <p className="text-sm text-gray-500 font-mono">
                        码: {room.displayCode}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-1 text-xs rounded-full ${
                        room.status === 'OPEN'
                          ? 'bg-green-100 text-green-800'
                          : room.status === 'LOCKED'
                          ? 'bg-yellow-100 text-yellow-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}
                    >
                      {room.status === 'OPEN'
                        ? '进行中'
                        : room.status === 'LOCKED'
                        ? '已截止'
                        : '已确认'}
                    </span>
                  </div>
                  <div className="mt-2 flex gap-4 text-sm text-gray-500">
                    <span>菜品: {room._count?.RoomDish || 0}</span>
                    <span>订单: {room._count?.orders || 0}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Room Details */}
          <div className="lg:col-span-2 bg-white rounded-lg shadow">
            {selectedRoom ? (
              <div className="p-6">
                <div className="flex items-start justify-between mb-6">
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">
                      {selectedRoom.name}
                    </h3>
                    <p className="text-gray-500 mt-1">
                      房间码:{' '}
                      <span className="font-mono font-medium">
                        {selectedRoom.displayCode}
                      </span>
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Link
                      href={`/admin/dishes?roomId=${selectedRoom.id}`}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                    >
                      管理菜品
                    </Link>
                    <button
                      onClick={() => handleDeleteRoom(selectedRoom.id)}
                      className="px-4 py-2 text-red-600 border border-red-600 rounded-lg hover:bg-red-50"
                    >
                      删除
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-500">房间状态</p>
                    <p className="font-medium text-gray-900">
                      {selectedRoom.status === 'OPEN'
                        ? '开放点菜中'
                        : selectedRoom.status === 'LOCKED'
                        ? '已截止'
                        : '已确认'}
                    </p>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-500">截止时间</p>
                    <p className="font-medium text-gray-900">
                      {selectedRoom.deadline
                        ? new Date(selectedRoom.deadline).toLocaleString('zh-CN')
                        : '未设置'}
                    </p>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-500">菜品数量</p>
                    <p className="font-medium text-gray-900">
                      {selectedRoom._count?.RoomDish || 0}
                    </p>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-500">订单数量</p>
                    <p className="font-medium text-gray-900">
                      {selectedRoom._count?.orders || 0}
                    </p>
                  </div>
                </div>

                <div className="border-t pt-4">
                  <p className="text-sm text-gray-500 mb-2">快速操作</p>
                  <div className="grid grid-cols-3 gap-2">
                    <Link
                      href={`/admin/orders?roomId=${selectedRoom.id}`}
                      className="px-3 py-2 text-center text-sm bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100"
                    >
                      点菜汇总
                    </Link>
                    <Link
                      href={`/admin/menu-export?roomId=${selectedRoom.id}`}
                      className="px-3 py-2 text-center text-sm bg-green-50 text-green-600 rounded-lg hover:bg-green-100"
                    >
                      菜单导出
                    </Link>
                    <Link
                      href={`/admin/settings?roomId=${selectedRoom.id}`}
                      className="px-3 py-2 text-center text-sm bg-yellow-50 text-yellow-600 rounded-lg hover:bg-yellow-100"
                    >
                      房间设置
                    </Link>
                  </div>
                </div>

                <div className="border-t pt-4 mt-4">
                  <p className="text-sm text-gray-500 mb-2">邀请链接</p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      readOnly
                      value={`${typeof window !== 'undefined' ? window.location.origin : ''}/menu/${selectedRoom.displayCode}`}
                      className="flex-1 px-3 py-2 border rounded-lg bg-gray-50 text-gray-600"
                    />
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(
                          `${typeof window !== 'undefined' ? window.location.origin : ''}/menu/${selectedRoom.displayCode}`
                        );
                      }}
                      className="px-4 py-2 text-gray-600 border rounded-lg hover:bg-gray-50"
                    >
                      复制
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-8 text-center text-gray-500">
                选择一个房间查看详情
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
