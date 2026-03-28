'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Room } from '@/types';

interface RoomJoinProps {
  onSuccess?: (room: Room) => void;
}

export function RoomJoin({ onSuccess }: RoomJoinProps) {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [nickName, setNickName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedCode = code.trim().toUpperCase();
    if (!trimmedCode) {
      setError('请输入房间码');
      return;
    }

    if (trimmedCode.length !== 6) {
      setError('房间码应为6位字符');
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
          body: JSON.stringify({ nickName: nickName.trim() || '访客' }),
        });

        if (!createSessionRes.ok) {
          throw new Error('创建会话失败');
        }

        const createSessionData = await createSessionRes.json();
        userId = createSessionData.data?.userId;
      }

      // Join room - verify room exists
      const roomRes = await fetch(`/api/rooms/${trimmedCode}`);

      if (!roomRes.ok) {
        const errorData = await roomRes.json();
        throw new Error(errorData.message || '房间不存在');
      }

      const roomData = await roomRes.json();
      const room = roomData.data;

      if (onSuccess) {
        onSuccess(room);
      } else {
        // Navigate to menu page
        router.push(`/menu/${room.displayCode}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '加入房间失败');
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
          placeholder="例如：张三"
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
          disabled={loading}
        />
      </div>

      <div>
        <label htmlFor="roomCode" className="block text-sm font-medium mb-2">
          房间码
        </label>
        <input
          id="roomCode"
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="输入6位房间码"
          maxLength={6}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg text-center text-xl tracking-widest font-mono focus:ring-2 focus:ring-red-500 focus:border-transparent"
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
        {loading ? '加入中...' : '加入房间'}
      </button>
    </form>
  );
}
