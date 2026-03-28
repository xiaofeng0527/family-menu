'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Room } from '@/types';

interface RoomCreateProps {
  onSuccess?: (room: Room) => void;
}

export function RoomCreate({ onSuccess }: RoomCreateProps) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [nickName, setNickName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('请输入房间名称');
      return;
    }

    setLoading(true);

    try {
      // Get or create session first
      const sessionRes = await fetch('/api/sessions');
      let userId: string | undefined;

      if (sessionRes.ok) {
        const sessionData = await sessionRes.json();
        userId = sessionData.data?.userId;
      }

      if (!userId) {
        // Create a new session with provided nick
        const createSessionRes = await fetch('/api/sessions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nickName: nickName.trim() || '管理员' }),
        });

        if (!createSessionRes.ok) {
          throw new Error('创建会话失败');
        }

        const createSessionData = await createSessionRes.json();
        userId = createSessionData.data?.userId;
      }

      // Create room
      const roomRes = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), creatorId: userId }),
      });

      if (!roomRes.ok) {
        const errorData = await roomRes.json();
        throw new Error(errorData.message || '创建房间失败');
      }

      const roomData = await roomRes.json();
      const room = roomData.data;

      if (onSuccess) {
        onSuccess(room);
      } else {
        // Navigate to admin dishes page
        router.push(`/admin?roomId=${room.id}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '创建房间失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-md space-y-4">
      <div>
        <label htmlFor="nickName" className="block text-sm font-medium mb-2">
          您的昵称
        </label>
        <input
          id="nickName"
          type="text"
          value={nickName}
          onChange={(e) => setNickName(e.target.value)}
          placeholder="例如：李四"
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
          disabled={loading}
        />
      </div>

      <div>
        <label htmlFor="roomName" className="block text-sm font-medium mb-2">
          房间名称
        </label>
        <input
          id="roomName"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="例如：2024春节家庭聚会"
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
          disabled={loading}
        />
      </div>

      {error && (
        <p className="text-red-500 text-sm">{error}</p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full py-3 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? '创建中...' : '创建房间'}
      </button>
    </form>
  );
}
