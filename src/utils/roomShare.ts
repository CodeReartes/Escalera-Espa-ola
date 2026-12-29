import { getEffectiveBaseUrl } from './apiConfig';

const ROOM_CODE_PATTERN = /^[A-Z0-9]{4,8}$/;

export function normalizeRoomCode(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const clean = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  return ROOM_CODE_PATTERN.test(clean) ? clean : null;
}

export function buildRoomJoinUrl(roomCode: string): string {
  const clean = normalizeRoomCode(roomCode) || roomCode.trim().toUpperCase();
  const base =
    getEffectiveBaseUrl() ||
    (typeof window !== 'undefined' ? window.location.origin : '');
  return base ? `${base}/?sala=${encodeURIComponent(clean)}` : `/?sala=${encodeURIComponent(clean)}`;
}

export function buildWhatsAppInviteUrl(roomCode: string): string {
  const clean = normalizeRoomCode(roomCode) || roomCode.trim().toUpperCase();
  const joinUrl = buildRoomJoinUrl(clean);
  const text = `¡Sumate a mi mesa de Escalera Real!\nCódigo de sala: ${clean}\nEntrá directo acá: ${joinUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/**
 * Extracts a room code from either web query strings (?sala=ABCDE / ?room=ABCDE)
 * or Android deep links (escalerareal://sala/ABCDE).
 */
export function extractRoomCodeFromUrl(input: string): string | null {
  if (!input) return null;
  try {
    const normalized = input.startsWith('?')
      ? `https://escalerareal.local/${input}`
      : input;
    const parsed = new URL(normalized);

    const queryCode =
      parsed.searchParams.get('sala') || parsed.searchParams.get('room');
    const validQuery = normalizeRoomCode(queryCode);
    if (validQuery) return validQuery;

    // Handle escalerareal://sala/ABCDE
    if (parsed.protocol === 'escalerareal:') {
      const segments = [parsed.hostname, ...parsed.pathname.split('/')]
        .map((s) => s.trim())
        .filter(Boolean);
      if (segments[0]?.toLowerCase() === 'sala' && segments[1]) {
        return normalizeRoomCode(segments[1]);
      }
      if (segments.length === 1) {
        return normalizeRoomCode(segments[0]);
      }
    }

    // Handle https://domain/sala/ABCDE
    const pathMatch = parsed.pathname.match(/\/sala\/([A-Za-z0-9]{4,8})\/?$/i);
    if (pathMatch?.[1]) {
      return normalizeRoomCode(pathMatch[1]);
    }
  } catch {
    // Fallback regex for raw strings
    const match = input.match(/[?&](?:sala|room)=([A-Za-z0-9]{4,8})/i);
    if (match?.[1]) return normalizeRoomCode(match[1]);
  }
  return null;
}
