const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export function resolvePhotoUrl(url) {
  if (!url) return '/placeholder.png';

  const cleaned = String(url).replace(/^https?:\/\/localhost:\d+(?=https?:\/\/)/i, '');
  if (/^https?:\/\//i.test(cleaned)) return cleaned;
  if (cleaned.startsWith('/uploads/')) return `${API_BASE}${cleaned}`;
  return cleaned;
}
