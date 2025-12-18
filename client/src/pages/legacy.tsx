import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowLeft, PlayCircle, Quote, Book, ChevronDown } from "lucide-react";
import heroImage from "@assets/generated_images/warm_sunlit_library_with_leather_journal.png";
import boysPhoto from "@assets/generated_images/vintage_photo_of_two_boys.png";
import housePhoto from "@assets/generated_images/vintage_photo_of_yellow_house.png";
import { weeks } from "@/lib/data";
import { FamilyComments } from "@/components/family-comments";

export default function LegacyView() {
  return (
    <div className="min-h-screen bg-[#f8f5f2] text-slate-800 font-serif">
      {/* Cover / Header */}
      <div className="relative h-[60vh] w-full">
        <div className="absolute inset-0 bg-black/40 z-10" />
        <img 
          src={heroImage} 
          alt="Legacy Cover" 
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 z-20 flex flex-col justify-between p-8 md:p-12">
          <Link href="/">
             <Button variant="outline" className="self-start text-white border-white/30 hover:bg-white/10 backdrop-blur-md gap-2">
               <ArrowLeft className="h-4 w-4" /> Back Home
             </Button>
          </Link>
          
          <div className="max-w-3xl mx-auto text-center text-white space-y-6 animate-in fade-in slide-in-from-bottom-10 duration-1000">
            <div className="inline-block border-y border-white/30 py-2 px-6 text-sm uppercase tracking-[0.3em] font-sans">
              The Legacy Of
            </div>
            <h1 className="text-6xl md:text-8xl font-display font-bold tracking-tight text-shadow-lg">
              Dad
            </h1>
            <p className="text-xl md:text-2xl font-light italic opacity-90 max-w-xl mx-auto">
              "Stories, lessons, and love for the generations to come."
            </p>
          </div>
          
          <div className="flex justify-center pb-8 animate-bounce delay-1000">
            <ChevronDown className="h-8 w-8 text-white/70" />
          </div>
        </div>
      </div>

      {/* Book Content */}
      <div className="max-w-4xl mx-auto -mt-20 relative z-30 px-6 pb-24">
        
        {/* Foreword Card */}
        <div className="bg-white p-12 shadow-xl rounded-sm mb-24 paper-shadow">
          <div className="flex justify-center mb-8">
             <Quote className="h-12 w-12 text-primary/20 rotate-180" />
          </div>
          <p className="text-xl md:text-2xl leading-relaxed text-center italic text-slate-600 font-display">
            I'm writing this so you know where you came from. The stories, the mistakes, the lessons, and the love that built our family. I hope this helps you find your way when things get tough.
          </p>
          <div className="mt-8 text-center font-bold text-lg text-primary font-sans tracking-wide">
            — DAD, 2025
          </div>
        </div>

        {/* Table of Contents */}
        <div className="mb-24 px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-display font-bold text-slate-900 mb-4">Table of Contents</h2>
            <div className="w-16 h-1 bg-primary/20 mx-auto" />
          </div>
          <div className="grid md:grid-cols-2 gap-x-12 gap-y-4">
            {weeks.map((week) => (
              <div key={week.id} className="flex items-baseline justify-between group cursor-pointer border-b border-dotted border-slate-300 pb-2">
                <div className="flex items-baseline gap-3">
                  <span className="text-xs font-sans font-bold text-primary/60 w-6">CH {week.id}</span>
                  <span className="font-display text-lg text-slate-700 group-hover:text-primary transition-colors">
                    {week.title}
                  </span>
                </div>
                <span className="text-sm font-sans text-slate-400">
                  {week.id === 1 ? "12" : week.id === 2 ? "24" : week.id * 10 + 4}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Chapter 1 */}
        <div className="space-y-12 bg-white p-12 md:p-16 shadow-sm border border-slate-100">
          <div className="text-center space-y-4 mb-12">
            <span className="text-xs font-sans font-bold tracking-[0.2em] text-primary uppercase">Chapter 2</span>
            <h2 className="text-5xl font-display font-bold text-slate-900">The Early Days</h2>
            <div className="w-24 h-1 bg-primary/20 mx-auto" />
          </div>

          <div className="prose prose-lg prose-slate mx-auto font-serif">
            <p className="first-letter:text-6xl first-letter:font-display first-letter:mr-3 first-letter:float-left first-letter:text-primary first-letter:leading-[0.8]">
              I remember the smell of fresh cut grass on Saturdays. That was the scent of my childhood. We lived in a small yellow house on Maple Street, the kind with a porch that wrapped all the way around.
            </p>
            <p>
              My father was a quiet man, but when he spoke, you listened. I think that's where I learned that words have weight. He didn't waste them.
            </p>
            
            <div className="my-12 p-6 bg-[#f8f5f2] border border-primary/10 rounded-lg flex flex-col md:flex-row gap-6 items-center shadow-inner">
              <Button size="icon" className="rounded-full h-16 w-16 shadow-lg hover:scale-105 transition-transform bg-primary text-white shrink-0">
                <PlayCircle className="h-8 w-8 ml-1" />
              </Button>
              <div className="flex-1 w-full">
                <div className="flex justify-between items-baseline mb-2">
                  <div className="text-xs font-bold uppercase tracking-wide text-primary/60">Audio Memory</div>
                  <div className="font-mono text-xs text-slate-400">02:14</div>
                </div>
                <div className="font-display font-bold text-xl text-slate-800 mb-3">On My Father's Voice</div>
                <div className="h-12 w-full flex items-center gap-1 opacity-40">
                   {/* Mock Waveform */}
                   {[...Array(50)].map((_, i) => (
                     <div 
                        key={i} 
                        className="w-1 bg-slate-800 rounded-full" 
                        style={{ height: `${20 + Math.random() * 80}%` }} 
                     />
                   ))}
                </div>
              </div>
            </div>

            <p>
              School was different back then. We walked three miles... just kidding, it was only one mile, but it felt like ten in the snow. My best friend, Tommy, lived two doors down. We were inseparable until high school.
            </p>
          </div>
          
          {/* Photo Grid */}
          <div className="grid md:grid-cols-2 gap-8 my-16">
             <div className="bg-white p-3 shadow-lg rotate-[-2deg] hover:rotate-0 transition-all duration-500 hover:scale-105 hover:z-10">
               <div className="aspect-[3/4] overflow-hidden bg-slate-100 grayscale-[0.2] sepia-[0.3]">
                  <img src={boysPhoto} alt="Me and Tommy" className="w-full h-full object-cover" />
               </div>
               <div className="pt-4 pb-2 text-center font-handwriting text-slate-600 font-serif italic">
                 Me and Tommy, Summer '68
               </div>
             </div>
             <div className="bg-white p-3 shadow-lg rotate-[2deg] hover:rotate-0 transition-all duration-500 hover:scale-105 hover:z-10 translate-y-8">
                <div className="aspect-[4/3] overflow-hidden bg-slate-100 grayscale-[0.2] sepia-[0.3]">
                  <img src={housePhoto} alt="The House" className="w-full h-full object-cover" />
                </div>
                <div className="pt-4 pb-2 text-center font-handwriting text-slate-600 font-serif italic">
                  The Yellow House on Maple St.
                </div>
             </div>
          </div>

          <p className="text-center text-muted-foreground italic font-sans text-sm mt-24">
            End of Chapter 2
          </p>

          <FamilyComments chapterId={2} />
        </div>

      </div>
    </div>
  );
}
