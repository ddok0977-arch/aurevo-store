export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

export const clone = (value) => JSON.parse(JSON.stringify(value));

export const esc = (value) =>
  String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

export const money = (value) => `${Number(value || 0).toLocaleString('en-US')}₮`;

export const uid = (prefix = 'id') =>
  `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export const slugify = (value) =>
  String(value || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 48) || 'item';

/**
 * Merge saved data over the defaults. Arrays are replaced whole; objects merge
 * key by key so a new field added to siteData.js still appears for returning
 * visitors with older localStorage.
 */
export function deepMerge(base, override) {
  if (override === undefined) return clone(base);
  if (Array.isArray(base) || Array.isArray(override)) return clone(override);
  if (
    base && override &&
    typeof base === 'object' && typeof override === 'object'
  ) {
    const out = { ...clone(base) };
    for (const key of Object.keys(override)) {
      out[key] = key in base ? deepMerge(base[key], override[key]) : clone(override[key]);
    }
    return out;
  }
  return override;
}

export function downloadFile(filename, content, mime = 'application/json') {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2500);
}

/**
 * Read an uploaded image, downscale it inside the browser and return a compact
 * data URL that fits comfortably in localStorage.
 */
export function fileToImageDataURL(file, max = 1400, quality = 0.86) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Зөвхөн зургийн файл оруулна уу.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Файлыг уншиж чадсангүй.'));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error('Зургийг нээж чадсангүй.'));
      image.onload = () => {
        const scale = Math.min(1, max / Math.max(image.naturalWidth, image.naturalHeight));
        const width = Math.max(1, Math.round(image.naturalWidth * scale));
        const height = Math.max(1, Math.round(image.naturalHeight * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d');
        context.imageSmoothingQuality = 'high';
        context.drawImage(image, 0, 0, width, height);

        let data = canvas.toDataURL('image/webp', quality);
        if (!data.startsWith('data:image/webp')) {
          data = canvas.toDataURL('image/jpeg', quality);
        }
        resolve(data);
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function messengerOrderLink(socialUrl, text) {
  const url = String(socialUrl || '').trim();
  if (!url) return '';
  return `${url}${url.includes('?') ? '&' : '?'}text=${encodeURIComponent(text)}`;
}

export function instagramOrderLink(socialUrl) {
  const url = String(socialUrl || '').trim();
  const match = url.match(/instagram\.com\/([^/?#]+)/i);
  return match ? `https://ig.me/m/${match[1]}` : url;
}

export function bytesLabel(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}
