type APIResponse<T> = {
  data?: T;
  error?: string;
};

async function apiCall<T>(
  url: string,
  options?: RequestInit
): Promise<APIResponse<T>> {
  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options?.headers,
      },
      credentials: "include",
    });

    const data = await response.json();

    if (!response.ok) {
      return { error: data.error || "Request failed" };
    }

    return { data };
  } catch (error) {
    return { error: "Network error" };
  }
}

export const api = {
  // Auth
  signup: (email: string, password: string) =>
    apiCall<{ user: { id: string; email: string } }>("/api/auth/signup", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  login: (email: string, password: string) =>
    apiCall<{ user: { id: string; email: string } }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  logout: () =>
    apiCall<{ success: boolean }>("/api/auth/logout", {
      method: "POST",
    }),

  me: () =>
    apiCall<{ user: { id: string; email: string } }>("/api/auth/me"),

  // Profile
  getProfile: () =>
    apiCall<any>("/api/profile"),

  createProfile: (data: any) =>
    apiCall<any>("/api/profile", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateProfile: (data: any) =>
    apiCall<any>("/api/profile", {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  // LLM Settings
  getLLMSettings: () =>
    apiCall<any>("/api/llm-settings"),

  saveLLMSettings: (data: any) =>
    apiCall<any>("/api/llm-settings", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  testLLMConnection: (service: "chat" | "transcription" = "chat") =>
    apiCall<{ success: boolean; message: string; latency?: number }>(`/api/llm-settings/health-check?service=${service}`, {
      method: "POST",
    }),

  saveProfile: (data: any) =>
    apiCall<any>("/api/profile", {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  // Week Progress
  getWeekProgress: () =>
    apiCall<any[]>("/api/week-progress"),

  updateWeekProgress: (weekId: number, isCompleted: boolean) =>
    apiCall<any>(`/api/week-progress/${weekId}`, {
      method: "PUT",
      body: JSON.stringify({ isCompleted }),
    }),

  // Recordings
  getRecordings: (weekId: number) =>
    apiCall<any[]>(`/api/recordings/${weekId}`),

  getAllRecordings: () =>
    apiCall<any[]>("/api/recordings"),

  createRecording: (data: any) =>
    apiCall<any>("/api/recordings", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateRecording: (id: number, data: any) =>
    apiCall<any>(`/api/recordings/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  deleteRecording: (id: number) =>
    apiCall<{ success: boolean }>(`/api/recordings/${id}`, {
      method: "DELETE",
    }),

  enhanceRecording: (id: number) =>
    apiCall<{ enhancedNarrative: string }>(`/api/recordings/${id}/enhance`, {
      method: "POST",
    }),

  uploadAudio: (formData: FormData) =>
    fetch("/api/audio/upload", {
      method: "POST",
      body: formData,
      credentials: "include",
    }).then(r => r.json()),

  processTranscription: (data: { recordingId?: number; audioData?: string }) =>
    apiCall<{ text: string }>("/api/transcription/process", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  getEntries: () =>
    apiCall<any[]>("/api/entries"),

  updateEntry: (id: number, data: { title?: string | null; tags?: string[] | null; editedTranscription?: string | null }) =>
    apiCall<any>(`/api/entries/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  // Media
  getAllMedia: () =>
    apiCall<any[]>("/api/media"),

  getMedia: (weekId: number) =>
    apiCall<any[]>(`/api/media/${weekId}`),

  createMedia: (data: any) =>
    apiCall<any>("/api/media", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  // Family Members
  getFamilyMembers: () =>
    apiCall<any[]>("/api/family-members"),

  inviteFamilyMember: (data: any) =>
    apiCall<any>("/api/family-members", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateFamilyMember: (id: number, status: string) =>
    apiCall<any>(`/api/family-members/${id}`, {
      method: "PUT",
      body: JSON.stringify({ status }),
    }),

  deleteFamilyMember: (id: number) =>
    apiCall<{ success: boolean }>(`/api/family-members/${id}`, {
      method: "DELETE",
    }),

  // Comments
  getComments: (chapterId: number) =>
    apiCall<any[]>(`/api/comments/${chapterId}`),

  createComment: (data: any) =>
    apiCall<any>("/api/comments", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  deleteComment: (id: number) =>
    apiCall<{ success: boolean }>(`/api/comments/${id}`, {
      method: "DELETE",
    }),

  // AI/LLM
  transcribe: (audioData: string) =>
    apiCall<{ text: string; error?: string }>("/api/ai/transcribe", {
      method: "POST",
      body: JSON.stringify({ audioData }),
    }),

  generateFollowUp: (prompt: string, transcription: string, weekTheme: string) =>
    apiCall<{ question: string; error?: string }>("/api/ai/follow-up", {
      method: "POST",
      body: JSON.stringify({ prompt, transcription, weekTheme }),
    }),

  // Export
  downloadFile: async (url: string, fallbackName: string) => {
    try {
      const response = await fetch(url, { credentials: "include" });
      if (!response.ok) {
        const error = await response.json().catch(() => ({ error: "Download failed" }));
        return { error: error.error || "Download failed" };
      }
      const blob = await response.blob();
      const contentDisposition = response.headers.get("Content-Disposition");
      const fileName = contentDisposition?.match(/filename="(.+)"/)?.[1] || fallbackName;
      const objUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(objUrl);
      return { data: { success: true } };
    } catch {
      return { error: "Download failed" };
    }
  },

  downloadTXT: (view: "raw" | "edited" = "edited") =>
    api.downloadFile(`/api/export/txt?view=${view}`, `Legacy_${view}.txt`),

  downloadMarkdown: (view: "raw" | "edited" = "edited") =>
    api.downloadFile(`/api/export/markdown?view=${view}`, `Legacy_${view}.md`),

  downloadJSON: () =>
    api.downloadFile("/api/export/json", "Legacy_export.json"),

  downloadZIP: () =>
    api.downloadFile("/api/export/zip", "Legacy_archive.zip"),

  downloadPDF: async () => {
    try {
      const response = await fetch("/api/export/pdf", {
        credentials: "include",
      });
      if (!response.ok) {
        const error = await response.json();
        return { error: error.error || "Failed to download PDF" };
      }
      const blob = await response.blob();
      const contentDisposition = response.headers.get("Content-Disposition");
      const fileName = contentDisposition?.match(/filename="(.+)"/)?.[1] || "Legacy.pdf";
      
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      
      return { data: { success: true } };
    } catch (error) {
      return { error: "Failed to download PDF" };
    }
  },
};
