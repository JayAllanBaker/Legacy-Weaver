import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Share2, Copy, Mail, Check, X, Loader2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface InvitedUser {
  id: string;
  email: string;
  status: "pending" | "accepted";
  name?: string;
}

export function ShareDialog() {
  const [isOpen, setIsOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [invites, setInvites] = useState<InvitedUser[]>([
    { id: "1", email: "sarah@example.com", status: "accepted", name: "Sarah (Daughter)" },
    { id: "2", email: "tom@example.com", status: "pending" }
  ]);

  const handleSendInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setIsSending(true);
    // Simulate API call
    setTimeout(() => {
      setIsSending(false);
      setInvites(prev => [...prev, { 
        id: Math.random().toString(), 
        email, 
        status: "pending" 
      }]);
      setEmail("");
      toast({
        title: "Invite Sent",
        description: `An invitation has been sent to ${email}`,
      });
    }, 1000);
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.origin + "/legacy");
    toast({
      title: "Link Copied",
      description: "Legacy access link copied to clipboard",
    });
  };

  const handleRevoke = (id: string) => {
    setInvites(prev => prev.filter(i => i.id !== id));
    toast({
      title: "Access Revoked",
      description: "User access has been removed.",
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Share2 className="h-4 w-4" /> Share Legacy
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Share Your Legacy</DialogTitle>
          <DialogDescription>
            Invite family members to view your story or get a shareable link.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6 py-4">
          {/* Copy Link Section */}
          <div className="flex items-center space-x-2">
            <div className="grid flex-1 gap-2">
              <Label htmlFor="link" className="sr-only">Link</Label>
              <Input id="link" defaultValue="https://legacy.app/legacy/david-smith" readOnly />
            </div>
            <Button size="sm" className="px-3" onClick={handleCopyLink}>
              <span className="sr-only">Copy</span>
              <Copy className="h-4 w-4" />
            </Button>
          </div>
          
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">Or invite by email</span>
            </div>
          </div>

          {/* Email Invite Form */}
          <form onSubmit={handleSendInvite} className="flex gap-2">
            <Input 
              placeholder="family@example.com" 
              type="email" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Button type="submit" disabled={isSending}>
              {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
            </Button>
          </form>

          {/* Invited Users List */}
          <div className="space-y-4">
            <h4 className="text-sm font-medium text-muted-foreground">People with access</h4>
            <div className="space-y-3">
              {invites.map((invite) => (
                <div key={invite.id} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="text-xs">
                        {invite.name ? invite.name[0] : invite.email[0].toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="grid gap-0.5">
                      <div className="text-sm font-medium leading-none">
                        {invite.name || invite.email}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {invite.status === "accepted" ? (
                          <span className="text-green-600 flex items-center gap-1">
                            Accepted
                          </span>
                        ) : (
                          <span className="text-amber-600">Pending Invite</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    onClick={() => handleRevoke(invite.id)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
