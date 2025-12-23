import type { LLMSettings } from "@shared/schema";

interface TranscriptionResult {
  text: string;
  error?: string;
}

interface FollowUpResult {
  question: string;
  error?: string;
}

export class LLMService {
  async transcribe(
    audioData: string | ArrayBuffer,
    settings: LLMSettings
  ): Promise<TranscriptionResult> {
    try {
      if (settings.provider === "openai") {
        return await this.transcribeWithOpenAI(audioData, settings);
      } else if (settings.provider === "azure") {
        return await this.transcribeWithAzure(audioData, settings);
      } else if (settings.provider === "anthropic") {
        return { 
          text: "", 
          error: "Anthropic doesn't support audio transcription. Please use OpenAI or Azure." 
        };
      } else if (settings.provider === "custom" && settings.customEndpoint) {
        return await this.transcribeWithCustom(audioData, settings);
      }
      
      return { text: "", error: "Invalid LLM provider configuration" };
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

      if (settings.provider === "openai") {
        return await this.generateWithOpenAI(systemPrompt, transcription, settings);
      } else if (settings.provider === "azure") {
        return await this.generateWithAzure(systemPrompt, transcription, settings);
      } else if (settings.provider === "anthropic") {
        return await this.generateWithAnthropic(systemPrompt, transcription, settings);
      } else if (settings.provider === "custom" && settings.customEndpoint) {
        return await this.generateWithCustom(systemPrompt, transcription, settings);
      }

      return { question: "", error: "Invalid LLM provider configuration" };
    } catch (error: any) {
      return { question: "", error: error.message || "Failed to generate follow-up question" };
    }
  }

