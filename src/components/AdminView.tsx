import { useMemo, useState } from "react";
import { DEPARTMENTS, displaySkillLabel } from "../ml/engine";
import {
  ExchangeRequest,
  ModerationReport,
  NavView,
  ReportStatus,
  UserProfile,
  UserSkill,
} from "../types/skillloop";

interface AdminViewProps {
  currentUser: UserProfile;
  allUsers: UserProfile[];
  allSkills: UserSkill[];
  requests: ExchangeRequest[];
  reports: ModerationReport[];
  onNavigate: (view: NavView) => void;
  onUpdateReport: (
    reportId: number,
    status: ReportStatus,
    adminNotes: string
  ) => void;
  onDeleteSkill: (skillId: number) => void;
  onDeleteUser: (userId: number) => void;
}

export function AdminView({
  currentUser,
  allUsers,
  allSkills,
  requests,
  reports,
  onNavigate,
  onUpdateReport,
  onDeleteSkill,
  onDeleteUser,
}: AdminViewProps) {
  const [reportDrafts, setReportDrafts] = useState<
    Record<number, { status: ReportStatus; notes: string }>
  >({});

  const topSkills = useMemo(() => {
    const offerMap = new Map<string, number>();
    const wantMap = new Map<string, number>();
    const totalMap = new Map<string, number>();

    for (const sk of allSkills) {
      if (!sk.normalizedName) continue;
      totalMap.set(
        sk.normalizedName,
        (totalMap.get(sk.normalizedName) ?? 0) + 1
      );
      if (sk.skillType === "offer") {
        offerMap.set(
          sk.normalizedName,
          (offerMap.get(sk.normalizedName) ?? 0) + 1
        );
      } else {
        wantMap.set(
          sk.normalizedName,
          (wantMap.get(sk.normalizedName) ?? 0) + 1
        );
      }
    }

    return Array.from(totalMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name]) => ({
        label: displaySkillLabel(name),
        offered: offerMap.get(name) ?? 0,
        wanted: wantMap.get(name) ?? 0,
      }));
  }, [allSkills]);

  if (!currentUser.isAdmin) {
    return (
      <div className="mx-auto max-w-md pt-8">
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="font-display text-2xl font-bold text-slate-900">
            403 — Access Restricted
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Only administrators can access the moderation and analytics console.
          </p>
          <button
            type="button"
            onClick={() => onNavigate("dashboard")}
            className="mt-5 rounded-lg bg-[#3730A3] px-4 py-2 text-sm font-semibold text-white"
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const userMap = new Map(allUsers.map((u) => [u.id, u]));
  const students = allUsers.filter((u) => !u.isAdmin);
  const verifiedSkills = allSkills.filter((s) => s.isVerified).length;
  const openReports = reports.filter((r) => r.status === "open").length;

  const statusStats = (
    ["pending", "accepted", "completed", "rejected"] as const
  ).map((st) => ({
    label: st[0].toUpperCase() + st.slice(1),
    count: requests.filter((r) => r.status === st).length,
  }));

  const deptActivity = DEPARTMENTS.map((dept) => {
    const studentCount = students.filter((s) => s.department === dept).length;
    const deptIds = new Set(
      students.filter((s) => s.department === dept).map((s) => s.id)
    );
    const skillCount = allSkills.filter((sk) => deptIds.has(sk.userId)).length;
    return { dept, studentCount, skillCount };
  });

  const maxSkillCount = Math.max(
    1,
    ...topSkills.flatMap((s) => [s.offered, s.wanted])
  );
  const maxStatusCount = Math.max(1, ...statusStats.map((s) => s.count));
  const maxDeptCount = Math.max(
    1,
    ...deptActivity.flatMap((d) => [d.studentCount, d.skillCount])
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            Admin Moderation &amp; Analytics Console
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage real student accounts, moderate skill listings, resolve
            reports, and monitor branch activity.
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="font-display text-2xl font-bold text-[#3730A3] tabular-nums">
            {students.length}
          </div>
          <div className="mt-1 text-xs text-slate-600">Registered Students</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">
            {allSkills.length}
          </div>
          <div className="mt-1 text-xs text-slate-600">Total Skill Listings</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="font-display text-2xl font-bold text-[#0D9488] tabular-nums">
            {verifiedSkills}
          </div>
          <div className="mt-1 text-xs text-slate-600">Quiz-Verified Skills</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="font-display text-2xl font-bold text-amber-700 tabular-nums">
            {openReports}
          </div>
          <div className="mt-1 text-xs text-slate-600">
            Open Moderation Reports
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Top Skills: Supply vs. Demand
          </h2>
          <div className="mt-4 space-y-3">
            {topSkills.map((sk) => (
              <div key={sk.label} className="space-y-1 text-xs">
                <div className="flex justify-between font-medium text-slate-700">
                  <span>{sk.label}</span>
                  <span className="tabular-nums text-slate-500">
                    {sk.offered} offered · {sk.wanted} wanted
                  </span>
                </div>
                <div className="flex gap-1">
                  <div
                    className="h-2 rounded-sm bg-[#3730A3]"
                    style={{
                      width: `${Math.round((sk.offered / maxSkillCount) * 50)}%`,
                    }}
                  />
                  <div
                    className="h-2 rounded-sm bg-[#0D9488]"
                    style={{
                      width: `${Math.round((sk.wanted / maxSkillCount) * 50)}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Exchange Request Statuses
          </h2>
          <div className="mt-4 space-y-3.5">
            {statusStats.map((st) => (
              <div key={st.label} className="space-y-1 text-xs">
                <div className="flex justify-between font-medium text-slate-700">
                  <span>{st.label}</span>
                  <span className="tabular-nums font-semibold">{st.count}</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-[#3730A3]"
                    style={{
                      width: `${Math.round((st.count / maxStatusCount) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Department Activity
          </h2>
          <div className="mt-4 space-y-3">
            {deptActivity.map((d) => (
              <div key={d.dept} className="space-y-1 text-xs">
                <div className="flex justify-between font-medium text-slate-700">
                  <span>{d.dept}</span>
                  <span className="tabular-nums text-slate-500">
                    {d.studentCount} students · {d.skillCount} skills
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-[#0D9488]"
                    style={{
                      width: `${Math.round((d.skillCount / maxDeptCount) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="border-b border-slate-200 pb-3 font-display text-lg font-semibold text-slate-900">
          User Reports &amp; Moderation Queue ({reports.length})
        </h2>
        {reports.length > 0 ? (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="px-3 py-2.5 text-left">ID</th>
                  <th className="px-3 py-2.5 text-left">Reporter</th>
                  <th className="px-3 py-2.5 text-left">Reported Peer</th>
                  <th className="px-3 py-2.5 text-left">Reason</th>
                  <th className="px-3 py-2.5 text-left">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {reports.map((rep) => {
                  const reporter = userMap.get(rep.reporterId);
                  const reported = rep.reportedUserId
                    ? userMap.get(rep.reportedUserId)
                    : null;
                  const draft = reportDrafts[rep.id] ?? {
                    status: rep.status,
                    notes: rep.adminNotes,
                  };
                  return (
                    <tr key={rep.id}>
                      <td className="px-3 py-3 tabular-nums">#{rep.id}</td>
                      <td className="px-3 py-3">
                        {reporter?.fullName ?? "Unknown"}
                      </td>
                      <td className="px-3 py-3">
                        {reported?.fullName ?? "N/A"}
                      </td>
                      <td className="px-3 py-3 text-slate-600">{rep.reason}</td>
                      <td className="px-3 py-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={draft.status}
                            onChange={(e) =>
                              setReportDrafts((prev) => ({
                                ...prev,
                                [rep.id]: {
                                  ...draft,
                                  status: e.target.value as ReportStatus,
                                },
                              }))
                            }
                            className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
                          >
                            <option value="open">Open</option>
                            <option value="resolved">Resolved</option>
                            <option value="dismissed">Dismissed</option>
                          </select>
                          <input
                            type="text"
                            value={draft.notes}
                            onChange={(e) =>
                              setReportDrafts((prev) => ({
                                ...prev,
                                [rep.id]: { ...draft, notes: e.target.value },
                              }))
                            }
                            placeholder="Admin notes"
                            className="w-36 rounded-md border border-slate-300 px-2 py-1 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateReport(rep.id, draft.status, draft.notes)
                            }
                            className="rounded-md bg-[#3730A3] px-2.5 py-1 text-xs font-semibold text-white"
                          >
                            Save
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-4 text-sm text-slate-500">No reports submitted.</p>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="border-b border-slate-200 pb-3 font-display text-lg font-semibold text-slate-900">
            Recent Skill Listings (Top 15)
          </h2>
          <div className="mt-3 max-h-80 overflow-y-auto">
            <table className="w-full border-collapse text-xs">
              <tbody className="divide-y divide-slate-200">
                {allSkills.slice(0, 15).map((sk) => {
                  const owner = userMap.get(sk.userId);
                  return (
                    <tr key={sk.id}>
                      <td className="py-2.5 pr-2">
                        <strong className="text-slate-900">
                          {sk.skillName}
                        </strong>{" "}
                        · {sk.isVerified ? "Verified" : "Self-Reported"}
                      </td>
                      <td className="py-2.5 text-slate-600">
                        {owner?.fullName} ({owner?.department})
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteSkill(sk.id)}
                          className="font-semibold text-red-700 hover:underline"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="border-b border-slate-200 pb-3 font-display text-lg font-semibold text-slate-900">
            Registered Accounts ({allUsers.length})
          </h2>
          <div className="mt-3 max-h-80 overflow-y-auto">
            <table className="w-full border-collapse text-xs">
              <tbody className="divide-y divide-slate-200">
                {allUsers.slice(0, 20).map((u) => (
                  <tr key={u.id}>
                    <td className="py-2.5 pr-2">
                      <strong className="text-slate-900">{u.fullName}</strong>
                      <div className="text-slate-500">{u.email}</div>
                    </td>
                    <td className="py-2.5 text-slate-600">{u.department}</td>
                    <td className="py-2.5 text-right">
                      {u.isAdmin ? (
                        <span className="font-semibold text-[#0D9488]">
                          Admin
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onDeleteUser(u.id)}
                          className="font-semibold text-red-700 hover:underline"
                        >
                          Delete
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
