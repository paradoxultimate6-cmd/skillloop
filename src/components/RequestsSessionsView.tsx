import { useState } from "react";
import { AVAILABILITY_SLOTS } from "../ml/engine";
import { ExchangeRequest, NavView, UserProfile } from "../types/skillloop";

interface RequestsSessionsViewProps {
  mode: "requests" | "sessions";
  currentUser: UserProfile;
  allUsers: UserProfile[];
  requests: ExchangeRequest[];
  onNavigate: (view: NavView) => void;
  onRespondRequest: (
    reqId: number,
    action: "accept" | "reject",
    slot?: string
  ) => void;
  onCompleteSession: (reqId: number) => void;
  onRateSession: (reqId: number, rating: number, feedback: string) => void;
  onSubmitReport: (reportedUserId: number, reason: string) => void;
}

export function RequestsSessionsView({
  mode,
  currentUser,
  allUsers,
  requests,
  onNavigate,
  onRespondRequest,
  onCompleteSession,
  onRateSession,
  onSubmitReport,
}: RequestsSessionsViewProps) {
  const userMap = new Map(allUsers.map((u) => [u.id, u]));
  const [slotSelections, setSlotSelections] = useState<Record<number, string>>(
    {}
  );
  const [ratingInputs, setRatingInputs] = useState<Record<number, number>>({});
  const [feedbackInputs, setFeedbackInputs] = useState<Record<number, string>>(
    {}
  );
  const [reportTargetId, setReportTargetId] = useState<number | null>(null);
  const [reportReason, setReportReason] = useState("");

  const incoming = requests.filter((r) => r.receiverId === currentUser.id);
  const outgoing = requests.filter((r) => r.senderId === currentUser.id);

  const activeSessions = requests.filter(
    (r) =>
      r.status === "accepted" &&
      (r.senderId === currentUser.id || r.receiverId === currentUser.id)
  );
  const completedSessions = requests.filter(
    (r) =>
      r.status === "completed" &&
      (r.senderId === currentUser.id || r.receiverId === currentUser.id)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            {mode === "requests" ? "Exchange Requests" : "Learning Sessions"}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {mode === "requests"
              ? "Review incoming swap proposals and track sent requests. Contact emails unlock only after mutual acceptance."
              : "Schedule accepted sessions, mark them completed, and submit 1–5 star ratings."}
          </p>
        </div>

        <div className="flex rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => onNavigate("requests")}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              mode === "requests"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Requests ({incoming.length + outgoing.length})
          </button>
          <button
            type="button"
            onClick={() => onNavigate("sessions")}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              mode === "sessions"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Sessions ({activeSessions.length + completedSessions.length})
          </button>
        </div>
      </div>

      {mode === "requests" ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="border-b border-slate-200 pb-3 font-display text-lg font-semibold text-slate-900">
              Incoming Requests ({incoming.length})
            </h2>
            {incoming.length > 0 ? (
              <div className="mt-4 divide-y divide-slate-200">
                {incoming.map((req) => {
                  const sender = userMap.get(req.senderId);
                  if (!sender) return null;
                  const revealed =
                    req.status === "accepted" || req.status === "completed";
                  const chosenSlot =
                    slotSelections[req.id] ||
                    req.proposedSlot ||
                    AVAILABILITY_SLOTS[3];

                  return (
                    <article key={req.id} className="py-4 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-slate-900">
                          {sender.fullName}
                        </strong>
                        <span
                          className={`text-xs font-semibold capitalize ${
                            revealed ? "text-[#0D9488]" : "text-slate-500"
                          }`}
                        >
                          {req.status}
                        </span>
                      </div>

                      <div className="mt-1 text-xs text-slate-600">
                        {sender.department} · Offers{" "}
                        <strong>{req.offeredSkill}</strong> · Wants{" "}
                        <strong>{req.wantedSkill}</strong>
                      </div>
                      <p className="mt-2 text-sm text-slate-700">
                        {req.message}
                      </p>
                      <div className="mt-2 text-xs text-slate-600">
                        <strong>Slot:</strong> {req.proposedSlot} ·{" "}
                        {revealed ? (
                          <span className="font-semibold text-[#0D9488]">
                            Contact: {sender.email}
                          </span>
                        ) : (
                          <span className="text-slate-400">
                            Email hidden until accepted
                          </span>
                        )}
                      </div>

                      {req.status === "pending" && (
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <select
                            value={chosenSlot}
                            onChange={(e) =>
                              setSlotSelections((prev) => ({
                                ...prev,
                                [req.id]: e.target.value,
                              }))
                            }
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                          >
                            {AVAILABILITY_SLOTS.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() =>
                              onRespondRequest(req.id, "accept", chosenSlot)
                            }
                            className="rounded-lg bg-[#0D9488] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F766E]"
                          >
                            Accept
                          </button>
                          <button
                            type="button"
                            onClick={() => onRespondRequest(req.id, "reject")}
                            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            Decline
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-500">
                No incoming exchange requests yet.
              </p>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="border-b border-slate-200 pb-3 font-display text-lg font-semibold text-slate-900">
              Outgoing Requests ({outgoing.length})
            </h2>
            {outgoing.length > 0 ? (
              <div className="mt-4 divide-y divide-slate-200">
                {outgoing.map((req) => {
                  const receiver = userMap.get(req.receiverId);
                  if (!receiver) return null;
                  const revealed =
                    req.status === "accepted" || req.status === "completed";

                  return (
                    <article key={req.id} className="py-4 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-slate-900">
                          {receiver.fullName}
                        </strong>
                        <span
                          className={`text-xs font-semibold capitalize ${
                            revealed ? "text-[#0D9488]" : "text-slate-500"
                          }`}
                        >
                          {req.status}
                        </span>
                      </div>

                      <div className="mt-1 text-xs text-slate-600">
                        {receiver.department} · You offer{" "}
                        <strong>{req.offeredSkill}</strong> · You learn{" "}
                        <strong>{req.wantedSkill}</strong>
                      </div>

                      <div className="mt-2 text-xs text-slate-600">
                        <strong>Scheduled Slot:</strong> {req.proposedSlot} ·{" "}
                        {revealed ? (
                          <span className="font-semibold text-[#0D9488]">
                            Contact: {receiver.email}
                          </span>
                        ) : (
                          <span className="text-slate-400">
                            Email hidden until accepted
                          </span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="mt-4 text-sm text-slate-500">
                No sent requests yet. Use{" "}
                <button
                  type="button"
                  onClick={() => onNavigate("chats")}
                  className="font-semibold text-[#0D9488] hover:underline"
                >
                  Chats
                </button>{" "}
                or{" "}
                <button
                  type="button"
                  onClick={() => onNavigate("matches")}
                  className="font-semibold text-[#3730A3] hover:underline"
                >
                  AI Matches
                </button>{" "}
                to propose a swap.
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="border-b border-slate-200 pb-3 font-display text-lg font-semibold text-slate-900">
              Active Sessions ({activeSessions.length})
            </h2>
            {activeSessions.length > 0 ? (
              <div className="mt-4 divide-y divide-slate-200">
                {activeSessions.map((sess) => {
                  const peerId =
                    sess.senderId === currentUser.id
                      ? sess.receiverId
                      : sess.senderId;
                  const peer = userMap.get(peerId);
                  if (!peer) return null;

                  return (
                    <article
                      key={sess.id}
                      className="flex flex-wrap items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"
                    >
                      <div>
                        <h3 className="font-display text-base font-semibold text-slate-900">
                          {sess.offeredSkill} &harr; {sess.wantedSkill} with{" "}
                          {peer.fullName}
                        </h3>
                        <div className="mt-1 text-xs text-slate-600">
                          {peer.department} · Slot:{" "}
                          <strong>{sess.proposedSlot}</strong> ·{" "}
                          <span className="font-semibold text-[#0D9488]">
                            Contact: {peer.email}
                          </span>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setReportTargetId(peer.id)}
                          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                        >
                          Report
                        </button>
                        <button
                          type="button"
                          onClick={() => onCompleteSession(sess.id)}
                          className="rounded-lg bg-[#0D9488] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0F766E]"
                        >
                          Mark Completed
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-500">
                No active sessions right now. Accept an incoming request to
                schedule one.
              </p>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="border-b border-slate-200 pb-3 font-display text-lg font-semibold text-slate-900">
              Completed Sessions &amp; Feedback ({completedSessions.length})
            </h2>
            {completedSessions.length > 0 ? (
              <div className="mt-4 divide-y divide-slate-200">
                {completedSessions.map((sess) => {
                  const peerId =
                    sess.senderId === currentUser.id
                      ? sess.receiverId
                      : sess.senderId;
                  const peer = userMap.get(peerId);
                  if (!peer) return null;
                  const ratingVal = ratingInputs[sess.id] ?? 5;
                  const fbVal = feedbackInputs[sess.id] ?? "";

                  return (
                    <article key={sess.id} className="py-4 first:pt-0 last:pb-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <strong className="text-slate-900">
                            {sess.offeredSkill} &harr; {sess.wantedSkill}
                          </strong>
                          <div className="text-xs text-slate-600">
                            Peer: {peer.fullName} ({peer.department}) · Contact:{" "}
                            {peer.email}
                          </div>
                        </div>
                        {sess.rating ? (
                          <span className="text-xs font-semibold text-[#0D9488] tabular-nums">
                            Rated {sess.rating} / 5 Stars
                          </span>
                        ) : (
                          <span className="text-xs text-slate-500">
                            Awaiting Rating
                          </span>
                        )}
                      </div>

                      {sess.rating ? (
                        <p className="mt-2 text-sm text-slate-600">
                          <strong>Feedback:</strong>{" "}
                          {sess.feedback || "No comment provided."}
                        </p>
                      ) : (
                        <div className="mt-3 flex flex-wrap items-center gap-2.5">
                          <select
                            value={ratingVal}
                            onChange={(e) =>
                              setRatingInputs((prev) => ({
                                ...prev,
                                [sess.id]: Number(e.target.value),
                              }))
                            }
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                          >
                            <option value={5}>5 Stars — Excellent</option>
                            <option value={4}>4 Stars — Very Helpful</option>
                            <option value={3}>3 Stars — Good</option>
                            <option value={2}>2 Stars — Fair</option>
                            <option value={1}>1 Star — Needs Improvement</option>
                          </select>
                          <input
                            type="text"
                            value={fbVal}
                            onChange={(e) =>
                              setFeedbackInputs((prev) => ({
                                ...prev,
                                [sess.id]: e.target.value,
                              }))
                            }
                            placeholder="Optional short feedback..."
                            className="min-w-[200px] flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              onRateSession(sess.id, ratingVal, fbVal)
                            }
                            className="rounded-lg bg-[#3730A3] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#312E81]"
                          >
                            Submit Rating
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-500">
                No completed sessions yet.
              </p>
            )}
          </section>
        </div>
      )}

      {reportTargetId !== null && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <h3 className="font-display text-lg font-bold text-slate-900">
              Submit Moderation Report
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Flag an issue for the campus administrator to review.
            </p>
            <textarea
              rows={3}
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="Describe the issue..."
              className="mt-3 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setReportTargetId(null);
                  setReportReason("");
                }}
                className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (reportReason.trim()) {
                    onSubmitReport(reportTargetId, reportReason.trim());
                    setReportTargetId(null);
                    setReportReason("");
                  }
                }}
                className="rounded-lg bg-[#3730A3] px-3.5 py-2 text-xs font-semibold text-white"
              >
                Submit Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
