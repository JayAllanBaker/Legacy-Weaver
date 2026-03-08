import type { LLMSettings } from "@shared/schema";

interface TranscriptionResult {
  text: string;
  error?: string;
}

interface FollowUpResult {
  question: string;
  error?: string;
}

interface EnhancedNarrativeResult {
  narrative: string;
  error?: string;
}

export class LLMService {
  async transcribe(
    audioData: string | ArrayBuffer,
    settings: LLMSettings
  ): Promise<TranscriptionResult> {
    try {
      const useNewConfig = !!(settings.transcriptionProvider || settings.transcriptionApiKey || settings.transcriptionEndpoint);
      
      const provider = useNewConfig 
        ? (settings.transcriptionProvider || "openai")
        : (settings.provider || "openai");
      const apiKey = useNewConfig ? settings.transcriptionApiKey : settings.apiKey;
      const endpoint = useNewConfig ? settings.transcriptionEndpoint : settings.customEndpoint;
      const deploymentName = useNewConfig ? settings.transcriptionDeploymentName : settings.azureWhisperDeploymentName;
      const apiVersion = useNewConfig 
        ? (settings.transcriptionApiVersion || "2024-12-01-preview")
        : (settings.azureApiVersion || "2024-12-01-preview");

      if (provider === "openai") {
        return await this.transcribeWithOpenAI(audioData, apiKey);
      } else if (provider === "azure") {
        return await this.transcribeWithAzure(audioData, apiKey, endpoint, deploymentName, apiVersion);
      } else if (provider === "anthropic") {
        return { 
          text: "", 
          error: "Anthropic doesn't support audio transcription. Please use OpenAI or Azure for transcription." 
        };
      } else if (provider === "custom" && endpoint) {
        return await this.transcribeWithCustom(
          audioData, apiKey, endpoint,
          settings.transcriptionModel,
          settings.transcriptionCustomHeaders
        );
      }
      
      return { text: "", error: "Invalid transcription provider configuration" };
    } catch (error: any) {
      return { text: "", error: error.message || "Transcription failed" };
    }
  }

  async generateFollowUpQuestion(
    prompt: string,
    transcription: string,
    context: {
      userName: string;
      spouseName?: string;
      children?: Array<{ name: string }>;
      weekTheme: string;
    },
    settings: LLMSettings
  ): Promise<FollowUpResult> {
    try {
      const systemPrompt = `You are a compassionate AI interviewer helping ${context.userName} record their life story. You're exploring the theme of "${context.weekTheme}". 
      
${context.spouseName ? `Their spouse/partner is ${context.spouseName}.` : ""}
${context.children && context.children.length > 0 ? `Their children are: ${context.children.map(c => c.name).join(", ")}.` : ""}

Based on their response to the prompt: "${prompt}", ask ONE thoughtful follow-up question that:
1. Goes deeper into their story
2. Explores emotions or details they haven't shared
3. Helps them reflect more deeply
4. Feels conversational and empathetic
5. References specific details they mentioned

Keep the question under 25 words. Be warm and curious, not interrogative.`;

      const useNewConfig = !!(settings.chatProvider || settings.chatApiKey || settings.chatEndpoint);
      
      const provider = useNewConfig 
        ? (settings.chatProvider || "openai")
        : (settings.provider || "openai");
      const apiKey = useNewConfig ? settings.chatApiKey : settings.apiKey;
      const model = useNewConfig 
        ? (settings.chatModel || "gpt-4o")
        : (settings.model || "gpt-4o");
      const endpoint = useNewConfig ? settings.chatEndpoint : settings.customEndpoint;
      const deploymentName = useNewConfig ? settings.chatDeploymentName : settings.azureDeploymentName;
      const apiVersion = useNewConfig 
        ? (settings.chatApiVersion || "2024-12-01-preview")
        : (settings.azureApiVersion || "2024-12-01-preview");

      if (provider === "openai") {
        return await this.generateWithOpenAI(systemPrompt, transcription, apiKey, model);
      } else if (provider === "azure") {
        return await this.generateWithAzure(systemPrompt, transcription, apiKey, endpoint, deploymentName, model, apiVersion);
      } else if (provider === "anthropic") {
        return await this.generateWithAnthropic(systemPrompt, transcription, apiKey, model);
      } else if (provider === "custom" && endpoint) {
        return await this.generateWithCustom(
          systemPrompt, transcription, apiKey, endpoint, model,
          settings.chatCustomHeaders, settings.chatMaxTokens, settings.chatTemperature
        );
      }

      return { question: "", error: "Invalid chat provider configuration" };
    } catch (error: any) {
      return { question: "", error: error.message || "Failed to generate follow-up question" };
    }
  }

