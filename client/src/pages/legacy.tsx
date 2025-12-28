import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowLeft, BookOpen, ChevronDown, PlayCircle, Quote, Sparkles, Clock, Mic } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { motion, AnimatePresence } from "framer-motion";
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
  duration: number | null;
  createdAt: string;
}

interface Profile {
  firstName: string;
  lastName?: string;
  nickname?: string;
}

interface ChapterContent {
  weekId: number;
  title: string;
  recordings: Recording[];
}

export default function LegacyView() {
  const [, setLocation] = useLocation();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedChapter, setExpandedChapter] = useState<number | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [meResult, profileResult, recordingsResult] = await Promise.all([
        api.me(),
        api.getProfile(),
        api.getAllRecordings(),
      ]);

      if (meResult.error) {
        setLocation("/auth");
        return;
      }

      if (profileResult.data) {
        setProfile(profileResult.data);
      }

      if (recordingsResult.data) {
        setRecordings(recordingsResult.data);
      }
    } catch (error) {
      console.error("Failed to load legacy data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const displayName = profile?.nickname || profile?.firstName || "Your";
  
  const chaptersWithContent: ChapterContent[] = weeks
    .map(week => ({
      weekId: week.id,
      title: week.title,
      recordings: recordings.filter(r => r.weekId === week.id && r.transcription),
    }))
    .filter(chapter => chapter.recordings.length > 0);

  const totalRecordings = recordings.filter(r => r.transcription).length;
  const totalMinutes = recordings.reduce((sum, r) => sum + (r.duration || 0), 0) / 60;

  const formatDuration = (seconds: number | null): string => {
    if (!seconds) return "";
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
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
                {chaptersWithContent.map((chapter) => (
                  <button
                    key={chapter.weekId}
                    onClick={() => setExpandedChapter(expandedChapter === chapter.weekId ? null : chapter.weekId)}
                    className="flex items-baseline justify-between group cursor-pointer border-b border-dotted border-slate-300 pb-2 text-left w-full"
                    data-testid={`button-chapter-${chapter.weekId}`}
                  >
                    <div className="flex items-baseline gap-3">
                      <span className="text-xs font-sans font-bold text-primary/60 w-6">CH {chapter.weekId}</span>
                      <span className="font-display text-base md:text-lg text-slate-700 group-hover:text-primary transition-colors">
                        {chapter.title}
                      </span>
                    </div>
                    <span className="text-sm font-sans text-slate-400">
                      {chapter.recordings.length} {chapter.recordings.length === 1 ? "story" : "stories"}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <AnimatePresence mode="wait">
              {chaptersWithContent.map((chapter) => (
                <motion.div
                  key={chapter.weekId}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="space-y-8 md:space-y-12 bg-white p-6 md:p-12 lg:p-16 shadow-sm border border-slate-100 mb-12 md:mb-16 rounded-lg"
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
                  </div>

                  <div className="prose prose-lg prose-slate mx-auto font-serif space-y-8">
                    {chapter.recordings.map((recording, idx) => (
                      <motion.div
                        key={recording.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.1 }}
                        className="space-y-4"
                      >
                        {recording.promptText && (
                          <div className="flex items-center gap-2 text-sm text-primary/60 font-sans">
                            <Sparkles className="h-4 w-4" />
                            <span className="italic">{recording.promptText}</span>
                          </div>
                        )}
                        
                        <p className={`text-base md:text-lg leading-relaxed text-slate-700 ${idx === 0 ? "first-letter:text-5xl md:first-letter:text-6xl first-letter:font-display first-letter:mr-3 first-letter:float-left first-letter:text-primary first-letter:leading-[0.8]" : ""}`}>
                          {recording.transcription}
                        </p>
                        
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
                    ))}
                  </div>

                  <p className="text-center text-muted-foreground italic font-sans text-sm mt-16 md:mt-24">
                    End of Chapter {chapter.weekId}
                  </p>

                  <FamilyComments chapterId={chapter.weekId} />
                </motion.div>
              ))}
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
