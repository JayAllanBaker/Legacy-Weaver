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
  enhancementPrompt: string;
}

export default function SettingsPage() {
  const [, setLocation] = useLocation();
  
  // Chat Configuration
  const [chatProvider, setChatProvider] = useState("openai");
  const [chatApiKey, setChatApiKey] = useState("");
  const [chatModel, setChatModel] = useState("gpt-4o");
  const [chatEndpoint, setChatEndpoint] = useState("");
  const [chatDeploymentName, setChatDeploymentName] = useState("");
  const [chatApiVersion, setChatApiVersion] = useState("2024-12-01-preview");
  
  // Transcription Configuration
  const [transcriptionProvider, setTranscriptionProvider] = useState("openai");
  const [transcriptionApiKey, setTranscriptionApiKey] = useState("");
  const [transcriptionEndpoint, setTranscriptionEndpoint] = useState("");
  const [transcriptionDeploymentName, setTranscriptionDeploymentName] = useState("");
  const [transcriptionApiVersion, setTranscriptionApiVersion] = useState("2024-12-01-preview");
  
  // Custom endpoint advanced fields
  const [chatCustomHeaders, setChatCustomHeaders] = useState("");
  const [chatMaxTokens, setChatMaxTokens] = useState("");
  const [chatTemperature, setChatTemperature] = useState("");
  const [transcriptionModel, setTranscriptionModel] = useState("");
  const [transcriptionCustomHeaders, setTranscriptionCustomHeaders] = useState("");
  
  // Feature toggles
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
    enhancementPrompt: "",
  });
  const [isProfileSaving, setIsProfileSaving] = useState(false);
  
  // Health checks
  const [chatHealthCheck, setChatHealthCheck] = useState<{ success?: boolean; message?: string; latency?: number } | null>(null);
  const [transcriptionHealthCheck, setTranscriptionHealthCheck] = useState<{ success?: boolean; message?: string; latency?: number } | null>(null);
  const [isTestingChat, setIsTestingChat] = useState(false);
  const [isTestingTranscription, setIsTestingTranscription] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const cleanAzureEndpoint = (endpoint: string) => {
    if (!endpoint) return endpoint;
    let cleaned = endpoint.replace(/\/+$/, "");
    const openaiIndex = cleaned.indexOf("/openai/");
    if (openaiIndex > -1) {
      cleaned = cleaned.substring(0, openaiIndex);
    }
    return cleaned;
  };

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
        // Load new separate fields, with fallback to legacy fields
        setChatProvider(llmResult.data.chatProvider || llmResult.data.provider || "openai");
        setChatModel(llmResult.data.chatModel || llmResult.data.model || "gpt-4o");
        setChatApiKey(llmResult.data.chatApiKey ? "****************************" : (llmResult.data.apiKey ? "****************************" : ""));
        setChatEndpoint(llmResult.data.chatEndpoint || llmResult.data.customEndpoint || "");
        setChatDeploymentName(llmResult.data.chatDeploymentName || llmResult.data.azureDeploymentName || "");
        setChatApiVersion(llmResult.data.chatApiVersion || llmResult.data.azureApiVersion || "2024-12-01-preview");
        
        setTranscriptionProvider(llmResult.data.transcriptionProvider || llmResult.data.provider || "openai");
        setTranscriptionApiKey(llmResult.data.transcriptionApiKey ? "****************************" : (llmResult.data.apiKey ? "****************************" : ""));
        setTranscriptionEndpoint(llmResult.data.transcriptionEndpoint || llmResult.data.customEndpoint || "");
        setTranscriptionDeploymentName(llmResult.data.transcriptionDeploymentName || llmResult.data.azureWhisperDeploymentName || "");
        setTranscriptionApiVersion(llmResult.data.transcriptionApiVersion || llmResult.data.azureApiVersion || "2024-12-01-preview");
        
        setAutoTranscribe(llmResult.data.autoTranscribe ?? true);
        setAiInterviewer(llmResult.data.aiInterviewer ?? true);
        
        setChatCustomHeaders(llmResult.data.chatCustomHeaders ? JSON.stringify(llmResult.data.chatCustomHeaders, null, 2) : "");
        setChatMaxTokens(llmResult.data.chatMaxTokens ? String(llmResult.data.chatMaxTokens) : "");
        setChatTemperature(llmResult.data.chatTemperature || "");
        setTranscriptionModel(llmResult.data.transcriptionModel || "");
        setTranscriptionCustomHeaders(llmResult.data.transcriptionCustomHeaders ? JSON.stringify(llmResult.data.transcriptionCustomHeaders, null, 2) : "");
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
          enhancementPrompt: profileResult.data.enhancementPrompt || "",
        });
      }
    } catch (error) {
      console.error("Failed to load settings:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveAI = async () => {
    setIsSaving(true);
    try {
      let parsedChatHeaders: Record<string, string> | undefined;
      let parsedTranscriptionHeaders: Record<string, string> | undefined;
      try {
        parsedChatHeaders = chatCustomHeaders.trim() ? JSON.parse(chatCustomHeaders) : undefined;
      } catch {
        toast({ title: "Error", description: "Chat custom headers must be valid JSON.", variant: "destructive" });
        setIsSaving(false);
        return;
      }
      try {
        parsedTranscriptionHeaders = transcriptionCustomHeaders.trim() ? JSON.parse(transcriptionCustomHeaders) : undefined;
      } catch {
        toast({ title: "Error", description: "Transcription custom headers must be valid JSON.", variant: "destructive" });
        setIsSaving(false);
        return;
      }

      const result = await api.saveLLMSettings({
        chatProvider,
        chatModel,
        chatApiKey: chatApiKey.includes("*") ? undefined : chatApiKey,
        chatEndpoint: chatProvider === "azure" ? cleanAzureEndpoint(chatEndpoint) : chatEndpoint,
        chatDeploymentName,
        chatApiVersion,
        chatCustomHeaders: parsedChatHeaders,
        chatMaxTokens: chatMaxTokens ? parseInt(chatMaxTokens, 10) : null,
        chatTemperature: chatTemperature || null,
        transcriptionProvider,
        transcriptionModel: transcriptionModel || null,
        transcriptionApiKey: transcriptionApiKey.includes("*") ? undefined : transcriptionApiKey,
        transcriptionEndpoint: transcriptionProvider === "azure" ? cleanAzureEndpoint(transcriptionEndpoint) : transcriptionEndpoint,
        transcriptionDeploymentName,
        transcriptionApiVersion,
        transcriptionCustomHeaders: parsedTranscriptionHeaders,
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
        return;
      }

      toast({
        title: "Settings saved",
        description: "Your AI configuration has been updated.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save settings. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveProfile = async () => {
    setIsProfileSaving(true);
    try {
      const result = await api.saveProfile({
        firstName: profile.firstName,
        lastName: profile.lastName,
        nickname: profile.nickname,
        dateOfBirth: profile.dateOfBirth,
        placeOfBirth: profile.placeOfBirth,
        spouseName: profile.spouseName,
        anniversary: profile.anniversary,
        children: profile.children,
        writingGoal: profile.writingGoal,
        focusTopics: profile.focusTopics,
        tone: profile.tone,
        enhancementPrompt: profile.enhancementPrompt,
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
        return;
      }

      toast({
        title: "Profile saved",
        description: "Your profile has been updated.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save profile. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsProfileSaving(false);
    }
  };

  const handleTestChat = async () => {
    setIsTestingChat(true);
    setChatHealthCheck(null);
    try {
      const result = await api.testLLMConnection("chat");
      if (result.data) {
        setChatHealthCheck(result.data);
      } else if (result.error) {
        setChatHealthCheck({ success: false, message: result.error });
      }
    } catch (error: any) {
      setChatHealthCheck({ success: false, message: error.message || "Test failed" });
    } finally {
      setIsTestingChat(false);
    }
  };

  const handleTestTranscription = async () => {
    setIsTestingTranscription(true);
    setTranscriptionHealthCheck(null);
    try {
      const result = await api.testLLMConnection("transcription");
      if (result.data) {
        setTranscriptionHealthCheck(result.data);
      } else if (result.error) {
        setTranscriptionHealthCheck({ success: false, message: result.error });
      }
    } catch (error: any) {
      setTranscriptionHealthCheck({ success: false, message: error.message || "Test failed" });
    } finally {
      setIsTestingTranscription(false);
    }
  };

  const addChild = () => {
    setProfile(prev => ({
      ...prev,
      children: [...prev.children, { name: "", birthDate: "" }]
    }));
  };

  const updateChild = (index: number, field: "name" | "birthDate", value: string) => {
    setProfile(prev => ({
      ...prev,
      children: prev.children.map((child, i) => 
        i === index ? { ...child, [field]: value } : child
      )
    }));
  };

  const removeChild = (index: number) => {
    setProfile(prev => ({
      ...prev,
      children: prev.children.filter((_, i) => i !== index)
    }));
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-cream-50 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-leather-600" />
      </div>
    );
  }

  const renderProviderConfig = (
    type: "chat" | "transcription",
    provider: string,
    setProvider: (v: string) => void,
    apiKey: string,
    setApiKey: (v: string) => void,
    endpoint: string,
    setEndpoint: (v: string) => void,
    deploymentName: string,
    setDeploymentName: (v: string) => void,
    apiVersion: string,
    setApiVersion: (v: string) => void,
    model?: string,
    setModel?: (v: string) => void
  ) => (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Provider</Label>
        <Select value={provider} onValueChange={setProvider} data-testid={`select-${type}-provider`}>
          <SelectTrigger>
            <SelectValue placeholder="Select a provider" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="openai">OpenAI</SelectItem>
            <SelectItem value="azure">Azure OpenAI</SelectItem>
            {type === "chat" && <SelectItem value="anthropic">Anthropic</SelectItem>}
            <SelectItem value="custom">Custom / Local</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {provider === "openai" && (
        <>
          <div className="space-y-2">
            <Label>API Key</Label>
            <div className="relative">
              <Key className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input 
                type="password" 
                value={apiKey} 
                onChange={(e) => setApiKey(e.target.value)}
                className="pl-9 font-mono" 
                placeholder="sk-..."
                data-testid={`input-${type}-apiKey`}
              />
            </div>
          </div>
          {type === "chat" && setModel && (
            <div className="space-y-2">
              <Label>Model</Label>
              <Select value={model} onValueChange={setModel} data-testid="select-chat-model">
                <SelectTrigger>
                  <SelectValue placeholder="Select a model" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="gpt-4o">GPT-4o (Recommended)</SelectItem>
                  <SelectItem value="gpt-4-turbo">GPT-4 Turbo</SelectItem>
                  <SelectItem value="gpt-3.5-turbo">GPT-3.5 Turbo</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </>
      )}

      {provider === "azure" && (
        <>
          <div className="space-y-2">
            <Label>Azure Endpoint</Label>
            <Input 
              placeholder="https://your-resource.cognitiveservices.azure.com" 
              value={endpoint}
              onChange={(e) => setEndpoint(e.target.value)}
              data-testid={`input-${type}-endpoint`}
            />
            <p className="text-xs text-muted-foreground">Your Azure OpenAI resource endpoint</p>
          </div>

          <div className="space-y-2">
            <Label>{type === "chat" ? "Chat Deployment Name" : "Transcription Deployment Name"}</Label>
            <Input 
              placeholder={type === "chat" ? "gpt-4o or model-router" : "gpt-4o-mini-transcribe"} 
              value={deploymentName}
              onChange={(e) => setDeploymentName(e.target.value)}
              data-testid={`input-${type}-deployment`}
            />
            <p className="text-xs text-muted-foreground">
              {type === "chat" 
                ? "Your Azure deployment for chat completions" 
                : "Your Azure deployment for audio transcription (e.g., gpt-4o-mini-transcribe)"}
            </p>
          </div>

          {type === "chat" && setModel && (
            <div className="space-y-2">
              <Label>Model Name</Label>
              <Input 
                placeholder="gpt-4o" 
                value={model}
                onChange={(e) => setModel(e.target.value)}
                data-testid="input-chat-model"
              />
            </div>
          )}

          <div className="space-y-2">
            <Label>API Version</Label>
            <Input 
              placeholder="2024-12-01-preview" 
              value={apiVersion}
              onChange={(e) => setApiVersion(e.target.value)}
              data-testid={`input-${type}-apiVersion`}
            />
          </div>

          <div className="space-y-2">
            <Label>API Key</Label>
            <div className="relative">
              <Key className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input 
                type="password" 
                value={apiKey} 
                onChange={(e) => setApiKey(e.target.value)}
                className="pl-9 font-mono" 
                placeholder="Azure API Key"
                data-testid={`input-${type}-apiKey`}
              />
            </div>
          </div>
        </>
      )}

      {provider === "anthropic" && type === "chat" && (
        <>
          <div className="space-y-2">
            <Label>API Key</Label>
            <div className="relative">
              <Key className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input 
                type="password" 
                value={apiKey} 
                onChange={(e) => setApiKey(e.target.value)}
                className="pl-9 font-mono" 
                placeholder="sk-ant-..."
                data-testid={`input-${type}-apiKey`}
              />
            </div>
          </div>
          {setModel && (
            <div className="space-y-2">
              <Label>Model</Label>
              <Select value={model} onValueChange={setModel} data-testid="select-chat-model">
                <SelectTrigger>
                  <SelectValue placeholder="Select a model" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="claude-3-5-sonnet-20241022">Claude 3.5 Sonnet</SelectItem>
                  <SelectItem value="claude-3-opus-20240229">Claude 3 Opus</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </>
      )}

      {provider === "custom" && (
        <>
          <div className="space-y-2">
            <Label>API Endpoint</Label>
            <Input 
              placeholder="http://localhost:11434/v1" 
              value={endpoint}
              onChange={(e) => setEndpoint(e.target.value)}
              data-testid={`input-${type}-endpoint`}
            />
            <p className="text-xs text-muted-foreground">
              The base URL for your OpenAI-compatible API (e.g., Ollama, LM Studio, vLLM, text-generation-webui)
            </p>
          </div>
          {type === "chat" && setModel && (
            <div className="space-y-2">
              <Label>Model Name</Label>
              <Input 
                placeholder="llama3, mistral, gemma2, etc." 
                value={model}
                onChange={(e) => setModel(e.target.value)}
                data-testid="input-chat-custom-model"
              />
              <p className="text-xs text-muted-foreground">The model identifier your endpoint expects</p>
            </div>
          )}
          {type === "transcription" && (
            <div className="space-y-2">
              <Label>Transcription Model (optional)</Label>
              <Input 
                placeholder="whisper-large-v3, faster-whisper, etc." 
                value={transcriptionModel}
                onChange={(e) => setTranscriptionModel(e.target.value)}
                data-testid="input-transcription-custom-model"
              />
              <p className="text-xs text-muted-foreground">Model name for your transcription service</p>
            </div>
          )}
          <div className="space-y-2">
            <Label>API Key (optional)</Label>
            <div className="relative">
              <Key className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input 
                type="password" 
                value={apiKey} 
                onChange={(e) => setApiKey(e.target.value)}
                className="pl-9 font-mono" 
                placeholder="Optional for local models"
                data-testid={`input-${type}-apiKey`}
              />
            </div>
          </div>
          {type === "chat" && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Max Tokens (optional)</Label>
                  <Input 
                    type="number"
                    placeholder="4096" 
                    value={chatMaxTokens}
                    onChange={(e) => setChatMaxTokens(e.target.value)}
                    data-testid="input-chat-maxTokens"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Temperature (optional)</Label>
                  <Input 
                    placeholder="0.7" 
                    value={chatTemperature}
                    onChange={(e) => setChatTemperature(e.target.value)}
                    data-testid="input-chat-temperature"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Custom Headers (optional, JSON)</Label>
                <Textarea 
                  placeholder={'{\n  "X-Custom-Header": "value"\n}'}
                  value={chatCustomHeaders}
                  onChange={(e) => setChatCustomHeaders(e.target.value)}
                  rows={3}
                  className="font-mono text-sm"
                  data-testid="input-chat-customHeaders"
                />
                <p className="text-xs text-muted-foreground">Additional HTTP headers sent with each request</p>
              </div>
            </>
          )}
          {type === "transcription" && (
            <div className="space-y-2">
              <Label>Custom Headers (optional, JSON)</Label>
              <Textarea 
                placeholder={'{\n  "X-Custom-Header": "value"\n}'}
                value={transcriptionCustomHeaders}
                onChange={(e) => setTranscriptionCustomHeaders(e.target.value)}
                rows={3}
                className="font-mono text-sm"
                data-testid="input-transcription-customHeaders"
              />
              <p className="text-xs text-muted-foreground">Additional HTTP headers sent with each request</p>
            </div>
          )}
        </>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-cream-50">
      <header className="bg-white/80 backdrop-blur-sm border-b border-leather-200 sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/dashboard">
              <Button variant="ghost" size="icon" data-testid="button-back">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <h1 className="font-serif text-2xl text-leather-800">Settings</h1>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <Tabs defaultValue="ai" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 bg-cream-100">
            <TabsTrigger value="ai" className="gap-2" data-testid="tab-ai">
              <Cpu className="h-4 w-4" />
              AI Configuration
            </TabsTrigger>
            <TabsTrigger value="profile" className="gap-2" data-testid="tab-profile">
              <User className="h-4 w-4" />
              Profile
            </TabsTrigger>
          </TabsList>

          <TabsContent value="ai" className="space-y-6">
            {/* Chat Configuration Section */}
            <Card className="bg-white border-sage-200">
              <CardHeader className="bg-sage-50/50 border-b border-sage-200">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-sage-100 rounded-lg">
                    <MessageSquare className="h-6 w-6 text-sage-700" />
                  </div>
                  <div>
                    <CardTitle className="text-sage-800">Chat & Follow-up Questions</CardTitle>
                    <CardDescription>
                      AI service for generating thoughtful follow-up questions based on your recordings
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-6 space-y-6">
                {renderProviderConfig(
                  "chat",
                  chatProvider, setChatProvider,
                  chatApiKey, setChatApiKey,
                  chatEndpoint, setChatEndpoint,
                  chatDeploymentName, setChatDeploymentName,
                  chatApiVersion, setChatApiVersion,
                  chatModel, setChatModel
                )}

                <div className="flex items-center justify-between pt-4 border-t">
                  <div className="flex items-center gap-2">
                    <Switch 
                      id="aiInterviewer" 
                      checked={aiInterviewer} 
                      onCheckedChange={setAiInterviewer}
                      data-testid="switch-aiInterviewer"
                    />
                    <Label htmlFor="aiInterviewer">Enable AI follow-up questions</Label>
                  </div>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={handleTestChat}
                    disabled={isTestingChat}
                    data-testid="button-testChat"
                  >
                    {isTestingChat ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : chatHealthCheck?.success ? (
                      <Wifi className="h-4 w-4 mr-2 text-green-600" />
                    ) : chatHealthCheck?.success === false ? (
                      <WifiOff className="h-4 w-4 mr-2 text-red-600" />
                    ) : (
                      <Wifi className="h-4 w-4 mr-2" />
                    )}
                    Test Connection
                  </Button>
                </div>

                {chatHealthCheck && (
                  <Alert variant={chatHealthCheck.success ? "default" : "destructive"}>
                    {chatHealthCheck.success ? (
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                    ) : (
                      <AlertCircle className="h-4 w-4" />
                    )}
                    <AlertTitle>{chatHealthCheck.success ? "Connected" : "Connection Failed"}</AlertTitle>
                    <AlertDescription>
                      {chatHealthCheck.message}
                      {chatHealthCheck.latency && ` (${chatHealthCheck.latency}ms)`}
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>

            {/* Transcription Configuration Section */}
            <Card className="bg-white border-leather-200">
              <CardHeader className="bg-leather-50/50 border-b border-leather-200">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-leather-100 rounded-lg">
                    <Mic className="h-6 w-6 text-leather-700" />
                  </div>
                  <div>
                    <CardTitle className="text-leather-800">Audio Transcription (Whisper)</CardTitle>
                    <CardDescription>
                      AI service for converting your voice recordings into text
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-6 space-y-6">
                {renderProviderConfig(
                  "transcription",
                  transcriptionProvider, setTranscriptionProvider,
                  transcriptionApiKey, setTranscriptionApiKey,
                  transcriptionEndpoint, setTranscriptionEndpoint,
                  transcriptionDeploymentName, setTranscriptionDeploymentName,
                  transcriptionApiVersion, setTranscriptionApiVersion
                )}

                <div className="flex items-center justify-between pt-4 border-t">
                  <div className="flex items-center gap-2">
                    <Switch 
                      id="autoTranscribe" 
                      checked={autoTranscribe} 
                      onCheckedChange={setAutoTranscribe}
                      data-testid="switch-autoTranscribe"
                    />
                    <Label htmlFor="autoTranscribe">Auto-transcribe recordings</Label>
                  </div>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={handleTestTranscription}
                    disabled={isTestingTranscription}
                    data-testid="button-testTranscription"
                  >
                    {isTestingTranscription ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : transcriptionHealthCheck?.success ? (
                      <Wifi className="h-4 w-4 mr-2 text-green-600" />
                    ) : transcriptionHealthCheck?.success === false ? (
                      <WifiOff className="h-4 w-4 mr-2 text-red-600" />
                    ) : (
                      <Wifi className="h-4 w-4 mr-2" />
                    )}
                    Test Connection
                  </Button>
                </div>

                {transcriptionHealthCheck && (
                  <Alert variant={transcriptionHealthCheck.success ? "default" : "destructive"}>
                    {transcriptionHealthCheck.success ? (
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                    ) : (
                      <AlertCircle className="h-4 w-4" />
                    )}
                    <AlertTitle>{transcriptionHealthCheck.success ? "Connected" : "Connection Failed"}</AlertTitle>
                    <AlertDescription>
                      {transcriptionHealthCheck.message}
                      {transcriptionHealthCheck.latency && ` (${transcriptionHealthCheck.latency}ms)`}
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>

            <div className="flex justify-end">
              <Button 
                onClick={handleSaveAI} 
                disabled={isSaving}
                className="bg-leather-600 hover:bg-leather-700"
                data-testid="button-saveAI"
              >
                {isSaving ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                Save AI Settings
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="profile" className="space-y-6">
            <Card className="bg-white">
              <CardHeader>
                <CardTitle>Your Information</CardTitle>
                <CardDescription>
                  Personal details that help personalize your Legacy experience
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>First Name</Label>
                    <Input 
                      value={profile.firstName}
                      onChange={(e) => setProfile(p => ({ ...p, firstName: e.target.value }))}
                      placeholder="Your first name"
                      data-testid="input-firstName"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Last Name</Label>
                    <Input 
                      value={profile.lastName}
                      onChange={(e) => setProfile(p => ({ ...p, lastName: e.target.value }))}
                      placeholder="Your last name"
                      data-testid="input-lastName"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Nickname</Label>
                    <Input 
                      value={profile.nickname}
                      onChange={(e) => setProfile(p => ({ ...p, nickname: e.target.value }))}
                      placeholder="What do people call you?"
                      data-testid="input-nickname"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Date of Birth</Label>
                    <Input 
                      type="date"
                      value={profile.dateOfBirth}
                      onChange={(e) => setProfile(p => ({ ...p, dateOfBirth: e.target.value }))}
                      data-testid="input-dateOfBirth"
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label>Place of Birth</Label>
                    <Input 
                      value={profile.placeOfBirth}
                      onChange={(e) => setProfile(p => ({ ...p, placeOfBirth: e.target.value }))}
                      placeholder="City, State/Country"
                      data-testid="input-placeOfBirth"
                    />
                  </div>
                </div>

                <div className="border-t pt-6 space-y-4">
                  <h3 className="font-medium">Family</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Spouse/Partner Name</Label>
                      <Input 
                        value={profile.spouseName}
                        onChange={(e) => setProfile(p => ({ ...p, spouseName: e.target.value }))}
                        placeholder="Partner's name"
                        data-testid="input-spouseName"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Anniversary</Label>
                      <Input 
                        type="date"
                        value={profile.anniversary}
                        onChange={(e) => setProfile(p => ({ ...p, anniversary: e.target.value }))}
                        data-testid="input-anniversary"
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label>Children</Label>
                      <Button variant="outline" size="sm" onClick={addChild} data-testid="button-addChild">
                        Add Child
                      </Button>
                    </div>
                    {profile.children.map((child, index) => (
                      <div key={index} className="flex gap-2 items-start">
                        <Input 
                          value={child.name}
                          onChange={(e) => updateChild(index, "name", e.target.value)}
                          placeholder="Child's name"
                          className="flex-1"
                          data-testid={`input-childName-${index}`}
                        />
                        <Input 
                          type="date"
                          value={child.birthDate}
                          onChange={(e) => updateChild(index, "birthDate", e.target.value)}
                          className="w-40"
                          data-testid={`input-childBirthDate-${index}`}
                        />
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => removeChild(index)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          data-testid={`button-removeChild-${index}`}
                        >
                          Remove
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border-t pt-6 space-y-4">
                  <h3 className="font-medium">Writing Preferences</h3>
                  <div className="space-y-2">
                    <Label>Your Goal</Label>
                    <Textarea 
                      value={profile.writingGoal}
                      onChange={(e) => setProfile(p => ({ ...p, writingGoal: e.target.value }))}
                      placeholder="Why are you creating this legacy? What do you hope to share?"
                      rows={3}
                      data-testid="input-writingGoal"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Focus Topics</Label>
                    <Textarea 
                      value={profile.focusTopics}
                      onChange={(e) => setProfile(p => ({ ...p, focusTopics: e.target.value }))}
                      placeholder="Any specific topics or memories you'd like to focus on?"
                      rows={2}
                      data-testid="input-focusTopics"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Preferred Tone</Label>
                    <Select 
                      value={profile.tone} 
                      onValueChange={(v) => setProfile(p => ({ ...p, tone: v }))}
                      data-testid="select-tone"
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select a tone" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Warm & Conversational">Warm & Conversational</SelectItem>
                        <SelectItem value="Formal & Traditional">Formal & Traditional</SelectItem>
                        <SelectItem value="Humorous & Light">Humorous & Light</SelectItem>
                        <SelectItem value="Reflective & Deep">Reflective & Deep</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="border-t pt-6 space-y-4">
                  <h3 className="font-medium">Enhancement Style Profile</h3>
                  <p className="text-sm text-muted-foreground">
                    Define how the AI should enhance your stories. This prompt guides the tone, style, and approach used when transforming your raw recordings into polished narratives.
                  </p>
                  <div className="space-y-2">
                    <Label>Your Enhancement Guidance</Label>
                    <Textarea 
                      value={profile.enhancementPrompt}
                      onChange={(e) => setProfile(p => ({ ...p, enhancementPrompt: e.target.value }))}
                      placeholder="Example: Write in my voice as a Southern storyteller. Use vivid sensory details. Keep a warm, nostalgic tone. Include humor where appropriate. Focus on emotional connections and life lessons. Avoid formal language - keep it conversational like I'm sitting on the porch sharing stories with family."
                      rows={6}
                      className="font-mono text-sm"
                      data-testid="input-enhancementPrompt"
                    />
                    <p className="text-xs text-muted-foreground">
                      Leave blank to use the default memoir-style enhancement.
                    </p>
                  </div>
                </div>
              </CardContent>
              <CardFooter className="flex justify-end border-t bg-cream-50/50">
                <Button 
                  onClick={handleSaveProfile} 
                  disabled={isProfileSaving}
                  className="bg-primary hover:bg-primary/90 text-white"
                  data-testid="button-saveProfile"
                >
                  {isProfileSaving ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Save className="h-4 w-4 mr-2" />
                  )}
                  Save Profile
                </Button>
              </CardFooter>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
