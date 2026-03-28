'use client';

import { useState, useRef } from 'react';
import type { Dish, DishCategory, CreateDishInput } from '@/types';

const CATEGORIES: { value: DishCategory; label: string }[] = [
  { value: 'COLD', label: '凉菜' },
  { value: 'HOT', label: '热菜' },
  { value: 'SOUP', label: '汤羹' },
  { value: 'STAPLE', label: '主食' },
  { value: 'DRINK', label: '饮品' },
  { value: 'OTHER', label: '其他' },
];

const TAG_OPTIONS = ['辣', '素食', '海鲜', '过敏'];

interface DishFormProps {
  initialData?: Dish;
  onSuccess?: (dish: Dish) => void;
  onCancel?: () => void;
}

export function DishForm({ initialData, onSuccess, onCancel }: DishFormProps) {
  const [name, setName] = useState(initialData?.name || '');
  const [category, setCategory] = useState<DishCategory>(initialData?.category || 'HOT');
  const [tags, setTags] = useState<string[]>(
    initialData?.tags ? initialData.tags.split(',').filter(Boolean) : []
  );
  const [price, setPrice] = useState<string>(initialData?.price?.toString() || '');
  const [isPublic, setIsPublic] = useState(initialData?.isPublic ?? true);
  const [imageUrl, setImageUrl] = useState(initialData?.imageUrl || '');
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleTagToggle = (tag: string) => {
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleImageUpload = async (file: File) => {
    setUploading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || '上传失败');
      }

      const data = await res.json();
      setImageUrl(data.data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : '上传失败');
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleImageUpload(file);
    }
  };

  const handleUrlSubmit = () => {
    if (imageUrl.trim()) {
      setError(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('请输入菜品名称');
      return;
    }

    setLoading(true);

    try {
      const dishData: CreateDishInput = {
        name: name.trim(),
        category,
        tags: tags.join(','),
        imageUrl: imageUrl || undefined,
        price: price ? parseFloat(price) : undefined,
        isPublic,
      };

      const url = initialData
        ? `/api/dishes/${initialData.id}`
        : '/api/dishes';
      const method = initialData ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dishData),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || '保存失败');
      }

      const data = await res.json();
      if (onSuccess) {
        onSuccess(data.data);
      }

      // Reset form if creating new
      if (!initialData) {
        setName('');
        setCategory('HOT');
        setTags([]);
        setPrice('');
        setImageUrl('');
        setIsPublic(true);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Image Upload */}
      <div>
        <label className="block text-sm font-medium mb-2">菜品图片</label>
        <div className="flex gap-4">
          <div className="flex-1">
            {imageUrl ? (
              <div className="relative">
                <img
                  src={imageUrl}
                  alt="Preview"
                  className="w-full h-40 object-cover rounded-lg"
                />
                <button
                  type="button"
                  onClick={() => setImageUrl('')}
                  className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full"
                >
                  ×
                </button>
              </div>
            ) : (
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                <p className="text-gray-500 text-sm">点击下方按钮上传图片</p>
              </div>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="px-4 py-2 text-sm bg-gray-100 rounded-lg hover:bg-gray-200 disabled:opacity-50"
            >
              {uploading ? '上传中...' : '本地上传'}
            </button>
          </div>
        </div>
        <div className="mt-2 flex gap-2">
          <input
            type="url"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="或输入图片URL"
            className="flex-1 px-3 py-2 border rounded-lg text-sm"
          />
          <button
            type="button"
            onClick={handleUrlSubmit}
            className="px-4 py-2 text-sm bg-gray-100 rounded-lg hover:bg-gray-200"
          >
            确认URL
          </button>
        </div>
      </div>

      {/* Name */}
      <div>
        <label htmlFor="name" className="block text-sm font-medium mb-2">
          菜品名称 *
        </label>
        <input
          id="name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="例如：红烧肉"
          className="w-full px-4 py-2 border rounded-lg"
          disabled={loading}
        />
      </div>

      {/* Category */}
      <div>
        <label className="block text-sm font-medium mb-2">分类 *</label>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.value}
              type="button"
              onClick={() => setCategory(cat.value)}
              className={`px-4 py-2 rounded-full text-sm font-medium ${
                category === cat.value
                  ? 'bg-red-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
              disabled={loading}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tags */}
      <div>
        <label className="block text-sm font-medium mb-2">标签</label>
        <div className="flex flex-wrap gap-2">
          {TAG_OPTIONS.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => handleTagToggle(tag)}
              className={`px-4 py-2 rounded-full text-sm font-medium ${
                tags.includes(tag)
                  ? 'bg-orange-500 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
              disabled={loading}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      {/* Price */}
      <div>
        <label htmlFor="price" className="block text-sm font-medium mb-2">
          价格（元）
        </label>
        <input
          id="price"
          type="number"
          step="0.01"
          min="0"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder="选填，例如：38.00"
          className="w-full px-4 py-2 border rounded-lg"
          disabled={loading}
        />
      </div>

      {/* Public */}
      <div className="flex items-center gap-2">
        <input
          id="isPublic"
          type="checkbox"
          checked={isPublic}
          onChange={(e) => setIsPublic(e.target.checked)}
          className="w-4 h-4"
          disabled={loading}
        />
        <label htmlFor="isPublic" className="text-sm font-medium text-gray-700">
          公开给所有房间（勾选后所有房间可用）
        </label>
      </div>

      {/* Error */}
      {error && <p className="text-red-500 text-sm">{error}</p>}

      {/* Actions */}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
        >
          {loading ? '保存中...' : initialData ? '更新' : '添加'}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-6 py-2 text-gray-600 border rounded-lg hover:bg-gray-50"
          >
            取消
          </button>
        )}
      </div>
    </form>
  );
}
