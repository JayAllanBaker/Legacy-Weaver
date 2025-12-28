import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowLeft, BookOpen, ChevronDown, PlayCircle, Quote, Sparkles, Clock, Mic, Wand2, FileText, Loader2, RefreshCw, Image, Download } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { motion, AnimatePresence } from "framer-motion";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import heroImage from "@assets/generated_images/warm_sunlit_library_with_leather_journal.png";
import { weeks } from "@/lib/data";
import { api } from "@/lib/api";
import { FamilyComments } from "@/components/family-comments";

interface Recording {
  id: number;
  weekId: number;
  promptIndex: number;
  promptText: string;
  transcription: string | null;
  enhancedNarrative: string | null;
  duration: number | null;
  createdAt: string;
}

interface Profile {
  firstName: string;
  lastName?: string;
  nickname?: string;
}

interface MediaItem {
  id: number;
  weekId: number | null;
  promptIndex: number | null;
  fileName: string;
  fileUrl: string;
  fileType: string;
  caption: string | null;
}

interface ChapterContent {
  weekId: number;
  title: string;
  recordings: Recording[];
  media: MediaItem[];
}

export default function LegacyView() {
  const [, setLocation] = useLocation();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"raw" | "enhanced">("enhanced");
  const [enhancingIds, setEnhancingIds] = useState<Set<number>>(new Set());
  const [isDownloadingPDF, setIsDownloadingPDF] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [meResult, profileResult, recordingsResult, mediaResult] = await Promise.all([
        api.me(),
        api.getProfile(),
        api.getAllRecordings(),
        api.getAllMedia(),
      ]);

      if (meResult.error) {
        setLocation("/auth");
        return;
      }

      if (meResult.data?.user) {
        setCurrentUserId(meResult.data.user.id);
      }

      if (profileResult.data) {
        setProfile(profileResult.data);
      }

      if (recordingsResult.data) {
        setRecordings(recordingsResult.data);
      }

      if (mediaResult.data) {
        setMedia(mediaResult.data);
      }
    } catch (error) {
      console.error("Failed to load legacy data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const enhanceRecording = async (recordingId: number) => {
    setEnhancingIds(prev => new Set(prev).add(recordingId));
    
    try {
      const result = await api.enhanceRecording(recordingId);
      
      if (result.error) {
        toast({
          title: "Enhancement failed",
          description: result.error,
          variant: "destructive",
        });
        return;
      }

      setRecordings(prev => prev.map(r => 
        r.id === recordingId 
          ? { ...r, enhancedNarrative: result.data?.enhancedNarrative || null }
          : r
      ));

      toast({
        title: "Story enhanced",
        description: "Your narrative has been beautifully rewritten.",
      });
    } catch (error) {
      toast({
        title: "Enhancement failed",
        description: "Please check your AI settings and try again.",
        variant: "destructive",
      });
    } finally {
      setEnhancingIds(prev => {
        const next = new Set(prev);
        next.delete(recordingId);
        return next;
      });
    }
  };

  const enhanceAllInChapter = async (chapterRecordings: Recording[]) => {
    const toEnhance = chapterRecordings.filter(r => r.transcription && !r.enhancedNarrative);
    
    for (const recording of toEnhance) {
      await enhanceRecording(recording.id);
    }
  };

  const handleDownloadPDF = async () => {
    setIsDownloadingPDF(true);
    try {
      const result = await api.downloadPDF();
      if (result.error) {
        toast({
          title: "Download failed",
          description: result.error,
          variant: "destructive",
        });
      } else {
        toast({
          title: "PDF Downloaded",
          description: "Your legacy has been exported as a PDF.",
        });
      }
    } catch (error) {
      toast({
        title: "Download failed",
        description: "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsDownloadingPDF(false);
    }
  };

  const displayName = profile?.nickname || profile?.firstName || "Your";
  
  const chaptersWithContent: ChapterContent[] = weeks
    .map(week => ({
      weekId: week.id,
      title: week.title,
      recordings: recordings.filter(r => r.weekId === week.id && r.transcription),
      media: media.filter(m => m.weekId === week.id && m.fileType.startsWith("image/")),
    }))
    .filter(chapter => chapter.recordings.length > 0 || chapter.media.length > 0);

  const totalRecordings = recordings.filter(r => r.transcription).length;
  const totalMinutes = recordings.reduce((sum, r) => sum + (r.duration || 0), 0) / 60;
  const enhancedCount = recordings.filter(r => r.enhancedNarrative).length;

  const formatDuration = (seconds: number | null): string => {
    if (!seconds) return "";
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const getDisplayContent = (recording: Recording): string => {
    if (viewMode === "enhanced" && recording.enhancedNarrative) {
      return recording.enhancedNarrative;
    }
    return recording.transcription || "";
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#f8f5f2]">
        <div className="relative h-[40vh] w-full bg-gradient-to-b from-primary/20 to-transparent">
          <Skeleton className="absolute inset-0" />
        </div>
        <div className="max-w-4xl mx-auto px-6 py-12 space-y-8">
          <Skeleton className="h-48 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8f5f2] text-slate-800 font-serif">
      <div className="relative h-[50vh] md:h-[60vh] w-full">
        <div className="absolute inset-0 bg-black/40 z-10" />
        <img 
          src={heroImage} 
          alt="Legacy Cover" 
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 z-20 flex flex-col justify-between p-6 md:p-12">
          <Link href="/dashboard">
            <Button 
              variant="outline" 
              className="self-start text-white border-white/30 hover:bg-white/10 backdrop-blur-md gap-2"
              data-testid="button-back-dashboard"
            >
              <ArrowLeft className="h-4 w-4" /> Back to Dashboard
            </Button>
          </Link>
          
          <div className="max-w-3xl mx-auto text-center text-white space-y-4 md:space-y-6 animate-in fade-in slide-in-from-bottom-10 duration-1000">
            <div className="inline-block border-y border-white/30 py-2 px-6 text-sm uppercase tracking-[0.3em] font-sans">
              The Living Legacy Of
            </div>
            <h1 className="text-5xl md:text-7xl lg:text-8xl font-display font-bold tracking-tight text-shadow-lg" data-testid="heading-legacy-name">
              {displayName}
            </h1>
            <p className="text-lg md:text-xl font-light italic opacity-90 max-w-xl mx-auto">
              A story that grows with every memory shared
            </p>
            
            {totalRecordings > 0 && (
              <div className="flex items-center justify-center gap-6 pt-4 text-sm font-sans">
                <div className="flex items-center gap-2">
                  <Mic className="h-4 w-4" />
                  <span data-testid="text-total-recordings">{totalRecordings} memories recorded</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  <span data-testid="text-total-minutes">{Math.round(totalMinutes)} minutes of stories</span>
                </div>
              </div>
            )}
          </div>
          
          <div className="flex justify-center pb-6 md:pb-8 animate-bounce delay-1000">
            <ChevronDown className="h-8 w-8 text-white/70" />
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto -mt-16 md:-mt-20 relative z-30 px-4 md:px-6 pb-24">
        
        {chaptersWithContent.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white p-8 md:p-12 shadow-xl rounded-lg text-center"
          >
            <div className="flex justify-center mb-6">
              <div className="h-20 w-20 rounded-full bg-primary/10 flex items-center justify-center">
                <BookOpen className="h-10 w-10 text-primary" />
              </div>
            </div>
            <h2 className="text-2xl md:text-3xl font-display font-bold text-slate-900 mb-4" data-testid="heading-empty-legacy">
              Your Legacy Awaits
            </h2>
            <p className="text-lg text-muted-foreground mb-8 max-w-md mx-auto">
              Start recording your memories and watch your living legacy grow. Each story you share will appear here as a new chapter in your life story.
            </p>
            <Link href="/dashboard">
              <Button size="lg" className="gap-2" data-testid="button-start-recording">
                <Mic className="h-5 w-5" /> Begin Your Story
              </Button>
            </Link>
          </motion.div>
        ) : (
          <>
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white p-6 md:p-8 shadow-xl rounded-lg mb-8"
            >
              <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="text-center md:text-left">
                  <h3 className="font-display font-bold text-lg text-slate-900">View Mode</h3>
                  <p className="text-sm text-muted-foreground">
                    {viewMode === "raw" 
                      ? "Showing your original words exactly as spoken" 
                      : "Showing AI-enhanced narrative (polished for reading)"}
                  </p>
                </div>
                
                <div className="flex flex-col sm:flex-row items-center gap-3">
                  <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as "raw" | "enhanced")} className="w-full md:w-auto">
                    <TabsList className="grid w-full grid-cols-2 md:w-[280px]">
                      <TabsTrigger value="raw" className="gap-2" data-testid="tab-raw">
                        <FileText className="h-4 w-4" /> Raw
                      </TabsTrigger>
                      <TabsTrigger value="enhanced" className="gap-2" data-testid="tab-enhanced">
                        <Wand2 className="h-4 w-4" /> Enhanced
                      </TabsTrigger>
                    </TabsList>
                  </Tabs>
                  
                  <Button
                    variant="outline"
                    onClick={handleDownloadPDF}
                    disabled={isDownloadingPDF || chaptersWithContent.length === 0}
                    className="gap-2 whitespace-nowrap"
                    data-testid="button-download-pdf"
                  >
                    {isDownloadingPDF ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="h-4 w-4" />
                    )}
                    Export PDF
                  </Button>
                </div>
              </div>
              
              {viewMode === "enhanced" && enhancedCount < totalRecordings && (
                <div className="mt-4 p-3 bg-primary/5 rounded-lg border border-primary/10 text-sm text-center">
                  <span className="text-primary font-medium">{enhancedCount} of {totalRecordings}</span>
                  <span className="text-muted-foreground"> memories have been enhanced. Click the </span>
                  <Wand2 className="h-4 w-4 inline text-primary" />
                  <span className="text-muted-foreground"> button on any story to enhance it.</span>
                </div>
              )}
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white p-8 md:p-12 shadow-xl rounded-sm mb-12 md:mb-24"
            >
              <div className="flex justify-center mb-6 md:mb-8">
                <Quote className="h-10 w-10 md:h-12 md:w-12 text-primary/20 rotate-180" />
              </div>
              <p className="text-lg md:text-2xl leading-relaxed text-center italic text-slate-600 font-display">
                This is your living legacy — a collection of memories, wisdom, and love that grows with each story you share. Your family can read, listen, and add their own reflections to keep your story alive for generations.
              </p>
              <div className="mt-6 md:mt-8 text-center font-bold text-lg text-primary font-sans tracking-wide" data-testid="text-legacy-author">
                — {displayName.toUpperCase()}, {new Date().getFullYear()}
              </div>
            </motion.div>

            <div className="mb-12 md:mb-24 px-4 md:px-8">
              <div className="text-center mb-8 md:mb-12">
                <h2 className="text-2xl md:text-3xl font-display font-bold text-slate-900 mb-4">Your Chapters</h2>
                <div className="w-16 h-1 bg-primary/20 mx-auto" />
              </div>
              <div className="grid md:grid-cols-2 gap-x-8 md:gap-x-12 gap-y-3 md:gap-y-4">
                {chaptersWithContent.map((chapter) => {
                  const enhancedInChapter = chapter.recordings.filter(r => r.enhancedNarrative).length;
                  return (
                    <a
                      key={chapter.weekId}
                      href={`#chapter-${chapter.weekId}`}
                      className="flex items-baseline justify-between group cursor-pointer border-b border-dotted border-slate-300 pb-2 text-left w-full"
                      data-testid={`link-chapter-${chapter.weekId}`}
                    >
                      <div className="flex items-baseline gap-3">
                        <span className="text-xs font-sans font-bold text-primary/60 w-6">CH {chapter.weekId}</span>
                        <span className="font-display text-base md:text-lg text-slate-700 group-hover:text-primary transition-colors">
                          {chapter.title}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {viewMode === "enhanced" && enhancedInChapter < chapter.recordings.length && (
                          <span className="text-xs text-primary/60">
                            {enhancedInChapter}/{chapter.recordings.length}
                          </span>
                        )}
                        <span className="text-sm font-sans text-slate-400">
                          {chapter.recordings.length} {chapter.recordings.length === 1 ? "story" : "stories"}
                        </span>
                      </div>
                    </a>
                  );
                })}
              </div>
            </div>

            <AnimatePresence mode="wait">
              {chaptersWithContent.map((chapter) => {
                const unenhancedCount = chapter.recordings.filter(r => r.transcription && !r.enhancedNarrative).length;
                
                return (
                  <motion.div
                    key={chapter.weekId}
                    id={`chapter-${chapter.weekId}`}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="space-y-8 md:space-y-12 bg-white p-6 md:p-12 lg:p-16 shadow-sm border border-slate-100 mb-12 md:mb-16 rounded-lg scroll-mt-8"
                    data-testid={`section-chapter-${chapter.weekId}`}
                  >
                    <div className="text-center space-y-3 md:space-y-4 mb-8 md:mb-12">
                      <span className="text-xs font-sans font-bold tracking-[0.2em] text-primary uppercase">
                        Chapter {chapter.weekId}
                      </span>
                      <h2 className="text-3xl md:text-4xl lg:text-5xl font-display font-bold text-slate-900">
                        {chapter.title}
                      </h2>
                      <div className="w-24 h-1 bg-primary/20 mx-auto" />
                      
                      {viewMode === "enhanced" && unenhancedCount > 0 && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="mt-4 gap-2"
                          onClick={() => enhanceAllInChapter(chapter.recordings)}
                          disabled={enhancingIds.size > 0}
                          data-testid={`button-enhance-chapter-${chapter.weekId}`}
                        >
                          <Wand2 className="h-4 w-4" />
                          Enhance All ({unenhancedCount})
                        </Button>
                      )}
                    </div>

                    <div className="prose prose-lg prose-slate mx-auto font-serif space-y-8">
                      {chapter.recordings.map((recording, idx) => {
                        const isEnhancing = enhancingIds.has(recording.id);
                        const hasEnhanced = !!recording.enhancedNarrative;
                        const showingEnhanced = viewMode === "enhanced" && hasEnhanced;
                        
                        return (
                          <motion.div
                            key={recording.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: idx * 0.1 }}
                            className="space-y-4"
                          >
                            <div className="flex items-center justify-between gap-2">
                              {recording.promptText && (
                                <div className="flex items-center gap-2 text-sm text-primary/60 font-sans flex-1">
                                  <Sparkles className="h-4 w-4 shrink-0" />
                                  <span className="italic">{recording.promptText}</span>
                                </div>
                              )}
                              
                              {viewMode === "enhanced" && (
                                <div className="flex items-center gap-2 shrink-0">
                                  {showingEnhanced && (
                                    <span className="text-xs text-accent font-sans px-2 py-0.5 bg-accent/10 rounded">
                                      Enhanced
                                    </span>
                                  )}
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 w-8 p-0"
                                    onClick={() => enhanceRecording(recording.id)}
                                    disabled={isEnhancing}
                                    title={hasEnhanced ? "Re-enhance" : "Enhance with AI"}
                                    data-testid={`button-enhance-${recording.id}`}
                                  >
                                    {isEnhancing ? (
                                      <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : hasEnhanced ? (
                                      <RefreshCw className="h-4 w-4 text-primary/60" />
                                    ) : (
                                      <Wand2 className="h-4 w-4 text-primary" />
                                    )}
                                  </Button>
                                </div>
                              )}
                            </div>
                            
                            {viewMode === "enhanced" && !hasEnhanced && !isEnhancing && (
                              <div className="mb-3 p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800 flex items-center gap-2">
                                <Wand2 className="h-4 w-4 shrink-0" />
                                <span>This memory hasn't been enhanced yet. Click the wand icon to transform it into a polished narrative.</span>
                              </div>
                            )}
                            
                            <div className={`text-base md:text-lg leading-relaxed ${viewMode === "enhanced" && !hasEnhanced ? "text-slate-500 italic" : "text-slate-700"} ${idx === 0 ? "first-letter:text-5xl md:first-letter:text-6xl first-letter:font-display first-letter:mr-3 first-letter:float-left first-letter:text-primary first-letter:leading-[0.8] first-letter:not-italic" : ""}`}>
                              {isEnhancing ? (
                                <span className="text-muted-foreground">Enhancing your story...</span>
                              ) : (
                                getDisplayContent(recording)
                              )}
                            </div>
                            
                            {recording.duration && (
                              <div className="my-6 md:my-8 p-4 md:p-6 bg-[#f8f5f2] border border-primary/10 rounded-lg flex flex-col md:flex-row gap-4 md:gap-6 items-center shadow-inner">
                                <Button 
                                  size="icon" 
                                  className="rounded-full h-12 w-12 md:h-16 md:w-16 shadow-lg hover:scale-105 transition-transform bg-primary text-white shrink-0"
                                >
                                  <PlayCircle className="h-6 w-6 md:h-8 md:w-8 ml-0.5" />
                                </Button>
                                <div className="flex-1 w-full text-center md:text-left">
                                  <div className="flex flex-col md:flex-row justify-between items-center md:items-baseline mb-2 gap-1">
                                    <div className="text-xs font-bold uppercase tracking-wide text-primary/60">Audio Memory</div>
                                    <div className="font-mono text-xs text-slate-400">{formatDuration(recording.duration)}</div>
                                  </div>
                                  <div className="h-8 md:h-12 w-full flex items-center justify-center md:justify-start gap-1 opacity-40">
                                    {[...Array(40)].map((_, i) => (
                                      <div 
                                        key={i} 
                                        className="w-1 bg-slate-800 rounded-full" 
                                        style={{ height: `${20 + Math.random() * 80}%` }} 
                                      />
                                    ))}
                                  </div>
                                </div>
                              </div>
                            )}
                          </motion.div>
                        );
                      })}
                    </div>

                    {chapter.media.length > 0 && (
                      <div className="mt-12 pt-8 border-t border-slate-200">
                        <div className="flex items-center gap-2 mb-6">
                          <Image className="h-5 w-5 text-primary/60" />
                          <h3 className="font-display font-bold text-xl text-slate-800">
                            Photo Memories
                          </h3>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                          {chapter.media.map((item) => (
                            <motion.div
                              key={item.id}
                              initial={{ opacity: 0, scale: 0.95 }}
                              animate={{ opacity: 1, scale: 1 }}
                              className="relative group overflow-hidden rounded-lg shadow-md"
                              data-testid={`photo-${item.id}`}
                            >
                              <img
                                src={item.fileUrl}
                                alt={item.caption || item.fileName}
                                className="w-full h-48 object-cover transition-transform duration-300 group-hover:scale-105"
                              />
                              {item.caption && (
                                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-3">
                                  <p className="text-white text-sm font-sans">
                                    {item.caption}
                                  </p>
                                </div>
                              )}
                            </motion.div>
                          ))}
                        </div>
                      </div>
                    )}

                    <p className="text-center text-muted-foreground italic font-sans text-sm mt-16 md:mt-24">
                      End of Chapter {chapter.weekId}
                    </p>

                    <FamilyComments chapterId={chapter.weekId} legacyOwnerId={currentUserId || undefined} />
                  </motion.div>
                );
              })}
            </AnimatePresence>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-12 md:py-16"
            >
              <div className="inline-block border-y border-slate-200 py-4 px-8 text-sm text-muted-foreground font-sans uppercase tracking-[0.2em]">
                Your story continues...
              </div>
              <div className="mt-8">
                <Link href="/dashboard">
                  <Button variant="outline" size="lg" className="gap-2" data-testid="button-add-more">
                    <Mic className="h-5 w-5" /> Add More Memories
                  </Button>
                </Link>
              </div>
            </motion.div>
          </>
        )}
      </div>
    </div>
  );
}
