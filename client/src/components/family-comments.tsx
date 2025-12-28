import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { MessageCircle, Heart, Send, Trash2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

interface CommentData {
  id: number;
  legacyOwnerId: string;
  authorId: string;
  chapterId: number;
  content: string;
  likes: number;
  createdAt: string;
}

interface FamilyCommentsProps {
  chapterId: number;
  legacyOwnerId?: string;
}

export function FamilyComments({ chapterId, legacyOwnerId }: FamilyCommentsProps) {
  const [comments, setComments] = useState<CommentData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [newComment, setNewComment] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    loadComments();
    loadCurrentUser();
  }, [chapterId]);

  const loadCurrentUser = async () => {
    const result = await api.me();
    if (result.data?.user) {
      setCurrentUserId(result.data.user.id);
    }
  };

  const loadComments = async () => {
    setIsLoading(true);
    try {
      const result = await api.getComments(chapterId);
      if (result.data) {
        setComments(result.data);
      }
    } catch (error) {
      console.error("Failed to load comments:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || !currentUserId) return;

    setIsSubmitting(true);
    try {
      const ownerId = legacyOwnerId || currentUserId;
      if (!ownerId) {
        toast({
          title: "Error",
          description: "Could not determine legacy owner.",
          variant: "destructive",
        });
        return;
      }
      
      const result = await api.createComment({
        legacyOwnerId: ownerId,
        chapterId,
        content: newComment.trim(),
      });

      if (result.error) {
        toast({
          title: "Failed to post",
          description: result.error,
          variant: "destructive",
        });
        return;
      }

      if (result.data) {
        setComments([result.data, ...comments]);
        setNewComment("");
        setIsOpen(false);
        toast({
          title: "Memory shared",
          description: "Your memory has been added to this chapter.",
        });
      }
    } catch (error) {
      toast({
        title: "Failed to post",
        description: "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (commentId: number) => {
    try {
      const result = await api.deleteComment(commentId);
      if (result.error) {
        toast({
          title: "Failed to delete",
          description: result.error,
          variant: "destructive",
        });
        return;
      }
      setComments(comments.filter(c => c.id !== commentId));
      toast({
        title: "Memory removed",
        description: "The comment has been deleted.",
      });
    } catch (error) {
      toast({
        title: "Failed to delete",
        description: "Please try again.",
        variant: "destructive",
      });
    }
  };

  const getInitials = (authorId: string) => {
    return authorId.substring(0, 2).toUpperCase();
  };

  return (
    <div className="mt-12 pt-8 border-t border-slate-200">
      <div className="flex items-center justify-between mb-8">
        <h3 className="font-display font-bold text-2xl text-slate-800 flex items-center gap-2">
          Family Memories 
          <span className="text-sm font-sans font-normal text-muted-foreground bg-slate-100 px-2 py-0.5 rounded-full">
            {comments.length}
          </span>
        </h3>
        
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2 shadow-sm" data-testid={`button-add-comment-${chapterId}`}>
              <MessageCircle className="h-4 w-4" /> Add Memory
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="font-display text-xl">Add a Memory</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              <div className="space-y-2">
                <Textarea 
                  placeholder="Share a story, correction, or feeling about this chapter..." 
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  className="min-h-[120px] resize-none font-serif text-base"
                  data-testid={`input-comment-${chapterId}`}
                />
              </div>
              <div className="flex justify-end pt-2">
                <Button 
                  type="submit" 
                  disabled={!newComment.trim() || isSubmitting}
                  data-testid={`button-submit-comment-${chapterId}`}
                >
                  {isSubmitting ? "Posting..." : "Post Memory"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="text-center py-8 text-muted-foreground">
          Loading memories...
        </div>
      ) : comments.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground italic">
          No family memories yet. Be the first to share a memory about this chapter!
        </div>
      ) : (
        <div className="space-y-6">
          {comments.map((comment) => (
            <div key={comment.id} className="flex gap-4 group" data-testid={`comment-${comment.id}`}>
              <Avatar className="h-10 w-10 border border-slate-200">
                <AvatarFallback className="bg-primary/5 text-primary text-xs font-bold">
                  {getInitials(comment.authorId)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 space-y-1">
                <div className="flex items-baseline justify-between">
                  <div className="flex items-baseline gap-2">
                    <span className="font-bold text-slate-900">
                      {comment.authorId === currentUserId ? "You" : "Family Member"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground font-sans">
                      {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
                    </span>
                    {comment.authorId === currentUserId && (
                      <button
                        onClick={() => handleDelete(comment.id)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
                        data-testid={`button-delete-comment-${comment.id}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-slate-700 font-serif leading-relaxed">
                  {comment.content}
                </p>
                <div className="flex gap-4 pt-1">
                  <button className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary transition-colors group/like">
                    <Heart className={`h-3.5 w-3.5 ${comment.likes > 0 ? "fill-red-100 text-red-500" : "group-hover/like:text-red-500"}`} />
                    {comment.likes || "Like"}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
