const multer = require('multer');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
});

async function uploadBufferToPixelVault(file) {
  const rawUrl = (process.env.PIXELVAULT_API_URL || 'https://api.pixelvault.dev/v1/images').replace(/\/+$/, '');
  const endpoint = rawUrl.includes('/v1/images') ? rawUrl : `${rawUrl}/v1/images`;
  const apiKey = process.env.PIXELVAULT_API_KEY;

  if (!apiKey) {
    throw new Error('PIXELVAULT_API_KEY is not configured');
  }

  const formData = new FormData();
  const blob = new Blob([file.buffer], { type: file.mimetype || 'application/octet-stream' });
  formData.append('file', blob, file.originalname || 'upload.jpg');

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}` },
    body: formData,
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`PixelVault upload failed (${res.status}): ${text}`);
  }

  const data = await res.json();
  const url = data.url || data.cdn_url || data.secure_url || data.image?.url || data.data?.url;
  if (!url) {
    throw new Error(`PixelVault response missing URL: ${JSON.stringify(data)}`);
  }

  return url;
}

module.exports = { upload, uploadBufferToPixelVault };
