import { useState, useEffect, useCallback, useRef } from "react";
import { Cloud, CloudOff, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { api } from "@/lib/api";
import {
  isOnline,
  onConnectivityChange,
  getPendingRecordings,
  removePendingRecording,
  updateRetryCount,
  getPendingCount,
} from "@/lib/offline-queue";
import { toast } from "@/hooks/use-toast";

type SyncState = "online" | "offline" | "syncing" | "synced" | "error";

export function SyncStatus() {
  const [state, setSyncState] = useState<SyncState>(isOnline() ? "online" : "offline");
  const [pendingCount, setPendingCount] = useState(0);
  const isSyncing = useRef(false);

  const syncPending = useCallback(async () => {
    if (isSyncing.current || !isOnline()) return;
    isSyncing.current = true;

    const pending = await getPendingRecordings();
    if (pending.length === 0) {
      isSyncing.current = false;
      return;
    }

    setSyncState("syncing");
    let successCount = 0;

    for (const rec of pending) {
      if (!isOnline()) break;

      try {
        const transcribeResult = await api.transcribe(rec.audioBase64);
        if (transcribeResult.data?.text) {
          await api.createRecording({
            weekId: rec.weekId,
            promptIndex: rec.promptIndex,
            promptText: rec.promptText,
            transcription: transcribeResult.data.text,
            duration: rec.duration,
          });
          await removePendingRecording(rec.id!);
          successCount++;
        } else {
          await updateRetryCount(rec.id!, rec.retryCount + 1);
        }
      } catch {
        await updateRetryCount(rec.id!, rec.retryCount + 1);
      }
    }

    const remaining = await getPendingCount();
    setPendingCount(remaining);

    if (successCount > 0) {
      toast({
        title: "Sync Complete",
        description: `${successCount} recording${successCount > 1 ? "s" : ""} synced successfully.`,
      });
    }

    setSyncState(remaining > 0 ? "error" : isOnline() ? "synced" : "offline");
    isSyncing.current = false;

    if (remaining === 0) {
      setTimeout(() => setSyncState(isOnline() ? "online" : "offline"), 3000);
    }
  }, []);

  useEffect(() => {
    const cleanup = onConnectivityChange((online) => {
      setSyncState(online ? "online" : "offline");
      if (online) {
        setTimeout(syncPending, 1000);
      }
    });

    getPendingCount().then(setPendingCount);

    if (isOnline()) {
      syncPending();
    }

    const interval = setInterval(async () => {
      const count = await getPendingCount();
      setPendingCount(count);
      if (count > 0 && isOnline()) {
        syncPending();
      }
    }, 30000);

    return () => {
      cleanup();
      clearInterval(interval);
    };
  }, [syncPending]);

  if (state === "online" && pendingCount === 0) return null;

  return (
    <div
      className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
        state === "offline"
          ? "bg-amber-50 text-amber-700 border border-amber-200"
          : state === "syncing"
          ? "bg-blue-50 text-blue-700 border border-blue-200"
          : state === "synced"
          ? "bg-green-50 text-green-700 border border-green-200"
          : state === "error"
          ? "bg-red-50 text-red-700 border border-red-200"
          : "bg-slate-50 text-slate-600 border border-slate-200"
      }`}
      data-testid="sync-status"
    >
      {state === "offline" && (
        <>
          <CloudOff className="h-3.5 w-3.5" />
          <span>Offline{pendingCount > 0 ? ` · ${pendingCount} pending` : ""}</span>
        </>
      )}
      {state === "syncing" && (
        <>
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          <span>Syncing {pendingCount} recording{pendingCount !== 1 ? "s" : ""}...</span>
        </>
      )}
      {state === "synced" && (
        <>
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>All synced</span>
        </>
      )}
      {state === "error" && (
        <>
          <AlertCircle className="h-3.5 w-3.5" />
          <span>{pendingCount} failed to sync</span>
        </>
      )}
      {state === "online" && pendingCount > 0 && (
        <>
          <Cloud className="h-3.5 w-3.5" />
          <span>{pendingCount} pending</span>
        </>
      )}
    </div>
  );
}
