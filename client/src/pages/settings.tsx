import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Save, Key, Cpu, AlertCircle, CheckCircle2, User, Loader2, Wifi, WifiOff, Mic, MessageSquare } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { toast } from "@/hooks/use-toast";
import { api } from "@/lib/api";

interface Profile {
  firstName: string;
  lastName: string;
  nickname: string;
  dateOfBirth: string;
  placeOfBirth: string;
  spouseName: string;
  anniversary: string;
  children: Array<{ name: string; birthDate: string }>;
  writingGoal: string;
  focusTopics: string;
  tone: string;
}

export default function SettingsPage() {
  const [, setLocation] = useLocation();
  const [provider, setProvider] = useState("openai");
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState("gpt-4o");
  const [customEndpoint, setCustomEndpoint] = useState("");
  const [azureDeploymentName, setAzureDeploymentName] = useState("");
  const [azureWhisperDeploymentName, setAzureWhisperDeploymentName] = useState("");
  const [azureApiVersion, setAzureApiVersion] = useState("2024-12-01-preview");
  const [autoTranscribe, setAutoTranscribe] = useState(true);
  const [aiInterviewer, setAiInterviewer] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  
  const [profile, setProfile] = useState<Profile>({
    firstName: "",
    lastName: "",
    nickname: "",
    dateOfBirth: "",
    placeOfBirth: "",
    spouseName: "",
    anniversary: "",
    children: [],
    writingGoal: "",
    focusTopics: "",
    tone: "",
  });
  const [isProfileSaving, setIsProfileSaving] = useState(false);
  const [healthCheck, setHealthCheck] = useState<{ success?: boolean; message?: string; latency?: number; config?: { provider: string; model: string; endpoint?: string; deploymentName?: string; apiVersion?: string; testUrl?: string } } | null>(null);
  const [isTesting, setIsTesting] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const meResult = await api.me();
      if (meResult.error) {
        setLocation("/auth");
        return;
      }

      const [llmResult, profileResult] = await Promise.all([
        api.getLLMSettings(),
        api.getProfile(),
      ]);

      if (llmResult.error) {
        setLocation("/auth");
        return;
      }

      if (llmResult.data) {
        setProvider(llmResult.data.provider || "openai");
        setModel(llmResult.data.model || "gpt-4o");
        setApiKey(llmResult.data.apiKey ? "****************************" : "");
        setCustomEndpoint(llmResult.data.customEndpoint || "");
        setAzureDeploymentName(llmResult.data.azureDeploymentName || "");
        setAzureWhisperDeploymentName(llmResult.data.azureWhisperDeploymentName || "");
        setAzureApiVersion(llmResult.data.azureApiVersion || "2024-12-01-preview");
        setAutoTranscribe(llmResult.data.autoTranscribe ?? true);
        setAiInterviewer(llmResult.data.aiInterviewer ?? true);
      }

      if (profileResult.data) {
        setProfile({
          firstName: profileResult.data.firstName || "",
          lastName: profileResult.data.lastName || "",
          nickname: profileResult.data.nickname || "",
          dateOfBirth: profileResult.data.dateOfBirth || "",
          placeOfBirth: profileResult.data.placeOfBirth || "",
          spouseName: profileResult.data.spouseName || "",
          anniversary: profileResult.data.anniversary || "",
          children: profileResult.data.children || [],
          writingGoal: profileResult.data.writingGoal || "",
          focusTopics: profileResult.data.focusTopics || "",
          tone: profileResult.data.tone || "",
        });
      }
    } catch (error) {
      console.error("Failed to load settings:", error);
      setLocation("/auth");
    } finally {
      setIsLoading(false);
    }
  };

  const cleanAzureEndpoint = (endpoint: string): string => {
    try {
      const url = new URL(endpoint);
      return `${url.protocol}//${url.host}`;
    } catch {
      return endpoint.split("/openai/")[0];
    }
  };

  const handleSaveAI = async () => {
    setIsSaving(true);
    try {
      const cleanedEndpoint = provider === "azure" ? cleanAzureEndpoint(customEndpoint) : customEndpoint;
      
      const result = await api.saveLLMSettings({
        provider,
        model,
        apiKey: apiKey.includes("*") ? undefined : apiKey,
        customEndpoint: cleanedEndpoint,
        azureDeploymentName,
        azureWhisperDeploymentName,
        azureApiVersion,
        autoTranscribe,
        aiInterviewer,
      });
      
      if (result.error === "Not authenticated") {
        setLocation("/auth");
        return;
      }

      if (result.error) {
        toast({
          title: "Error",
          description: result.error,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Settings Saved",
          description: "Your AI preferences have been updated.",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save settings",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveProfile = async () => {
    setIsProfileSaving(true);
    try {
      const result = await api.updateProfile(profile);

      if (result.error === "Not authenticated") {
        setLocation("/auth");
        return;
      }

      if (result.error) {
        toast({
          title: "Error",
          description: result.error,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Profile Saved",
          description: "Your profile has been updated.",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save profile",
        variant: "destructive",
      });
    } finally {
      setIsProfileSaving(false);
    }
  };

  const updateProfile = (field: keyof Profile, value: any) => {
    setProfile((prev) => ({ ...prev, [field]: value }));
  };

  const handleTestConnection = async () => {
    setIsTesting(true);
    setHealthCheck(null);
    try {
      const result = await api.testLLMConnection();
      if (result.error === "Not authenticated") {
        setLocation("/auth");
        return;
      }
      if (result.data) {
        setHealthCheck(result.data);
      } else {
        setHealthCheck({ success: false, message: result.error || "Test failed" });
      }
    } catch (error) {
      setHealthCheck({ success: false, message: "Connection test failed" });
    } finally {
      setIsTesting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background py-8 px-4 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-8 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center gap-4 mb-6">
          <Link href="/dashboard">
            <Button variant="ghost" size="icon" data-testid="button-back">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <h1 className="text-2xl font-display font-bold">Settings</h1>
        </div>

        <Tabs defaultValue="profile" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-8">
            <TabsTrigger value="profile" data-testid="tab-profile">Profile & Account</TabsTrigger>
            <TabsTrigger value="ai" data-testid="tab-ai">AI & Intelligence</TabsTrigger>
          </TabsList>

          <TabsContent value="profile">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5 text-primary" />
                  Your Profile
                </CardTitle>
                <CardDescription>Update your personal information and legacy preferences.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="firstName">First Name</Label>
                    <Input
                      id="firstName"
                      value={profile.firstName}
                      onChange={(e) => updateProfile("firstName", e.target.value)}
                      placeholder="Your first name"
                      data-testid="input-firstName"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lastName">Last Name</Label>
                    <Input
                      id="lastName"
                      value={profile.lastName}
                      onChange={(e) => updateProfile("lastName", e.target.value)}
                      placeholder="Your last name"
                      data-testid="input-lastName"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="nickname">Nickname</Label>
                    <Input
                      id="nickname"
                      value={profile.nickname}
                      onChange={(e) => updateProfile("nickname", e.target.value)}
                      placeholder="e.g., Dad, Pop-pop, Grandma"
                      data-testid="input-nickname"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="dateOfBirth">Date of Birth</Label>
                    <Input
                      id="dateOfBirth"
                      type="date"
                      value={profile.dateOfBirth}
                      onChange={(e) => updateProfile("dateOfBirth", e.target.value)}
                      data-testid="input-dateOfBirth"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="placeOfBirth">Place of Birth</Label>
                  <Input
                    id="placeOfBirth"
                    value={profile.placeOfBirth}
                    onChange={(e) => updateProfile("placeOfBirth", e.target.value)}
                    placeholder="City, State, Country"
                    data-testid="input-placeOfBirth"
                  />
                </div>

                <div className="border-t pt-6">
                  <h4 className="font-semibold mb-4">Family Information</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="spouseName">Spouse/Partner Name</Label>
                      <Input
                        id="spouseName"
                        value={profile.spouseName}
                        onChange={(e) => updateProfile("spouseName", e.target.value)}
                        placeholder="Their name"
                        data-testid="input-spouseName"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="anniversary">Anniversary</Label>
                      <Input
                        id="anniversary"
                        type="date"
                        value={profile.anniversary}
                        onChange={(e) => updateProfile("anniversary", e.target.value)}
                        data-testid="input-anniversary"
                      />
                    </div>
                  </div>
                </div>

                <div className="border-t pt-6">
                  <h4 className="font-semibold mb-4">Legacy Preferences</h4>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="writingGoal">Why are you writing this?</Label>
                      <Select 
                        value={profile.writingGoal} 
                        onValueChange={(v) => updateProfile("writingGoal", v)}
                      >
                        <SelectTrigger data-testid="select-writingGoal">
                          <SelectValue placeholder="Select your goal" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="To share family history">To share family history</SelectItem>
                          <SelectItem value="To pass down wisdom">To pass down wisdom</SelectItem>
                          <SelectItem value="To process my life">To process my life</SelectItem>
                          <SelectItem value="Just for fun">Just for fun</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="tone">Preferred Tone</Label>
                      <Select 
                        value={profile.tone} 
                        onValueChange={(v) => updateProfile("tone", v)}
                      >
                        <SelectTrigger data-testid="select-tone">
                          <SelectValue placeholder="Select preferred tone" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Warm & Reflective">Warm & Reflective</SelectItem>
                          <SelectItem value="Humorous & Light">Humorous & Light</SelectItem>
                          <SelectItem value="Formal & Factual">Formal & Factual</SelectItem>
                          <SelectItem value="Storytelling & Vivid">Storytelling & Vivid</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="focusTopics">Topics to Focus On</Label>
                      <Textarea
                        id="focusTopics"
                        value={profile.focusTopics}
                        onChange={(e) => updateProfile("focusTopics", e.target.value)}
                        placeholder="e.g., My military service, growing up on a farm, raising my children..."
                        className="min-h-[80px]"
                        data-testid="input-focusTopics"
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
              <CardFooter className="flex justify-end border-t p-6">
                <Button 
                  onClick={handleSaveProfile} 
                  className="gap-2" 
                  disabled={isProfileSaving}
                  data-testid="button-save-profile"
                >
                  {isProfileSaving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  {isProfileSaving ? "Saving..." : "Save Profile"}
                </Button>
              </CardFooter>
            </Card>
          </TabsContent>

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
                    Your API keys are encrypted and stored securely. We recommend using a dedicated API key with usage limits.
                  </AlertDescription>
                </Alert>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>AI Provider</Label>
                    <Select value={provider} onValueChange={setProvider}>
                      <SelectTrigger data-testid="select-provider">
                        <SelectValue placeholder="Select a provider" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="openai">OpenAI</SelectItem>
                        <SelectItem value="azure">Azure OpenAI</SelectItem>
                        <SelectItem value="anthropic">Anthropic</SelectItem>
                        <SelectItem value="custom">Custom / Local (Ollama)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {provider !== "azure" && (
                    <div className="space-y-2">
                      <Label>Model</Label>
                      <Select value={model} onValueChange={setModel}>
                        <SelectTrigger data-testid="select-model">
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
                  )}

                  {provider === "azure" && (
                    <>
                      <div className="space-y-2">
                        <Label>Azure Endpoint</Label>
                        <Input 
                          placeholder="https://your-resource.cognitiveservices.azure.com" 
                          value={customEndpoint}
                          onChange={(e) => setCustomEndpoint(e.target.value)}
                          data-testid="input-azureEndpoint"
                        />
                        <p className="text-xs text-muted-foreground">Your Azure OpenAI resource endpoint (shared by both services below)</p>
                      </div>

                      <div className="space-y-2">
                        <Label>API Version</Label>
                        <Input 
                          placeholder="2024-12-01-preview" 
                          value={azureApiVersion}
                          onChange={(e) => setAzureApiVersion(e.target.value)}
                          data-testid="input-azureApiVersion"
                        />
                      </div>

                      <div className="rounded-lg border border-sage-200 bg-sage-50/50 p-4 space-y-4">
                        <div className="flex items-center gap-2">
                          <MessageSquare className="h-5 w-5 text-sage-600" />
                          <h4 className="font-semibold text-sage-800">Chat & Follow-up Questions</h4>
                        </div>
                        <p className="text-sm text-muted-foreground">Used to generate thoughtful follow-up questions based on your recordings.</p>
                        
                        <div className="space-y-2">
                          <Label>Chat Deployment Name</Label>
                          <Input 
                            placeholder="model-router or gpt-4o" 
                            value={azureDeploymentName}
                            onChange={(e) => setAzureDeploymentName(e.target.value)}
                            data-testid="input-azureDeployment"
                          />
                          <p className="text-xs text-muted-foreground">Your Azure deployment that supports chat completions</p>
                        </div>

                        <div className="space-y-2">
                          <Label>Model Name</Label>
                          <Input 
                            placeholder="gpt-4o" 
                            value={model}
                            onChange={(e) => setModel(e.target.value)}
                            data-testid="input-azureModel"
                          />
                          <p className="text-xs text-muted-foreground">The underlying model (e.g., gpt-4o, gpt-4o-mini)</p>
                        </div>
                      </div>

                      <div className="rounded-lg border border-leather-200 bg-leather-50/50 p-4 space-y-4">
                        <div className="flex items-center gap-2">
                          <Mic className="h-5 w-5 text-leather-600" />
                          <h4 className="font-semibold text-leather-800">Audio Transcription (Whisper)</h4>
                        </div>
                        <p className="text-sm text-muted-foreground">Used to convert your voice recordings into text. Requires a Whisper model deployment.</p>
                        
                        <div className="space-y-2">
                          <Label>Whisper Deployment Name</Label>
                          <Input 
                            placeholder="whisper" 
                            value={azureWhisperDeploymentName}
                            onChange={(e) => setAzureWhisperDeploymentName(e.target.value)}
                            data-testid="input-azureWhisperDeployment"
                          />
                          <p className="text-xs text-muted-foreground">Your Azure deployment with Whisper model. If empty, recordings won't be transcribed.</p>
                        </div>
                      </div>
                    </>
                  )}

                  {provider === "custom" && (
                    <div className="space-y-2">
                      <Label>API Endpoint</Label>
                      <Input 
                        placeholder="http://localhost:11434/v1" 
                        value={customEndpoint}
                        onChange={(e) => setCustomEndpoint(e.target.value)}
                        data-testid="input-customEndpoint"
                      />
                      <p className="text-xs text-muted-foreground">The base URL for your compatible API.</p>
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label className="flex items-center justify-between">
                      API Key
                      <span className="text-xs text-muted-foreground font-normal">
                        {provider === "openai" ? "Starts with sk-..." : provider === "anthropic" ? "Starts with sk-ant-..." : provider === "azure" ? "Found in Azure portal" : ""}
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
                        data-testid="input-apiKey"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-4">
                     <div className="space-y-0.5">
                       <Label>Auto-Transcribe</Label>
                       <p className="text-xs text-muted-foreground">Automatically transcribe audio after recording.</p>
                     </div>
                     <Switch 
                       checked={autoTranscribe} 
                       onCheckedChange={setAutoTranscribe}
                       data-testid="switch-autoTranscribe"
                     />
                  </div>
                  
                  <div className="flex items-center justify-between">
                     <div className="space-y-0.5">
                       <Label>AI Interviewer</Label>
                       <p className="text-xs text-muted-foreground">Allow AI to ask follow-up questions.</p>
                     </div>
                     <Switch 
                       checked={aiInterviewer} 
                       onCheckedChange={setAiInterviewer}
                       data-testid="switch-aiInterviewer"
                     />
                  </div>
                </div>
              </CardContent>
              <CardFooter className="flex flex-col gap-4 border-t p-6">
                {healthCheck && (
                  <div className="w-full space-y-2">
                    <div className={`flex items-center gap-2 p-3 rounded-lg ${
                      healthCheck.success 
                        ? "bg-green-50 text-green-800 border border-green-200" 
                        : "bg-red-50 text-red-800 border border-red-200"
                    }`}>
                      {healthCheck.success ? (
                        <Wifi className="h-4 w-4 flex-shrink-0" />
                      ) : (
                        <WifiOff className="h-4 w-4 flex-shrink-0" />
                      )}
                      <span className="text-sm flex-1">{healthCheck.message}</span>
                      {healthCheck.latency && (
                        <span className="text-xs opacity-70">{healthCheck.latency}ms</span>
                      )}
                    </div>
                    {healthCheck.config && (
                      <div className="bg-muted/50 p-3 rounded-lg text-xs font-mono space-y-1">
                        <p className="font-semibold text-muted-foreground mb-2">Current Config (from database):</p>
                        <p><span className="text-muted-foreground">Provider:</span> {healthCheck.config.provider}</p>
                        <p><span className="text-muted-foreground">Model:</span> {healthCheck.config.model}</p>
                        {healthCheck.config.endpoint && (
                          <p><span className="text-muted-foreground">Endpoint:</span> {healthCheck.config.endpoint}</p>
                        )}
                        {healthCheck.config.deploymentName && (
                          <p><span className="text-muted-foreground">Deployment:</span> {healthCheck.config.deploymentName}</p>
                        )}
                        {healthCheck.config.apiVersion && (
                          <p><span className="text-muted-foreground">API Version:</span> {healthCheck.config.apiVersion}</p>
                        )}
                        {healthCheck.config.testUrl && (
                          <p className="break-all"><span className="text-muted-foreground">Test URL:</span> {healthCheck.config.testUrl}</p>
                        )}
                      </div>
                    )}
                  </div>
                )}
                <div className="flex justify-end gap-3 w-full">
                  <Button 
                    variant="outline"
                    onClick={handleTestConnection} 
                    className="gap-2" 
                    disabled={isTesting}
                    data-testid="button-test-connection"
                  >
                    {isTesting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Wifi className="h-4 w-4" />
                    )}
                    {isTesting ? "Testing..." : "Test Connection"}
                  </Button>
                  <Button 
                    onClick={handleSaveAI} 
                    className="gap-2" 
                    disabled={isSaving}
                    data-testid="button-save-ai"
                  >
                    {isSaving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    {isSaving ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </CardFooter>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
