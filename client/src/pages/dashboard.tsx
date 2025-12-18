import { Link } from "wouter";
import { weeks } from "@/lib/data";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { CheckCircle2, Circle, Lock, ArrowRight, BookOpen, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";

import { ShareDialog } from "@/components/share-dialog";

export default function Dashboard() {
  // Mock progress state - default to Week 1 for new users
  const currentWeek = 1;
  const progress = ((currentWeek - 1) / 12) * 100;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-white/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/">
            <div className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity">
              <BookOpen className="h-5 w-5 text-primary" />
              <span className="font-display font-bold text-lg">Legacy</span>
            </div>
          </Link>
          <div className="flex items-center gap-4 text-sm text-muted-foreground font-serif">
            <ShareDialog />
            <Link href="/settings">
              <Button variant="ghost" size="icon" className="text-muted-foreground">
                <Settings className="h-4 w-4" />
              </Button>
            </Link>
            <span>Welcome back, David</span>
            <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold font-sans border border-primary/20">
              D
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-12">
        <div className="mb-12 space-y-4">
          <h1 className="text-4xl font-display font-bold text-foreground">Your Journey</h1>
          <div className="flex items-center gap-4">
            <Progress value={progress} className="h-2 w-full max-w-md" />
            <span className="text-sm text-muted-foreground font-serif">Week {currentWeek} of 12</span>
          </div>
        </div>

        <div className="grid gap-6">
          {weeks.map((week) => {
            const isCompleted = week.id < currentWeek;
            const isCurrent = week.id === currentWeek;
            const isLocked = week.id > currentWeek;

            return (
              <div 
                key={week.id}
                className={`group relative overflow-hidden rounded-xl border transition-all duration-300 ${
                  isCurrent 
                    ? "bg-white border-primary/50 shadow-lg scale-[1.02] ring-1 ring-primary/20" 
                    : "bg-white/60 border-border/50 hover:bg-white"
                } ${isLocked ? "opacity-60 grayscale-[0.5]" : ""}`}
              >
                <div className="p-6 sm:p-8 flex flex-col sm:flex-row gap-6 items-start sm:items-center justify-between">
                  <div className="flex items-start gap-4 flex-1">
                    <div className="mt-1">
                      {isCompleted ? (
                        <CheckCircle2 className="h-6 w-6 text-accent" />
                      ) : isLocked ? (
                        <Lock className="h-6 w-6 text-muted-foreground/50" />
                      ) : (
                        <Circle className="h-6 w-6 text-primary animate-pulse" />
                      )}
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-bold tracking-wider text-muted-foreground uppercase">
                          Week {week.id}
                        </span>
                        {isCurrent && (
                          <span className="bg-primary/10 text-primary text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wide">
                            Current
                          </span>
                        )}
                      </div>
                      <h3 className={`text-xl font-display font-bold ${isLocked ? "text-muted-foreground" : "text-foreground"}`}>
                        {week.title}
                      </h3>
                      <p className="text-muted-foreground font-serif max-w-xl">
                        {week.description}
                      </p>
                    </div>
                  </div>

                  <div className="w-full sm:w-auto">
                    {isCurrent ? (
                      <Link href={`/session/${week.id}`}>
                        <Button className="w-full sm:w-auto gap-2 shadow-md">
                          Start Session <ArrowRight className="h-4 w-4" />
                        </Button>
                      </Link>
                    ) : isCompleted ? (
                      <Link href={`/session/${week.id}`}>
                        <Button variant="outline" className="w-full sm:w-auto">
                          Review Chapter
                        </Button>
                      </Link>
                    ) : (
                      <Button variant="ghost" disabled className="w-full sm:w-auto opacity-50">
                        Locked
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
