import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { MessageCircle, Heart, Send, MoreHorizontal, Image as ImageIcon } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface Comment {
  id: string;
  author: {
    name: string;
    avatar?: string;
    relation: string;
  };
  content: string;
  timestamp: Date;
  likes: number;
  hasMedia?: boolean;
}

export function FamilyComments({ chapterId }: { chapterId: number }) {
  const [comments, setComments] = useState<Comment[]>([
    {
      id: "1",
      author: { name: "Sarah", relation: "Daughter" },
      content: "I totally remember this house! The porch swing was my favorite spot. 🥰",
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2), // 2 hours ago
      likes: 3,
    },
    {
      id: "2",
      author: { name: "Tom", relation: "Brother" },
      content: "Mom always said you broke that window, not me! Glad the truth is finally out.",
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24), // 1 day ago
      likes: 5,
    }
  ]);

  const [newComment, setNewComment] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    const comment: Comment = {
      id: Math.random().toString(),
      author: { name: "You", relation: "Family" },
      content: newComment,
      timestamp: new Date(),
      likes: 0
    };

    setComments([comment, ...comments]);
    setNewComment("");
  };

  return (
    <div className="mt-12 pt-8 border-t border-slate-200">
      <div className="flex items-center justify-between mb-8">
        <h3 className="font-display font-bold text-2xl text-slate-800 flex items-center gap-2">
          Family Memories <span className="text-sm font-sans font-normal text-muted-foreground bg-slate-100 px-2 py-0.5 rounded-full">{comments.length}</span>
        </h3>
        
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2 shadow-sm">
              <MessageCircle className="h-4 w-4" /> Add Memory
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="font-display text-xl">Add a Memory</DialogTitle>
            </DialogHeader>
            <form onSubmit={(e) => { handleSubmit(e); setIsOpen(false); }} className="space-y-4 mt-4">
              <div className="space-y-2">
                <Textarea 
                  placeholder="Share a story, correction, or feeling about this chapter..." 
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  className="min-h-[120px] resize-none font-serif text-base"
                />
              </div>
              <div className="flex justify-between items-center pt-2">
                <Button type="button" variant="ghost" size="sm" className="text-muted-foreground">
                  <ImageIcon className="h-4 w-4 mr-2" /> Add Photo
                </Button>
                <Button type="submit" disabled={!newComment.trim()}>
                  Post Memory
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-6">
        {comments.map((comment) => (
          <div key={comment.id} className="flex gap-4 group">
            <Avatar className="h-10 w-10 border border-slate-200">
              <AvatarFallback className="bg-primary/5 text-primary text-xs font-bold">
                {comment.author.name[0]}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 space-y-1">
              <div className="flex items-baseline justify-between">
                <div className="flex items-baseline gap-2">
                  <span className="font-bold text-slate-900">{comment.author.name}</span>
                  <span className="text-xs text-muted-foreground bg-slate-100 px-1.5 py-0.5 rounded-full">
                    {comment.author.relation}
                  </span>
                </div>
                <span className="text-xs text-muted-foreground font-sans">
                  {formatDistanceToNow(comment.timestamp, { addSuffix: true })}
                </span>
              </div>
              <p className="text-slate-700 font-serif leading-relaxed">
                {comment.content}
              </p>
              <div className="flex gap-4 pt-1">
                <button className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary transition-colors group/like">
                  <Heart className={`h-3.5 w-3.5 ${comment.likes > 0 ? "fill-red-100 text-red-500" : "group-hover/like:text-red-500"}`} />
                  {comment.likes || "Like"}
                </button>
                <button className="text-xs text-muted-foreground hover:text-foreground transition-colors">
                  Reply
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
