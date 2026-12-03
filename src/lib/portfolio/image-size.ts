// Intrinsic size of a diagram (SVG, PNG or WebP) read from its bytes, so the
// case study can set width/height and reserve space before the image loads
// (no layout shift). Returns null when the size can't be read.

export interface ImageSize {
  width: number;
  height: number;
}

const positive = (n: number) => Number.isFinite(n) && n > 0;

function svgSize(bytes: Uint8Array): ImageSize | null {
  const text = new TextDecoder().decode(bytes.subarray(0, 4096));
  const tag = /<svg\b[^>]*>/i.exec(text)?.[0];
  if (!tag) return null;
  const attr = (name: string) => new RegExp(`\\s${name}\\s*=\\s*["']([^"']*)["']`, 'i').exec(tag)?.[1];
  const px = (v: string | undefined) => (v && /^\s*[\d.]+\s*(px)?\s*$/.test(v) ? parseFloat(v) : NaN);
  const width = px(attr('width'));
  const height = px(attr('height'));
  if (positive(width) && positive(height)) return { width, height };
  const box = attr('viewBox')?.trim().split(/[\s,]+/).map(Number);
  if (box && box.length === 4 && positive(box[2]) && positive(box[3])) return { width: box[2], height: box[3] };
  return null;
}

function pngSize(b: Uint8Array): ImageSize | null {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (b.length < 24 || sig.some((v, i) => b[i] !== v)) return null;
  const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const size = { width: view.getUint32(16), height: view.getUint32(20) };
  return positive(size.width) && positive(size.height) ? size : null;
}

function webpSize(b: Uint8Array): ImageSize | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...b.subarray(from, to));
  if (b.length < 30 || ascii(0, 4) !== 'RIFF' || ascii(8, 12) !== 'WEBP') return null;
  const chunk = ascii(12, 16);
  const u24 = (i: number) => b[i] | (b[i + 1] << 8) | (b[i + 2] << 16);
  let size: ImageSize | null = null;
  if (chunk === 'VP8X') size = { width: u24(24) + 1, height: u24(27) + 1 };
  else if (chunk === 'VP8 ') size = { width: (b[26] | (b[27] << 8)) & 0x3fff, height: (b[28] | (b[29] << 8)) & 0x3fff };
  else if (chunk === 'VP8L') {
    const bits = b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24);
    size = { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  return size && positive(size.width) && positive(size.height) ? size : null;
}

export function imageSize(bytes: Uint8Array, ext: string): ImageSize | null {
  switch (ext.toLowerCase()) {
    case 'svg':
      return svgSize(bytes);
    case 'png':
      return pngSize(bytes);
    case 'webp':
      return webpSize(bytes);
    default:
      return null;
  }
}
