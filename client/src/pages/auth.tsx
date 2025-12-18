import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BookOpen, ArrowRight, Loader2 } from "lucide-react";
import heroImage from "@assets/generated_images/warm_sunlit_library_with_leather_journal.png";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

export default function AuthPage() {
  const [, setLocation] = useLocation();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const { toast } = useToast();

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    const formData = new FormData(e.currentTarget);
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    const result = await api.login(email, password);
    
    if (result.error) {
      setError(result.error);
      setIsLoading(false);
      toast({
        title: "Login failed",
        description: result.error,
        variant: "destructive",
      });
    } else {
      const profileResult = await api.getProfile();
      if (profileResult.data && profileResult.data.firstName) {
        setLocation("/dashboard");
      } else {
        setLocation("/setup");
      }
      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    const formData = new FormData(e.currentTarget);
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    const result = await api.signup(email, password);
    
    if (result.error) {
      setError(result.error);
      setIsLoading(false);
      toast({
        title: "Signup failed",
        description: result.error,
        variant: "destructive",
      });
    } else {
      setLocation("/setup");
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid md:grid-cols-2">
      {/* Left Side - Form */}
      <div className="flex flex-col justify-center items-center p-8 bg-background relative">
        <div className="absolute top-8 left-8 flex items-center gap-2">
          <BookOpen className="h-6 w-6 text-primary" />
          <span className="font-display font-bold text-xl tracking-tight">Legacy</span>
        </div>

        <div className="w-full max-w-md space-y-8">
          <div className="space-y-2 text-center">
            <h1 className="text-3xl font-display font-bold">Welcome Back</h1>
            <p className="text-muted-foreground font-serif">Continue writing your story.</p>
          </div>

          <Tabs defaultValue="login" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-8">
              <TabsTrigger value="login">Sign In</TabsTrigger>
              <TabsTrigger value="register">Create Account</TabsTrigger>
            </TabsList>
            
            <TabsContent value="login">
              <form onSubmit={handleLogin} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="login-email">Email</Label>
                  <Input id="login-email" name="email" type="email" placeholder="dad@example.com" required className="h-11" data-testid="input-login-email" />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <Label htmlFor="login-password">Password</Label>
                    <Link href="#" className="text-xs text-primary hover:underline">Forgot password?</Link>
                  </div>
                  <Input id="login-password" name="password" type="password" required className="h-11" data-testid="input-login-password" />
                </div>
                <Button type="submit" className="w-full h-11 text-base" disabled={isLoading} data-testid="button-login">
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    <>
                      Sign In <ArrowRight className="ml-2 h-4 w-4" />
                    </>
                  )}
                </Button>
              </form>
            </TabsContent>
            
            <TabsContent value="register">
              <form onSubmit={handleRegister} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="register-email">Email</Label>
                  <Input id="register-email" name="email" type="email" placeholder="dad@example.com" required className="h-11" data-testid="input-register-email" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="register-password">Password</Label>
                  <Input id="register-password" name="password" type="password" required className="h-11" data-testid="input-register-password" />
                </div>
                <Button type="submit" className="w-full h-11 text-base" disabled={isLoading} data-testid="button-register">
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creating account...
                    </>
                  ) : (
                    <>
                      Start My Legacy <ArrowRight className="ml-2 h-4 w-4" />
                    </>
                  )}
                </Button>
              </form>
            </TabsContent>
          </Tabs>

          <p className="text-center text-sm text-muted-foreground mt-8">
            By continuing, you agree to our Terms of Service and Privacy Policy.
          </p>
        </div>
      </div>

      {/* Right Side - Image */}
      <div className="hidden md:block relative bg-slate-900">
        <div className="absolute inset-0 bg-primary/20 mix-blend-multiply z-10" />
        <img 
          src={heroImage} 
          alt="Library" 
          className="w-full h-full object-cover opacity-80"
        />
        <div className="absolute inset-0 z-20 flex flex-col justify-end p-16 text-white">
          <blockquote className="space-y-6 max-w-lg">
            <p className="text-2xl font-serif italic leading-relaxed">
              "The greatest legacy one can pass on to one's children and grandchildren is not money or other material things accumulated in one's life, but rather a legacy of character and faith."
            </p>
            <footer className="font-display font-bold tracking-wide uppercase text-sm opacity-80">
              — Billy Graham
            </footer>
          </blockquote>
        </div>
      </div>
    </div>
  );
}
