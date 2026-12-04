import { useMemo, useState } from "react";
import { BTECH_BRANCHES, getBranchCatalog } from "../data/btechCourses";
import { normalizeSkill } from "../ml/engine";
import {
  Department,
  Proficiency,
  SkillRole,
  UserProfile,
  UserSkill,
} from "../types/skillloop";

interface CoursesViewProps {
  currentUser: UserProfile;
  allUsers: UserProfile[];
  allSkills: UserSkill[];
  onlineUserIds: number[];
  onAddSkill: (
    skillName: string,
    skillType: SkillRole,
    proficiency: Proficiency
  ) => void;
  onOpenChat: (peerId: number) => void;
  onViewStudent: (userId: number) => void;
}

export function CoursesView({
  currentUser,
  allUsers,
  allSkills,
  onlineUserIds,
  onAddSkill,
  onOpenChat,
  onViewStudent,
}: CoursesViewProps) {
  const [selectedBranch, setSelectedBranch] = useState<Department>(
    currentUser.department
  );
  const [searchQuery, setSearchQuery] = useState("");

  const catalog = getBranchCatalog(selectedBranch);
  const onlineSet = new Set(onlineUserIds);

  const myOfferedSet = useMemo(
    () =>
      new Set(
        allSkills
          .filter((s) => s.userId === currentUser.id && s.skillType === "offer")
          .map((s) => s.normalizedName)
      ),
    [allSkills, currentUser.id]
  );

  const myWantedSet = useMemo(
    () =>
      new Set(
        allSkills
          .filter((s) => s.userId === currentUser.id && s.skillType === "want")
          .map((s) => s.normalizedName)
      ),
    [allSkills, currentUser.id]
  );

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return catalog.courses;
    return catalog.courses.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.summary.toLowerCase().includes(q)
    );
  }, [catalog.courses, searchQuery]);

  const branchPeers = useMemo(() => {
    const courseNorms = new Set(
      catalog.courses.map((c) => normalizeSkill(c.title))
    );
    return allUsers.filter((u) => {
      if (u.isAdmin || u.id === currentUser.id) return false;
      if (u.department === selectedBranch) return true;
      return allSkills.some(
        (s) => s.userId === u.id && courseNorms.has(s.normalizedName)
      );
    });
  }, [allUsers, allSkills, catalog.courses, currentUser.id, selectedBranch]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            B.Tech Branches &amp; Skill-Upgrade Courses
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Browse curated course tracks across all {BTECH_BRANCHES.length}{" "}
            B.Tech branches, tag skills to teach or learn, and DM peers directly.
          </p>
        </div>

        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={`Search ${selectedBranch} courses...`}
          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-[#3730A3] focus:outline-none sm:w-64"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {BTECH_BRANCHES.map((b) => {
          const active = b.code === selectedBranch;
          return (
            <button
              key={b.code}
              type="button"
              onClick={() => setSelectedBranch(b.code)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? "border-[#3730A3] bg-[#3730A3] text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {b.code}
            </button>
          );
        })}
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="border-b border-slate-200 pb-4">
          <h2 className="font-display text-xl font-bold text-slate-900">
            {catalog.code} — {catalog.fullName}
          </h2>
          <p className="mt-1 text-sm text-slate-600">{catalog.focus}</p>
        </div>

        {filteredCourses.length > 0 ? (
          <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredCourses.map((course) => {
              const norm = normalizeSkill(course.title);
              const isTeaching = myOfferedSet.has(norm);
              const isLearning = myWantedSet.has(norm);
              const mentorsCount = allSkills.filter(
                (s) =>
                  s.userId !== currentUser.id &&
                  s.skillType === "offer" &&
                  s.normalizedName === norm
              ).length;

              return (
                <article
                  key={course.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                      <span className="text-[#3730A3]">{course.category}</span>
                      <span className="text-slate-500">{course.level}</span>
                    </div>
                    <h3 className="mt-1.5 font-display text-base font-semibold text-slate-900">
                      {course.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {course.summary}
                    </p>
                  </div>

                  <div className="mt-4 space-y-2.5 border-t border-slate-200 pt-3">
                    <div className="text-[11px] font-medium text-slate-500 tabular-nums">
                      {mentorsCount} real{" "}
                      {mentorsCount === 1 ? "peer" : "peers"} offering this
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={isTeaching}
                        onClick={() =>
                          onAddSkill(course.title, "offer", course.level)
                        }
                        className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:border-[#3730A3] disabled:text-[#3730A3]"
                      >
                        {isTeaching ? "Teaching ✓" : "+ I Can Teach"}
                      </button>
                      <button
                        type="button"
                        disabled={isLearning}
                        onClick={() =>
                          onAddSkill(course.title, "want", course.level)
                        }
                        className="flex-1 rounded-lg bg-[#0D9488] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F766E] disabled:opacity-60"
                      >
                        {isLearning ? "Learning ✓" : "+ Learn Next"}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <p className="mt-5 text-sm text-slate-500">
            No courses matched &ldquo;{searchQuery}&rdquo; in {catalog.code}.
          </p>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="border-b border-slate-200 pb-3 font-display text-lg font-semibold text-slate-900">
          Real Peers in {catalog.code} &amp; Related Tracks ({branchPeers.length})
        </h2>

        {branchPeers.length > 0 ? (
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {branchPeers.map((peer) => {
              const peerOffers = allSkills.filter(
                (s) => s.userId === peer.id && s.skillType === "offer"
              );
              const isOnline = onlineSet.has(peer.id);
              return (
                <article
                  key={peer.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onViewStudent(peer.id)}
                        className="font-display text-sm font-bold text-slate-900 hover:text-[#3730A3]"
                      >
                        {peer.fullName}
                      </button>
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
                      {peerOffers.map((o) => o.skillName).join(", ") || "None yet"}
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
          <p className="mt-4 text-sm text-slate-500">
            No other registered students in {catalog.code} yet. Invite your
            classmates to sign up and connect!
          </p>
        )}
      </section>
    </div>
  );
}
