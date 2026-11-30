import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const runtime = 'nodejs';

const IMAGE_TYPES = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

export async function GET(_request, { params }) {
  const { filename } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/i.test(filename)) {
    return new Response('Not found', { status: 404 });
  }

  try {
    const image = await readFile(join(process.cwd(), '.data', 'uploads', 'merchants', filename));
    return new Response(image, {
      headers: {
        'Content-Type': IMAGE_TYPES[filename.split('.').pop().toLowerCase()],
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    if (error.code === 'ENOENT') return new Response('Not found', { status: 404 });
    console.error('Merchant photo read failed:', error);
    return new Response('Unable to read image', { status: 500 });
  }
}
