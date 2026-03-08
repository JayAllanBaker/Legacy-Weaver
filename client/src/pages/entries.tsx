import { useState, useEffect, useRef, useMemo } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { api } from "@/lib/api";
import { weeks } from "@/lib/data";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  BookOpen,
  Search,
  Play,
  Pause,
  Edit2,
  Check,
  X,
  FileText,
  Wand2,
  Clock,
  Mic,
  Tag,
  Filter,
  ChevronDown,
  ChevronUp,
  Plus,
  Trash2,
} from "lucide-react";

interface Entry {
  id: number;
  weekId: number;
  promptIndex: number;
  promptText: string;
  title: string | null;
  tags: string[] | null;
  audioUrl: string | null;
  rawTranscription: string | null;
  editedTranscription: string | null;
  enhancedNarrative: string | null;
  duration: number | null;
  followUpQuestion: string | null;
  createdAt: string;
}

type TranscriptView = "edited" | "raw";

export default function EntriesPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const [entries, setEntries] = useState<Entry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [weekFilter, setWeekFilter] = useState<number | null>(null);
  const [transcriptView, setTranscriptView] = useState<TranscriptView>("edited");
  const [showFilters, setShowFilters] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editTranscription, setEditTranscription] = useState("");
  const [editTags, setEditTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const [playingId, setPlayingId] = useState<number | null>(null);
  const [audioProgress, setAudioProgress] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const progressInterval = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    loadEntries();
  }, []);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (progressInterval.current) clearInterval(progressInterval.current);
    };
  }, []);

  const loadEntries = async () => {
    const meResult = await api.me();
    if (meResult.error) {
      setLocation("/auth");
      return;
    }

    const result = await api.getEntries();
    if (result.data) {
      setEntries(result.data);
    }
    setIsLoading(false);
  };

  const filteredEntries = useMemo(() => {
    let result = [...entries];

    if (weekFilter !== null) {
      result = result.filter((e) => e.weekId === weekFilter);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter((e) => {
        const titleMatch = e.title?.toLowerCase().includes(q);
        const promptMatch = e.promptText?.toLowerCase().includes(q);
        const rawMatch = e.rawTranscription?.toLowerCase().includes(q);
        const editedMatch = e.editedTranscription?.toLowerCase().includes(q);
        const tagMatch = e.tags?.some((t) => t.toLowerCase().includes(q));
        return titleMatch || promptMatch || rawMatch || editedMatch || tagMatch;
      });
    }

    result.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    return result;
  }, [entries, searchQuery, weekFilter]);

  const startEditing = (entry: Entry) => {
    setEditingId(entry.id);
    setEditTitle(entry.title || "");
    setEditTranscription(entry.editedTranscription || entry.rawTranscription || "");
    setEditTags(entry.tags || []);
    setNewTag("");
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditTitle("");
    setEditTranscription("");
    setEditTags([]);
    setNewTag("");
  };

  const saveEntry = async (id: number) => {
    setIsSaving(true);
    try {
      const result = await api.updateEntry(id, {
        title: editTitle.trim() || null,
        tags: editTags,
        editedTranscription: editTranscription.trim() || null,
      });

      if (result.data) {
        setEntries((prev) =>
          prev.map((e) =>
            e.id === id
              ? {
                  ...e,
                  title: editTitle.trim() || null,
                  tags: editTags.length > 0 ? editTags : null,
                  editedTranscription: editTranscription.trim() || null,
                }
              : e
          )
        );
        cancelEditing();
        toast({ title: "Saved", description: "Entry updated successfully." });
      } else {
        toast({
          title: "Error",
          description: result.error || "Failed to save",
          variant: "destructive",
        });
      }
    } catch {
      toast({
        title: "Error",
        description: "Failed to save changes.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const addTag = () => {
    const tag = newTag.trim();
    if (tag && !editTags.includes(tag)) {
      setEditTags([...editTags, tag]);
    }
    setNewTag("");
  };

  const removeTag = (tag: string) => {
    setEditTags(editTags.filter((t) => t !== tag));
  };

  const togglePlayback = (entry: Entry) => {
    if (!entry.audioUrl) return;

    if (playingId === entry.id) {
      audioRef.current?.pause();
      setPlayingId(null);
      setAudioProgress(0);
      if (progressInterval.current) clearInterval(progressInterval.current);
      return;
    }

    if (audioRef.current) {
      audioRef.current.pause();
      if (progressInterval.current) clearInterval(progressInterval.current);
    }

    const audio = new Audio(entry.audioUrl);
    audioRef.current = audio;
    setPlayingId(entry.id);
    setAudioProgress(0);

    audio.play().catch(() => {
      setPlayingId(null);
      toast({
        title: "Playback Error",
        description: "Could not play audio file.",
        variant: "destructive",
      });
    });

    progressInterval.current = setInterval(() => {
      if (audio.duration) {
        setAudioProgress((audio.currentTime / audio.duration) * 100);
      }
    }, 200);

    audio.onended = () => {
      setPlayingId(null);
      setAudioProgress(0);
      if (progressInterval.current) clearInterval(progressInterval.current);
    };
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const formatDuration = (seconds: number | null) => {
    if (!seconds) return "";
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const getWeekTitle = (weekId: number) => {
    return weeks.find((w) => w.id === weekId)?.title || `Week ${weekId}`;
  };

  const getTranscriptText = (entry: Entry) => {
    if (transcriptView === "raw") {
      return entry.rawTranscription || "(No raw transcript)";
    }
    return entry.editedTranscription || entry.rawTranscription || "(No transcript)";
  };

  const usedWeeks = useMemo(() => {
    const ids = new Set(entries.map((e) => e.weekId));
    return weeks.filter((w) => ids.has(w.id));
  }, [entries]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#FAF8F5]">
        <header className="border-b bg-white/50 backdrop-blur-sm sticky top-0 z-50">
          <div className="max-w-5xl mx-auto px-6 h-16 flex items-center">
            <Skeleton className="h-6 w-40" />
          </div>
        </header>
        <main className="max-w-5xl mx-auto px-6 py-8">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-48 w-full mb-4 rounded-lg" />
          ))}
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5]">
      <header className="border-b bg-white/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/dashboard">
              <Button
                variant="ghost"
                size="icon"
                className="text-muted-foreground"
                data-testid="button-back-dashboard"
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/">
              <div className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity">
                <BookOpen className="h-5 w-5 text-primary" />
                <span className="font-display font-bold text-lg">Legacy</span>
              </div>
            </Link>
          </div>
          <span className="text-sm text-muted-foreground font-serif" data-testid="text-entry-count">
            {filteredEntries.length} {filteredEntries.length === 1 ? "entry" : "entries"}
          </span>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8">
        <div className="mb-8">
          <h1
            className="text-3xl font-display font-bold text-slate-900 mb-2"
            data-testid="text-page-title"
          >
            Your Memories
          </h1>
          <p className="text-muted-foreground font-serif">
            Browse, search, and edit all your recorded entries.
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-4 mb-6">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search transcripts, titles, tags..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                data-testid="input-search"
              />
            </div>

            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowFilters(!showFilters)}
                className="gap-2"
                data-testid="button-toggle-filters"
              >
                <Filter className="h-4 w-4" />
                Filters
                {showFilters ? (
                  <ChevronUp className="h-3 w-3" />
                ) : (
                  <ChevronDown className="h-3 w-3" />
                )}
              </Button>

              <Tabs
                value={transcriptView}
                onValueChange={(v) => setTranscriptView(v as TranscriptView)}
              >
                <TabsList>
                  <TabsTrigger
                    value="edited"
                    className="gap-1 text-xs"
                    data-testid="tab-edited"
                  >
                    <Edit2 className="h-3 w-3" /> Edited
                  </TabsTrigger>
                  <TabsTrigger
                    value="raw"
                    className="gap-1 text-xs"
                    data-testid="tab-raw"
                  >
                    <FileText className="h-3 w-3" /> Raw
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          </div>

          <AnimatePresence>
            {showFilters && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="pt-3 mt-3 border-t">
                  <p className="text-xs font-medium text-muted-foreground mb-2">
                    Filter by Week
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Badge
                      variant={weekFilter === null ? "default" : "outline"}
                      className="cursor-pointer"
                      onClick={() => setWeekFilter(null)}
                      data-testid="filter-week-all"
                    >
                      All Weeks
                    </Badge>
                    {usedWeeks.map((w) => (
                      <Badge
                        key={w.id}
                        variant={weekFilter === w.id ? "default" : "outline"}
                        className="cursor-pointer"
                        onClick={() =>
                          setWeekFilter(weekFilter === w.id ? null : w.id)
                        }
                        data-testid={`filter-week-${w.id}`}
                      >
                        Wk {w.id}: {w.title}
                      </Badge>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {filteredEntries.length === 0 ? (
          <div className="text-center py-16">
            <Mic className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="text-lg font-display font-bold text-slate-700 mb-2">
              {entries.length === 0
                ? "No recordings yet"
                : "No entries match your search"}
            </h3>
            <p className="text-muted-foreground text-sm">
              {entries.length === 0 ? (
                <>
                  Start your journey by{" "}
                  <Link href="/dashboard" className="text-primary underline">
                    recording a session
                  </Link>
                  .
                </>
              ) : (
                "Try adjusting your search or filters."
              )}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredEntries.map((entry) => {
              const isEditing = editingId === entry.id;
              const isPlaying = playingId === entry.id;

              return (
                <motion.div
                  key={entry.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white rounded-lg shadow-sm border overflow-hidden"
                  data-testid={`card-entry-${entry.id}`}
                >
                  <div className="p-5">
                    <div className="flex items-start justify-between gap-4 mb-3">
                      <div className="flex-1 min-w-0">
                        {isEditing ? (
                          <Input
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            placeholder="Entry title (optional)"
                            className="text-lg font-display font-bold mb-1"
                            data-testid={`input-title-${entry.id}`}
                          />
                        ) : (
                          <h3
                            className="text-lg font-display font-bold text-slate-900 truncate"
                            data-testid={`text-title-${entry.id}`}
                          >
                            {entry.title || entry.promptText}
                          </h3>
                        )}
                        <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1">
                          <span className="flex items-center gap-1" data-testid={`text-week-${entry.id}`}>
                            <BookOpen className="h-3 w-3" />
                            {getWeekTitle(entry.weekId)}
                          </span>
                          <span className="flex items-center gap-1" data-testid={`text-date-${entry.id}`}>
                            <Clock className="h-3 w-3" />
                            {formatDate(entry.createdAt)}
                          </span>
                          {entry.duration && (
                            <span className="flex items-center gap-1" data-testid={`text-duration-${entry.id}`}>
                              <Mic className="h-3 w-3" />
                              {formatDuration(entry.duration)}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {entry.audioUrl && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => togglePlayback(entry)}
                            className={isPlaying ? "text-primary" : "text-muted-foreground"}
                            data-testid={`button-play-${entry.id}`}
                          >
                            {isPlaying ? (
                              <Pause className="h-4 w-4" />
                            ) : (
                              <Play className="h-4 w-4" />
                            )}
                          </Button>
                        )}
                        {isEditing ? (
                          <>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => saveEntry(entry.id)}
                              disabled={isSaving}
                              className="text-green-600"
                              data-testid={`button-save-${entry.id}`}
                            >
                              <Check className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={cancelEditing}
                              className="text-muted-foreground"
                              data-testid={`button-cancel-${entry.id}`}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </>
                        ) : (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => startEditing(entry)}
                            className="text-muted-foreground"
                            data-testid={`button-edit-${entry.id}`}
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>

                    {isPlaying && (
                      <div className="mb-3">
                        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-primary rounded-full transition-all duration-200"
                            style={{ width: `${audioProgress}%` }}
                            data-testid={`progress-audio-${entry.id}`}
                          />
                        </div>
                      </div>
                    )}

                    {isEditing ? (
                      <div className="space-y-3">
                        <div>
                          <label className="text-xs font-medium text-muted-foreground mb-1 block">
                            Tags
                          </label>
                          <div className="flex flex-wrap gap-1.5 mb-2">
                            {editTags.map((tag) => (
                              <Badge
                                key={tag}
                                variant="secondary"
                                className="gap-1 cursor-pointer hover:bg-destructive/10"
                                onClick={() => removeTag(tag)}
                              >
                                {tag}
                                <X className="h-3 w-3" />
                              </Badge>
                            ))}
                          </div>
                          <div className="flex gap-2">
                            <Input
                              value={newTag}
                              onChange={(e) => setNewTag(e.target.value)}
                              placeholder="Add a tag"
                              className="text-sm"
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  addTag();
                                }
                              }}
                              data-testid={`input-tag-${entry.id}`}
                            />
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={addTag}
                              disabled={!newTag.trim()}
                              data-testid={`button-add-tag-${entry.id}`}
                            >
                              <Plus className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                        <div>
                          <label className="text-xs font-medium text-muted-foreground mb-1 block">
                            Edited Transcript
                          </label>
                          <Textarea
                            value={editTranscription}
                            onChange={(e) =>
                              setEditTranscription(e.target.value)
                            }
                            rows={6}
                            className="text-sm font-serif leading-relaxed"
                            data-testid={`textarea-transcript-${entry.id}`}
                          />
                          {entry.rawTranscription && (
                            <p className="text-xs text-muted-foreground mt-1 italic">
                              Original transcript is preserved and cannot be modified.
                            </p>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div>
                        {entry.tags && entry.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mb-2">
                            {entry.tags.map((tag) => (
                              <Badge
                                key={tag}
                                variant="outline"
                                className="text-xs"
                                data-testid={`badge-tag-${entry.id}-${tag}`}
                              >
                                <Tag className="h-3 w-3 mr-1" />
                                {tag}
                              </Badge>
                            ))}
                          </div>
                        )}
                        <p
                          className="text-sm font-serif text-slate-700 leading-relaxed whitespace-pre-wrap line-clamp-4"
                          data-testid={`text-transcript-${entry.id}`}
                        >
                          {getTranscriptText(entry)}
                        </p>
                        {transcriptView === "edited" &&
                          entry.rawTranscription &&
                          entry.editedTranscription &&
                          entry.rawTranscription !== entry.editedTranscription && (
                            <p className="text-xs text-primary/60 mt-1 flex items-center gap-1">
                              <Edit2 className="h-3 w-3" /> Edited from
                              original
                            </p>
                          )}
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
