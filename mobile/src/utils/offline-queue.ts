import * as FileSystem from 'expo-file-system';
import * as SecureStore from 'expo-secure-store';
import NetInfo from '@react-native-community/netinfo';

export interface PendingRecording {
  id: string;
  audioUri: string;
  weekId: number;
  promptIndex: number;
  promptText: string;
  weekTheme: string;
  duration: number;
  createdAt: string;
  retryCount: number;
}

const QUEUE_KEY = 'legacy_offline_queue';
const OFFLINE_AUDIO_DIR = `${FileSystem.documentDirectory}offline_audio/`;

async function ensureDir() {
  const info = await FileSystem.getInfoAsync(OFFLINE_AUDIO_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(OFFLINE_AUDIO_DIR, { intermediates: true });
  }
}

async function getQueue(): Promise<PendingRecording[]> {
  try {
    const data = await SecureStore.getItemAsync(QUEUE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

async function saveQueue(queue: PendingRecording[]): Promise<void> {
  await SecureStore.setItemAsync(QUEUE_KEY, JSON.stringify(queue));
}

export async function queueRecording(
  tempAudioUri: string,
  weekId: number,
  promptIndex: number,
  promptText: string,
  weekTheme: string,
  duration: number
): Promise<string> {
  await ensureDir();
  const id = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
  const persistedUri = `${OFFLINE_AUDIO_DIR}${id}.m4a`;

  await FileSystem.copyAsync({ from: tempAudioUri, to: persistedUri });

  const entry: PendingRecording = {
    id,
    audioUri: persistedUri,
    weekId,
    promptIndex,
    promptText,
    weekTheme,
    duration,
    createdAt: new Date().toISOString(),
    retryCount: 0,
  };

  const queue = await getQueue();
  queue.push(entry);
  await saveQueue(queue);
  return id;
}

export async function getPendingRecordings(): Promise<PendingRecording[]> {
  return getQueue();
}

export async function removePendingRecording(id: string): Promise<void> {
  const queue = await getQueue();
  const entry = queue.find(r => r.id === id);
  if (entry) {
    try {
      await FileSystem.deleteAsync(entry.audioUri, { idempotent: true });
    } catch {}
  }
  await saveQueue(queue.filter(r => r.id !== id));
}

export async function updateRetryCount(id: string, count: number): Promise<void> {
  const queue = await getQueue();
  const updated = queue.map(r => r.id === id ? { ...r, retryCount: count } : r);
  await saveQueue(updated);
}

export async function getPendingCount(): Promise<number> {
  const queue = await getQueue();
  return queue.length;
}

export async function isOnline(): Promise<boolean> {
  const state = await NetInfo.fetch();
  return !!(state.isConnected && state.isInternetReachable !== false);
}

export function onConnectivityChange(callback: (online: boolean) => void): () => void {
  const unsubscribe = NetInfo.addEventListener(state => {
    callback(!!(state.isConnected && state.isInternetReachable !== false));
  });
  return unsubscribe;
}