  private async transcribeWithOpenAI(
    audioData: string | ArrayBuffer,
    apiKey: string | null | undefined
  ): Promise<TranscriptionResult> {
    if (!apiKey) {
      return { text: "", error: "OpenAI API key not configured for transcription" };
    }

    const formData = new FormData();
    let audioBlob: Blob;
    
    if (audioData instanceof ArrayBuffer) {
      audioBlob = new Blob([audioData], { type: "audio/webm" });
    } else {
      const buffer = Buffer.from(audioData, "base64");
      audioBlob = new Blob([buffer], { type: "audio/webm" });
    }
    
    formData.append("file", audioBlob, "audio.webm");
    formData.append("model", "whisper-1");

    const response = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      return { text: "", error: error.error?.message || "OpenAI transcription failed" };
    }

    const result = await response.json();
    return { text: result.text };
  }

  private async transcribeWithCustom(
    audioData: string | ArrayBuffer,
    apiKey: string | null | undefined,
    endpoint: string | null | undefined,
    model?: string | null,
    customHeaders?: Record<string, string> | null
  ): Promise<TranscriptionResult> {
    if (!endpoint) {
      return { text: "", error: "Custom transcription endpoint not configured" };
    }

    try {
      const formData = new FormData();
      let audioBlob: Blob;

      if (typeof audioData === "string") {
        const base64Data = audioData.includes(",") ? audioData.split(",")[1] : audioData;
        const buffer = Buffer.from(base64Data, "base64");
        audioBlob = new Blob([buffer], { type: "audio/webm" });
      } else {
        audioBlob = new Blob([audioData], { type: "audio/webm" });
      }

      formData.append("file", audioBlob, "recording.webm");
      if (model) formData.append("model", model);

      const headers: Record<string, string> = {};
      if (apiKey) headers["Authorization"] = `Bearer ${apiKey}`;
      if (customHeaders) Object.assign(headers, customHeaders);

      const url = endpoint.replace(/\/+$/, "") + "/audio/transcriptions";
      const response = await fetch(url, {
        method: "POST",
        headers,
        body: formData,
      });

      if (!response.ok) {
        const errText = await response.text().catch(() => "");
        return { text: "", error: `Custom transcription endpoint returned ${response.status}: ${errText}` };
      }

      const result = await response.json();
      return { text: result.text || result.transcript || "" };
    } catch (error: any) {
      return { text: "", error: error.message || "Custom transcription request failed" };
    }
  }

  private async transcribeWithAzure(
    audioData: string | ArrayBuffer,
    apiKey: string | null | undefined,
    endpoint: string | null | undefined,
    deploymentName: string | null | undefined,
    apiVersion: string
  ): Promise<TranscriptionResult> {
    if (!apiKey) {
      return { text: "", error: "Azure API key not configured for transcription" };
    }
    if (!endpoint) {
      return { text: "", error: "Azure endpoint not configured for transcription" };
    }
    if (!deploymentName) {
      return { 
        text: "", 
        error: "Azure transcription deployment not configured. Please add your transcription deployment name (e.g., gpt-4o-mini-transcribe) in Settings." 
      };
    }

    const formData = new FormData();
    let audioBlob: Blob;
    
    if (audioData instanceof ArrayBuffer) {
      audioBlob = new Blob([audioData], { type: "audio/webm" });
    } else {
      const buffer = Buffer.from(audioData, "base64");
      audioBlob = new Blob([buffer], { type: "audio/webm" });
    }
    
    formData.append("file", audioBlob, "audio.webm");
    formData.append("model", deploymentName);

    let baseEndpoint = endpoint.replace(/\/+$/, "");
    const openaiIndex = baseEndpoint.indexOf("/openai/");
    if (openaiIndex > -1) {
      baseEndpoint = baseEndpoint.substring(0, openaiIndex);
    }
    
    // Validate API version - must be a real Azure API version, not a future date
    // Known working versions for transcription: 2024-12-01-preview, 2024-10-21, 2024-06-01
    const validApiVersions = ["2024-12-01-preview", "2024-10-21", "2024-06-01", "2024-02-15-preview"];
    let transcriptionApiVersion = apiVersion || "2024-12-01-preview";
    
    // If the provided version is a future date or invalid, use the latest known working version
    if (!validApiVersions.some(v => transcriptionApiVersion.includes(v.split("-")[0]))) {
      // Check if it's a future date (year > 2024 for most)
      const yearMatch = transcriptionApiVersion.match(/^(\d{4})/);
      if (yearMatch && parseInt(yearMatch[1]) > 2024) {
        console.log(`[Azure Transcription] Invalid future API version ${transcriptionApiVersion}, using 2024-12-01-preview`);
        transcriptionApiVersion = "2024-12-01-preview";
      }
    }
    
    const url = `${baseEndpoint}/openai/deployments/${deploymentName}/audio/transcriptions?api-version=${transcriptionApiVersion}`;

    console.log(`[Azure Transcription] URL: ${url}`);

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      const errorMessage = error.error?.message || "Azure transcription failed";
      console.log(`[Azure Transcription] Error: ${errorMessage}`);
      if (errorMessage.includes("ModelRouter")) {
        return { 
          text: "", 
          error: "Your Azure endpoint doesn't support transcription. Please deploy a transcription model (e.g., gpt-4o-mini-transcribe) and enter its deployment name." 
        };
      }
      return { text: "", error: errorMessage };
    }

    const result = await response.json();
    return { text: result.text };
  }

  private async generateWithAzure(
    systemPrompt: string,
    userMessage: string,
    apiKey: string | null | undefined,
    endpoint: string | null | undefined,
    deploymentName: string | null | undefined,
    model: string,
    apiVersion: string
  ): Promise<FollowUpResult> {
    if (!apiKey) {
      return { question: "", error: "Azure API key not configured for chat" };
    }
    if (!endpoint) {
      return { question: "", error: "Azure endpoint not configured for chat" };
    }
    if (!deploymentName) {
      return { question: "", error: "Azure deployment name not configured for chat" };
    }

    let baseEndpoint = endpoint.replace(/\/+$/, "");
    const openaiIndex = baseEndpoint.indexOf("/openai/");
    if (openaiIndex > -1) {
      baseEndpoint = baseEndpoint.substring(0, openaiIndex);
    }
    const url = `${baseEndpoint}/openai/deployments/${deploymentName}/chat/completions?api-version=${apiVersion}`;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-key": apiKey,
      },
      body: JSON.stringify({
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage },
        ],
        max_tokens: 100,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      return { question: "", error: error.error?.message || "Azure chat request failed" };
    }

    const result = await response.json();
    return { question: result.choices[0]?.message?.content || "" };
  }

  private async generateWithOpenAI(
    systemPrompt: string,
    userMessage: string,
    apiKey: string | null | undefined,
    model: string
  ): Promise<FollowUpResult> {
    if (!apiKey) {
      return { question: "", error: "OpenAI API key not configured for chat" };
    }

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: model || "gpt-4o",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage },
        ],
        max_tokens: 100,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      return { question: "", error: error.error?.message || "OpenAI chat request failed" };
    }

    const result = await response.json();
    return { question: result.choices[0]?.message?.content || "" };
  }

  private async generateWithAnthropic(
    systemPrompt: string,
    userMessage: string,
    apiKey: string | null | undefined,
    model: string
  ): Promise<FollowUpResult> {
    if (!apiKey) {
      return { question: "", error: "Anthropic API key not configured" };
    }

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: model || "claude-3-5-sonnet-20241022",
        max_tokens: 100,
        system: systemPrompt,
        messages: [
          { role: "user", content: userMessage },
        ],
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      return { question: "", error: error.error?.message || "Anthropic request failed" };
    }

    const result = await response.json();
    return { question: result.content[0]?.text || "" };
  }

  private async generateWithCustom(
    systemPrompt: string,
    userMessage: string,
    apiKey: string | null | undefined,
    endpoint: string,
    model: string,
    customHeaders?: Record<string, string> | null,
    maxTokens?: number | null,
    temperature?: string | null
  ): Promise<FollowUpResult> {
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (apiKey) headers["Authorization"] = `Bearer ${apiKey}`;
      if (customHeaders) Object.assign(headers, customHeaders);

      const url = endpoint.replace(/\/+$/, "").endsWith("/chat/completions")
        ? endpoint
        : endpoint.replace(/\/+$/, "") + "/chat/completions";
      const response = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({
          model: model || "default",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userMessage },
          ],
          max_tokens: maxTokens || 100,
          temperature: temperature ? parseFloat(temperature) : 0.7,
        }),
      });

      if (!response.ok) {
        return { question: "", error: `Custom endpoint returned ${response.status}` };
      }

      const result = await response.json();
      
      if (result.choices && result.choices[0]?.message?.content) {
        return { question: result.choices[0].message.content };
      } else if (result.content && result.content[0]?.text) {
        return { question: result.content[0].text };
      } else if (result.response) {
        return { question: result.response };
      }

      return { question: "", error: "Unexpected response format from custom endpoint" };
    } catch (error: any) {
      return { question: "", error: error.message || "Custom endpoint request failed" };
    }
  }

  async enhanceNarrative(
    transcription: string,
    context: {
      userName: string;
      promptText: string;
      weekTheme: string;
      tone?: string;
      writingGoal?: string;
      enhancementPrompt?: string;
    },
    settings: LLMSettings
  ): Promise<EnhancedNarrativeResult> {
    try {
      const toneGuide = context.tone === "formal" 
        ? "Use a formal, dignified tone suitable for a memoir."
        : context.tone === "casual"
        ? "Use a warm, conversational tone like talking to family."
        : "Use a heartfelt, personal tone that balances warmth with reflection.";

      const customStyleSection = context.enhancementPrompt 
        ? `USER'S STYLE GUIDANCE (FOLLOW THIS CLOSELY):
${context.enhancementPrompt}`
        : "";

      const systemPrompt = `You are a gifted memoir ghostwriter helping ${context.userName} transform their recorded stories into beautiful, flowing prose for their family legacy book.

CHAPTER THEME: "${context.weekTheme}"
ORIGINAL PROMPT: "${context.promptText}"
${context.writingGoal ? `THEIR LEGACY GOAL: ${context.writingGoal}` : ""}
${customStyleSection ? `\n${customStyleSection}\n` : ""}
${toneGuide}

CRITICAL INSTRUCTIONS:
- Write as a SINGLE FLOWING FIRST-PERSON NARRATIVE - like a chapter from a memoir
- DO NOT use any Q&A format, bullet points, or interview-style back-and-forth
- DO NOT include questions, prompts, or "Q:" / "A:" markers
- If the input contains questions and answers, MERGE them into smooth narrative paragraphs
- Write in ${context.userName}'s voice, using "I" and "my" throughout
- Create natural paragraph breaks for pacing and readability
- Add sensory details and emotional depth where appropriate
- Use descriptive language that brings memories to life
- Include proper dialogue formatting when quoting others
- Preserve ALL important facts, names, dates, places, and specific details

STYLE GUIDANCE:
- Open with a compelling hook that draws readers in
- Use transitions like "I remember...", "Looking back...", "Those days..."
- Let the narrative breathe - vary sentence length and structure
- End with a reflective note that ties the memory together
- This should read like a treasured family story, not an interview transcript

OUTPUT: Write ONLY the enhanced narrative. No titles, headers, explanations, or meta-commentary.`;

      const useNewConfig = !!(settings.chatProvider || settings.chatApiKey || settings.chatEndpoint);
      
      const provider = useNewConfig 
        ? (settings.chatProvider || "openai")
        : (settings.provider || "openai");
      const apiKey = useNewConfig ? settings.chatApiKey : settings.apiKey;
      const model = useNewConfig 
        ? (settings.chatModel || "gpt-4o")
        : (settings.model || "gpt-4o");
      const endpoint = useNewConfig ? settings.chatEndpoint : settings.customEndpoint;
      const deploymentName = useNewConfig ? settings.chatDeploymentName : settings.azureDeploymentName;
      const apiVersion = useNewConfig 
        ? (settings.chatApiVersion || "2024-12-01-preview")
        : (settings.azureApiVersion || "2024-12-01-preview");

      const userMessage = `Here is the raw transcription to transform into a flowing memoir narrative. Remember: NO questions, NO Q&A format, NO bullet points - write as a single flowing first-person story.

---TRANSCRIPTION START---
${transcription}
---TRANSCRIPTION END---

Now write this as a beautiful, flowing first-person memoir narrative. Write ONLY the narrative, nothing else.`;

      let result: FollowUpResult;
      
      if (provider === "openai") {
        result = await this.generateWithOpenAILong(systemPrompt, userMessage, apiKey, model);
      } else if (provider === "azure") {
        result = await this.generateWithAzureLong(systemPrompt, userMessage, apiKey, endpoint, deploymentName, model, apiVersion);
      } else if (provider === "anthropic") {
        result = await this.generateWithAnthropicLong(systemPrompt, userMessage, apiKey, model);
      } else if (provider === "custom" && endpoint) {
        result = await this.generateWithCustomLong(
          systemPrompt, userMessage, apiKey, endpoint, model,
          settings.chatCustomHeaders, settings.chatMaxTokens, settings.chatTemperature
        );
      } else {
        return { narrative: "", error: "Invalid chat provider configuration" };
      }

      if (result.error) {
        return { narrative: "", error: result.error };
      }
      
      return { narrative: result.question };
    } catch (error: any) {
      return { narrative: "", error: error.message || "Failed to enhance narrative" };
    }
  }

  private async generateWithOpenAILong(
    systemPrompt: string,
    userMessage: string,
    apiKey: string | null | undefined,
    model: string
  ): Promise<FollowUpResult> {
    if (!apiKey) {
      return { question: "", error: "OpenAI API key not configured for chat" };
    }

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: model || "gpt-4o",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage },
        ],
        max_tokens: 4000,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      return { question: "", error: error.error?.message || "OpenAI chat request failed" };
    }

    const result = await response.json();
    const content = result.choices[0]?.message?.content || "";
    
    if (!content && result.choices[0]?.finish_reason === "content_filter") {
      return { question: "", error: "Content was filtered by the AI service. Please try rephrasing." };
    }
    
    if (!content) {
      console.log("Empty OpenAI response:", JSON.stringify(result));
      return { question: "", error: "AI returned an empty response. Please try again." };
    }
    
    return { question: content };
  }

  private async generateWithAzureLong(
    systemPrompt: string,
    userMessage: string,
    apiKey: string | null | undefined,
    endpoint: string | null | undefined,
    deploymentName: string | null | undefined,
    model: string,
    apiVersion: string
  ): Promise<FollowUpResult> {
    if (!apiKey) {
      return { question: "", error: "Azure API key not configured for chat" };
    }
    if (!endpoint) {
      return { question: "", error: "Azure endpoint not configured for chat" };
    }
    if (!deploymentName) {
      return { question: "", error: "Azure deployment name not configured for chat" };
    }

    let baseEndpoint = endpoint.replace(/\/+$/, "");
    const openaiIndex = baseEndpoint.indexOf("/openai/");
    if (openaiIndex > -1) {
      baseEndpoint = baseEndpoint.substring(0, openaiIndex);
    }
    const url = `${baseEndpoint}/openai/deployments/${deploymentName}/chat/completions?api-version=${apiVersion}`;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-key": apiKey,
      },
      body: JSON.stringify({
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage },
        ],
        max_tokens: 4000,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      return { question: "", error: error.error?.message || "Azure chat request failed" };
    }

    const result = await response.json();
    return { question: result.choices[0]?.message?.content || "" };
  }

  private async generateWithAnthropicLong(
    systemPrompt: string,
    userMessage: string,
    apiKey: string | null | undefined,
    model: string
  ): Promise<FollowUpResult> {
    if (!apiKey) {
      return { question: "", error: "Anthropic API key not configured" };
    }

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: model || "claude-3-5-sonnet-20241022",
        max_tokens: 4000,
        system: systemPrompt,
        messages: [
          { role: "user", content: userMessage },
        ],
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      return { question: "", error: error.error?.message || "Anthropic request failed" };
    }

    const result = await response.json();
    return { question: result.content[0]?.text || "" };
  }

  private async generateWithCustomLong(
    systemPrompt: string,
    userMessage: string,
    apiKey: string | null | undefined,
    endpoint: string,
    model: string,
    customHeaders?: Record<string, string> | null,
    maxTokens?: number | null,
    temperature?: string | null
  ): Promise<FollowUpResult> {
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (apiKey) headers["Authorization"] = `Bearer ${apiKey}`;
      if (customHeaders) Object.assign(headers, customHeaders);

      const url = endpoint.replace(/\/+$/, "").endsWith("/chat/completions")
        ? endpoint
        : endpoint.replace(/\/+$/, "") + "/chat/completions";
      const response = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({
          model: model || "default",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userMessage },
          ],
          max_tokens: maxTokens || 4000,
          temperature: temperature ? parseFloat(temperature) : 0.7,
        }),
      });

      if (!response.ok) {
        return { question: "", error: `Custom endpoint returned ${response.status}` };
      }

      const result = await response.json();
      
      if (result.choices && result.choices[0]?.message?.content) {
        return { question: result.choices[0].message.content };
      } else if (result.content && result.content[0]?.text) {
        return { question: result.content[0].text };
      } else if (result.response) {
        return { question: result.response };
      }

      return { question: "", error: "Unexpected response format from custom endpoint" };
    } catch (error: any) {
      return { question: "", error: error.message || "Custom endpoint request failed" };
    }
  }

  async healthCheck(settings: LLMSettings, service: "chat" | "transcription"): Promise<{ success: boolean; message: string; latency?: number }> {
    const startTime = Date.now();
    
    try {
      if (service === "chat") {
        return await this.healthCheckChat(settings, startTime);
      } else {
        return await this.healthCheckTranscription(settings, startTime);
      }
    } catch (error: any) {
      return { 
        success: false, 
        message: error.message || "Connection failed" 
      };
    }
  }

  private async healthCheckChat(settings: LLMSettings, startTime: number): Promise<{ success: boolean; message: string; latency?: number }> {
    const useNewConfig = !!(settings.chatProvider || settings.chatApiKey || settings.chatEndpoint);
    
    const provider = useNewConfig 
      ? (settings.chatProvider || "openai")
      : (settings.provider || "openai");
    const apiKey = useNewConfig ? settings.chatApiKey : settings.apiKey;
    const endpoint = useNewConfig ? settings.chatEndpoint : settings.customEndpoint;
    const deploymentName = useNewConfig ? settings.chatDeploymentName : settings.azureDeploymentName;
    const apiVersion = useNewConfig 
      ? (settings.chatApiVersion || "2024-12-01-preview")
      : (settings.azureApiVersion || "2024-12-01-preview");
    const model = useNewConfig 
      ? (settings.chatModel || "gpt-4o")
      : (settings.model || "gpt-4o");

    if (!apiKey && provider !== "custom") {
      return { success: false, message: "Chat API key not configured" };
    }

    if (provider === "openai") {
      const response = await fetch("https://api.openai.com/v1/models", {
        headers: { "Authorization": `Bearer ${apiKey}` },
      });
      
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        return { success: false, message: error.error?.message || `OpenAI returned ${response.status}` };
      }
      
      return { success: true, message: "OpenAI chat connection successful", latency: Date.now() - startTime };
    }

    if (provider === "azure") {
      if (!endpoint || !deploymentName) {
        return { success: false, message: "Azure endpoint or deployment name not configured for chat" };
      }

      let baseEndpoint = endpoint.replace(/\/+$/, "");
      const openaiIndex = baseEndpoint.indexOf("/openai/");
      if (openaiIndex > -1) {
        baseEndpoint = baseEndpoint.substring(0, openaiIndex);
      }
      
      const url = `${baseEndpoint}/openai/deployments/${deploymentName}/chat/completions?api-version=${apiVersion}`;

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "api-key": apiKey,
        },
        body: JSON.stringify({
          messages: [{ role: "user", content: "Hi" }],
          max_tokens: 5,
        }),
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        return { success: false, message: error.error?.message || `Azure returned ${response.status}` };
      }

      return { success: true, message: "Azure chat connection successful", latency: Date.now() - startTime };
    }

    if (provider === "anthropic") {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: model || "claude-3-haiku-20240307",
          max_tokens: 5,
          messages: [{ role: "user", content: "Hi" }],
        }),
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        return { success: false, message: error.error?.message || `Anthropic returned ${response.status}` };
      }

      return { success: true, message: "Anthropic connection successful", latency: Date.now() - startTime };
    }

    if (provider === "custom" && endpoint) {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(apiKey ? { "Authorization": `Bearer ${apiKey}` } : {}),
        },
        body: JSON.stringify({
          model: model || "default",
          messages: [{ role: "user", content: "Hi" }],
          max_tokens: 5,
        }),
      });

      if (!response.ok) {
        return { success: false, message: `Custom endpoint returned ${response.status}` };
      }

      return { success: true, message: "Custom chat endpoint successful", latency: Date.now() - startTime };
    }

    return { success: false, message: "Invalid chat provider configuration" };
  }

  private async healthCheckTranscription(settings: LLMSettings, startTime: number): Promise<{ success: boolean; message: string; latency?: number }> {
    const useNewConfig = !!(settings.transcriptionProvider || settings.transcriptionApiKey || settings.transcriptionEndpoint);
    
    const provider = useNewConfig 
      ? (settings.transcriptionProvider || "openai")
      : (settings.provider || "openai");
    const apiKey = useNewConfig ? settings.transcriptionApiKey : settings.apiKey;
    const endpoint = useNewConfig ? settings.transcriptionEndpoint : settings.customEndpoint;
    const deploymentName = useNewConfig ? settings.transcriptionDeploymentName : settings.azureWhisperDeploymentName;

    if (!apiKey && provider !== "custom") {
      return { success: false, message: "Transcription API key not configured" };
    }

    if (provider === "openai") {
      const response = await fetch("https://api.openai.com/v1/models", {
        headers: { "Authorization": `Bearer ${apiKey}` },
      });
      
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        return { success: false, message: error.error?.message || `OpenAI returned ${response.status}` };
      }
      
      return { success: true, message: "OpenAI transcription connection successful", latency: Date.now() - startTime };
    }

    if (provider === "azure") {
      if (!endpoint) {
        return { success: false, message: "Azure endpoint not configured for transcription" };
      }
      if (!deploymentName) {
        return { success: false, message: "Azure Whisper deployment name not configured" };
      }

      return { 
        success: true, 
        message: `Azure Whisper configured (deployment: ${deploymentName})`, 
        latency: Date.now() - startTime 
      };
    }

    if (provider === "anthropic") {
      return { success: false, message: "Anthropic does not support audio transcription" };
    }

    return { success: false, message: "Invalid transcription provider configuration" };
  }
}

export const llmService = new LLMService();
