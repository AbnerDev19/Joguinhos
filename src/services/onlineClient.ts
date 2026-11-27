import AsyncStorage from '@react-native-async-storage/async-storage';
import type { OnlineResponse, RoomSession } from './onlineTypes';

const host = process.env.EXPO_PUBLIC_SUPABASE_URL ?? 'https://whzklrxqbgvwacggeioz.supabase.co';
const publicKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const sessionKey = 'caos-sintonia-online-session-v1';

export async function sendOnline(body: Record<string, unknown>): Promise<OnlineResponse> {
  const response = await fetch(host.replace(/\/$/, '') + '/functions/v1/caos-sintonia', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(publicKey ? { apikey: publicKey } : {}) },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error ?? 'O servidor da sala está indisponível.');
  return result as OnlineResponse;
}

export async function restoreRoom(): Promise<RoomSession | null> {
  const value = await AsyncStorage.getItem(sessionKey);
  if (!value) return null;
  const session = JSON.parse(value) as Partial<RoomSession>;
  return typeof session.code === 'string' && typeof session.token === 'string' ? { code: session.code, token: session.token } : null;
}

export function storeRoom(session: RoomSession | null) {
  return session ? AsyncStorage.setItem(sessionKey, JSON.stringify(session)) : AsyncStorage.removeItem(sessionKey);
}
