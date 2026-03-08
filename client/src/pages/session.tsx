import { useState, useRef, useEffect } from "react";
import { Link, useRoute, useLocation } from "wouter";
import { weeks } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Mic, Square, ChevronRight, ChevronLeft, Upload, Save, Play, Pause, RotateCcw, Sparkles, MessageSquare, Loader2, AlertCircle, Edit2, Check, X, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { AnimatePresence, motion } from "framer-motion";
import { api } from "@/lib/api";
import { MediaUploader } from "@/components/media-uploader";
import { toast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";
import { SyncStatus } from "@/components/sync-status";
import { queueRecording, isOnline } from "@/lib/offline-queue";

interface SavedRecording {
  id: number;
  promptIndex: number;
  transcription: string | null;
  duration: number | null;
  followUpQuestion: string | null;
  createdAt?: string;
}

export default function Session() {
  const [, params] = useRoute("/session/:id");
  const [, setLocation] = useLocation();
  const weekId = parseInt(params?.id || "1");
  const week = weeks.find((w) => w.id === weekId) || weeks[0];
  
  const [currentPromptIndex, setCurrentPromptIndex] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [recordings, setRecordings] = useState<{[key: number]: boolean}>({});
  const [pendingAudioBlob, setPendingAudioBlob] = useState<Blob | null>(null);
  const [pendingDuration, setPendingDuration] = useState(0);
  
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [followUpQuestion, setFollowUpQuestion] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const [savedRecordings, setSavedRecordings] = useState<SavedRecording[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editedTranscription, setEditedTranscription] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState<number | null>(null);
  
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const recordingTimeRef = useRef(0);
  
  // Get recordings for the current prompt
  const currentPromptRecordings = savedRecordings.filter(r => r.promptIndex === currentPromptIndex);

  const handleMediaUpload = (files: File[]) => {
    toast({
      title: "Memories Saved",
      description: `Successfully added ${files.length} photos to this chapter.`,
    });
  };

  // Load saved recordings on mount
  useEffect(() => {
    const loadRecordings = async () => {
      try {
        const result = await api.getRecordings(weekId);
        if (result.data) {
          setSavedRecordings(result.data);
          // Mark which prompts have recordings
          const recordingsMap: {[key: number]: boolean} = {};
          result.data.forEach((r: SavedRecording) => {
            if (r.transcription) {
              recordingsMap[r.promptIndex] = true;
            }
          });
          setRecordings(recordingsMap);
        }
      } catch (err) {
        console.error("Failed to load recordings:", err);
      }
    };
    loadRecordings();
  }, [weekId]);

  // Reset editing state when prompt changes
  useEffect(() => {
    setEditingId(null);
    setEditedTranscription("");
    setError(null);
    setRecordingTime(0);
    setFollowUpQuestion(null);
  }, [currentPromptIndex]);

  useEffect(() => {
    if (isRecording && !isPaused) {
      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => {
          const next = prev + 1;
          recordingTimeRef.current = next;
          return next;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRecording, isPaused]);

  const startRecording = async () => {
    try {
      setError(null);
      setPendingAudioBlob(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        stream.getTracks().forEach(track => track.stop());
        streamRef.current = null;
        
        if (audioChunksRef.current.length === 0) {
          setError("No audio was recorded. Please try again.");
          return;
        }

        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setPendingAudioBlob(audioBlob);
        setPendingDuration(recordingTimeRef.current);
      };

      mediaRecorder.start(1000);
      setIsRecording(true);
      setIsPaused(false);
      setRecordingTime(0);
    } catch (err: any) {
      console.error("Failed to start recording:", err);
      setError("Could not access microphone. Please check permissions.");
      toast({
        title: "Microphone Error",
        description: "Could not access your microphone. Please check browser permissions.",
        variant: "destructive",
      });
    }
  };

  const pauseRecording = () => {
    if (mediaRecorderRef.current && isRecording && !isPaused) {
      mediaRecorderRef.current.pause();
      setIsPaused(true);
    }
  };

  const resumeRecording = () => {
    if (mediaRecorderRef.current && isRecording && isPaused) {
      mediaRecorderRef.current.resume();
      setIsPaused(false);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setIsPaused(false);
    }
  };

  const confirmSaveRecording = async () => {
    if (pendingAudioBlob) {
      await processRecording(pendingAudioBlob);
      setPendingAudioBlob(null);
    }
  };

  const discardRecording = () => {
    setPendingAudioBlob(null);
    setPendingDuration(0);
    setRecordingTime(0);
    toast({
      title: "Recording Discarded",
      description: "Your recording has been discarded.",
    });
  };

  const processRecording = async (audioBlob: Blob) => {
    setIsTranscribing(true);
    setError(null);

    try {
      const reader = new FileReader();
      reader.readAsDataURL(audioBlob);
      
      reader.onloadend = async () => {
        const base64Audio = (reader.result as string).split(',')[1];

        if (!isOnline()) {
          try {
            await queueRecording({
              audioBase64: base64Audio,
              weekId,
              promptIndex: currentPromptIndex,
              promptText: week.prompts[currentPromptIndex],
              duration: pendingDuration || recordingTime,
              createdAt: new Date().toISOString(),
              retryCount: 0,
            });
            setRecordings(prev => ({...prev, [currentPromptIndex]: true}));
            setIsTranscribing(false);
            toast({
              title: "Saved Offline",
              description: "Your recording will be transcribed and synced when you're back online.",
            });
          } catch (queueErr) {
            setError("Failed to save recording offline. Please try again.");
            setIsTranscribing(false);
          }
          return;
        }
        
        const transcribeResult = await api.transcribe(base64Audio);
        
        if (transcribeResult.error === "Not authenticated") {
          setLocation("/auth");
          return;
        }

        if (transcribeResult.error) {
          try {
            await queueRecording({
              audioBase64: base64Audio,
              weekId,
              promptIndex: currentPromptIndex,
              promptText: week.prompts[currentPromptIndex],
              duration: pendingDuration || recordingTime,
              createdAt: new Date().toISOString(),
              retryCount: 0,
            });
            setRecordings(prev => ({...prev, [currentPromptIndex]: true}));
            setIsTranscribing(false);
            toast({
              title: "Saved Offline",
              description: "Transcription failed, but your recording is saved locally. It will sync later.",
            });
          } catch {
            setError(transcribeResult.error);
            setIsTranscribing(false);
          }
          return;
        }

        if (transcribeResult.data?.text) {
          const newTranscription = transcribeResult.data.text;
          setRecordings(prev => ({...prev, [currentPromptIndex]: true}));
          setIsTranscribing(false);

          try {
            const saveResult = await api.createRecording({
              weekId,
              promptIndex: currentPromptIndex,
              promptText: week.prompts[currentPromptIndex],
              transcription: newTranscription,
              duration: pendingDuration || recordingTime,
            });
            if (saveResult.data) {
              setSavedRecordings(prev => [...prev, saveResult.data]);
              toast({
                title: "Response Saved",
                description: "Your recording has been transcribed and saved.",
              });
            } else if (saveResult.error) {
              console.error("Failed to save recording:", saveResult.error);
            }
          } catch (saveErr) {
            console.error("Failed to save recording:", saveErr);
          }

          if (!followUpQuestion) {
            await triggerAIAnalysis(newTranscription);
          }
        } else if (transcribeResult.data?.error) {
          setError(transcribeResult.data.error);
          setIsTranscribing(false);
        } else {
          setError("No transcription received. Please check your LLM settings.");
          setIsTranscribing(false);
        }
      };

      reader.onerror = () => {
        setError("Failed to process audio. Please try again.");
        setIsTranscribing(false);
      };
    } catch (err: any) {
      console.error("Transcription error:", err);
      setError(err.message || "Transcription failed. Please check your settings.");
      setIsTranscribing(false);
    }
  };

  const triggerAIAnalysis = async (currentTranscription: string) => {
    setIsAnalyzing(true);
    setError(null);

    try {
      const result = await api.generateFollowUp(
        week.prompts[currentPromptIndex],
        currentTranscription,
        week.title
      );

      if (result.error === "Not authenticated") {
        setLocation("/auth");
        return;
      }

      if (result.data?.question) {
        setFollowUpQuestion(result.data.question);
      } else if (result.data?.error) {
        console.log("Follow-up disabled or error:", result.data.error);
      }
    } catch (err: any) {
      console.error("Follow-up generation error:", err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const toggleRecording = () => {
    if (pendingAudioBlob) return;
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const isRecordingBusy = isRecording || !!pendingAudioBlob || isTranscribing;

  const nextPrompt = () => {
    if (isRecordingBusy) return;
    if (currentPromptIndex < week.prompts.length - 1) {
      setCurrentPromptIndex(prev => prev + 1);
    }
  };

  const prevPrompt = () => {
    if (isRecordingBusy) return;
    if (currentPromptIndex > 0) {
      setCurrentPromptIndex(prev => prev - 1);
    }
  };

  const startEditing = (recording: SavedRecording) => {
    setEditingId(recording.id);
    setEditedTranscription(recording.transcription || "");
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditedTranscription("");
  };

  const saveEditedTranscription = async (recordingId: number) => {
    if (!editedTranscription.trim()) return;
    
    setIsSaving(true);
    try {
      const result = await api.updateRecording(recordingId, {
        transcription: editedTranscription.trim(),
      });
      
      if (result.data) {
        setSavedRecordings(prev => prev.map(r => 
          r.id === recordingId ? { ...r, transcription: editedTranscription.trim() } : r
        ));
        setEditingId(null);
        setEditedTranscription("");
        toast({
          title: "Saved",
          description: "Your transcription has been updated.",
        });
      } else if (result.error) {
        toast({
          title: "Error",
          description: result.error,
          variant: "destructive",
        });
      }
    } catch (err) {
      console.error("Failed to save:", err);
      toast({
        title: "Error",
        description: "Failed to save changes. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const deleteRecording = async (recordingId: number) => {
    setIsDeleting(recordingId);
    try {
      const result = await api.deleteRecording(recordingId);
      if (result.data?.success) {
        setSavedRecordings(prev => prev.filter(r => r.id !== recordingId));
        // Update recordings map if this was the last recording for this prompt
        const remainingForPrompt = savedRecordings.filter(r => 
          r.promptIndex === currentPromptIndex && r.id !== recordingId
        );
        if (remainingForPrompt.length === 0) {
          setRecordings(prev => {
            const updated = { ...prev };
            delete updated[currentPromptIndex];
            return updated;
          });
        }
        toast({
          title: "Deleted",
          description: "Recording has been removed.",
        });
      } else if (result.error) {
        toast({
          title: "Error",
          description: result.error,
          variant: "destructive",
        });
      }
    } catch (err) {
      console.error("Failed to delete:", err);
      toast({
        title: "Error",
        description: "Failed to delete recording. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsDeleting(null);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="h-16 border-b bg-white/50 backdrop-blur-sm flex items-center justify-between px-6 sticky top-0 z-50">
        <div className="flex items-center gap-4">
          <Link href="/dashboard">
            <Button variant="ghost" size="icon" data-testid="button-back-dashboard">
              <ChevronLeft className="h-5 w-5" />
            </Button>
          </Link>
          <SyncStatus />
          <div>
            <span className="text-xs uppercase tracking-wider text-muted-foreground font-bold">Week {week.id}</span>
            <h2 className="text-sm font-bold font-display">{week.title}</h2>
          </div>
        </div>
        <div className="flex items-center gap-2">
           <span className="text-sm font-serif text-muted-foreground">
             Prompt {currentPromptIndex + 1} of {week.prompts.length}
           </span>
           <Progress value={((currentPromptIndex + 1) / week.prompts.length) * 100} className="w-24 h-2" />
        </div>
      </header>

      <main className="flex-1 max-w-4xl mx-auto w-full p-6 flex flex-col gap-8 pb-32">
        <div className="flex-1 flex flex-col justify-center min-h-[200px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentPromptIndex}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="space-y-6 text-center"
            >
              <h1 className="text-3xl md:text-5xl font-display font-bold text-foreground leading-tight" data-testid="text-prompt">
                {week.prompts[currentPromptIndex]}
              </h1>
              <p className="text-lg text-muted-foreground font-serif italic">
                Take your time. There's no rush.
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="bg-white rounded-2xl shadow-xl border border-border/50 p-8 relative overflow-hidden transition-all duration-500">
          {isRecording && !isPaused && (
            <div className="absolute inset-0 flex items-center justify-center opacity-10 pointer-events-none">
              <div className="flex items-center gap-1 h-32">
                {[...Array(20)].map((_, i) => (
                  <motion.div
                    key={i}
                    className="w-2 bg-primary rounded-full"
                    animate={{ height: ["20%", "100%", "20%"] }}
                    transition={{ 
                      repeat: Infinity, 
                      duration: 0.5 + Math.random() * 0.5,
                      delay: i * 0.05 
                    }}
                  />
                ))}
              </div>
            </div>
          )}

          <div className="relative z-10 flex flex-col items-center gap-6">
            <div className={`text-4xl font-mono font-variant-numeric tabular-nums ${isPaused ? "text-amber-500 animate-pulse" : "text-primary/80"}`}>
              {formatTime(recordingTime)}
            </div>

            {pendingAudioBlob ? (
              <div className="flex flex-col items-center gap-4">
                <div className="text-sm text-muted-foreground font-serif">
                  Recording complete — {formatTime(pendingDuration)}
                </div>
                <div className="flex items-center gap-3">
                  <Button
                    variant="outline"
                    className="gap-2"
                    onClick={discardRecording}
                    disabled={isTranscribing}
                    data-testid="button-discard-recording"
                  >
                    <Trash2 className="h-4 w-4" />
                    Discard
                  </Button>
                  <Button
                    className="gap-2 shadow-md"
                    onClick={confirmSaveRecording}
                    disabled={isTranscribing}
                    data-testid="button-save-recording"
                  >
                    {isTranscribing ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    {isTranscribing ? "Transcribing..." : "Save Recording"}
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3">
                  {isRecording && (
                    <Button
                      size="lg"
                      variant="outline"
                      className="h-14 w-14 rounded-full shadow-md"
                      onClick={isPaused ? resumeRecording : pauseRecording}
                      data-testid="button-pause-resume"
                    >
                      {isPaused ? (
                        <Play className="h-6 w-6" />
                      ) : (
                        <Pause className="h-6 w-6" />
                      )}
                    </Button>
                  )}

                  <Button
                    size="lg"
                    variant={isRecording ? "destructive" : "default"}
                    className={`h-20 w-20 rounded-full shadow-2xl transition-all ${
                      isRecording && !isPaused ? "animate-pulse ring-4 ring-destructive/20" : "hover:scale-105"
                    }`}
                    onClick={toggleRecording}
                    disabled={isTranscribing}
                    data-testid="button-record"
                  >
                    {isTranscribing ? (
                      <Loader2 className="h-8 w-8 animate-spin" />
                    ) : isRecording ? (
                      <Square className="h-8 w-8 fill-current" />
                    ) : (
                      <Mic className="h-8 w-8" />
                    )}
                  </Button>
                </div>
                
                <p className="text-sm text-muted-foreground font-medium uppercase tracking-widest">
                  {isRecording && isPaused ? "Paused" : isRecording ? "Recording..." : isTranscribing ? "Transcribing with AI..." : isAnalyzing ? "AI is listening..." : "Tap to Record"}
                </p>
              </>
            )}
          </div>
        </div>

        {error && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800"
          >
            <AlertCircle className="h-5 w-5 flex-shrink-0" />
            <div className="flex-1">
              <p className="font-medium">Error</p>
              <p className="text-sm">{error}</p>
            </div>
            <Link href="/settings">
              <Button variant="outline" size="sm" className="text-red-800 border-red-300 hover:bg-red-100">
                Check Settings
              </Button>
            </Link>
          </motion.div>
        )}

        {/* Display all saved recordings for this prompt */}
        {currentPromptRecordings.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="space-y-4"
          >
            <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              Your Responses ({currentPromptRecordings.length})
            </h3>
            
            {currentPromptRecordings.map((recording, index) => (
              <div key={recording.id} className="bg-secondary/30 rounded-xl p-6 border border-border/50">
                <div className="flex justify-between items-start mb-3">
                  <span className="text-xs text-muted-foreground">
                    Response {index + 1}
                    {recording.duration && ` • ${formatTime(recording.duration)}`}
                  </span>
                  <div className="flex gap-1">
                    {editingId !== recording.id && (
                      <>
                        <Button 
                          size="sm" 
                          variant="ghost" 
                          className="gap-1 h-7 text-xs"
                          onClick={() => startEditing(recording)}
                          data-testid={`button-edit-transcription-${recording.id}`}
                        >
                          <Edit2 className="h-3 w-3" /> Edit
                        </Button>
                        <Button 
                          size="sm" 
                          variant="ghost" 
                          className="gap-1 h-7 text-xs text-destructive hover:text-destructive"
                          onClick={() => deleteRecording(recording.id)}
                          disabled={isDeleting === recording.id}
                          data-testid={`button-delete-transcription-${recording.id}`}
                        >
                          {isDeleting === recording.id ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Trash2 className="h-3 w-3" />
                          )}
                          Delete
                        </Button>
                      </>
                    )}
                  </div>
                </div>
                
                {editingId === recording.id ? (
                  <div className="space-y-3">
                    <Textarea
                      value={editedTranscription}
                      onChange={(e) => setEditedTranscription(e.target.value)}
                      className="min-h-[150px] font-serif text-lg leading-relaxed resize-none"
                      placeholder="Edit your transcription..."
                      data-testid={`input-edit-transcription-${recording.id}`}
                    />
                    <div className="flex gap-2 justify-end">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={cancelEditing}
                        disabled={isSaving}
                        className="gap-1"
                        data-testid="button-cancel-edit"
                      >
                        <X className="h-3 w-3" /> Cancel
                      </Button>
                      <Button 
                        size="sm" 
                        onClick={() => saveEditedTranscription(recording.id)}
                        disabled={isSaving || !editedTranscription.trim()}
                        className="gap-1"
                        data-testid="button-save-transcription"
                      >
                        {isSaving ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Check className="h-3 w-3" />
                        )}
                        Save
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="font-serif text-lg leading-relaxed whitespace-pre-wrap text-foreground/90" data-testid={`text-transcription-${recording.id}`}>
                    {recording.transcription}
                  </p>
                )}
              </div>
            ))}
          </motion.div>
        )}

        <AnimatePresence>
          {isAnalyzing && (
            <motion.div 
               initial={{ opacity: 0, y: 10 }}
               animate={{ opacity: 1, y: 0 }}
               exit={{ opacity: 0 }}
               className="flex items-center gap-3 text-primary font-medium p-4 bg-primary/5 rounded-lg border border-primary/10"
            >
              <Sparkles className="h-5 w-5 animate-pulse" />
              <span>Legacy AI is analyzing your story to ask a follow-up...</span>
            </motion.div>
          )}

          {followUpQuestion && !isAnalyzing && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="relative"
            >
              <div className="absolute -left-3 top-6 w-6 h-6 bg-background border-l border-t border-primary/20 transform -rotate-45" />
              <div className="bg-gradient-to-br from-primary/5 to-primary/10 border border-primary/20 rounded-2xl p-6 md:p-8 ml-0 md:ml-4 shadow-sm">
                <div className="flex items-start gap-4">
                  <div className="h-10 w-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center shrink-0 shadow-md">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div className="space-y-4 flex-1">
                    <div>
                       <h3 className="font-display font-bold text-lg text-primary mb-1">Deeper Dive</h3>
                       <p className="font-serif text-xl italic text-foreground leading-relaxed" data-testid="text-followup">
                         "{followUpQuestion}"
                       </p>
                    </div>
                    
                    <div className="flex flex-wrap gap-3">
                      <Button onClick={() => {
                        setFollowUpQuestion(null);
                        startRecording();
                      }} className="gap-2 shadow-sm bg-primary text-primary-foreground hover:bg-primary/90" data-testid="button-record-answer">
                        <Mic className="h-4 w-4" /> Record Answer
                      </Button>
                      <Button variant="outline" className="gap-2 bg-background/50" onClick={() => setFollowUpQuestion(null)} data-testid="button-skip">
                        Skip Question
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex justify-between items-center pt-8 border-t bg-background pb-8">
          <Button 
            variant="ghost" 
            onClick={prevPrompt}
            disabled={currentPromptIndex === 0 || isRecordingBusy}
            className="gap-2"
            data-testid="button-prev"
          >
            <ChevronLeft className="h-4 w-4" /> Previous
          </Button>

          <div className="flex gap-2">
            <MediaUploader onUploadComplete={handleMediaUpload} />
            
            {currentPromptIndex === week.prompts.length - 1 ? (
               <Link href="/dashboard">
                 <Button className="gap-2" disabled={isRecordingBusy} data-testid="button-finish">
                   Finish Week <Save className="h-4 w-4" />
                 </Button>
               </Link>
            ) : (
              <Button onClick={nextPrompt} disabled={isRecordingBusy} className="gap-2" data-testid="button-next">
                Next Prompt <ChevronRight className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