  private async transcribeWithOpenAI(
    audioData: string | ArrayBuffer,
    settings: LLMSettings
  ): Promise<TranscriptionResult> {
    if (!settings.apiKey) {
      return { text: "", error: "OpenAI API key not configured" };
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
        "Authorization": `Bearer ${settings.apiKey}`,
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
    settings: LLMSettings
  ): Promise<TranscriptionResult> {
    return { text: "", error: "Custom transcription endpoint not yet implemented. Please use OpenAI or Azure for now." };
  }

  private async transcribeWithAzure(
    audioData: string | ArrayBuffer,
    settings: LLMSettings
  ): Promise<TranscriptionResult> {
    if (!settings.apiKey) {
      return { text: "", error: "Azure API key not configured" };
    }
    if (!settings.customEndpoint) {
      return { text: "", error: "Azure resource endpoint not configured" };
    }

    // Azure transcription requires a Whisper deployment
    const whisperDeployment = settings.azureWhisperDeploymentName;
    if (!whisperDeployment) {
      return { 
        text: "", 
        error: "Azure Whisper deployment not configured. Please add a Whisper deployment name in Settings, or switch to OpenAI for transcription." 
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

    const apiVersion = settings.azureApiVersion || "2024-12-01-preview";
    // Clean endpoint - extract base URL only
    let baseEndpoint = settings.customEndpoint.replace(/\/+$/, "");
    const openaiIndex = baseEndpoint.indexOf("/openai/");
    if (openaiIndex > -1) {
      baseEndpoint = baseEndpoint.substring(0, openaiIndex);
    }
    const endpoint = `${baseEndpoint}/openai/deployments/${whisperDeployment}/audio/transcriptions?api-version=${apiVersion}`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "api-key": settings.apiKey,
      },
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      const errorMessage = error.error?.message || "Azure transcription failed";
      // Provide helpful guidance for common Azure errors
      if (errorMessage.includes("ModelRouter")) {
        return { 
          text: "", 
          error: "Your Azure endpoint doesn't support Whisper transcription. Please deploy a Whisper model in Azure OpenAI and enter its deployment name in Settings." 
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
    settings: LLMSettings
  ): Promise<FollowUpResult> {
    if (!settings.apiKey) {
      return { question: "", error: "Azure API key not configured" };
    }
    if (!settings.customEndpoint) {
      return { question: "", error: "Azure resource endpoint not configured" };
    }

    const apiVersion = settings.azureApiVersion || "2024-12-01-preview";
    const deploymentName = settings.azureDeploymentName || settings.model || "gpt-4o";
    // Clean endpoint - extract base URL only
    let baseEndpoint = settings.customEndpoint.replace(/\/+$/, "");
    const openaiIndex = baseEndpoint.indexOf("/openai/");
    if (openaiIndex > -1) {
      baseEndpoint = baseEndpoint.substring(0, openaiIndex);
    }
    const endpoint = `${baseEndpoint}/openai/deployments/${deploymentName}/chat/completions?api-version=${apiVersion}`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-key": settings.apiKey,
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
      return { question: "", error: error.error?.message || "Azure request failed" };
    }

    const result = await response.json();
    return { question: result.choices[0]?.message?.content || "" };
  }

  private async generateWithOpenAI(
    systemPrompt: string,
    userMessage: string,
    settings: LLMSettings
  ): Promise<FollowUpResult> {
    if (!settings.apiKey) {
      return { question: "", error: "OpenAI API key not configured" };
    }

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${settings.apiKey}`,
      },
      body: JSON.stringify({
        model: settings.model || "gpt-4o",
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
      return { question: "", error: error.error?.message || "OpenAI request failed" };
    }

    const result = await response.json();
    return { question: result.choices[0]?.message?.content || "" };
  }

  private async generateWithAnthropic(
    systemPrompt: string,
    userMessage: string,
    settings: LLMSettings
  ): Promise<FollowUpResult> {
    if (!settings.apiKey) {
      return { question: "", error: "Anthropic API key not configured" };
    }

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": settings.apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: settings.model || "claude-3-5-sonnet-20241022",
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
    settings: LLMSettings
  ): Promise<FollowUpResult> {
    if (!settings.customEndpoint) {
      return { question: "", error: "Custom endpoint not configured" };
    }

    try {
      const response = await fetch(settings.customEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(settings.apiKey ? { "Authorization": `Bearer ${settings.apiKey}` } : {}),
        },
        body: JSON.stringify({
          model: settings.model || "default",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userMessage },
          ],
          max_tokens: 100,
          temperature: 0.7,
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
  async healthCheck(settings: LLMSettings): Promise<{ success: boolean; message: string; latency?: number }> {
    const startTime = Date.now();
    
    try {
      if (!settings.apiKey) {
        return { success: false, message: "API key not configured" };
      }

      if (settings.provider === "openai") {
        const response = await fetch("https://api.openai.com/v1/models", {
          headers: { "Authorization": `Bearer ${settings.apiKey}` },
        });
        
        if (!response.ok) {
          const error = await response.json().catch(() => ({}));
          return { 
            success: false, 
            message: error.error?.message || `OpenAI returned ${response.status}` 
          };
        }
        
        return { 
          success: true, 
          message: "OpenAI connection successful", 
          latency: Date.now() - startTime 
        };
      }

      if (settings.provider === "azure") {
        if (!settings.customEndpoint || !settings.azureDeploymentName) {
          return { success: false, message: "Azure endpoint or deployment name not configured" };
        }

        // Clean the endpoint - extract just the base URL
        let baseEndpoint = settings.customEndpoint.replace(/\/+$/, "");
        // If user accidentally included the deployment path, strip it
        const openaiIndex = baseEndpoint.indexOf("/openai/");
        if (openaiIndex > -1) {
          baseEndpoint = baseEndpoint.substring(0, openaiIndex);
        }
        
        const apiVersion = settings.azureApiVersion || "2024-12-01-preview";
        const url = `${baseEndpoint}/openai/deployments/${settings.azureDeploymentName}/chat/completions?api-version=${apiVersion}`;
        
        console.log(`[Azure Health Check] URL: ${url}`);

        const response = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "api-key": settings.apiKey,
          },
          body: JSON.stringify({
            messages: [{ role: "user", content: "Hi" }],
            max_tokens: 5,
          }),
        });

        if (!response.ok) {
          const error = await response.json().catch(() => ({}));
          return { 
            success: false, 
            message: error.error?.message || `Azure returned ${response.status}` 
          };
        }

        return { 
          success: true, 
          message: "Azure OpenAI connection successful", 
          latency: Date.now() - startTime 
        };
      }

      if (settings.provider === "anthropic") {
        const response = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": settings.apiKey,
            "anthropic-version": "2023-06-01",
          },
          body: JSON.stringify({
            model: settings.model || "claude-3-haiku-20240307",
            max_tokens: 5,
            messages: [{ role: "user", content: "Hi" }],
          }),
        });

        if (!response.ok) {
          const error = await response.json().catch(() => ({}));
          return { 
            success: false, 
            message: error.error?.message || `Anthropic returned ${response.status}` 
          };
        }

        return { 
          success: true, 
          message: "Anthropic connection successful", 
          latency: Date.now() - startTime 
        };
      }

      if (settings.provider === "custom" && settings.customEndpoint) {
        const response = await fetch(settings.customEndpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(settings.apiKey ? { "Authorization": `Bearer ${settings.apiKey}` } : {}),
          },
          body: JSON.stringify({
            model: settings.model || "default",
            messages: [{ role: "user", content: "Hi" }],
            max_tokens: 5,
          }),
        });

        if (!response.ok) {
          return { 
            success: false, 
            message: `Custom endpoint returned ${response.status}` 
          };
        }

        return { 
          success: true, 
          message: "Custom endpoint connection successful", 
          latency: Date.now() - startTime 
        };
      }

      return { success: false, message: "Invalid provider configuration" };
    } catch (error: any) {
      return { 
        success: false, 
        message: error.message || "Connection failed" 
      };
    }
  }
}

export const llmService = new LLMService();
