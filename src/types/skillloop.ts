export type Department =
  | "CSE"
  | "CSD/AIML"
  | "EEE"
  | "ECE"
  | "ISE"
  | "AI and Data Science"
  | "ENTC"
  | "Robotics and Automation"
  | "IT"
  | "Mechanical"
  | "Civil"
  | "Aerospace"
  | "Biotechnology"
  | "Chemical";

export type Proficiency = "Beginner" | "Intermediate" | "Advanced";
export type SkillRole = "offer" | "want";
export type RequestStatus = "pending" | "accepted" | "rejected" | "completed";
export type ReportStatus = "open" | "resolved" | "dismissed";

export type NavView =
  | "landing"
  | "login"
  | "register"
  | "dashboard"
  | "chats"
  | "courses"
  | "profile"
  | "student-detail"
  | "matches"
  | "requests"
  | "sessions"
  | "quizzes"
  | "progress"
  | "network"
  | "admin";

export interface UserSkill {
  id: number;
  userId: number;
  skillName: string;
  normalizedName: string;
  skillType: SkillRole;
  proficiency: Proficiency;
  isVerified: boolean;
  quizScore: number | null;
}

export interface UserProfile {
  id: number;
  email: string; // Masked ("") for non-accepted peers unless self/admin
  fullName: string;
  department: Department;
  semester: number;
  bio: string;
  availability: string[];
  consentGiven: boolean;
  isAdmin: boolean;
  joinedAt?: string;
}

export interface ExchangeRequest {
  id: number;
  senderId: number;
  receiverId: number;
  offeredSkill: string;
  wantedSkill: string;
  proposedSlot: string;
  message: string;
  status: RequestStatus;
  rating: number | null;
  feedback: string;
  createdAt: string;
}

export type ChatMessageKind = "text" | "swap_request" | "resource" | "doubt";

export interface ChatMessage {
  id: number;
  senderId: number;
  receiverId: number;
  kind: ChatMessageKind;
  text: string;
  resourceTitle?: string;
  resourceUrl?: string;
  requestId?: number;
  offeredSkill?: string;
  wantedSkill?: string;
  proposedSlot?: string;
  createdAt: string;
  readAt: string | null;
}

export interface ModerationReport {
  id: number;
  reporterId: number;
  reportedUserId: number | null;
  reason: string;
  status: ReportStatus;
  adminNotes: string;
  createdAt: string;
}

export interface MatchResult {
  candidate: UserProfile;
  candidateOffers: UserSkill[];
  candidateWants: UserSkill[];
  finalScore: number;
  compatibilityPct: number;
  reciprocalSkillScore: number;
  forwardSimilarity: number;
  backwardSimilarity: number;
  proficiencyFit: number;
  availabilityOverlap: number;
  departmentDiversity: number;
  matchedILearn: string[];
  matchedITeach: string[];
  sharedSlots: string[];
  explanation: string;
}

export interface ThreeWayCycle {
  students: UserProfile[];
  transfers: string[];
  summary: string;
}

export interface QuizQuestion {
  prompt: string;
  options: string[];
  answer: number;
}

export interface QuizTopic {
  slug: string;
  title: string;
  normalizedAliases: string[];
  description: string;
  questions: QuizQuestion[];
}

export interface BranchCourse {
  id: string;
  title: string;
  level: Proficiency;
  category: string;
  summary: string;
}

export interface BranchCatalog {
  code: Department;
  fullName: string;
  focus: string;
  courses: BranchCourse[];
}

export interface FlashMessage {
  id: number;
  category: "success" | "info" | "warning" | "danger";
  text: string;
}

export interface PublicStats {
  totalStudents: number;
  totalSkills: number;
  totalExchanges: number;
  totalMessages: number;
}
