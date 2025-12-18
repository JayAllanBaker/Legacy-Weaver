import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Save, Key, Cpu, AlertCircle, CheckCircle2 } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { toast } from "@/hooks/use-toast";

export default function SettingsPage() {
  const [, setLocation] = useLocation();
  const [provider, setProvider] = useState("openai");
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState("gpt-4o");
  const [isSaved, setIsSaved] = useState(false);

  // Mock loading saved settings
  useEffect(() => {
    const savedProvider = localStorage.getItem("llm_provider");
    if (savedProvider) setProvider(savedProvider);
    
    // Don't actually load the key for security in this demo, just show placeholder if exists
    if (localStorage.getItem("llm_api_key")) {
       setApiKey("sk-****************************");
    }
  }, []);

  const handleSave = () => {
    // In a real app, you would validate and maybe test the connection here
    localStorage.setItem("llm_provider", provider);
    if (!apiKey.includes("*")) {
        localStorage.setItem("llm_api_key", apiKey);
    }
    localStorage.setItem("llm_model", model);
    
    setIsSaved(true);
    toast({
      title: "Settings Saved",
      description: "Your AI preferences have been updated.",
    });
    
    setTimeout(() => setIsSaved(false), 2000);
  };

  return (
    <div className="min-h-screen bg-background py-8 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center gap-4 mb-6">
          <Link href="/dashboard">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <h1 className="text-2xl font-display font-bold">Settings</h1>
        </div>

        <Tabs defaultValue="ai" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-8">
            <TabsTrigger value="ai">AI & Intelligence</TabsTrigger>
            <TabsTrigger value="profile">Profile & Account</TabsTrigger>
          </TabsList>

          <TabsContent value="ai">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Cpu className="h-5 w-5 text-primary" />
                  LLM Configuration
                </CardTitle>
                <CardDescription>
                  Configure the AI model that powers your legacy interviewer and transcription.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <Alert variant="default" className="bg-primary/5 border-primary/20">
                  <AlertCircle className="h-4 w-4 text-primary" />
                  <AlertTitle className="text-primary font-bold">Privacy Note</AlertTitle>
                  <AlertDescription className="text-muted-foreground text-xs mt-1">
                    Your API keys are stored locally in your browser. We recommend using a dedicated API key with usage limits.
                  </AlertDescription>
                </Alert>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>AI Provider</Label>
                    <Select value={provider} onValueChange={setProvider}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a provider" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="openai">OpenAI</SelectItem>
                        <SelectItem value="anthropic">Anthropic</SelectItem>
                        <SelectItem value="custom">Custom / Local (Ollama)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Model</Label>
                    <Select value={model} onValueChange={setModel}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a model" />
                      </SelectTrigger>
                      <SelectContent>
                        {provider === "openai" && (
                          <>
                            <SelectItem value="gpt-4o">GPT-4o (Recommended)</SelectItem>
                            <SelectItem value="gpt-4-turbo">GPT-4 Turbo</SelectItem>
                            <SelectItem value="gpt-3.5-turbo">GPT-3.5 Turbo</SelectItem>
                          </>
                        )}
                        {provider === "anthropic" && (
                          <>
                            <SelectItem value="claude-3-5-sonnet">Claude 3.5 Sonnet</SelectItem>
                            <SelectItem value="claude-3-opus">Claude 3 Opus</SelectItem>
                          </>
                        )}
                        {provider === "custom" && (
                          <>
                            <SelectItem value="llama3">Llama 3</SelectItem>
                            <SelectItem value="mistral">Mistral</SelectItem>
                          </>
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  {provider === "custom" && (
                    <div className="space-y-2">
                      <Label>API Endpoint</Label>
                      <Input placeholder="http://localhost:11434/v1" />
                      <p className="text-xs text-muted-foreground">The base URL for your compatible API.</p>
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label className="flex items-center justify-between">
                      API Key
                      <span className="text-xs text-muted-foreground font-normal">
                        {provider === "openai" ? "Starts with sk-..." : provider === "anthropic" ? "Starts with sk-ant-..." : ""}
                      </span>
                    </Label>
                    <div className="relative">
                      <Key className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input 
                        type="password" 
                        value={apiKey} 
                        onChange={(e) => setApiKey(e.target.value)}
                        className="pl-9 font-mono" 
                        placeholder={provider === "custom" ? "Optional for local models" : "Enter your API Key"}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-4">
                     <div className="space-y-0.5">
                       <Label>Auto-Transcribe</Label>
                       <p className="text-xs text-muted-foreground">Automatically transcribe audio after recording.</p>
                     </div>
                     <Switch defaultChecked />
                  </div>
                  
                  <div className="flex items-center justify-between">
                     <div className="space-y-0.5">
                       <Label>AI Interviewer</Label>
                       <p className="text-xs text-muted-foreground">Allow AI to ask follow-up questions.</p>
                     </div>
                     <Switch defaultChecked />
                  </div>
                </div>
              </CardContent>
              <CardFooter className="flex justify-end border-t p-6">
                <Button onClick={handleSave} className="gap-2" disabled={isSaved}>
                  {isSaved ? <CheckCircle2 className="h-4 w-4" /> : <Save className="h-4 w-4" />}
                  {isSaved ? "Saved" : "Save Changes"}
                </Button>
              </CardFooter>
            </Card>
          </TabsContent>

          <TabsContent value="profile">
            <Card>
              <CardHeader>
                <CardTitle>Profile Settings</CardTitle>
                <CardDescription>Manage your personal information and preferences.</CardDescription>
              </CardHeader>
              <CardContent>
                 <div className="flex flex-col items-center justify-center py-8 text-muted-foreground space-y-4">
                   <p>Go to the setup wizard to update your legacy profile.</p>
                   <Link href="/setup">
                     <Button variant="outline">Open Profile Setup</Button>
                   </Link>
                 </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
