import { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { nanoid } from 'nanoid';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE = 5 * 1024 * 1024; // 5MB
const UPLOAD_DIR = join(process.cwd(), 'uploads');

interface UploadResult {
  url: string;
  localPath: string;
}

// Ensure upload directory exists
async function ensureUploadDir() {
  try {
    await mkdir(UPLOAD_DIR, { recursive: true });
  } catch {
    // Directory may already exist
  }
}

// POST /api/upload - Upload image
export async function POST(request: NextRequest) {
  try {
    await ensureUploadDir();

    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({
        data: null,
        error: '没有上传文件',
        message: '请选择要上传的图片',
      }, { status: 400 });
    }

    // Validate file type
    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json({
        data: null,
        error: '不支持的文件类型',
        message: '仅支持 JPG、PNG、WebP 格式',
      }, { status: 400 });
    }

    // Validate file size
    if (file.size > MAX_SIZE) {
      return NextResponse.json({
        data: null,
        error: '文件过大',
        message: '图片大小不能超过 5MB',
      }, { status: 400 });
    }

    // Generate unique filename
    const ext = file.name.split('.').pop() || 'jpg';
    const filename = `${nanoid()}-${Date.now()}.${ext}`;
    const filepath = join(UPLOAD_DIR, filename);

    // Write file
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    await writeFile(filepath, buffer);

    const result: UploadResult = {
      url: `/uploads/${filename}`,
      localPath: filepath,
    };

    return NextResponse.json({
      data: result,
      error: null,
      message: '上传成功',
    }, { status: 201 });

  } catch (err) {
    console.error('[upload:POST] 上传文件失败:', err);
    return NextResponse.json({
      data: null,
      error: err instanceof Error ? err.message : '未知错误',
      message: '上传失败，请稍后重试',
    }, { status: 500 });
  }
}