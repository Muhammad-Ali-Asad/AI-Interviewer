import { api, clearToken, setToken } from "@/lib/api";
import type {
  DashboardAnalytics,
  Interview,
  InterviewPlan,
  InterviewReport,
  JobDescription,
  Resume,
  TokenResponse,
  TranscriptMessage,
  User,
  UserProfileUpdate,
} from "@/types";

export const authApi = {
  signup: (payload: { email: string; password: string; full_name: string }) =>
    api<TokenResponse>("/api/auth/signup", { method: "POST", body: JSON.stringify(payload) }),
  login: (payload: { email: string; password: string }) =>
    api<TokenResponse>("/api/auth/login", { method: "POST", body: JSON.stringify(payload) }),
  me: () => api<User>("/api/auth/me"),
  demo: () => api<TokenResponse>("/api/auth/demo", { method: "POST" }),
  persist: (token: string) => setToken(token),
  logout: () => clearToken(),
};

export const dashboardApi = {
  analytics: () => api<DashboardAnalytics>("/api/dashboard/analytics"),
};

export const interviewApi = {
  list: () => api<Interview[]>("/api/interviews"),
  get: (id: string) => api<Interview>(`/api/interviews/${id}`),
  create: (payload: unknown) =>
    api<Interview>("/api/interviews", { method: "POST", body: JSON.stringify(payload) }),
  prepare: (id: string) =>
    api<InterviewPlan>(`/api/interviews/${id}/prepare`, { method: "POST" }),
  start: (id: string) => api<Interview>(`/api/interviews/${id}/start`, { method: "POST" }),
  complete: (id: string) =>
    api<Interview>(`/api/interviews/${id}/complete`, { method: "POST" }),
  delete: (id: string) =>
    api<{ success: boolean; message: string }>(`/api/interviews/${id}`, { method: "DELETE" }),
  transcript: (id: string) =>
    api<TranscriptMessage[]>(`/api/interviews/${id}/transcript`),
  report: (id: string) =>
    api<InterviewReport>(`/api/interviews/${id}/report`),
  retryQuestion: (id: string, questionId: string) =>
    api<{ question_id: string; question_text: string; topic: string; attempt_number: number; previous_answers: { attempt: number; transcript: string; score: number | null }[] }>(
      `/api/interviews/${id}/retry-question`,
      { method: "POST", body: JSON.stringify({ question_id: questionId }) },
    ),
};

export const documentApi = {
  uploadResume: async (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return api<Resume>("/api/resumes/upload", { method: "POST", body: form });
  },
  analyzeJob: (text: string, title?: string) =>
    api<JobDescription>("/api/job-descriptions/analyze", {
      method: "POST",
      body: JSON.stringify({ text, title }),
    }),
};

export const profileApi = {
  get: () => api<User>("/api/profile"),
  update: (payload: UserProfileUpdate) =>
    api<User>("/api/profile", { method: "PATCH", body: JSON.stringify(payload) }),
};

export const livekitApi = {
  token: (interviewId: string) =>
    api<{ url: string; token: string; room: string; configured: boolean }>(
      `/api/livekit/token/${interviewId}`,
      { method: "POST" }
    ),
};
