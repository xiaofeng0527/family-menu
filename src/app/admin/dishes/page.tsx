'use client';

import { useEffect, useState, useCallback } from 'react';
import { DishForm } from '@/components/dish-form';
import { DishList } from '@/components/dish-list';
import type { Dish, DishCategory } from '@/types';

export default function AdminDishesPage() {
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingDish, setEditingDish] = useState<Dish | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<DishCategory | 'ALL'>('ALL');

  // Fetch all public dishes on mount
  useEffect(() => {
    fetchDishes();
  }, []);

  const fetchDishes = async () => {
    try {
      const res = await fetch('/api/dishes');
      const data = await res.json();
      if (data.data) {
        setDishes(data.data);
      }
    } catch (err) {
      console.error('获取菜品列表失败:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDishSuccess = useCallback((dish: Dish) => {
    if (editingDish) {
      // Update existing dish in list
      setDishes((prev) =>
        prev.map((d) => (d.id === dish.id ? dish : d))
      );
      setEditingDish(null);
    } else {
      // Add new dish to list
      setDishes((prev) => [...prev, dish]);
    }
    setShowForm(false);
  }, [editingDish]);

  const handleEditDish = (dish: Dish) => {
    setEditingDish(dish);
    setShowForm(true);
  };

  const handleDeleteDish = async (dish: Dish) => {
    if (!confirm(`确定要删除「${dish.name}」吗？`)) return;

    try {
      const res = await fetch(`/api/dishes/${dish.id}`, { method: 'DELETE' });
      if (res.ok) {
        setDishes((prev) => prev.filter((d) => d.id !== dish.id));
      }
    } catch (err) {
      console.error('删除菜品失败:', err);
    }
  };

  const handleCancelForm = () => {
    setShowForm(false);
    setEditingDish(null);
  };

  const filteredDishes = categoryFilter === 'ALL'
    ? dishes
    : dishes.filter(d => d.category === categoryFilter);

  const categories: DishCategory[] = ['COLD', 'HOT', 'SOUP', 'STAPLE', 'DRINK', 'OTHER'];
  const categoryLabels: Record<DishCategory, string> = {
    COLD: '凉菜',
    HOT: '热菜',
    SOUP: '汤羹',
    STAPLE: '主食',
    DRINK: '饮品',
    OTHER: '其他',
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
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">公共菜品库</h2>
          <p className="text-gray-500 mt-1">
            共 {dishes.length} 个菜品
          </p>
        </div>
        <div className="flex gap-4 items-center">
          {/* Category Filter */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as DishCategory | 'ALL')}
            className="px-4 py-2 border rounded-lg"
          >
            <option value="ALL">全部分类</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {categoryLabels[cat]}
              </option>
            ))}
          </select>
          <button
            onClick={() => setShowForm(true)}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            添加菜品
          </button>
        </div>
      </div>

      {/* Add/Edit Form */}
      {showForm && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-medium mb-4">
            {editingDish ? '编辑菜品' : '添加新菜品'}
          </h3>
          <DishForm
            initialData={editingDish || undefined}
            onSuccess={handleDishSuccess}
            onCancel={handleCancelForm}
          />
        </div>
      )}

      {/* Dish List */}
      <div className="bg-white rounded-lg shadow p-6">
        <DishList
          dishes={filteredDishes}
          onEdit={handleEditDish}
          onDelete={handleDeleteDish}
          showActions
          emptyMessage="还没有菜品，点击上方「添加菜品」开始"
        />
      </div>
    </div>
  );
}
