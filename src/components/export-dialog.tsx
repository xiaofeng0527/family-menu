'use client';

import { useState } from 'react';
import { exportElement, generatePreview, type ExportFormat, type ExportResolution } from '@/lib/export';

interface ExportDialogProps {
  targetRef: React.RefObject<HTMLElement | null>;
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ExportDialog({ targetRef, title, open, onOpenChange }: ExportDialogProps) {
  const [format, setFormat] = useState<ExportFormat>('png');
  const [resolution, setResolution] = useState<ExportResolution>('standard');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePreview = async () => {
    if (!targetRef.current) return;

    setLoading(true);
    setError(null);

    try {
      const url = await generatePreview(targetRef.current, resolution);
      setPreviewUrl(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : '生成预览失败');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    if (!targetRef.current) return;

    setLoading(true);
    setError(null);

    try {
      const filename = `${title.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`;
      await exportElement(targetRef.current, {
        format,
        resolution,
        filename,
      });
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : '导出失败');
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50"
        onClick={() => onOpenChange(false)}
      />

      {/* Dialog */}
      <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">导出 {title}</h2>
          <button
            onClick={() => onOpenChange(false)}
            className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="px-6 py-4 space-y-4">
          {/* Format Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              格式
            </label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="format"
                  value="png"
                  checked={format === 'png'}
                  onChange={() => setFormat('png')}
                  className="text-red-600 focus:ring-red-500"
                />
                <span className="text-sm text-gray-700">PNG 图片</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="format"
                  value="pdf"
                  checked={format === 'pdf'}
                  onChange={() => setFormat('pdf')}
                  className="text-red-600 focus:ring-red-500"
                />
                <span className="text-sm text-gray-700">PDF 文档</span>
              </label>
            </div>
          </div>

          {/* Resolution Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              分辨率
            </label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="resolution"
                  value="standard"
                  checked={resolution === 'standard'}
                  onChange={() => { setResolution('standard'); setPreviewUrl(null); }}
                  className="text-red-600 focus:ring-red-500"
                />
                <div>
                  <span className="text-sm text-gray-700 block">标准</span>
                  <span className="text-xs text-gray-500">适合手机分享</span>
                </div>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="resolution"
                  value="print"
                  checked={resolution === 'print'}
                  onChange={() => { setResolution('print'); setPreviewUrl(null); }}
                  className="text-red-600 focus:ring-red-500"
                />
                <div>
                  <span className="text-sm text-gray-700 block">高清</span>
                  <span className="text-xs text-gray-500">适合 A4 打印</span>
                </div>
              </label>
            </div>
          </div>

          {/* Preview Button */}
          <button
            onClick={handlePreview}
            disabled={loading}
            className="w-full py-2 px-4 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            {loading ? '生成中...' : '生成预览'}
          </button>

          {/* Preview Image */}
          {previewUrl && (
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <img
                src={previewUrl}
                alt="预览"
                className="w-full h-auto"
              />
            </div>
          )}

          {/* Error */}
          {error && (
            <p className="text-red-500 text-sm">{error}</p>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-gray-50 flex gap-3 justify-end">
          <button
            onClick={() => onOpenChange(false)}
            className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg"
          >
            取消
          </button>
          <button
            onClick={handleExport}
            disabled={loading}
            className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg disabled:opacity-50"
          >
            {loading ? '导出中...' : '导出'}
          </button>
        </div>
      </div>
    </div>
  );
}