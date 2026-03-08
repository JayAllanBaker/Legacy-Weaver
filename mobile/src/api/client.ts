import * as SecureStore from 'expo-secure-store';

const API_BASE_URL = __DEV__ 
  ? 'http://localhost:5000' 
  : 'https://your-production-api.com';

const TOKEN_KEY = 'legacy_auth_token';
const USER_KEY = 'legacy_user';

type APIResponse<T> = {
  data?: T;
  error?: string;
};

class APIClient {
  private token: string | null = null;
  private user: { id: string; email: string } | null = null;

  async initialize(): Promise<void> {
    try {
      this.token = await SecureStore.getItemAsync(TOKEN_KEY);
      const userStr = await SecureStore.getItemAsync(USER_KEY);
      if (userStr) {
        this.user = JSON.parse(userStr);
      }
    } catch (error) {
      console.error('Failed to initialize auth:', error);
    }
  }

  isAuthenticated(): boolean {
    return !!this.token;
  }

  getUser(): { id: string; email: string } | null {
    return this.user;
  }

  getBaseUrl(): string {
    return API_BASE_URL;
  }

  async getToken(): Promise<string | null> {
    return this.token;
  }

  private async request<T>(
    endpoint: string,
    options?: RequestInit
  ): Promise<APIResponse<T>> {
    try {
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
        'X-Client-Type': 'mobile',
        ...options?.headers,
      };

      if (this.token) {
        (headers as Record<string, string>)['Authorization'] = `Bearer ${this.token}`;
      }

      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers,
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          await this.logout();
        }
        return { error: data.error || 'Request failed' };
      }

      return { data };
    } catch (error) {
      return { error: 'Network error' };
    }
  }

  // Auth methods
  async signup(email: string, password: string): Promise<APIResponse<{ user: { id: string; email: string }; token: string }>> {
    const result = await this.request<{ user: { id: string; email: string }; token: string }>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    if (result.data) {
      await this.setAuth(result.data.token, result.data.user);
    }

    return result;
  }

  async login(email: string, password: string): Promise<APIResponse<{ user: { id: string; email: string }; token: string }>> {
    const result = await this.request<{ user: { id: string; email: string }; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    if (result.data) {
      await this.setAuth(result.data.token, result.data.user);
    }

    return result;
  }

  async logout(): Promise<void> {
    this.token = null;
    this.user = null;
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    await SecureStore.deleteItemAsync(USER_KEY);
  }

  private async setAuth(token: string, user: { id: string; email: string }): Promise<void> {
    this.token = token;
    this.user = user;
    await SecureStore.setItemAsync(TOKEN_KEY, token);
    await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
  }

  async refreshToken(): Promise<void> {
    const result = await this.request<{ token: string }>('/api/auth/refresh', {
      method: 'POST',
    });

    if (result.data && this.user) {
      await this.setAuth(result.data.token, this.user);
    }
  }

  // Profile methods
  async getProfile() {
    return this.request<any>('/api/profile');
  }

  async createProfile(data: any) {
    return this.request<any>('/api/profile', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateProfile(data: any) {
    return this.request<any>('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  // LLM Settings
  async getLLMSettings() {
    return this.request<any>('/api/llm-settings');
  }

  async saveLLMSettings(data: any) {
    return this.request<any>('/api/llm-settings', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Week Progress
  async getWeekProgress() {
    return this.request<any[]>('/api/week-progress');
  }

  async updateWeekProgress(weekId: number, isCompleted: boolean) {
    return this.request<any>(`/api/week-progress/${weekId}`, {
      method: 'PUT',
      body: JSON.stringify({ isCompleted }),
    });
  }

  // Recordings
  async getRecordings(weekId: number) {
    return this.request<any[]>(`/api/recordings/${weekId}`);
  }

  async createRecording(data: any) {
    return this.request<any>('/api/recordings', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateRecording(id: number, data: any) {
    return this.request<any>(`/api/recordings/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  // AI/LLM
  async transcribe(audioData: string) {
    return this.request<{ text: string; error?: string }>('/api/ai/transcribe', {
      method: 'POST',
      body: JSON.stringify({ audioData }),
    });
  }

  async generateFollowUp(prompt: string, transcription: string, weekTheme: string) {
    return this.request<{ question: string; error?: string }>('/api/ai/follow-up', {
      method: 'POST',
      body: JSON.stringify({ prompt, transcription, weekTheme }),
    });
  }

  async uploadAudio(formData: FormData) {
    try {
      const headers: Record<string, string> = {
        'X-Client-Type': 'mobile',
      };
      if (this.token) {
        headers['Authorization'] = `Bearer ${this.token}`;
      }
      const response = await fetch(`${API_BASE_URL}/api/audio/upload`, {
        method: 'POST',
        body: formData,
        headers,
      });
      const data = await response.json();
      if (!response.ok) return { error: data.error || 'Upload failed' };
      return { data };
    } catch (error) {
      return { error: 'Network error' };
    }
  }

  async processTranscription(data: { recordingId?: number; audioData?: string }) {
    return this.request<{ text: string }>('/api/transcription/process', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getEntries() {
    return this.request<any[]>('/api/entries');
  }

  async updateEntry(id: number, data: { title?: string; tags?: string[]; editedTranscription?: string }) {
    return this.request<any>(`/api/entries/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }
}

export const api = new APIClient();
