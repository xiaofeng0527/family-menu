'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { CountdownTimer } from '@/components/countdown-timer';
import type { Room, RoomStatus } from '@/types';

export default function AdminSettingsPage() {
  const searchParams = useSearchParams();
  const roomId = searchParams.get('roomId');

  const [room, setRoom] = useState<Room | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form state
  const [deadlineDate, setDeadlineDate] = useState('');
  const [deadlineTime, setDeadlineTime] = useState('');
  const [status, setStatus] = useState<RoomStatus>('OPEN');

  // Fetch room data
  const fetchRoom = useCallback(async () => {
    if (!roomId) {
      setLoading(false);
      return;
    }

    try {
      const res = await fetch(`/api/rooms/id/${roomId}`);
      const data = await res.json();

      if (data.error) {
        throw new Error(data.message || '获取房间信息失败');
      }

      setRoom(data.data);
      setStatus(data.data.status);

      // Set deadline form values
      if (data.data.deadline) {
        const deadline = new Date(data.data.deadline);
        setDeadlineDate(deadline.toISOString().split('T')[0]);
        setDeadlineTime(deadline.toTimeString().slice(0, 5));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '获取房间信息失败');
    } finally {
      setLoading(false);
    }
  }, [roomId]);

  useEffect(() => {
    fetchRoom();
  }, [fetchRoom]);

  // Check deadline on mount and periodically
  useEffect(() => {
    const checkDeadline = async () => {
      try {
        await fetch('/api/rooms/deadline-check');
      } catch {
        // Silently fail - deadline check is non-critical
      }
    };

    checkDeadline();
    const interval = setInterval(checkDeadline, 60000); // Check every minute
    return () => clearInterval(interval);
  }, []);

  // Handle deadline passed
  const handleDeadlinePassed = useCallback(() => {
    fetchRoom(); // Refresh room data to get updated status
    setSuccess('点菜已截止，房间已锁定');
  }, [fetchRoom]);

  // Save deadline
  const handleSaveDeadline = async () => {
    if (!roomId) return;

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      let deadline: string | null = null;

      if (deadlineDate && deadlineTime) {
        deadline = new Date(`${deadlineDate}T${deadlineTime}`).toISOString();
      }

      const res = await fetch(`/api/rooms/id/${roomId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deadline }),
      });

      const data = await res.json();

      if (data.error) {
        throw new Error(data.message || '保存截止时间失败');
      }

      setRoom(data.data);
      setSuccess('截止时间已保存');
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存截止时间失败');
    } finally {
      setSaving(false);
    }
  };

  // Update room status
  const handleUpdateStatus = async (newStatus: RoomStatus) => {
    if (!roomId) return;

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch(`/api/rooms/id/${roomId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });

      const data = await res.json();

      if (data.error) {
        throw new Error(data.message || '更新房间状态失败');
      }

      setRoom(data.data);
      setStatus(newStatus);

      const statusMessages: Record<RoomStatus, string> = {
        OPEN: '房间已开放点菜',
        LOCKED: '房间已锁定',
        CONFIRMED: '菜单已确认',
      };
      setSuccess(statusMessages[newStatus]);
    } catch (err) {
      setError(err instanceof Error ? err.message : '更新房间状态失败');
    } finally {
      setSaving(false);
    }
  };

  // Clear deadline
  const handleClearDeadline = async () => {
    if (!roomId) return;

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch(`/api/rooms/id/${roomId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deadline: null }),
      });

      const data = await res.json();

      if (data.error) {
        throw new Error(data.message || '清除截止时间失败');
      }

      setRoom(data.data);
      setDeadlineDate('');
      setDeadlineTime('');
      setSuccess('截止时间已清除');
    } catch (err) {
      setError(err instanceof Error ? err.message : '清除截止时间失败');
    } finally {
      setSaving(false);
    }
  };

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

  const statusColors: Record<RoomStatus, string> = {
    OPEN: 'bg-green-100 text-green-800',
    LOCKED: 'bg-yellow-100 text-yellow-800',
    CONFIRMED: 'bg-blue-100 text-blue-800',
  };

  const statusLabels: Record<RoomStatus, string> = {
    OPEN: '开放中',
    LOCKED: '已锁定',
    CONFIRMED: '已确认',
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-gray-900">{room.name}</h1>
              <p className="text-sm text-gray-500">房间码: {room.displayCode}</p>
            </div>
            <Link
              href={`/admin?roomId=${roomId}`}
              className="text-sm text-gray-500 hover:text-gray-700"
            >
              返回管理
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="space-y-6">
          {/* Status Card */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">房间状态</h2>

            <div className="flex items-center gap-4 mb-4">
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${statusColors[status]}`}>
                {statusLabels[status]}
              </span>

              {room.deadline && status === 'OPEN' && (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-500">剩余时间:</span>
                  <CountdownTimer
                    deadline={room.deadline}
                    onDeadlinePassed={handleDeadlinePassed}
                  />
                </div>
              )}
            </div>

            {/* Status Actions */}
            <div className="flex flex-wrap gap-3">
              {status === 'OPEN' && (
                <button
                  onClick={() => handleUpdateStatus('LOCKED')}
                  disabled={saving}
                  className="px-4 py-2 bg-yellow-600 text-white rounded-lg text-sm font-medium hover:bg-yellow-700 disabled:opacity-50"
                >
                  锁定房间（截止点菜）
                </button>
              )}

              {status === 'LOCKED' && (
                <>
                  <button
                    onClick={() => handleUpdateStatus('CONFIRMED')}
                    disabled={saving}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
                  >
                    确认菜单
                  </button>
                  <button
                    onClick={() => handleUpdateStatus('OPEN')}
                    disabled={saving}
                    className="px-4 py-2 bg-gray-600 text-white rounded-lg text-sm font-medium hover:bg-gray-700 disabled:opacity-50"
                  >
                    重新开放点菜
                  </button>
                </>
              )}

              {status === 'CONFIRMED' && (
                <button
                  onClick={() => handleUpdateStatus('OPEN')}
                  disabled={saving}
                  className="px-4 py-2 bg-gray-600 text-white rounded-lg text-sm font-medium hover:bg-gray-700 disabled:opacity-50"
                >
                  重新开放修改
                </button>
              )}
            </div>
          </div>

          {/* Deadline Settings */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">截止时间设置</h2>
            <p className="text-sm text-gray-500 mb-4">
              设置截止时间后，房间将在指定时间自动锁定，停止点菜。
            </p>

            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label htmlFor="deadlineDate" className="block text-sm font-medium text-gray-700 mb-1">
                  日期
                </label>
                <input
                  id="deadlineDate"
                  type="date"
                  value={deadlineDate}
                  onChange={(e) => setDeadlineDate(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
              </div>
              <div>
                <label htmlFor="deadlineTime" className="block text-sm font-medium text-gray-700 mb-1">
                  时间
                </label>
                <input
                  id="deadlineTime"
                  type="time"
                  value={deadlineTime}
                  onChange={(e) => setDeadlineTime(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleSaveDeadline}
                disabled={saving || !deadlineDate || !deadlineTime}
                className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50"
              >
                {saving ? '保存中...' : '保存截止时间'}
              </button>
              {room.deadline && (
                <button
                  onClick={handleClearDeadline}
                  disabled={saving}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
                >
                  清除截止时间
                </button>
              )}
            </div>
          </div>

          {/* Messages */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          {success && (
            <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
              {success}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}