import { useState, useRef, useEffect } from "react";
import { Link, useRoute } from "wouter";
import { weeks } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Mic, Square, ChevronRight, ChevronLeft, Upload, Save, Play, Pause, RotateCcw } from "lucide-react";
import { Card } from "@/components/ui/card";
import { AnimatePresence, motion } from "framer-motion";

import { MediaUploader } from "@/components/media-uploader";
import { toast } from "@/hooks/use-toast";

export default function Session() {
  const [, params] = useRoute("/session/:id");
  const weekId = parseInt(params?.id || "1");
  const week = weeks.find((w) => w.id === weekId) || weeks[0];
  
  const [currentPromptIndex, setCurrentPromptIndex] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [transcription, setTranscription] = useState("");
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [recordings, setRecordings] = useState<{[key: number]: boolean}>({}); // Track if prompt has recording
  
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const handleMediaUpload = (files: File[]) => {
    toast({
      title: "Memories Saved",
      description: `Successfully added ${files.length} photos to this chapter.`,
    });
  };

  // Timer logic
  useEffect(() => {
    if (isRecording) {
      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRecording]);

  const toggleRecording = () => {
    if (isRecording) {
      // Stop recording
      setIsRecording(false);
      setIsTranscribing(true);
      
      // Simulate transcription delay
      setTimeout(() => {
        setIsTranscribing(false);
        setTranscription((prev) => prev + "\n\n[Simulated Transcription]: " + 
          "I remember walking down that old dirt road, the dust kicking up around my boots. " +
          "It was summer of '65, and the air smelled like honeysuckle and rain coming in. " +
          "My father always said, 'Son, character is what you do when no one is watching.' " +
          "That stuck with me forever.");
        setRecordings(prev => ({...prev, [currentPromptIndex]: true}));
      }, 2000);
    } else {
      // Start recording
      setIsRecording(true);
      setRecordingTime(0);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const nextPrompt = () => {
    if (currentPromptIndex < week.prompts.length - 1) {
      setCurrentPromptIndex(prev => prev + 1);
      setTranscription(""); 
      setRecordingTime(0);
    }
  };

  const prevPrompt = () => {
    if (currentPromptIndex > 0) {
      setCurrentPromptIndex(prev => prev - 1);
      setTranscription("");
      setRecordingTime(0);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Top Bar */}
      <header className="h-16 border-b bg-white/50 backdrop-blur-sm flex items-center justify-between px-6 sticky top-0 z-50">
        <div className="flex items-center gap-4">
          <Link href="/dashboard">
            <Button variant="ghost" size="icon">
              <ChevronLeft className="h-5 w-5" />
            </Button>
          </Link>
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

      <main className="flex-1 max-w-4xl mx-auto w-full p-6 flex flex-col gap-8">
        {/* Prompt Card */}
        <div className="flex-1 flex flex-col justify-center min-h-[300px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentPromptIndex}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="space-y-6 text-center"
            >
              <h1 className="text-3xl md:text-5xl font-display font-bold text-foreground leading-tight">
                {week.prompts[currentPromptIndex]}
              </h1>
              <p className="text-lg text-muted-foreground font-serif italic">
                Take your time. There's no rush.
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Recording Interface */}
        <div className="bg-white rounded-2xl shadow-xl border border-border/50 p-8 relative overflow-hidden">
          {/* Visualizer Background (Mock) */}
          {isRecording && (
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
            <div className="text-4xl font-mono font-variant-numeric tabular-nums text-primary/80">
              {formatTime(recordingTime)}
            </div>

            <Button
              size="lg"
              variant={isRecording ? "destructive" : "default"}
              className={`h-20 w-20 rounded-full shadow-2xl transition-all ${
                isRecording ? "animate-pulse ring-4 ring-destructive/20" : "hover:scale-105"
              }`}
              onClick={toggleRecording}
            >
              {isRecording ? <Square className="h-8 w-8 fill-current" /> : <Mic className="h-8 w-8" />}
            </Button>
            
            <p className="text-sm text-muted-foreground font-medium uppercase tracking-widest">
              {isRecording ? "Recording..." : isTranscribing ? "Transcribing..." : "Tap to Record"}
            </p>
          </div>
        </div>

        {/* Transcription Preview */}
        {transcription && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="bg-secondary/30 rounded-xl p-6 border border-border/50"
          >
            <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-3">Draft Transcription</h3>
            <p className="font-serif text-lg leading-relaxed whitespace-pre-wrap">
              {transcription}
            </p>
            <div className="mt-4 flex gap-2">
              <Button size="sm" variant="outline" className="gap-2">
                <Play className="h-4 w-4" /> Listen
              </Button>
              <Button size="sm" variant="ghost" className="gap-2">
                <RotateCcw className="h-4 w-4" /> Redo
              </Button>
            </div>
          </motion.div>
        )}

        {/* Navigation Actions */}
        <div className="flex justify-between items-center pt-8 border-t">
          <Button 
            variant="ghost" 
            onClick={prevPrompt}
            disabled={currentPromptIndex === 0}
            className="gap-2"
          >
            <ChevronLeft className="h-4 w-4" /> Previous
          </Button>

          <div className="flex gap-2">
            <MediaUploader onUploadComplete={handleMediaUpload} />
            
            {currentPromptIndex === week.prompts.length - 1 ? (
               <Link href="/dashboard">
                 <Button className="gap-2">
                   Finish Week <Save className="h-4 w-4" />
                 </Button>
               </Link>
            ) : (
              <Button onClick={nextPrompt} className="gap-2">
                Next Prompt <ChevronRight className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
