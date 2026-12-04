/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AdminView } from "./components/AdminView";
import { LoginView, RegisterView } from "./components/AuthViews";
import { ChatsView } from "./components/ChatsView";
import { CoursesView } from "./components/CoursesView";
import { DashboardView } from "./components/DashboardView";
import { LandingView } from "./components/LandingView";
import { MatchesView } from "./components/MatchesView";
import { Navbar } from "./components/Navbar";
import { NetworkView } from "./components/NetworkView";
import { ProfileView, StudentDetailView } from "./components/ProfileView";
import {
  QuizzesProgressView,
  computeProgressMetrics,
} from "./components/QuizzesProgressView";
import { RequestsSessionsView } from "./components/RequestsSessionsView";
import { QUIZ_BANK } from "./data/btechCourses";
import {
  ChatMessage,
  ChatMessageKind,
  Department,
  ExchangeRequest,
  FlashMessage,
  ModerationReport,
  NavView,
  Proficiency,
  PublicStats,
  ReportStatus,
  SkillRole,
  UserProfile,
  UserSkill,
} from "./types/skillloop";

interface WorkspaceState {
  currentUserId: number | null;
  users: UserProfile[];
  skills: UserSkill[];
  requests: ExchangeRequest[];
  messages: ChatMessage[];
  reports: ModerationReport[];
  onlineUserIds: number[];
}

const EMPTY_WORKSPACE: WorkspaceState = {
  currentUserId: null,
  users: [],
  skills: [],
  requests: [],
  messages: [],
  reports: [],
  onlineUserIds: [],
};

