import { useState } from "react";
import { BTECH_BRANCHES } from "../data/btechCourses";
import { Department, NavView, PublicStats, UserProfile } from "../types/skillloop";

interface LandingViewProps {
  currentUser: UserProfile | null;
  stats: PublicStats;
  onNavigate: (view: NavView) => void;
  onRegisterWithBranch: (branch: Department) => void;
}

export function LandingView({
  currentUser,
  stats,
  onNavigate,
  onRegisterWithBranch,
}: LandingViewProps) {
  const [selectedBranch, setSelectedBranch] = useState<Department>("CSE");
  const activeCatalog =
    BTECH_BRANCHES.find((b) => b.code === selectedBranch) ?? BTECH_BRANCHES[0];

  return (
    <div className="space-y-14">
      <section className="grid items-stretch gap-10 pt-4 lg:grid-cols-12">
        <div className="flex flex-col justify-center lg:col-span-7">
          <h1 className="font-display text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Learn Something New. Teach Something You Know. Grow Together.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            SkillLoop connects real B.Tech students across every engineering branch
            to exchange practical skills, solve doubts together in real-time DMs,
            and upgrade coursework through reciprocal peer learning.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            {currentUser ? (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate("chats")}
                  className="rounded-lg bg-[#0D9488] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0F766E]"
                >
                  Open Chats &amp; DMs
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("matches")}
                  className="rounded-lg bg-[#3730A3] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#312E81]"
                >
                  Explore AI Matches
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("courses")}
                  className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
                >
                  Browse B.Tech Courses
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate("register")}
                  className="rounded-lg bg-[#3730A3] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#312E81]"
                >
                  Create Real Account
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("login")}
                  className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
                >
                  Sign In &amp; Browse Branches
                </button>
              </>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
            <span>Real-Time WhatsApp-Style DMs</span>
            <span aria-hidden="true">·</span>
            <span>14 B.Tech Branches &amp; Course Tracks</span>
            <span aria-hidden="true">·</span>
            <span>Email Masked Until Accepted</span>
          </div>
        </div>

        <aside className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-7 shadow-sm lg:col-span-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <span>Live Student Community</span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#0D9488]">Real Peers Only</span>
            </div>
            <h2 className="mt-2 font-display text-xl font-semibold text-slate-900">
              No Fake Profiles. Direct Peer DMs.
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Every student you discover here registered with their real profile.
              Slide straight into a peer&apos;s DM to propose a skill swap, share
              notes or code links, and clear doubts in real time.
            </p>
          </div>

          <div className="mt-6 divide-y divide-slate-200 border-t border-slate-200 pt-2">
            <div className="flex items-center justify-between py-3">
              <div>
                <div className="text-sm font-semibold text-slate-900">
                  CSD/AIML &harr; Robotics &amp; Automation
                </div>
                <div className="text-xs text-slate-500">
                  Swap PyTorch &amp; OpenCV for ROS2 &amp; SLAM
                </div>
              </div>
              <span className="text-xs font-semibold text-[#0D9488]">
                DM &amp; Swap
              </span>
            </div>
            <div className="flex items-center justify-between py-3">
              <div>
                <div className="text-sm font-semibold text-slate-900">
                  CSE &harr; ENTC / ECE / EEE
                </div>
                <div className="text-xs text-slate-500">
                  Swap Full-Stack React for Embedded C or PCB Design
                </div>
              </div>
              <span className="text-xs font-semibold text-[#3730A3]">
                Live Match
              </span>
            </div>
          </div>
        </aside>
      </section>

      <section className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="font-display text-3xl font-bold text-[#3730A3] tabular-nums">
            {stats.totalStudents}
          </div>
          <div className="mt-1 text-sm text-slate-600">
            Real registered students online
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="font-display text-3xl font-bold text-[#3730A3] tabular-nums">
            {BTECH_BRANCHES.length}
          </div>
          <div className="mt-1 text-sm text-slate-600">
            B.Tech engineering branches supported
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="font-display text-3xl font-bold text-[#0D9488] tabular-nums">
            {stats.totalExchanges}
          </div>
          <div className="mt-1 text-sm text-slate-600">
            Accepted &amp; completed skill swaps
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="font-display text-3xl font-bold text-[#0D9488] tabular-nums">
            {stats.totalMessages}
          </div>
          <div className="mt-1 text-sm text-slate-600">
            Real-time doubts &amp; DM messages shared
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              All B.Tech Branches &amp; Skill-Upgrade Courses
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Select a branch to preview core courses you can learn or teach with peers.
            </p>
          </div>
          {!currentUser && (
            <button
              type="button"
              onClick={() => onRegisterWithBranch(activeCatalog.code)}
              className="rounded-lg bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F766E]"
            >
              Join {activeCatalog.code} &amp; Pick Courses &rarr;
            </button>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {BTECH_BRANCHES.map((branch) => {
            const active = branch.code === selectedBranch;
            return (
              <button
                key={branch.code}
                type="button"
                onClick={() => setSelectedBranch(branch.code)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "border-[#3730A3] bg-[#3730A3] text-white"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {branch.code}
              </button>
            );
          })}
        </div>

        <div className="mt-6">
          <div className="mb-4">
            <h3 className="font-display text-lg font-semibold text-slate-900">
              {activeCatalog.code} — {activeCatalog.fullName}
            </h3>
            <p className="text-sm text-slate-600">{activeCatalog.focus}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {activeCatalog.courses.map((course) => (
              <div
                key={course.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                  <span className="text-[#3730A3]">{course.category}</span>
                  <span className="text-slate-500">{course.level}</span>
                </div>
                <div className="mt-1 font-display text-sm font-semibold text-slate-900">
                  {course.title}
                </div>
                <p className="mt-1 text-xs text-slate-600">{course.summary}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
