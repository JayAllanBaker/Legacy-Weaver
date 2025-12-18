import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowRight, BookOpen, Mic } from "lucide-react";
import heroImage from "@assets/generated_images/warm_sunlit_library_with_leather_journal.png";

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Navigation */}
      <nav className="p-6 flex justify-between items-center max-w-7xl mx-auto w-full">
        <div className="flex items-center gap-2">
          <BookOpen className="h-6 w-6 text-primary" />
          <span className="font-display font-bold text-xl tracking-tight">Legacy</span>
        </div>
        <div className="flex gap-4">
          <Link href="/legacy">
            <Button variant="ghost" className="font-serif">View Legacy</Button>
          </Link>
          <Link href="/dashboard">
            <Button className="font-sans">Sign In</Button>
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="flex-1">
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-r from-background via-background/80 to-transparent z-10" />
          <div className="h-[60vh] w-full overflow-hidden">
             <img 
              src={heroImage} 
              alt="Warm library with journal" 
              className="w-full h-full object-cover"
            />
          </div>
          
          <div className="absolute inset-0 z-20 flex items-center">
            <div className="max-w-7xl mx-auto px-6 w-full">
              <div className="max-w-2xl space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-1000">
                <h1 className="text-5xl md:text-7xl font-display font-bold text-foreground leading-tight">
                  Tell your story.<br/>
                  <span className="text-primary italic">Leave a legacy.</span>
                </h1>
                <p className="text-xl md:text-2xl text-muted-foreground font-serif max-w-lg">
                  A guided journey to capture your memories, wisdom, and voice for the generations to come.
                </p>
                <div className="flex gap-4 pt-4">
                  <Link href="/dashboard">
                    <Button size="lg" className="h-14 px-8 text-lg gap-2 shadow-lg hover:shadow-xl transition-all">
                      Start Your Journey <ArrowRight className="h-5 w-5" />
                    </Button>
                  </Link>
                  <Link href="/legacy">
                    <Button size="lg" variant="outline" className="h-14 px-8 text-lg gap-2 bg-white/50 backdrop-blur-sm border-primary/20 hover:bg-white/80">
                      View Example <BookOpen className="h-5 w-5" />
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Features Grid */}
        <section className="py-24 px-6 bg-white/50">
          <div className="max-w-7xl mx-auto">
            <div className="grid md:grid-cols-3 gap-12">
              <div className="space-y-4">
                <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-6">
                  <Mic className="h-6 w-6" />
                </div>
                <h3 className="text-2xl font-display font-bold">Just Speak</h3>
                <p className="text-muted-foreground text-lg">
                  Answer simple prompts by talking. We transcribe your voice into beautiful chapters automatically.
                </p>
              </div>
              <div className="space-y-4">
                <div className="h-12 w-12 rounded-full bg-accent/20 flex items-center justify-center text-accent-foreground mb-6">
                  <BookOpen className="h-6 w-6" />
                </div>
                <h3 className="text-2xl font-display font-bold">12 Week Plan</h3>
                <p className="text-muted-foreground text-lg">
                  A structured journey covering childhood, love, career, and values. 30 minutes a week is all it takes.
                </p>
              </div>
              <div className="space-y-4">
                <div className="h-12 w-12 rounded-full bg-secondary flex items-center justify-center text-secondary-foreground mb-6">
                  <ArrowRight className="h-6 w-6" />
                </div>
                <h3 className="text-2xl font-display font-bold">Forever Kept</h3>
                <p className="text-muted-foreground text-lg">
                  Your photos, voice, and stories stored securely in a digital vault for your family to cherish.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
