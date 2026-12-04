import { useMemo, useState } from "react";
import {
  AVAILABILITY_SLOTS,
  DEPARTMENTS,
  findMatches,
} from "../ml/engine";
import { NavView, UserProfile, UserSkill } from "../types/skillloop";

interface MatchesViewProps {
  currentUser: UserProfile;
  allUsers: UserProfile[];
  allSkills: UserSkill[];
  onNavigate: (view: NavView) => void;
  onViewStudent: (userId: number) => void;
  onOpenChat: (userId: number) => void;
  onSendRequest: (payload: {
    receiverId: number;
    offeredSkill: string;
    wantedSkill: string;
    proposedSlot: string;
    message: string;
  }) => void;
}

export function MatchesView({
  currentUser,
  allUsers,
  allSkills,
  onNavigate,
  onViewStudent,
  onOpenChat,
  onSendRequest,
}: MatchesViewProps) {
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [topK, setTopK] = useState(10);
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  const mySkills = useMemo(
    () => allSkills.filter((s) => s.userId === currentUser.id),
    [allSkills, currentUser.id]
  );
  const myOffers = mySkills.filter((s) => s.skillType === "offer");
  const myWants = mySkills.filter((s) => s.skillType === "want");

  const results = useMemo(() => {
    if (myOffers.length === 0 || myWants.length === 0) return [];
    return findMatches(currentUser, allUsers, allSkills, {
      topK,
      verifiedOnly,
      departmentFilter,
    });
  }, [
    currentUser,
    allUsers,
    allSkills,
    topK,
    verifiedOnly,
    departmentFilter,
    myOffers.length,
    myWants.length,
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            AI Reciprocal Matches
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Live matching across real registered students ranked by bidirectional
            TF-IDF similarity, proficiency fit, and shared slots.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate("chats")}
          className="rounded-lg bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F766E]"
        >
          Open WhatsApp-Style Chats
        </button>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-end gap-5">
          <div className="min-w-[180px] flex-1">
            <label className="block text-xs font-semibold text-slate-700">
              B.Tech Branch
            </label>
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">All Branches</option>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-[130px]">
            <label className="block text-xs font-semibold text-slate-700">
              Top Results
            </label>
            <select
              value={topK}
              onChange={(e) => setTopK(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {[5, 10, 15, 20].map((k) => (
                <option key={k} value={k}>
                  Top {k}
                </option>
              ))}
            </select>
          </div>

          <label className="flex cursor-pointer items-center gap-2 pb-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={verifiedOnly}
              onChange={(e) => setVerifiedOnly(e.target.checked)}
              className="h-4 w-4 accent-[#0D9488]"
            />
            <span>
              <strong>Verified skills only</strong> (exclude self-reported
              mentors)
            </span>
          </label>
        </div>
      </section>

      {myOffers.length === 0 || myWants.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Complete Your Skills to Unlock AI Matches
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Add at least one offered skill and one wanted skill on your profile or
            pick from B.Tech Branch Courses.
          </p>
          <div className="mt-4 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate("courses")}
              className="rounded-lg bg-[#0D9488] px-4 py-2 text-sm font-semibold text-white"
            >
              Browse Branch Courses
            </button>
            <button
              type="button"
              onClick={() => onNavigate("profile")}
              className="rounded-lg bg-[#3730A3] px-4 py-2 text-sm font-semibold text-white"
            >
              Go to My Profile
            </button>
          </div>
        </div>
      ) : results.length > 0 ? (
        <div className="space-y-5">
          {results.map((item) => {
            const peer = item.candidate;
            const circumference = 207.35;
            const dash = ((item.compatibilityPct / 100) * circumference).toFixed(
              2
            );
            const suggestedOffer =
              myOffers[0]?.skillName || item.matchedITeach[0] || "Skill";
            const suggestedWant =
              item.matchedILearn[0] ||
              item.candidateOffers[0]?.skillName ||
              "Skill Swap";
            const suggestedSlot =
              item.sharedSlots[0] || AVAILABILITY_SLOTS[3];

            return (
              <article
                key={peer.id}
                className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-5">
                  <div className="min-w-[240px] flex-1">
                    <h2 className="font-display text-xl font-semibold text-slate-900">
                      <button
                        type="button"
                        onClick={() => onViewStudent(peer.id)}
                        className="text-left hover:text-[#3730A3]"
                      >
                        {peer.fullName}
                      </button>
                    </h2>
                    <div className="mt-0.5 text-xs text-slate-500">
                      {peer.department} · Semester {peer.semester} ·{" "}
                      {peer.availability.length} slots
                    </div>
                    <p className="mt-3 text-sm text-slate-700">
                      <strong>Why Matched:</strong> {item.explanation}
                    </p>
                    <div className="mt-2 text-xs text-slate-600">
                      <strong>Teaches:</strong>{" "}
                      {item.candidateOffers
                        .map(
                          (o) =>
                            `${o.skillName} (${o.isVerified ? "Verified" : "Self-Reported"})`
                        )
                        .join(" · ")}
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div
                      className="relative h-20 w-20 shrink-0"
                      aria-label={`Compatibility ${item.compatibilityPct}%`}
                    >
                      <svg
                        width="80"
                        height="80"
                        viewBox="0 0 80 80"
                        className="block"
                      >
                        <circle
                          cx="40"
                          cy="40"
                          r="33"
                          fill="none"
                          stroke="#E2E8F0"
                          strokeWidth="7"
                        />
                        <circle
                          cx="40"
                          cy="40"
                          r="33"
                          fill="none"
                          stroke="#0D9488"
                          strokeWidth="7"
                          strokeLinecap="round"
                          strokeDasharray={`${dash} ${circumference}`}
                          transform="rotate(-90 40 40)"
                        />
                      </svg>
                      <div className="absolute inset-0 flex items-center justify-center font-display text-sm font-bold text-slate-900 tabular-nums">
                        {Math.round(item.compatibilityPct)}%
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenChat(peer.id)}
                        className="rounded-lg bg-[#3730A3] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#312E81]"
                      >
                        Slide into DM
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onSendRequest({
                            receiverId: peer.id,
                            offeredSkill: suggestedOffer,
                            wantedSkill: suggestedWant,
                            proposedSlot: suggestedSlot,
                            message: item.explanation,
                          })
                        }
                        className="rounded-lg bg-[#0D9488] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0F766E]"
                      >
                        Propose Swap
                      </button>
                      <button
                        type="button"
                        onClick={() => onViewStudent(peer.id)}
                        className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                      >
                        View Profile
                      </button>
                    </div>
                  </div>
                </div>

                <div className="mt-5 border-t border-slate-200 pt-4">
                  <div className="mb-2.5 text-xs font-semibold text-slate-600">
                    Score Breakdown (Weighted Total:{" "}
                    <span className="tabular-nums text-slate-900">
                      {item.compatibilityPct}%
                    </span>
                    )
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {[
                      {
                        label: "Reciprocal Skill",
                        val: item.reciprocalSkillScore,
                        color: "bg-[#0D9488]",
                      },
                      {
                        label: "Proficiency Fit",
                        val: item.proficiencyFit,
                        color: "bg-[#3730A3]",
                      },
                      {
                        label: "Availability Overlap",
                        val: item.availabilityOverlap,
                        color: "bg-[#0D9488]",
                      },
                      {
                        label: "Branch Diversity",
                        val: item.departmentDiversity,
                        color: "bg-[#3730A3]",
                      },
                    ].map((metric) => {
                      const pct = Math.round(metric.val * 100);
                      return (
                        <div key={metric.label}>
                          <div className="flex justify-between text-xs text-slate-600">
                            <span>{metric.label}</span>
                            <strong className="tabular-nums text-slate-900">
                              {(metric.val * 100).toFixed(1)}%
                            </strong>
                          </div>
                          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={`h-full rounded-full ${metric.color}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            No Reciprocal Matches Yet
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {verifiedOnly
              ? "No peers currently offer a quiz-verified skill matching your wants. Try turning off Verified skills only."
              : "Add more courses you can teach/learn or message peers directly in Chats while more classmates join."}
          </p>
        </div>
      )}
    </div>
  );
}
