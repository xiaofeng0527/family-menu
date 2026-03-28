'use client';

import { useState } from 'react';
import { DishCard } from './dish-card';
import type { Dish } from '@/types';

const CATEGORY_ORDER = ['COLD', 'HOT', 'SOUP', 'STAPLE', 'DRINK', 'OTHER'];

interface DishListProps {
  dishes: Dish[];
  onEdit?: (dish: Dish) => void;
  onDelete?: (dish: Dish) => void;
  showActions?: boolean;
  emptyMessage?: string;
}

export function DishList({
  dishes,
  onEdit,
  onDelete,
  showActions = false,
  emptyMessage = '暂无菜品',
}: DishListProps) {
  const [filter, setFilter] = useState<string>('ALL');

  // Group dishes by category
  const groupedDishes = dishes.reduce<Record<string, Dish[]>>((acc, dish) => {
    const category = dish.category || 'OTHER';
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(dish);
    return acc;
  }, {});

  // Sort categories
  const sortedCategories = CATEGORY_ORDER.filter(
    (cat) => groupedDishes[cat]?.length > 0
  );

  // Filter dishes
  const filteredDishes =
    filter === 'ALL' ? dishes : dishes.filter((d) => d.category === filter);

  if (dishes.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filter */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setFilter('ALL')}
          className={`px-4 py-2 rounded-full text-sm font-medium ${
            filter === 'ALL'
              ? 'bg-red-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          全部 ({dishes.length})
        </button>
        {sortedCategories.map((category) => (
          <button
            key={category}
            onClick={() => setFilter(category)}
            className={`px-4 py-2 rounded-full text-sm font-medium ${
              filter === category
                ? 'bg-red-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {getCategoryLabel(category)} ({groupedDishes[category].length})
          </button>
        ))}
      </div>

      {/* Dish Grid */}
      {filter === 'ALL' ? (
        sortedCategories.map((category) => (
          <div key={category}>
            <h3 className="text-lg font-medium text-gray-900 mb-3">
              {getCategoryLabel(category)}
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {groupedDishes[category].map((dish) => (
                <DishCard
                  key={dish.id}
                  dish={dish}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  showActions={showActions}
                />
              ))}
            </div>
          </div>
        ))
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {filteredDishes.map((dish) => (
            <DishCard
              key={dish.id}
              dish={dish}
              onEdit={onEdit}
              onDelete={onDelete}
              showActions={showActions}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function getCategoryLabel(category: string): string {
  const labels: Record<string, string> = {
    COLD: '凉菜',
    HOT: '热菜',
    SOUP: '汤羹',
    STAPLE: '主食',
    DRINK: '饮品',
    OTHER: '其他',
  };
  return labels[category] || '其他';
}
