import { FormEvent, useState } from "react";
import { QUIZ_BANK } from "../data/btechCourses";
import {
  ExchangeRequest,
  NavView,
  UserProfile,
  UserSkill,
} from "../types/skillloop";

interface QuizzesProgressViewProps {
  mode: "quizzes" | "progress";
  currentUser: UserProfile;
  allUsers: UserProfile[];
  allSkills: UserSkill[];
  requests: ExchangeRequest[];
  onNavigate: (view: NavView) => void;
  onCompleteQuiz: (slug: string, score: number) => string[];
}

export function computeProgressMetrics(
  user: UserProfile,
  allUsers: UserProfile[],
  allSkills: UserSkill[],
  requests: ExchangeRequest[]
) {
  const userMap = new Map(allUsers.map((u) => [u.id, u]));
  const offeredSkills = allSkills.filter(
    (s) => s.userId === user.id && s.skillType === "offer"
  );
  const verifiedSkills = offeredSkills.filter((s) => s.isVerified);

  const completed = requests.filter(
    (r) =>
      r.status === "completed" &&
      (r.senderId === user.id || r.receiverId === user.id)
  );
  const ratings = completed
    .map((r) => r.rating)
    .filter((r): r is number => r !== null);
  const avgRating =
    ratings.length > 0
      ? Number(
          (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(2)
        )
      : 0;

  const crossDeptCompleted = completed.filter((r) => {
    const s = userMap.get(r.senderId);
    const rec = userMap.get(r.receiverId);
    return s && rec && s.department !== rec.department;
  }).length;

  const contributionScore = Number(
    (
      completed.length * 20 +
      avgRating * 10 +
      verifiedSkills.length * 15
    ).toFixed(1)
  );

  const badges = [
    {
      name: "First Verified Skill",
      description: "Pass any 5-question starter quiz with at least 4/5.",
      earned: verifiedSkills.length >= 1,
    },
    {
      name: "Active Peer Mentor",
      description: "Complete at least 1 skill exchange session.",
      earned: completed.length >= 1,
    },
    {
      name: "Cross-Department Bridge",
      description: "Complete an exchange with a peer from another department.",
      earned: crossDeptCompleted >= 1,
    },
    {
      name: "5-Star Educator",
      description: "Receive a 5-star rating on a completed exchange session.",
      earned: ratings.some((r) => r === 5),
    },
    {
      name: "Multi-Skill Verifier",
      description: "Verify 2 or more distinct skills on your profile.",
      earned: verifiedSkills.length >= 2,
    },
  ];

  return {
    offeredSkills,
    verifiedCount: verifiedSkills.length,
    totalOffered: offeredSkills.length,
    completedSessions: completed.length,
    ratingsCount: ratings.length,
    avgRating,
    contributionScore,
    badges,
    earnedCount: badges.filter((b) => b.earned).length,
  };
}

export function QuizzesProgressView({
  mode,
  currentUser,
  allUsers,
  allSkills,
  requests,
  onNavigate,
  onCompleteQuiz,
}: QuizzesProgressViewProps) {
  const [activeSlug, setActiveSlug] = useState<string>(QUIZ_BANK[0].slug);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [quizResult, setQuizResult] = useState<{
    score: number;
    passed: boolean;
    verifiedNames: string[];
  } | null>(null);

  const activeQuiz = QUIZ_BANK.find((q) => q.slug === activeSlug) ?? QUIZ_BANK[0];
  const progress = computeProgressMetrics(
    currentUser,
    allUsers,
    allSkills,
    requests
  );

  const handleSelectQuiz = (slug: string) => {
    setActiveSlug(slug);
    setAnswers({});
    setQuizResult(null);
  };

  const handleQuizSubmit = (e: FormEvent) => {
    e.preventDefault();
    let score = 0;
    activeQuiz.questions.forEach((q, idx) => {
      if (answers[idx] === q.answer) score++;
    });
    const passed = score >= 4;
    const verifiedNames = onCompleteQuiz(activeQuiz.slug, score);
    setQuizResult({ score, passed, verifiedNames });
  };

  if (mode === "quizzes") {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
              Skill Verification Quizzes
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Score at least <strong>4/5</strong> on a starter quiz to upgrade
              matching offered skills from Self-Reported to Verified.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("progress")}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            View Progress &amp; Badges
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-5">
          {QUIZ_BANK.map((q) => {
            const isSelected = q.slug === activeQuiz.slug;
            return (
              <button
                key={q.slug}
                type="button"
                onClick={() => handleSelectQuiz(q.slug)}
                className={`rounded-xl border p-4 text-left transition-colors ${
                  isSelected
                    ? "border-[#3730A3] bg-indigo-50/60"
                    : "border-slate-200 bg-white hover:bg-slate-50"
                }`}
              >
                <div className="font-display text-sm font-semibold text-slate-900">
                  {q.title}
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  5 MCQs · Pass &ge; 4/5
                </div>
              </button>
            );
          })}
        </div>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="border-b border-slate-200 pb-4">
            <h2 className="font-display text-xl font-semibold text-slate-900">
              {activeQuiz.title} — Starter Quiz
            </h2>
            <p className="text-sm text-slate-600">{activeQuiz.description}</p>
          </div>

          {quizResult ? (
            <div className="mt-5 space-y-4">
              <div
                className={`rounded-lg border px-4 py-3 text-sm font-medium ${
                  quizResult.passed
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-amber-200 bg-amber-50 text-amber-800"
                }`}
              >
                <strong>Score: {quizResult.score} / 5</strong> —{" "}
                {quizResult.passed
                  ? quizResult.verifiedNames.length > 0
                    ? `Passed! Verified on your profile: ${quizResult.verifiedNames.join(", ")}.`
                    : `Passed! Add ${activeQuiz.title} to your offered skills to display the Verified badge.`
                  : "Score at least 4/5 to earn the Verified badge. Your skill stays Self-Reported."}
              </div>

              <ul className="divide-y divide-slate-200">
                {activeQuiz.questions.map((q, idx) => {
                  const correct = answers[idx] === q.answer;
                  return (
                    <li
                      key={q.prompt}
                      className="flex items-center justify-between gap-4 py-3 text-sm"
                    >
                      <div>
                        <div className="font-semibold text-slate-900">
                          {idx + 1}. {q.prompt}
                        </div>
                        <div className="text-xs text-slate-600">
                          Correct answer: {q.options[q.answer]}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 text-xs font-semibold ${
                          correct ? "text-[#0D9488]" : "text-slate-500"
                        }`}
                      >
                        {correct ? "Correct" : "Incorrect"}
                      </span>
                    </li>
                  );
                })}
              </ul>

              <button
                type="button"
                onClick={() => handleSelectQuiz(activeQuiz.slug)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                Retake Quiz
              </button>
            </div>
          ) : (
            <form onSubmit={handleQuizSubmit} className="mt-5 space-y-5">
              {activeQuiz.questions.map((q, qIdx) => (
                <fieldset
                  key={q.prompt}
                  className="rounded-lg border border-slate-200 p-4"
                >
                  <legend className="px-1 text-sm font-semibold text-slate-900">
                    {qIdx + 1}. {q.prompt}
                  </legend>
                  <div className="mt-2.5 space-y-2">
                    {q.options.map((opt, optIdx) => (
                      <label
                        key={opt}
                        className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-700"
                      >
                        <input
                          type="radio"
                          name={`q_${qIdx}`}
                          required
                          checked={answers[qIdx] === optIdx}
                          onChange={() =>
                            setAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))
                          }
                          className="h-4 w-4 accent-[#0D9488]"
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}

              <button
                type="submit"
                className="rounded-lg bg-[#0D9488] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0F766E]"
              >
                Submit Quiz for Verification
              </button>
            </form>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            My Progress &amp; Badges
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track verified skills, session ratings, milestone badges, and your
            Skill Contribution Score.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate("quizzes")}
          className="rounded-lg bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F766E]"
        >
          Take a Verification Quiz
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="font-display text-2xl font-bold text-[#3730A3] tabular-nums">
            {progress.contributionScore}
          </div>
          <div className="mt-1 text-xs text-slate-600">
            Skill Contribution Score
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="font-display text-2xl font-bold text-[#0D9488] tabular-nums">
            {progress.verifiedCount} / {progress.totalOffered}
          </div>
          <div className="mt-1 text-xs text-slate-600">
            Verified Offered Skills
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">
            {progress.completedSessions}
          </div>
          <div className="mt-1 text-xs text-slate-600">Completed Sessions</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">
            {progress.ratingsCount ? progress.avgRating : "N/A"}
          </div>
          <div className="mt-1 text-xs text-slate-600">Average Star Rating</div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-display text-base font-semibold text-slate-900">
          Transparent Score Formula
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          <code>
            Contribution Score = (Completed Sessions × 20) + (Average Rating ×
            10) + (Verified Skills × 15)
          </code>
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="border-b border-slate-200 pb-3 font-display text-lg font-semibold text-slate-900">
            Milestone Badges ({progress.earnedCount} / {progress.badges.length})
          </h2>
          <ul className="mt-3 divide-y divide-slate-200">
            {progress.badges.map((b) => (
              <li
                key={b.name}
                className="flex items-center justify-between gap-4 py-3 text-sm"
              >
                <div>
                  <div className="font-semibold text-slate-900">{b.name}</div>
                  <div className="text-xs text-slate-600">{b.description}</div>
                </div>
                <span
                  className={`shrink-0 text-xs font-semibold ${
                    b.earned ? "text-[#0D9488]" : "text-slate-400"
                  }`}
                >
                  {b.earned ? "Earned" : "Locked"}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Skill Verification Status
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("quizzes")}
              className="text-xs font-semibold text-[#3730A3] hover:underline"
            >
              Verify Skills
            </button>
          </div>
          {progress.offeredSkills.length > 0 ? (
            <ul className="mt-3 divide-y divide-slate-200">
              {progress.offeredSkills.map((sk) => (
                <li
                  key={sk.id}
                  className="flex items-center justify-between py-3 text-sm"
                >
                  <div>
                    <div className="font-semibold text-slate-900">
                      {sk.skillName}
                    </div>
                    <div className="text-xs text-slate-500">
                      {sk.proficiency}
                      {sk.quizScore !== null ? ` · Quiz: ${sk.quizScore}/5` : ""}
                    </div>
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
            <p className="mt-4 text-sm text-slate-500">
              No offered skills listed yet.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
