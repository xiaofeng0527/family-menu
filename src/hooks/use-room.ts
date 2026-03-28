'use client';

import { useState, useEffect, useCallback } from 'react';
import type { Room, ApiResponse } from '@/types';

interface UseRoomOptions {
  autoRefresh?: boolean;
  refreshInterval?: number;
}

interface UseRoomReturn {
  room: Room | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  updateRoom: (data: Partial<Room>) => Promise<void>;
}

export function useRoom(
  roomId: string | null,
  options: UseRoomOptions = {}
): UseRoomReturn {
  const { autoRefresh = false, refreshInterval = 30000 } = options;

  const [room, setRoom] = useState<Room | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRoom = useCallback(async () => {
    if (!roomId) {
      setLoading(false);
      return;
    }

    try {
      const res = await fetch(`/api/rooms/id/${roomId}`);
      const data: ApiResponse<Room> = await res.json();

      if (data.error) {
        throw new Error(data.message || '获取房间信息失败');
      }

      setRoom(data.data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : '获取房间信息失败');
    } finally {
      setLoading(false);
    }
  }, [roomId]);

  useEffect(() => {
    fetchRoom();
  }, [fetchRoom]);

  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(fetchRoom, refreshInterval);
    return () => clearInterval(interval);
  }, [autoRefresh, refreshInterval, fetchRoom]);

  const updateRoom = useCallback(async (data: Partial<Room>) => {
    if (!roomId) return;

    try {
      const res = await fetch(`/api/rooms/id/${roomId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      const result: ApiResponse<Room> = await res.json();

      if (result.error) {
        throw new Error(result.message || '更新房间失败');
      }

      setRoom(result.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : '更新房间失败');
      throw err;
    }
  }, [roomId]);

  return {
    room,
    loading,
    error,
    refresh: fetchRoom,
    updateRoom,
  };
}