export default function App() {
  // Hold auth bearer token strictly in React memory (never persisted to browser storage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [workspace, setWorkspace] = useState<WorkspaceState>(EMPTY_WORKSPACE);
  const [publicStats, setPublicStats] = useState<
    PublicStats & { hasAdmin: boolean; envAdminConfigured: boolean }
  >({
    totalStudents: 0,
    totalSkills: 0,
    totalExchanges: 0,
    totalMessages: 0,
    hasAdmin: false,
    envAdminConfigured: false,
  });

  const [activeView, setActiveView] = useState<NavView>("landing");
  const [signupBranch, setSignupBranch] = useState<Department>("CSE");
  const [selectedStudentId, setSelectedStudentId] = useState<number | null>(
    null
  );
  const [activeChatPeerId, setActiveChatPeerId] = useState<number | null>(null);
  const [previousView, setPreviousView] = useState<NavView>("dashboard");
  const [typingFromUsers, setTypingFromUsers] = useState<
    Record<number, boolean>
  >({});
  const [flashes, setFlashes] = useState<FlashMessage[]>([]);

  const wsRef = useRef<WebSocket | null>(null);

  const pushFlash = useCallback(
    (category: FlashMessage["category"], text: string) => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setFlashes((prev) => [...prev.slice(-2), { id, category, text }]);
    },
    []
  );

  const dismissFlash = (id: number) => {
    setFlashes((prev) => prev.filter((f) => f.id !== id));
  };

  const fetchPublicStats = useCallback(async () => {
    try {
      const res = await fetch("/api/stats");
      if (!res.ok) return;
      const data = (await res.json()) as PublicStats & {
        hasAdmin: boolean;
        envAdminConfigured: boolean;
      };
      setPublicStats(data);
    } catch {
      // Ignore transient network errors
    }
  }, []);

  const fetchWorkspace = useCallback(
    async (tokenOverride?: string) => {
      const token = tokenOverride ?? authToken;
      if (!token) return;
      try {
        const res = await fetch("/api/workspace", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
          if (res.status === 401) {
            setAuthToken(null);
            setWorkspace(EMPTY_WORKSPACE);
            setActiveView("login");
          }
          return;
        }
        const data = (await res.json()) as WorkspaceState;
        setWorkspace(data);
      } catch {
        // Ignore transient fetch errors
      }
    },
    [authToken]
  );

  useEffect(() => {
    void fetchPublicStats();
  }, [fetchPublicStats]);

  // Connect WebSocket for live WhatsApp-style DMs & presence
  useEffect(() => {
    if (!authToken) {
      wsRef.current?.close();
      wsRef.current = null;
      return;
    }

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const ws = new WebSocket(
      `${protocol}//${window.location.host}/ws?token=${encodeURIComponent(authToken)}`
    );
    wsRef.current = ws;

    ws.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data as string) as {
          type?: string;
          onlineUserIds?: number[];
          message?: ChatMessage;
          senderId?: number;
          isTyping?: boolean;
          readerId?: number;
          peerId?: number;
          readAt?: string;
        };

        if (
          payload.type === "presence:update" &&
          Array.isArray(payload.onlineUserIds)
        ) {
          setWorkspace((prev) => ({
            ...prev,
            onlineUserIds: payload.onlineUserIds!,
          }));
        } else if (payload.type === "dm:new" && payload.message) {
          const incomingMsg = payload.message;
          setWorkspace((prev) => {
            if (prev.messages.some((m) => m.id === incomingMsg.id)) {
              return prev;
            }
            return {
              ...prev,
              messages: [...prev.messages, incomingMsg],
            };
          });
        } else if (
          payload.type === "dm:read" &&
          typeof payload.readerId === "number" &&
          payload.readAt
        ) {
          const { readerId, readAt } = payload;
          setWorkspace((prev) => ({
            ...prev,
            messages: prev.messages.map((m) =>
              m.receiverId === readerId && !m.readAt ? { ...m, readAt } : m
            ),
          }));
        } else if (
          payload.type === "dm:typing" &&
          typeof payload.senderId === "number" &&
          typeof payload.isTyping === "boolean"
        ) {
          setTypingFromUsers((prev) => ({
            ...prev,
            [payload.senderId!]: payload.isTyping!,
          }));
        } else if (
          payload.type === "workspace:sync" ||
          payload.type === "directory:updated"
        ) {
          void fetchWorkspace(authToken);
          void fetchPublicStats();
        }
      } catch {
        // Ignore non-JSON frames
      }
    };

    return () => {
      ws.close();
      if (wsRef.current === ws) wsRef.current = null;
    };
  }, [authToken, fetchWorkspace, fetchPublicStats]);

  const currentUser = useMemo(
    () =>
      workspace.users.find((u) => u.id === workspace.currentUserId) ?? null,
    [workspace.users, workspace.currentUserId]
  );

  const unreadChatCount = useMemo(() => {
    if (!currentUser) return 0;
    return workspace.messages.filter(
      (m) => m.receiverId === currentUser.id && !m.readAt
    ).length;
  }, [workspace.messages, currentUser]);

  const apiFetch = useCallback(
    async (url: string, init?: RequestInit) => {
      const headers = new Headers(init?.headers);
      if (authToken) {
        headers.set("Authorization", `Bearer ${authToken}`);
      }
      if (init?.body && !headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
      }
      return fetch(url, { ...init, headers });
    },
    [authToken]
  );

  const navigate = (view: NavView) => {
    const protectedViews: NavView[] = [
      "dashboard",
      "chats",
      "courses",
      "profile",
      "student-detail",
      "matches",
      "requests",
      "sessions",
      "quizzes",
      "progress",
      "network",
      "admin",
    ];
    if (protectedViews.includes(view) && !currentUser) {
      pushFlash("info", "Please sign in with your account to continue.");
      setActiveView("login");
      return;
    }
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleLogin = async (
    email: string,
    password: string
  ): Promise<string | null> => {
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as {
        token?: string;
        user?: UserProfile;
        error?: string;
      };
      if (!res.ok || !data.token || !data.user) {
        return data.error || "Sign in failed.";
      }
      setAuthToken(data.token);
      await fetchWorkspace(data.token);
      await fetchPublicStats();
      pushFlash("success", `Welcome back, ${data.user.fullName.split(" ")[0]}!`);
      setActiveView(data.user.isAdmin ? "admin" : "dashboard");
      return null;
    } catch {
      return "Network error while signing in.";
    }
  };

  const handleSetupAdmin = async (payload: {
    fullName: string;
    email: string;
    password: string;
    passcode: string;
  }): Promise<string | null> => {
    try {
      const res = await fetch("/api/auth/setup-admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        token?: string;
        user?: UserProfile;
        error?: string;
      };
      if (!res.ok || !data.token || !data.user) {
        return data.error || "Admin verification failed.";
      }
      setAuthToken(data.token);
      await fetchWorkspace(data.token);
      await fetchPublicStats();
      pushFlash("success", "Signed in to Campus Admin Console.");
      setActiveView("admin");
      return null;
    } catch {
      return "Network error while verifying admin access.";
    }
  };

  const handleRegister = async (payload: {
    fullName: string;
    email: string;
    department: Department;
    semester: number;
    password: string;
    consentGiven: boolean;
    teachCourses: string[];
    learnCourses: string[];
  }): Promise<string | null> => {
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        token?: string;
        user?: UserProfile;
        error?: string;
      };
      if (!res.ok || !data.token || !data.user) {
        return data.error || "Registration failed.";
      }
      setAuthToken(data.token);
      await fetchWorkspace(data.token);
      await fetchPublicStats();
      pushFlash(
        "success",
        `Welcome to SkillLoop, ${data.user.fullName}! Start chatting with peers or explore AI matches.`
      );
      setActiveView("dashboard");
      return null;
    } catch {
      return "Network error while creating account.";
    }
  };

  const handleLogout = () => {
    setAuthToken(null);
    setWorkspace(EMPTY_WORKSPACE);
    setActiveChatPeerId(null);
    setSelectedStudentId(null);
    pushFlash("info", "Signed out cleanly.");
    setActiveView("landing");
  };

  const handleSaveProfile = async (updates: {
    fullName: string;
    department: Department;
    semester: number;
    bio: string;
    availability: string[];
  }) => {
    const res = await apiFetch("/api/me", {
      method: "PUT",
      body: JSON.stringify(updates),
    });
    if (res.ok) {
      await fetchWorkspace();
      pushFlash("success", "Profile and availability updated.");
    }
  };

  const handleAddSkill = async (
    skillName: string,
    skillType: SkillRole,
    proficiency: Proficiency
  ) => {
    const res = await apiFetch("/api/skills", {
      method: "POST",
      body: JSON.stringify({ skillName, skillType, proficiency }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      pushFlash("warning", data.error || "Could not add skill.");
      return;
    }
    await fetchWorkspace();
    await fetchPublicStats();
    pushFlash("success", `Added "${skillName}" to your profile.`);
  };

  const handleDeleteSkill = async (skillId: number) => {
    const res = await apiFetch(`/api/skills/${skillId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await fetchWorkspace();
      await fetchPublicStats();
      pushFlash("info", "Skill removed.");
    }
  };

  const handleDeleteAccount = async () => {
    const res = await apiFetch("/api/me", { method: "DELETE" });
    if (res.ok) {
      setAuthToken(null);
      setWorkspace(EMPTY_WORKSPACE);
      await fetchPublicStats();
      pushFlash(
        "info",
        "Your SkillLoop account and all associated data have been permanently deleted."
      );
      setActiveView("landing");
    }
  };

  const handleSendRequest = async (payload: {
    receiverId: number;
    offeredSkill: string;
    wantedSkill: string;
    proposedSlot: string;
    message: string;
  }): Promise<boolean> => {
    const res = await apiFetch("/api/requests", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      pushFlash("warning", data.error || "Could not send request.");
      return false;
    }
    await fetchWorkspace();
    await fetchPublicStats();
    pushFlash("success", "Skill swap request sent and added to Chats!");
    return true;
  };

  const handleRespondRequest = async (
    reqId: number,
    action: "accept" | "reject",
    slot?: string
  ) => {
    const res = await apiFetch(`/api/requests/${reqId}`, {
      method: "PATCH",
      body: JSON.stringify({ action, slot }),
    });
    if (res.ok) {
      await fetchWorkspace();
      await fetchPublicStats();
      pushFlash(
        action === "accept" ? "success" : "info",
        action === "accept"
          ? "Swap accepted! Peer contact email is unlocked and confirmed in Chats."
          : "Swap request declined."
      );
    }
  };

  const handleCompleteSession = async (reqId: number) => {
    const res = await apiFetch(`/api/requests/${reqId}`, {
      method: "PATCH",
      body: JSON.stringify({ action: "complete" }),
    });
    if (res.ok) {
      await fetchWorkspace();
      await fetchPublicStats();
      pushFlash(
        "success",
        "Session marked as completed! You can leave a 1–5 star rating in Sessions."
      );
    }
  };

  const handleRateSession = async (
    reqId: number,
    rating: number,
    feedback: string
  ) => {
    const res = await apiFetch(`/api/requests/${reqId}`, {
      method: "PATCH",
      body: JSON.stringify({ action: "rate", rating, feedback }),
    });
    if (res.ok) {
      await fetchWorkspace();
      pushFlash("success", "Session rating saved.");
    }
  };

  const handleCompleteQuiz = (slug: string, score: number): string[] => {
    const quiz = QUIZ_BANK.find((q) => q.slug === slug);
    if (!quiz || !currentUser) return [];
    const passed = score >= 4;
    const aliases = new Set(quiz.normalizedAliases);
    const expected = workspace.skills
      .filter(
        (sk) =>
          sk.userId === currentUser.id &&
          sk.skillType === "offer" &&
          aliases.has(sk.normalizedName)
      )
      .map((sk) => sk.skillName);

    void apiFetch("/api/quizzes/complete", {
      method: "POST",
      body: JSON.stringify({ slug, score }),
    }).then(async (res) => {
      if (res.ok) {
        await fetchWorkspace();
        pushFlash(
          passed ? "success" : "warning",
          passed
            ? `Passed with ${score}/5! Matching offered skills are now Verified.`
            : `Scored ${score}/5. Score at least 4/5 to earn the Verified badge.`
        );
      }
    });

    return passed ? expected : [];
  };

  const handleSendMessage = async (payload: {
    receiverId: number;
    kind: ChatMessageKind;
    text: string;
    resourceTitle?: string;
    resourceUrl?: string;
  }): Promise<boolean> => {
    const res = await apiFetch("/api/messages", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as {
      message?: ChatMessage;
      error?: string;
    };
    if (!res.ok) {
      pushFlash("warning", data.error || "Could not send message.");
      return false;
    }
    if (data.message) {
      const sent = data.message;
      setWorkspace((prev) =>
        prev.messages.some((m) => m.id === sent.id)
          ? prev
          : { ...prev, messages: [...prev.messages, sent] }
      );
      void fetchPublicStats();
    }
    return true;
  };

  const handleMarkThreadRead = useCallback(
    (peerId: number) => {
      void apiFetch(`/api/messages/${peerId}/read`, { method: "POST" });
      const now = new Date().toISOString();
      setWorkspace((prev) => ({
        ...prev,
        messages: prev.messages.map((m) =>
          m.senderId === peerId &&
          m.receiverId === prev.currentUserId &&
          !m.readAt
            ? { ...m, readAt: now }
            : m
        ),
      }));
    },
    [apiFetch]
  );

  const handleTypingChange = (peerId: number, isTyping: boolean) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({ type: "dm:typing", receiverId: peerId, isTyping })
      );
    }
  };

  const handleSubmitReport = async (reportedUserId: number, reason: string) => {
    const res = await apiFetch("/api/reports", {
      method: "POST",
      body: JSON.stringify({ reportedUserId, reason }),
    });
    if (res.ok) {
      await fetchWorkspace();
      pushFlash("info", "Report submitted for administrator review.");
    }
  };

  const handleUpdateReport = async (
    reportId: number,
    status: ReportStatus,
    adminNotes: string
  ) => {
    const res = await apiFetch(`/api/admin/reports/${reportId}`, {
      method: "PATCH",
      body: JSON.stringify({ status, adminNotes }),
    });
    if (res.ok) {
      await fetchWorkspace();
      pushFlash("success", `Report #${reportId} updated.`);
    }
  };

  const handleAdminDeleteUser = async (userId: number) => {
    const res = await apiFetch(`/api/admin/users/${userId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await fetchWorkspace();
      await fetchPublicStats();
      pushFlash("info", "Removed student account and associated data.");
    }
  };

  const handleViewStudent = (userId: number) => {
    setPreviousView(activeView);
    setSelectedStudentId(userId);
    setActiveView("student-detail");
  };

  const handleOpenChat = (peerId: number) => {
    setActiveChatPeerId(peerId);
    navigate("chats");
  };

  const currentProgress = currentUser
    ? computeProgressMetrics(
        currentUser,
        workspace.users,
        workspace.skills,
        workspace.requests
      )
    : null;

  const selectedStudent = selectedStudentId
    ? workspace.users.find((u) => u.id === selectedStudentId) ?? null
    : null;

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-slate-900">
      <Navbar
        currentUser={currentUser}
        activeView={activeView}
        unreadChatCount={unreadChatCount}
        onNavigate={navigate}
        onLogout={handleLogout}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        {flashes.length > 0 && (
          <div className="mb-6 space-y-2" role="status" aria-live="polite">
            {flashes.map((f) => {
              const colors = {
                success: "border-emerald-200 bg-emerald-50 text-emerald-800",
                info: "border-indigo-200 bg-indigo-50 text-[#3730A3]",
                warning: "border-amber-200 bg-amber-50 text-amber-800",
                danger: "border-red-200 bg-red-50 text-red-700",
              }[f.category];
              return (
                <div
                  key={f.id}
                  className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm font-medium ${colors}`}
                >
                  <span>{f.text}</span>
                  <button
                    type="button"
                    onClick={() => dismissFlash(f.id)}
                    aria-label="Dismiss message"
                    className="px-1 text-lg leading-none"
                  >
                    &times;
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {activeView === "landing" && (
          <LandingView
            currentUser={currentUser}
            stats={publicStats}
            onNavigate={navigate}
            onRegisterWithBranch={(branch) => {
              setSignupBranch(branch);
              setActiveView("register");
            }}
          />
        )}

        {activeView === "login" && (
          <LoginView
            hasAdmin={publicStats.hasAdmin}
            envAdminConfigured={publicStats.envAdminConfigured}
            onLogin={handleLogin}
            onSetupAdmin={handleSetupAdmin}
            onNavigate={navigate}
            onSelectBranchForSignup={(branch) => {
              setSignupBranch(branch);
              setActiveView("register");
            }}
          />
        )}

        {activeView === "register" && (
          <RegisterView
            initialBranch={signupBranch}
            onRegister={handleRegister}
            onNavigate={navigate}
          />
        )}

        {currentUser && activeView === "dashboard" && currentProgress && (
          <DashboardView
            currentUser={currentUser}
            allUsers={workspace.users}
            allSkills={workspace.skills}
            requests={workspace.requests}
            messages={workspace.messages}
            onlineUserIds={workspace.onlineUserIds}
            contributionScore={currentProgress.contributionScore}
            earnedBadges={currentProgress.earnedCount}
            onNavigate={navigate}
            onOpenChat={handleOpenChat}
            onAddSkill={handleAddSkill}
          />
        )}

        {currentUser && activeView === "chats" && (
          <ChatsView
            currentUser={currentUser}
            allUsers={workspace.users}
            allSkills={workspace.skills}
            requests={workspace.requests}
            messages={workspace.messages}
            onlineUserIds={workspace.onlineUserIds}
            typingFromUsers={typingFromUsers}
            initialPeerId={activeChatPeerId}
            onSelectPeer={setActiveChatPeerId}
            onSendMessage={handleSendMessage}
            onSendSwapRequest={handleSendRequest}
            onRespondRequest={handleRespondRequest}
            onCompleteSession={handleCompleteSession}
            onMarkThreadRead={handleMarkThreadRead}
            onTypingChange={handleTypingChange}
            onViewStudent={handleViewStudent}
          />
        )}

        {currentUser && activeView === "courses" && (
          <CoursesView
            currentUser={currentUser}
            allUsers={workspace.users}
            allSkills={workspace.skills}
            onlineUserIds={workspace.onlineUserIds}
            onAddSkill={handleAddSkill}
            onOpenChat={handleOpenChat}
            onViewStudent={handleViewStudent}
          />
        )}

        {currentUser && activeView === "profile" && (
          <ProfileView
            currentUser={currentUser}
            skills={workspace.skills}
            onSaveProfile={handleSaveProfile}
            onAddSkill={handleAddSkill}
            onDeleteSkill={handleDeleteSkill}
            onDeleteAccount={handleDeleteAccount}
          />
        )}

        {currentUser &&
          activeView === "student-detail" &&
          selectedStudent && (
            <StudentDetailView
              viewer={currentUser}
              student={selectedStudent}
              skills={workspace.skills}
              requests={workspace.requests}
              onBack={() => setActiveView(previousView)}
              onOpenChat={handleOpenChat}
            />
          )}

        {currentUser && activeView === "matches" && (
          <MatchesView
            currentUser={currentUser}
            allUsers={workspace.users}
            allSkills={workspace.skills}
            onNavigate={navigate}
            onViewStudent={handleViewStudent}
            onOpenChat={handleOpenChat}
            onSendRequest={async (payload) => {
              await handleSendRequest(payload);
              setActiveChatPeerId(payload.receiverId);
              setActiveView("chats");
            }}
          />
        )}

        {currentUser &&
          (activeView === "requests" || activeView === "sessions") && (
            <RequestsSessionsView
              mode={activeView}
              currentUser={currentUser}
              allUsers={workspace.users}
              requests={workspace.requests}
              onNavigate={navigate}
              onRespondRequest={handleRespondRequest}
              onCompleteSession={handleCompleteSession}
              onRateSession={handleRateSession}
              onSubmitReport={handleSubmitReport}
            />
          )}

        {currentUser &&
          (activeView === "quizzes" || activeView === "progress") && (
            <QuizzesProgressView
              mode={activeView}
              currentUser={currentUser}
              allUsers={workspace.users}
              allSkills={workspace.skills}
              requests={workspace.requests}
              onNavigate={navigate}
              onCompleteQuiz={handleCompleteQuiz}
            />
          )}

        {currentUser && activeView === "network" && (
          <NetworkView
            currentUser={currentUser}
            allUsers={workspace.users}
            allSkills={workspace.skills}
            onViewStudent={handleViewStudent}
            onOpenChat={handleOpenChat}
          />
        )}

        {currentUser && activeView === "admin" && (
          <AdminView
            currentUser={currentUser}
            allUsers={workspace.users}
            allSkills={workspace.skills}
            requests={workspace.requests}
            reports={workspace.reports}
            onNavigate={navigate}
            onUpdateReport={handleUpdateReport}
            onDeleteSkill={handleDeleteSkill}
            onDeleteUser={handleAdminDeleteUser}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-5 text-xs text-slate-500">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6">
          <span>
            SkillLoop — Learn Something New. Teach Something You Know. Grow
            Together.
          </span>
          <span>Real peer-to-peer B.Tech skill exchange &amp; live chats</span>
        </div>
      </footer>
    </div>
  );
}
