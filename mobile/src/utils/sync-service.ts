import * as FileSystem from 'expo-file-system';
import { api } from '../api/client';
import {
  getPendingRecordings,
  removePendingRecording,
  updateRetryCount,
  isOnline,
  onConnectivityChange,
} from './offline-queue';

let isSyncing = false;

export async function syncPendingRecordings(): Promise<{ synced: number; remaining: number }> {
  if (isSyncing) return { synced: 0, remaining: 0 };
  const online = await isOnline();
  if (!online) return { synced: 0, remaining: 0 };

  isSyncing = true;
  let synced = 0;

  try {
    const pending = await getPendingRecordings();

    for (const rec of pending) {
      const stillOnline = await isOnline();
      if (!stillOnline) break;

      try {
        const base64Audio = await FileSystem.readAsStringAsync(rec.audioUri, {
          encoding: FileSystem.EncodingType.Base64,
        });

        const transcribeResult = await api.transcribe(base64Audio);

        if (transcribeResult.data?.text) {
          await api.createRecording({
            weekId: rec.weekId,
            promptIndex: rec.promptIndex,
            promptText: rec.promptText,
            transcription: transcribeResult.data.text,
            duration: rec.duration,
          });

          await removePendingRecording(rec.id);
          synced++;
        } else {
          await updateRetryCount(rec.id, rec.retryCount + 1);
        }
      } catch {
        await updateRetryCount(rec.id, rec.retryCount + 1);
      }
    }
  } finally {
    isSyncing = false;
  }

  const remaining = (await getPendingRecordings()).length;
  return { synced, remaining };
}

let cleanupListener: (() => void) | null = null;
let syncInterval: ReturnType<typeof setInterval> | null = null;

export function startAutoSync(onSyncComplete?: (result: { synced: number; remaining: number }) => void) {
  if (cleanupListener) return;

  setTimeout(async () => {
    const result = await syncPendingRecordings();
    if (result.synced > 0) {
      onSyncComplete?.(result);
    }
  }, 2000);

  cleanupListener = onConnectivityChange(async (online) => {
    if (online) {
      const result = await syncPendingRecordings();
      onSyncComplete?.(result);
    }
  });

  syncInterval = setInterval(async () => {
    const result = await syncPendingRecordings();
    if (result.synced > 0) {
      onSyncComplete?.(result);
    }
  }, 30000);
}

export function stopAutoSync() {
  if (cleanupListener) {
    cleanupListener();
    cleanupListener = null;
  }
  if (syncInterval) {
    clearInterval(syncInterval);
    syncInterval = null;
  }
}
