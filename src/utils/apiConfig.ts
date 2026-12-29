/**
 * Resolves API and WebSocket URLs seamlessly across Web, PWA, and Android APK (Capacitor).
 *
 * - On Web / Cloud Run: leave VITE_API_BASE_URL empty so requests stay relative to window.location.
 * - On Android APK / Capacitor: set VITE_API_BASE_URL="https://tu-dominio.com" in .env
 *   so REST and WebSocket traffic connect directly to the live multiplayer server.
 */

const DEFAULT_APK_API_BASE_URL = 'https://escalera-espa-ola.onrender.com';

function normalizeBaseUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    return new URL(trimmed).origin;
  } catch {
    return trimmed.split(/[?#]/)[0].replace(/\/+$/, '');
  }
}

export const rawBaseUrl = normalizeBaseUrl(import.meta.env?.VITE_API_BASE_URL || '');

function isNativeCapacitorRuntime(): boolean {
  if (typeof window === 'undefined') return false;
  const proto = window.location.protocol;
  const host = window.location.hostname;
  const isCapacitor =
    proto === 'capacitor:' ||
    proto === 'ionic:' ||
    Boolean((window as any).Capacitor?.isNativePlatform?.());
  const isNativeLocalhost = (host === 'localhost' || host === '127.0.0.1') && !window.location.port;
  return isCapacitor || isNativeLocalhost;
}

export function getEffectiveBaseUrl(): string {
  if (rawBaseUrl) return rawBaseUrl;
  if (isNativeCapacitorRuntime()) return DEFAULT_APK_API_BASE_URL;
  return '';
}

export function isApkWithoutServerUrl(): boolean {
  return isNativeCapacitorRuntime() && !getEffectiveBaseUrl();
}

export function getMultiplayerConnectErrorMessage(defaultMsg: string): string {
  if (isApkWithoutServerUrl()) {
    return 'No se encontró la URL del servidor multijugador en el APK.';
  }
  return defaultMsg;
}

export function getApiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const baseUrl = getEffectiveBaseUrl();
  return baseUrl ? `${baseUrl}${normalizedPath}` : normalizedPath;
}

export function getMultiplayerWsUrl(): string {
  const baseUrl = getEffectiveBaseUrl();
  if (baseUrl) {
    try {
      const parsed = new URL(baseUrl);
      const wsProtocol = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
      return `${wsProtocol}//${parsed.host}/ws/multiplayer`;
    } catch {
      // Fallback to current origin if base URL is malformed
    }
  }
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/ws/multiplayer`;
}

/**
 * Detects whether the user enabled Data Saver or is on a very slow mobile connection.
 */
export function isLowDataConnection(): boolean {
  if (typeof navigator === 'undefined') return false;
  const conn = (navigator as any).connection || (navigator as any).mozConnection || (navigator as any).webkitConnection;
  if (!conn) return false;
  if (conn.saveData) return true;
  return conn.effectiveType === 'slow-2g' || conn.effectiveType === '2g';
}

export function getRecommendedPreloadConcurrency(): number {
  if (typeof navigator === 'undefined') return 3;
  const conn = (navigator as any).connection || (navigator as any).mozConnection || (navigator as any).webkitConnection;
  if (conn?.effectiveType === '3g') return 2;
  return 4;
}
