import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { weeks } from "@/lib/data";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { CheckCircle2, Circle, Lock, ArrowRight, BookOpen, Settings, LogOut, Eye, FastForward, Loader2, Library, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ShareDialog } from "@/components/share-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { SyncStatus } from "@/components/sync-status";

interface Profile {
  firstName: string;
  lastName?: string;
  nickname?: string;
}

interface WeekProgress {
  weekId: number;
  isCompleted: boolean;
}

export default function Dashboard() {
  const [, setLocation] = useLocation();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [weekProgress, setWeekProgress] = useState<Record<number, boolean>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isAdvancing, setIsAdvancing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [meResult, profileResult, progressResult] = await Promise.all([
        api.me(),
        api.getProfile(),
        api.getWeekProgress(),
      ]);

      if (meResult.error) {
        setLocation("/auth");
        return;
      }

      if (profileResult.data) {
        setProfile(profileResult.data);
      }

      if (progressResult.data) {
        const progressMap: Record<number, boolean> = {};
        progressResult.data.forEach((p: WeekProgress) => {
          progressMap[p.weekId] = p.isCompleted;
        });
        setWeekProgress(progressMap);
      }
    } catch (error) {
      console.error("Failed to load dashboard data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    await api.logout();
    setLocation("/auth");
  };

  const advanceToNextWeek = async () => {
    if (currentWeek > 12 || isAdvancing) return;
    
    setIsAdvancing(true);
    try {
      const result = await api.updateWeekProgress(currentWeek, true);
      if (!result.error) {
        setWeekProgress(prev => ({ ...prev, [currentWeek]: true }));
      }
    } catch (error) {
      console.error("Failed to advance week:", error);
    } finally {
      setIsAdvancing(false);
    }
  };

  const completedWeeks = Object.values(weekProgress).filter(Boolean).length;
  const currentWeek = completedWeeks + 1;
  const progress = (completedWeeks / 12) * 100;

  const displayName = profile?.nickname || profile?.firstName || "there";
  const initials = profile?.firstName?.charAt(0)?.toUpperCase() || "U";

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b bg-white/50 backdrop-blur-sm sticky top-0 z-50">
          <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-primary" />
              <span className="font-display font-bold text-lg">Legacy</span>
            </div>
            <Skeleton className="h-8 w-32" />
          </div>
        </header>
        <main className="max-w-5xl mx-auto px-6 py-12">
          <Skeleton className="h-10 w-64 mb-4" />
          <Skeleton className="h-4 w-full max-w-md mb-12" />
          <div className="space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-32 w-full rounded-xl" />
            ))}
          </div>
        </main>
      </div>
    );
  }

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
            <SyncStatus />
            <Link href="/entries">
              <Button variant="ghost" size="sm" className="gap-2 text-primary hover:text-primary/80" data-testid="button-view-entries">
                <Library className="h-4 w-4" /> Entries
              </Button>
            </Link>
            <Link href="/legacy">
              <Button variant="ghost" size="sm" className="gap-2 text-primary hover:text-primary/80" data-testid="button-view-legacy">
                <Eye className="h-4 w-4" /> View Legacy
              </Button>
            </Link>
            <Link href="/export">
              <Button variant="ghost" size="sm" className="gap-2 text-primary hover:text-primary/80" data-testid="button-export">
                <Download className="h-4 w-4" /> Export
              </Button>
            </Link>
            <ShareDialog />
            <Link href="/settings">
              <Button variant="ghost" size="icon" className="text-muted-foreground" data-testid="button-settings">
                <Settings className="h-4 w-4" />
              </Button>
            </Link>
            <Button 
              variant="ghost" 
              size="icon" 
              className="text-muted-foreground"
              onClick={handleLogout}
              data-testid="button-logout"
            >
              <LogOut className="h-4 w-4" />
            </Button>
            <span data-testid="text-welcome">Welcome back, {displayName}</span>
            <div 
              className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold font-sans border border-primary/20"
              data-testid="avatar-user"
            >
              {initials}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-12">
        <div className="mb-12 space-y-4">
          <h1 className="text-4xl font-display font-bold text-foreground" data-testid="heading-journey">Your Journey</h1>
          <div className="flex items-center gap-4">
            <Progress value={progress} className="h-2 w-full max-w-md" data-testid="progress-weeks" />
            <span className="text-sm text-muted-foreground font-serif" data-testid="text-progress">
              {completedWeeks} of 12 weeks completed
            </span>
          </div>
        </div>

        <div className="grid gap-6">
          {weeks.map((week) => {
            const isCompleted = weekProgress[week.id] === true;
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
                data-testid={`card-week-${week.id}`}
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

                  <div className="w-full sm:w-auto flex flex-col sm:flex-row gap-2">
                    {isCurrent ? (
                      <>
                        <Link href={`/session/${week.id}`}>
                          <Button className="w-full sm:w-auto gap-2 shadow-md" data-testid={`button-start-week-${week.id}`}>
                            Start Session <ArrowRight className="h-4 w-4" />
                          </Button>
                        </Link>
                        <Button 
                          variant="outline" 
                          size="sm"
                          className="w-full sm:w-auto gap-1 text-xs"
                          onClick={advanceToNextWeek}
                          disabled={isAdvancing || currentWeek > 12}
                          data-testid="button-advance-week"
                        >
                          {isAdvancing ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <FastForward className="h-3 w-3" />
                          )}
                          Skip Week
                        </Button>
                      </>
                    ) : isCompleted ? (
                      <Link href={`/session/${week.id}`}>
                        <Button variant="outline" className="w-full sm:w-auto" data-testid={`button-review-week-${week.id}`}>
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
