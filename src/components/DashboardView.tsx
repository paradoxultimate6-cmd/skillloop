import { MessageCircle } from "lucide-react";
import { getBranchCatalog } from "../data/btechCourses";
import { normalizeSkill } from "../ml/engine";
import {
  ChatMessage,
  ExchangeRequest,
  NavView,
  Proficiency,
  SkillRole,
  UserProfile,
  UserSkill,
} from "../types/skillloop";

interface DashboardViewProps {
  currentUser: UserProfile;
  allUsers: UserProfile[];
  allSkills: UserSkill[];
  requests: ExchangeRequest[];
  messages: ChatMessage[];
  onlineUserIds: number[];
  contributionScore: number;
  earnedBadges: number;
  onNavigate: (view: NavView) => void;
  onOpenChat: (peerId: number) => void;
  onAddSkill: (
    skillName: string,
    skillType: SkillRole,
    proficiency: Proficiency
  ) => void;
}

export function DashboardView({
  currentUser,
  allUsers,
  allSkills,
  requests,
  messages,
  onlineUserIds,
  contributionScore,
  earnedBadges,
  onNavigate,
  onOpenChat,
  onAddSkill,
}: DashboardViewProps) {
  const mySkills = allSkills.filter((s) => s.userId === currentUser.id);
  const offered = mySkills.filter((s) => s.skillType === "offer");
  const wanted = mySkills.filter((s) => s.skillType === "want");

  const offeredSet = new Set(offered.map((s) => s.normalizedName));
  const wantedSet = new Set(wanted.map((s) => s.normalizedName));

  const incomingPending = requests.filter(
    (r) => r.receiverId === currentUser.id && r.status === "pending"
  ).length;
  const unreadMessages = messages.filter(
    (m) => m.receiverId === currentUser.id && !m.readAt
  ).length;
  const activeSessions = requests.filter(
    (r) =>
      r.status === "accepted" &&
      (r.senderId === currentUser.id || r.receiverId === currentUser.id)
  ).length;
  const completedSessions = requests.filter(
    (r) =>
      r.status === "completed" &&
      (r.senderId === currentUser.id || r.receiverId === currentUser.id)
  ).length;

  const readinessSteps = [
    { label: "Add at least one skill or course you can teach", done: offered.length > 0 },
    { label: "Add at least one skill or course you want to learn", done: wanted.length > 0 },
    {
      label: "Set your weekly availability slots",
      done: currentUser.availability.length > 0,
    },
    { label: "Write a short bio", done: currentUser.bio.trim().length > 0 },
  ];
  const readinessPct = Math.round(
    (readinessSteps.filter((s) => s.done).length / readinessSteps.length) * 100
  );

  const branchCatalog = getBranchCatalog(currentUser.department);
  const realPeers = allUsers.filter((u) => !u.isAdmin && u.id !== currentUser.id);
  const onlineSet = new Set(onlineUserIds);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            Welcome back, {currentUser.fullName}
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-600">
            <span>{currentUser.department}</span>
            <span aria-hidden="true">·</span>
            <span>Semester {currentUser.semester}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {currentUser.availability.length} availability slots
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate("chats")}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D9488] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0F766E]"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span>Open Chats</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate("matches")}
            className="rounded-lg bg-[#3730A3] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#312E81]"
          >
            Find AI Matches
          </button>
          <button
            type="button"
            onClick={() => onNavigate("courses")}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
          >
            B.Tech Courses
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="font-display text-2xl font-bold text-[#3730A3] tabular-nums">
            {contributionScore}
          </div>
          <div className="mt-1 text-sm text-slate-600">
            Skill Contribution Score
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="font-display text-2xl font-bold text-[#0D9488] tabular-nums">
            {unreadMessages}
          </div>
          <div className="mt-1 text-sm text-slate-600">
            Unread Direct Messages
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">
            {incomingPending}
          </div>
          <div className="mt-1 text-sm text-slate-600">
            Pending Swap Requests
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">
            {activeSessions + completedSessions} ({earnedBadges} badges)
          </div>
          <div className="mt-1 text-sm text-slate-600">
            Active &amp; Completed Swaps
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Profile Readiness
              </h2>
              <p className="text-sm text-slate-600">
                Complete all steps so real peers can find and DM you.
              </p>
            </div>
            <span className="font-display text-xl font-bold text-[#0D9488] tabular-nums">
              {readinessPct}%
            </span>
          </div>

          <div className="my-4 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-[#0D9488] transition-all"
              style={{ width: `${readinessPct}%` }}
            />
          </div>

          <ul className="divide-y divide-slate-200">
            {readinessSteps.map((step) => (
              <li
                key={step.label}
                className="flex items-center justify-between py-2.5 text-sm"
              >
                <span className="text-slate-700">{step.label}</span>
                {step.done ? (
                  <span className="font-semibold text-[#0D9488]">Completed</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavigate("profile")}
                    className="font-semibold text-[#3730A3] hover:underline"
                  >
                    Complete now
                  </button>
                )}
              </li>
            ))}
          </ul>

          <div className="mt-4 flex flex-wrap gap-2.5 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={() => onNavigate("quizzes")}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              Verify a Skill (Quiz)
            </button>
            <button
              type="button"
              onClick={() => onNavigate("network")}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              Explore 3-Way Loops
            </button>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Your Active Skill Summary
              </h2>
              <p className="text-sm text-slate-600">
                Skills indexed for real-peer matching and swaps.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("profile")}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              Manage
            </button>
          </div>

          <div className="mt-4 space-y-5">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Teaching ({offered.length})
              </h3>
              {offered.length > 0 ? (
                <ul className="mt-2 divide-y divide-slate-200">
                  {offered.map((sk) => (
                    <li
                      key={sk.id}
                      className="flex items-center justify-between py-2 text-sm"
                    >
                      <div>
                        <span className="font-semibold text-slate-900">
                          {sk.skillName}
                        </span>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span className="text-slate-600">{sk.proficiency}</span>
                      </div>
                      <span
                        className={`text-xs font-semibold ${
                          sk.isVerified ? "text-[#0D9488]" : "text-slate-500"
                        }`}
                      >
                        {sk.isVerified ? "Verified" : "Self-Reported"}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-slate-500">
                  No offered skills listed yet. Pick from your branch courses below.
                </p>
              )}
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Learning ({wanted.length})
              </h3>
              {wanted.length > 0 ? (
                <ul className="mt-2 divide-y divide-slate-200">
                  {wanted.map((sk) => (
                    <li
                      key={sk.id}
                      className="flex items-center justify-between py-2 text-sm"
                    >
                      <span className="font-semibold text-slate-900">
                        {sk.skillName}
                      </span>
                      <span className="text-xs font-medium text-slate-500">
                        Learning Goal
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-slate-500">
                  No learning goals added yet.
                </p>
              )}
            </div>
          </div>
        </section>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              {branchCatalog.code} Courses — Upgrade Your Skills
            </h2>
            <p className="text-sm text-slate-600">
              Add courses from {branchCatalog.fullName} to teach peers or learn next.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("courses")}
            className="text-sm font-semibold text-[#3730A3] hover:underline"
          >
            All 14 B.Tech Branches &rarr;
          </button>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {branchCatalog.courses.slice(0, 6).map((course) => {
            const norm = normalizeSkill(course.title);
            const hasTeach = offeredSet.has(norm);
            const hasLearn = wantedSet.has(norm);
            return (
              <div
                key={course.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4"
              >
                <div>
                  <div className="flex items-center justify-between text-[11px] font-semibold">
                    <span className="text-[#3730A3]">{course.category}</span>
                    <span className="text-slate-500">{course.level}</span>
                  </div>
                  <h3 className="mt-1 font-display text-sm font-semibold text-slate-900">
                    {course.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600">{course.summary}</p>
                </div>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    disabled={hasTeach}
                    onClick={() =>
                      onAddSkill(course.title, "offer", course.level)
                    }
                    className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:border-[#3730A3] disabled:text-[#3730A3]"
                  >
                    {hasTeach ? "Teaching ✓" : "+ Teach"}
                  </button>
                  <button
                    type="button"
                    disabled={hasLearn}
                    onClick={() =>
                      onAddSkill(course.title, "want", course.level)
                    }
                    className="rounded-md bg-[#0D9488] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#0F766E] disabled:opacity-60"
                  >
                    {hasLearn ? "Learning ✓" : "+ Learn"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Real Peers Ready to Connect ({realPeers.length})
            </h2>
            <p className="text-sm text-slate-600">
              Live registered students on SkillLoop — slide into their DM to ask
              doubts or start a skill swap.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("chats")}
            className="text-sm font-semibold text-[#0D9488] hover:underline"
          >
            Go to Chats &rarr;
          </button>
        </div>

        {realPeers.length > 0 ? (
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {realPeers.slice(0, 6).map((peer) => {
              const peerOffers = allSkills.filter(
                (s) => s.userId === peer.id && s.skillType === "offer"
              );
              const isOnline = onlineSet.has(peer.id);
              return (
                <article
                  key={peer.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-base font-semibold text-slate-900">
                        {peer.fullName}
                      </h3>
                      <span
                        className={`text-[11px] font-semibold ${
                          isOnline ? "text-[#0D9488]" : "text-slate-400"
                        }`}
                      >
                        {isOnline ? "Online" : "Offline"}
                      </span>
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      {peer.department} · Sem {peer.semester}
                    </div>
                    <div className="mt-2 text-xs text-slate-600">
                      <strong>Teaches:</strong>{" "}
                      {peerOffers.map((s) => s.skillName).join(", ") ||
                        "Updating profile"}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenChat(peer.id)}
                    className="mt-3 w-full rounded-lg bg-[#0D9488] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F766E]"
                  >
                    Slide into DM
                  </button>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-4 rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-600">
            No other real students have registered yet. Share this app URL with
            your classmates so they can register and chat with you in real time!
          </div>
        )}
      </section>
    </div>
  );
}
