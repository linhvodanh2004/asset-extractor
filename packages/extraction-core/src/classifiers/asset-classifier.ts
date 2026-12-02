import { AssetType } from 'shared';

const extensionMap: Record<string, { type: AssetType; mimeType: string }> = {
  aac: { type: AssetType.AUDIO, mimeType: 'audio/aac' },
  avi: { type: AssetType.VIDEO, mimeType: 'video/x-msvideo' },
  bmp: { type: AssetType.IMAGE, mimeType: 'image/bmp' },
  css: { type: AssetType.STYLE, mimeType: 'text/css' },
  csv: { type: AssetType.DATA, mimeType: 'text/csv' },
  doc: { type: AssetType.DOCUMENT, mimeType: 'application/msword' },
  docx: { type: AssetType.DOCUMENT, mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
  flac: { type: AssetType.AUDIO, mimeType: 'audio/flac' },
  gif: { type: AssetType.IMAGE, mimeType: 'image/gif' },
  gz: { type: AssetType.ARCHIVE, mimeType: 'application/gzip' },
  html: { type: AssetType.DOCUMENT, mimeType: 'text/html' },
  ico: { type: AssetType.IMAGE, mimeType: 'image/x-icon' },
  jpeg: { type: AssetType.IMAGE, mimeType: 'image/jpeg' },
  jpg: { type: AssetType.IMAGE, mimeType: 'image/jpeg' },
  js: { type: AssetType.SCRIPT, mimeType: 'text/javascript' },
  json: { type: AssetType.DATA, mimeType: 'application/json' },
  m4a: { type: AssetType.AUDIO, mimeType: 'audio/mp4' },
  mp3: { type: AssetType.AUDIO, mimeType: 'audio/mpeg' },
  mp4: { type: AssetType.VIDEO, mimeType: 'video/mp4' },
  ogg: { type: AssetType.AUDIO, mimeType: 'audio/ogg' },
  pdf: { type: AssetType.DOCUMENT, mimeType: 'application/pdf' },
  png: { type: AssetType.IMAGE, mimeType: 'image/png' },
  rar: { type: AssetType.ARCHIVE, mimeType: 'application/vnd.rar' },
  svg: { type: AssetType.IMAGE, mimeType: 'image/svg+xml' },
  tar: { type: AssetType.ARCHIVE, mimeType: 'application/x-tar' },
  tif: { type: AssetType.IMAGE, mimeType: 'image/tiff' },
  tiff: { type: AssetType.IMAGE, mimeType: 'image/tiff' },
  ts: { type: AssetType.VIDEO, mimeType: 'video/mp2t' },
  txt: { type: AssetType.DOCUMENT, mimeType: 'text/plain' },
  wav: { type: AssetType.AUDIO, mimeType: 'audio/wav' },
  webm: { type: AssetType.VIDEO, mimeType: 'video/webm' },
  webp: { type: AssetType.IMAGE, mimeType: 'image/webp' },
  woff: { type: AssetType.FONT, mimeType: 'font/woff' },
  woff2: { type: AssetType.FONT, mimeType: 'font/woff2' },
  xls: { type: AssetType.DOCUMENT, mimeType: 'application/vnd.ms-excel' },
  xlsx: { type: AssetType.DOCUMENT, mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
  zip: { type: AssetType.ARCHIVE, mimeType: 'application/zip' },
};

export interface Classification {
  type: AssetType;
  extension: string | null;
  mimeType: string | null;
}

export function getExtension(value: string): string | null {
  try {
    const pathname = new URL(value).pathname;
    const match = pathname.match(/\.([a-z0-9]{1,12})$/i);
    return match?.[1]?.toLowerCase() ?? null;
  } catch {
    const match = value.split(/[?#]/)[0]?.match(/\.([a-z0-9]{1,12})$/i);
    return match?.[1]?.toLowerCase() ?? null;
  }
}

export function classifyAsset(value: string, hint?: AssetType): Classification {
  const extension = getExtension(value);
  const mapped = extension ? extensionMap[extension] : undefined;
  return {
    type: mapped?.type ?? hint ?? AssetType.UNKNOWN,
    extension,
    mimeType: mapped?.mimeType ?? null,
  };
}

export function assetName(value: string): string {
  try {
    const url = new URL(value);
    const lastSegment = url.pathname.split('/').filter(Boolean).at(-1);
    return decodeURIComponent(lastSegment || url.hostname);
  } catch {
    return value;
  }
}
