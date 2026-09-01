export type User = {
  id: string;
  email: string;
  full_name: string;
  is_demo: boolean;
  bio?: string | null;
  current_role?: string | null;
  years_of_experience?: number | null;
  education?: string | null;
  skills?: string | null;
  linkedin_url?: string | null;
  github_url?: string | null;
  portfolio_url?: string | null;
  location?: string | null;
  phone?: string | null;
};

export type UserProfileUpdate = {
  full_name?: string;
  bio?: string;
  current_role?: string;
  years_of_experience?: number;
  education?: string;
  skills?: string;
  linkedin_url?: string;
  github_url?: string;
  portfolio_url?: string;
  location?: string;
  phone?: string;
};

export type TokenResponse = {
  access_token: string;
  token_type: string;
  user: User;
};

export type DashboardAnalytics = {
  total_interviews: number;
  completed_interviews: number;
  average_score: number;
  best_score: number;
  improvement_percentage: number;
};

export type InterviewConfig = {
  duration_minutes: number;
  num_questions: number;
  difficulty: "easy" | "medium" | "hard" | "adaptive";
  style: "professional" | "friendly" | "strict" | "technical";
  voice: string;
};

export type Interview = {
  id: string;
  interview_type: string;
  target_role: string;
  experience_level: string;
  status: string;
  resume_id?: string | null;
  job_description_id?: string | null;
  livekit_room?: string | null;
  created_at: string;
  started_at?: string | null;
  completed_at?: string | null;
  configuration?: InterviewConfig | null;
  overall_score?: number | null;
};

export type Resume = {
  id: string;
  filename: string;
  content_type: string;
  raw_text: string;
  extracted?: {
    name?: string;
    skills?: string[];
    technologies?: string[];
    preview?: string;
  } | null;
};

export type JobDescription = {
  id: string;
  title?: string | null;
  source: string;
  raw_text: string;
  extracted?: {
    required_skills?: string[];
    important_technologies?: string[];
    preview?: string;
  } | null;
};

export type InterviewPlan = {
  topics: string[];
  skills_to_evaluate: string[];
  difficulty: string;
  estimated_duration: number;
};

export type TranscriptMessage = {
  id: string;
  speaker: string;
  text: string;
  created_at: string;
};

export type InterviewEvaluation = {
  overall_score: number;
  technical_score: number;
  communication_score: number;
  problem_solving_score: number;
  relevance_score: number;
  confidence_score: number;
  depth_score: number | null;
  final_assessment: string;
};

export type TopicScore = {
  topic: string;
  score: number;
};

export type QuestionAnalysis = {
  question: string;
  answer: string;
  score: number;
  what_went_well: string;
  what_to_improve: string;
  ideal_answer_characteristics: string;
};

export type InterviewReport = {
  evaluation: InterviewEvaluation | null;
  report: {
    strengths: string[];
    weaknesses: string[];
    recommendations: string[];
    question_analysis: QuestionAnalysis[];
  } | null;
  topic_scores: TopicScore[];
};
