import { BACKEND_ORIGIN } from './api';

const COVER_WIDTH = 400;
const COVER_HEIGHT = 572;

const normalizeCoverUrl = (coverUrl?: string | null) => {
  if (!coverUrl) {
    return null;
  }

  if (/^https?:\/\//i.test(coverUrl) || coverUrl.startsWith('data:')) {
    return coverUrl;
  }

  if (coverUrl.startsWith('/uploads/')) {
    return `${BACKEND_ORIGIN}${coverUrl}`;
  }

  return coverUrl;
};

const escapeXml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const splitTitle = (title: string) => {
  const normalized = title.trim().replace(/\s+/g, ' ');
  if (!normalized) {
    return ['Twilight', '새 작품'];
  }

  const chunks: string[] = [];
  let cursor = 0;

  while (cursor < normalized.length && chunks.length < 3) {
    chunks.push(normalized.slice(cursor, cursor + 10));
    cursor += 10;
  }

  return chunks;
};

const buildDefaultCoverSvg = (title: string) => {
  const titleLines = splitTitle(title);
  const lineGap = 52;
  const startY = 250 - ((titleLines.length - 1) * lineGap) / 2;
  const titleText = titleLines
    .map(
      (line, index) =>
        `<text x="200" y="${startY + index * lineGap}" text-anchor="middle" fill="#f8fbff" font-size="34" font-weight="700" font-family="Pretendard, Apple SD Gothic Neo, Noto Sans KR, sans-serif">${escapeXml(line)}</text>`
    )
    .join('');

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${COVER_WIDTH}" height="${COVER_HEIGHT}" viewBox="0 0 ${COVER_WIDTH} ${COVER_HEIGHT}">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#091329" />
          <stop offset="50%" stop-color="#17294d" />
          <stop offset="100%" stop-color="#2e5d77" />
        </linearGradient>
        <linearGradient id="glow" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#7D53DE" stop-opacity="0.95" />
          <stop offset="100%" stop-color="#34F6F2" stop-opacity="0.82" />
        </linearGradient>
      </defs>
      <rect width="${COVER_WIDTH}" height="${COVER_HEIGHT}" rx="30" fill="url(#bg)" />
      <circle cx="330" cy="110" r="140" fill="url(#glow)" opacity="0.22" />
      <circle cx="70" cy="520" r="120" fill="#7D53DE" opacity="0.16" />
      <path d="M0 418C88 352 166 336 260 366C320 386 368 380 400 348V572H0Z" fill="#050b18" opacity="0.62" />
      <rect x="36" y="36" width="328" height="500" rx="24" fill="none" stroke="rgba(255,255,255,0.14)" />
      <text x="200" y="118" text-anchor="middle" fill="#79e5ff" font-size="18" font-weight="600" font-family="Pretendard, Apple SD Gothic Neo, Noto Sans KR, sans-serif">TWILIGHT ORIGINAL</text>
      ${titleText}
    </svg>
  `;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

export const getNovelCoverSrc = (title: string, coverUrl?: string | null) =>
  normalizeCoverUrl(coverUrl) ?? buildDefaultCoverSvg(title);
