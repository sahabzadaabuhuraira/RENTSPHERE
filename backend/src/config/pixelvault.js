const multer = require('multer');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
});

async function uploadBufferToPixelVault(file) {
  const baseUrl = (process.env.PIXELVAULT_API_URL || 'ttps://api.pixelvault.dev/v1/images').replace(/\/+$/, '');
  const apiKey = process.env.PIXELVAULT_API_KEY;

  if (!apiKey) {
    throw new Error('PIXELVAULT_API_KEY is not configured');
  }

  const formData = new FormData();
  const blob = new Blob([file.buffer], { type: file.mimetype || 'application/octet-stream' });
  formData.append('file', blob, file.originalname || 'upload.jpg');

  // Verify exact upload path & Bearer/header format against /openapi.json
  const res = await fetch(`${baseUrl}/uploads`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}` },
    body: formData,
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`PixelVault upload failed (${res.status}): ${text}`);
  }

  const data = await res.json();
  const url = data.url || data.cdn_url || data.secure_url;
  if (!url) {
    throw new Error('PixelVault response did not include an image URL');
  }

  return url;
}

module.exports = { upload, uploadBufferToPixelVault };
