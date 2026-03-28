'use client';

import type { Dish } from '@/types';

const CATEGORY_LABELS: Record<string, string> = {
  COLD: '凉菜',
  HOT: '热菜',
  SOUP: '汤羹',
  STAPLE: '主食',
  DRINK: '饮品',
  OTHER: '其他',
};

const CATEGORY_COLORS: Record<string, string> = {
  COLD: 'bg-blue-100 text-blue-800',
  HOT: 'bg-red-100 text-red-800',
  SOUP: 'bg-yellow-100 text-yellow-800',
  STAPLE: 'bg-green-100 text-green-800',
  DRINK: 'bg-purple-100 text-purple-800',
  OTHER: 'bg-gray-100 text-gray-800',
};

interface DishCardProps {
  dish: Dish;
  orderCount?: number;
  onEdit?: (dish: Dish) => void;
  onDelete?: (dish: Dish) => void;
  showActions?: boolean;
}

export function DishCard({
  dish,
  orderCount = 0,
  onEdit,
  onDelete,
  showActions = false,
}: DishCardProps) {
  const tags = dish.tags ? dish.tags.split(',').filter(Boolean) : [];

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      {/* Image */}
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
              viewBox="0 0 24 24"
              stroke="currentColor"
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

        {/* Category Badge */}
        <span
          className={`absolute top-2 left-2 px-2 py-1 text-xs font-medium rounded ${
            CATEGORY_COLORS[dish.category] || CATEGORY_COLORS.OTHER
          }`}
        >
          {CATEGORY_LABELS[dish.category] || '其他'}
        </span>

        {/* Order Count Badge */}
        {orderCount > 0 && (
          <span className="absolute top-2 right-2 px-2 py-1 text-xs font-medium rounded bg-orange-500 text-white">
            {orderCount}人点
          </span>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        <div className="flex justify-between items-start">
          <h3 className="font-medium text-gray-900 truncate">{dish.name}</h3>
          {dish.price != null && (
            <span className="text-red-600 font-medium ml-2 shrink-0">
              ¥{dish.price}
            </span>
          )}
        </div>

        {/* Tags */}
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {tags.map((tag) => (
              <span
                key={tag}
                className="px-2 py-0.5 text-xs bg-gray-100 text-gray-600 rounded"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Actions */}
        {showActions && (
          <div className="flex gap-2 mt-3 pt-3 border-t">
            {onEdit && (
              <button
                onClick={() => onEdit(dish)}
                className="flex-1 px-3 py-1.5 text-sm text-gray-600 border rounded hover:bg-gray-50"
              >
                编辑
              </button>
            )}
            {onDelete && (
              <button
                onClick={() => onDelete(dish)}
                className="flex-1 px-3 py-1.5 text-sm text-red-600 border border-red-600 rounded hover:bg-red-50"
              >
                删除
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
