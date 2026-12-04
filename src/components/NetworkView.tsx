import { useMemo, useState } from "react";
import {
  DEPARTMENT_COLORS,
  DEPARTMENTS,
  NetworkNode,
  buildSkillNetwork,
  detectThreeWayCycles,
} from "../ml/engine";
import { UserProfile, UserSkill } from "../types/skillloop";

interface NetworkViewProps {
  currentUser: UserProfile;
  allUsers: UserProfile[];
  allSkills: UserSkill[];
  onViewStudent: (userId: number) => void;
  onOpenChat: (userId: number) => void;
}

export function NetworkView({
  currentUser,
  allUsers,
  allSkills,
  onViewStudent,
  onOpenChat,
}: NetworkViewProps) {
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [hoveredNode, setHoveredNode] = useState<NetworkNode | null>(null);

  const network = useMemo(
    () =>
      buildSkillNetwork(allUsers, allSkills, {
        departmentFilter,
        verifiedOnly,
        minScore: 0.35,
      }),
    [allUsers, allSkills, departmentFilter, verifiedOnly]
  );

  const cycles = useMemo(() => {
    const personal = detectThreeWayCycles(allUsers, allSkills, {
      targetUserId: currentUser.isAdmin ? undefined : currentUser.id,
      verifiedOnly,
      maxCycles: 6,
    });
    if (personal.length > 0) return personal;
    return detectThreeWayCycles(allUsers, allSkills, {
      verifiedOnly,
      maxCycles: 6,
    });
  }, [allUsers, allSkills, currentUser.id, currentUser.isAdmin, verifiedOnly]);

  const nodeMap = useMemo(
    () => new Map(network.nodes.map((n) => [n.user.id, n])),
    [network.nodes]
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
          Skill Connection Network &amp; 3-Way Barter Loops
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Interactive department-colored reciprocal graph and directed 3-way
          exchange cycles (A &rarr; B &rarr; C &rarr; A) when direct 1-to-1
          swaps are scarce.
        </p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-end gap-5">
          <div className="min-w-[200px] flex-1">
            <label className="block text-xs font-semibold text-slate-700">
              Filter Network by Department
            </label>
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">All Departments</option>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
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
              <strong>Verified skills only</strong>
            </span>
          </label>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Interactive Peer Match Graph
            </h2>
            <p className="text-xs text-slate-600">
              Hover or click any student node to inspect skills and open their
              profile.
            </p>
          </div>
          <div className="text-xs font-medium text-slate-600 tabular-nums">
            <strong>{network.nodes.length}</strong> students ·{" "}
            <strong>{network.edges.length}</strong> strong reciprocal edges
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-4 text-xs font-medium text-slate-700">
          {DEPARTMENTS.map((dept) => (
            <span key={dept} className="flex items-center gap-1.5">
              <span
                className="inline-block h-3 w-3 rounded-full"
                style={{ backgroundColor: DEPARTMENT_COLORS[dept] }}
              />
              {dept}
            </span>
          ))}
        </div>

        <div className="mt-4 grid gap-5 lg:grid-cols-12">
          <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50 lg:col-span-8">
            <svg
              viewBox="0 0 800 490"
              className="h-auto w-full"
              role="img"
              aria-label="Skill Connection Network Graph"
            >
              {network.edges.map((edge) => {
                const a = nodeMap.get(edge.sourceId);
                const b = nodeMap.get(edge.targetId);
                if (!a || !b) return null;
                return (
                  <line
                    key={`${edge.sourceId}-${edge.targetId}`}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke="#CBD5E1"
                    strokeWidth="1.2"
                    strokeOpacity="0.8"
                  />
                );
              })}

              {network.nodes.map((node) => {
                const isSelected = hoveredNode?.user.id === node.user.id;
                const radius = 6 + Math.min(node.degree, 6) * 1.1;
                return (
                  <g
                    key={node.user.id}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredNode(node)}
                    onClick={() => onViewStudent(node.user.id)}
                  >
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={radius}
                      fill={DEPARTMENT_COLORS[node.user.department]}
                      stroke={isSelected ? "#0F172A" : "#FFFFFF"}
                      strokeWidth={isSelected ? 2.5 : 1.5}
                    >
                      <title>
                        {node.user.fullName} ({node.user.department}) —{" "}
                        {node.degree} connections
                      </title>
                    </circle>
                  </g>
                );
              })}
            </svg>
          </div>

          <aside className="flex flex-col justify-between rounded-lg border border-slate-200 bg-slate-50 p-4 lg:col-span-4">
            {hoveredNode ? (
              <div className="space-y-3">
                <div>
                  <div className="text-xs font-semibold text-slate-500">
                    {hoveredNode.user.department} · Sem{" "}
                    {hoveredNode.user.semester}
                  </div>
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    {hoveredNode.user.fullName}
                  </h3>
                </div>
                <div className="text-xs text-slate-700">
                  <strong>Teaches:</strong> {hoveredNode.offersSummary}
                </div>
                <div className="text-xs text-slate-700">
                  <strong>Wants:</strong> {hoveredNode.wantsSummary}
                </div>
                <div className="text-xs font-semibold text-[#0D9488] tabular-nums">
                  {hoveredNode.degree} strong reciprocal links
                </div>
                <div className="flex flex-col gap-2">
                  {hoveredNode.user.id !== currentUser.id && (
                    <button
                      type="button"
                      onClick={() => onOpenChat(hoveredNode.user.id)}
                      className="w-full rounded-lg bg-[#0D9488] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0F766E]"
                    >
                      Slide into DM
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onViewStudent(hoveredNode.user.id)}
                    className="w-full rounded-lg bg-[#3730A3] px-3 py-2 text-xs font-semibold text-white hover:bg-[#312E81]"
                  >
                    Open Student Profile
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-sm text-slate-600">
                Hover over any colored node in the graph to inspect that
                student&apos;s department, offered skills, wanted skills, and
                connection count. Click a node to open their minimal profile.
              </div>
            )}
            <div className="mt-4 border-t border-slate-200 pt-3 text-[11px] text-slate-500">
              Emails remain masked across network inspection until mutual
              acceptance.
            </div>
          </aside>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="border-b border-slate-200 pb-4">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Recommended 3-Way Exchange Cycles (A &rarr; B &rarr; C &rarr; A)
          </h2>
          <p className="text-sm text-slate-600">
            Directed graph cycle search finding circular barter loops when each
            student teaches the next peer in the ring.
          </p>
        </div>

        {cycles.length > 0 ? (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {cycles.map((c, idx) => (
              <article
                key={`${c.students.map((s) => s.id).join("-")}-${idx}`}
                className="rounded-lg border border-slate-200 bg-slate-50 p-4"
              >
                <div className="text-xs font-semibold text-[#0D9488]">
                  3-Way Circular Loop ·{" "}
                  {c.students.map((s) => s.department).join(" → ")}
                </div>
                <p className="mt-1.5 text-sm text-slate-800">{c.summary}</p>
                <div className="mt-2 text-xs font-medium text-slate-600">
                  {c.transfers.join(" → ")}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-sm text-slate-500">
            No 3-way barter cycles matched the current Verified-only filter.
          </p>
        )}
      </section>
    </div>
  );
}
