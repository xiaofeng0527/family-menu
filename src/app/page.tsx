'use client';

import { useState } from 'react';
import { RoomCreate } from '@/components/room-create';
import { RoomJoin } from '@/components/room-join';

export default function Home() {
  const [activeTab, setActiveTab] = useState<'create' | 'join'>('create');

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-8 bg-gradient-to-b from-red-50 to-white">
      <div className="w-full max-w-md">
        <header className="text-center mb-8">
          <h1 className="text-4xl font-bold text-red-600 mb-2">家庭点菜</h1>
          <p className="text-gray-600">创建或加入房间，开始点菜吧</p>
        </header>

        <div className="flex mb-6 bg-gray-100 rounded-lg p-1">
          <button
            onClick={() => setActiveTab('create')}
            className={`flex-1 py-2 px-4 rounded-md font-medium transition-colors ${
              activeTab === 'create'
                ? 'bg-white text-red-600 shadow'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            创建房间
          </button>
          <button
            onClick={() => setActiveTab('join')}
            className={`flex-1 py-2 px-4 rounded-md font-medium transition-colors ${
              activeTab === 'join'
                ? 'bg-white text-red-600 shadow'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            加入房间
          </button>
        </div>

        <div className="bg-white rounded-xl shadow-lg p-6">
          {activeTab === 'create' ? <RoomCreate /> : <RoomJoin />}
        </div>
      </div>
    </main>
  );
}
