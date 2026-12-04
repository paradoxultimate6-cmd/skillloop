import {
  Department,
  MatchResult,
  Proficiency,
  ThreeWayCycle,
  UserProfile,
  UserSkill,
} from "../types/skillloop";

export const ALLOWED_EMAIL_DOMAIN = "gmail.com";

export const DEPARTMENTS: Department[] = [
  "CSE",
  "CSD/AIML",
  "AI and Data Science",
  "ISE",
  "ECE",
  "EEE",
  "ENTC",
  "Robotics and Automation",
  "IT",
  "Mechanical",
  "Civil",
  "Aerospace",
  "Biotechnology",
  "Chemical",
];

export const PROFICIENCY_LEVELS: Proficiency[] = [
  "Beginner",
  "Intermediate",
  "Advanced",
];

export const AVAILABILITY_SLOTS: string[] = [
  "Weekday Mornings",
  "Weekday Afternoons",
  "Weekday Evenings",
  "Saturday Mornings",
  "Saturday Evenings",
  "Sunday Mornings",
  "Sunday Evenings",
];

export const MATCH_WEIGHTS = {
  reciprocalSkill: 0.55,
  proficiencyFit: 0.2,
  availabilityOverlap: 0.15,
  departmentDiversity: 0.1,
};

export const DEPARTMENT_COLORS: Record<Department, string> = {
  CSE: "#3730A3",
  "CSD/AIML": "#7C3AED",
  "AI and Data Science": "#2563EB",
  ISE: "#6366F1",
  ECE: "#0D9488",
  EEE: "#059669",
  ENTC: "#0891B2",
  "Robotics and Automation": "#E11D48",
  IT: "#4F46E5",
  Mechanical: "#D97706",
  Civil: "#0284C7",
  Aerospace: "#0F766E",
  Biotechnology: "#65A30D",
  Chemical: "#EA580C",
};

const SKILL_SYNONYMS: Record<string, string> = {
  py: "python",
  python3: "python",
  "python 3": "python",
  "python programming": "python",
  "python backend engineering": "python",
  "embedded c": "embedded c",
  "embedded-c": "embedded c",
  embeddedc: "embedded c",
  "c embedded": "embedded c",
  js: "javascript",
  "java script": "javascript",
  reactjs: "react",
  "react js": "react",
  "react.js": "react",
  "react and typescript": "react",
  "react typescript": "react",
  ml: "machine learning",
  machinelearning: "machine learning",
  dl: "deep learning pytorch",
  pytorch: "deep learning pytorch",
  "deep learning": "deep learning pytorch",
  "deep learning and pytorch": "deep learning pytorch",
  cv: "computer vision opencv",
  opencv: "computer vision opencv",
  genai: "generative ai llms",
  "generative ai": "generative ai llms",
  llm: "generative ai llms",
  llms: "generative ai llms",
  nlp: "nlp transformers",
  dsa: "data structures and algorithms",
  "data structures": "data structures and algorithms",
  "data structures and algorithms": "data structures and algorithms",
  "solid works": "solidworks",
  "solid-works": "solidworks",
  solidworks: "solidworks",
  "solidworks cad and assemblies": "solidworks",
  "staad pro": "staad pro",
  "staad.pro": "staad pro",
  staadpro: "staad pro",
  "staad pro structural analysis": "staad pro",
  "auto cad": "autocad",
  "auto-cad": "autocad",
  autocad: "autocad",
  "autocad 2d 3d drafting": "autocad",
  "ui ux": "ui ux design",
  "ui/ux": "ui ux design",
  "ui ux design": "ui ux design",
  "ui/ux design": "ui ux design",
  "ui ux design and figma": "ui ux design",
  figma: "ui ux design",
  "figma prototyping": "ui ux design",
  verilog: "verilog hdl",
  "verilog hdl": "verilog hdl",
  "verilog hdl and fpga": "verilog hdl",
  fpga: "verilog hdl",
  pcb: "pcb design",
  kicad: "pcb design",
  "pcb layout": "pcb design",
  "pcb design": "pcb design",
  "pcb design and kicad": "pcb design",
  ros: "ros2 gazebo simulation",
  ros2: "ros2 gazebo simulation",
  gazebo: "ros2 gazebo simulation",
  "ros2 and gazebo simulation": "ros2 gazebo simulation",
  plc: "plc scada automation",
  scada: "plc scada automation",
  "plc and scada automation": "plc scada automation",
  slam: "sensor fusion slam",
  "sensor fusion and slam": "sensor fusion slam",
  matlab: "matlab",
  simulink: "matlab",
  "matlab and simulink": "matlab",
  "matlab signal processing": "matlab",
  ansys: "ansys",
  "ansys fea simulation": "ansys",
  "ansys simulation": "ansys",
  vlsi: "cmos vlsi design",
  "rf and microwave engineering": "rf microwave engineering",
  "digital and wireless communication": "wireless communication",
  "sql databases": "sql",
  "dbms and sql databases": "sql",
  "git and github": "git github",
  "git github": "git github",
  "arduino prototyping": "arduino",
  "python data analysis": "python data analysis",
};

export function normalizeSkill(rawSkill: string): string {
  if (!rawSkill || typeof rawSkill !== "string") return "";
  let text = rawSkill.trim().toLowerCase();
  text = text.replace(/&/g, " and ");
  text = text.replace(/[/._-]+/g, " ");
  text = text.replace(/[^a-z0-9\s+]/g, "");
  text = text.split(/\s+/).filter(Boolean).join(" ");

  if (SKILL_SYNONYMS[text]) return SKILL_SYNONYMS[text];
  const compact = text.replace(/\s+/g, "");
  if (SKILL_SYNONYMS[compact]) return SKILL_SYNONYMS[compact];
  return text;
}

export function displaySkillLabel(normalized: string): string {
  const specialTitles: Record<string, string> = {
    "pcb design": "PCB Design & KiCad",
    "ui ux design": "UI/UX & Figma",
    "verilog hdl": "Verilog HDL & FPGA",
    "staad pro": "STAAD Pro",
    autocad: "AutoCAD",
    solidworks: "SolidWorks",
    sql: "SQL & DBMS",
    "iot sensors": "IoT Sensors",
    "revit bim": "Revit BIM",
    ansys: "ANSYS FEA",
    matlab: "MATLAB & Simulink",
    "ros2 gazebo simulation": "ROS2 & Gazebo",
    "plc scada automation": "PLC & SCADA",
    "deep learning pytorch": "Deep Learning & PyTorch",
    "generative ai llms": "Generative AI & LLMs",
    "nlp transformers": "NLP & Transformers",
    "cmos vlsi design": "CMOS VLSI Design",
  };
  if (specialTitles[normalized]) return specialTitles[normalized];
  return normalized
    .split(" ")
    .map((word) => (word ? word[0].toUpperCase() + word.slice(1) : ""))
    .join(" ");
}

function tokenizeNgrams(doc: string): string[] {
  const words = doc
    .toLowerCase()
    .split(/[^a-z0-9+]+/)
    .filter(Boolean);
  const tokens: string[] = [...words];
  for (let i = 0; i < words.length - 1; i++) {
    tokens.push(`${words[i]} ${words[i + 1]}`);
  }
  return tokens;
}

export function tfidfCosineSimilarity(docA: string, docB: string): number {
  const tokensA = tokenizeNgrams(docA);
  const tokensB = tokenizeNgrams(docB);
  if (tokensA.length === 0 || tokensB.length === 0) return 0;

  const vocab = Array.from(new Set([...tokensA, ...tokensB]));
  const tfA: Record<string, number> = {};
  const tfB: Record<string, number> = {};
  for (const t of tokensA) tfA[t] = (tfA[t] || 0) + 1;
  for (const t of tokensB) tfB[t] = (tfB[t] || 0) + 1;

  const vecA: number[] = [];
  const vecB: number[] = [];
  for (const term of vocab) {
    const df = (tfA[term] ? 1 : 0) + (tfB[term] ? 1 : 0);
    const idf = Math.log((1 + 2) / (1 + df)) + 1;
    vecA.push((tfA[term] || 0) * idf);
    vecB.push((tfB[term] || 0) * idf);
  }

  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vocab.length; i++) {
    dot += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return Math.max(0, Math.min(1, dot / (Math.sqrt(normA) * Math.sqrt(normB))));
}

export function harmonicMean(a: number, b: number): number {
  if (a <= 0 || b <= 0) return 0;
  return (2 * a * b) / (a + b);
}

const PROFICIENCY_SCORE: Record<Proficiency, number> = {
  Beginner: 0.65,
  Intermediate: 0.85,
  Advanced: 1.0,
};

function computeProficiencyFit(
  targetWants: UserSkill[],
  candidateOffers: UserSkill[]
): number {
  if (candidateOffers.length === 0) return 0;
  const wantSet = new Set(targetWants.map((w) => w.normalizedName).filter(Boolean));
  const matched = candidateOffers
    .filter((o) => wantSet.has(o.normalizedName))
    .map((o) => PROFICIENCY_SCORE[o.proficiency] ?? 0.75);

  if (matched.length > 0) {
    return matched.reduce((acc, v) => acc + v, 0) / matched.length;
  }
  const all = candidateOffers.map((o) => PROFICIENCY_SCORE[o.proficiency] ?? 0.75);
  return (all.reduce((acc, v) => acc + v, 0) / all.length) * 0.6;
}

function computeAvailabilityOverlap(
  slotsA: string[],
  slotsB: string[]
): { score: number; shared: string[] } {
  const setA = new Set(slotsA);
  const setB = new Set(slotsB);
  const shared = Array.from(setA).filter((s) => setB.has(s)).sort();
  const unionSize = new Set([...setA, ...setB]).size;
  if (unionSize === 0) return { score: 0, shared: [] };
  return { score: shared.length / unionSize, shared };
}

function buildExplanation(
  matchedTeach: string[],
  matchedLearn: string[],
  sharedSlots: string[],
  deptA: Department,
  deptB: Department
): string {
  const parts: string[] = [];
  if (matchedTeach.length > 0) {
    const label = matchedTeach.slice(0, 2).map(displaySkillLabel).join(", ");
    parts.push(`You teach ${label}, they want ${label}.`);
  }
  if (matchedLearn.length > 0) {
    const label = matchedLearn.slice(0, 2).map(displaySkillLabel).join(", ");
    parts.push(`They teach ${label}, you want ${label}.`);
  }
  if (parts.length === 0) {
    parts.push("Related skill topics detected via TF-IDF similarity.");
  }
  if (sharedSlots.length > 0) {
    parts.push(`Both free ${sharedSlots.slice(0, 2).join(", ")}.`);
  } else {
    parts.push("Coordinate a custom time slot in Chats.");
  }
  if (deptA !== deptB) {
    parts.push(`Cross-branch exchange (${deptA} × ${deptB}).`);
  }
  return parts.join(" ");
}

export function scoreCandidate(
  target: UserProfile,
  targetSkills: UserSkill[],
  candidate: UserProfile,
  candidateSkills: UserSkill[],
  options?: {
    weights?: typeof MATCH_WEIGHTS;
    verifiedOnly?: boolean;
    useHarmonicMean?: boolean;
  }
): MatchResult | null {
  if (target.id === candidate.id) return null;

  const weights = options?.weights ?? MATCH_WEIGHTS;
  const verifiedOnly = options?.verifiedOnly ?? false;
  const useHarmonic = options?.useHarmonicMean ?? true;

  const targetOffers = targetSkills.filter((s) => s.skillType === "offer");
  const targetWants = targetSkills.filter((s) => s.skillType === "want");

  const rawCandidateOffers = candidateSkills.filter((s) => s.skillType === "offer");
  const candidateOffers = verifiedOnly
    ? rawCandidateOffers.filter((s) => s.isVerified)
    : rawCandidateOffers;
  const candidateWants = candidateSkills.filter((s) => s.skillType === "want");

  if (verifiedOnly && candidateOffers.length === 0) return null;

  const doc = (list: UserSkill[]) =>
    list.map((s) => s.normalizedName).filter(Boolean).join(" , ");

  const forwardSim = tfidfCosineSimilarity(doc(targetWants), doc(candidateOffers));
  const backwardSim = tfidfCosineSimilarity(doc(candidateWants), doc(targetOffers));

  const reciprocalSkill = useHarmonic
    ? harmonicMean(forwardSim, backwardSim)
    : 0.5 * (forwardSim + backwardSim);

  const proficiencyFit =
    forwardSim > 0 ? computeProficiencyFit(targetWants, candidateOffers) : 0;
  const { score: availabilityOverlap, shared: sharedSlots } =
    computeAvailabilityOverlap(target.availability, candidate.availability);
  const deptDiversity = target.department !== candidate.department ? 1.0 : 0.3;

  const finalScore = Math.max(
    0,
    Math.min(
      1,
      weights.reciprocalSkill * reciprocalSkill +
        weights.proficiencyFit * proficiencyFit +
        weights.availabilityOverlap * availabilityOverlap +
        weights.departmentDiversity * deptDiversity
    )
  );

  const targetWantSet = new Set(targetWants.map((w) => w.normalizedName));
  const candOfferSet = new Set(candidateOffers.map((o) => o.normalizedName));
  const candWantSet = new Set(candidateWants.map((w) => w.normalizedName));
  const targetOfferSet = new Set(targetOffers.map((o) => o.normalizedName));

  const matchedLearnNorm = Array.from(targetWantSet)
    .filter((s) => candOfferSet.has(s))
    .sort();
  const matchedTeachNorm = Array.from(candWantSet)
    .filter((s) => targetOfferSet.has(s))
    .sort();

  return {
    candidate,
    candidateOffers,
    candidateWants,
    finalScore: Number(finalScore.toFixed(4)),
    compatibilityPct: Number((finalScore * 100).toFixed(1)),
    reciprocalSkillScore: Number(reciprocalSkill.toFixed(4)),
    forwardSimilarity: Number(forwardSim.toFixed(4)),
    backwardSimilarity: Number(backwardSim.toFixed(4)),
    proficiencyFit: Number(proficiencyFit.toFixed(4)),
    availabilityOverlap: Number(availabilityOverlap.toFixed(4)),
    departmentDiversity: Number(deptDiversity.toFixed(4)),
    matchedILearn: matchedLearnNorm.map(displaySkillLabel),
    matchedITeach: matchedTeachNorm.map(displaySkillLabel),
    sharedSlots,
    explanation: buildExplanation(
      matchedTeachNorm,
      matchedLearnNorm,
      sharedSlots,
      target.department,
      candidate.department
    ),
  };
}

export function findMatches(
  target: UserProfile,
  allUsers: UserProfile[],
  allSkills: UserSkill[],
  options?: {
    topK?: number;
    verifiedOnly?: boolean;
    departmentFilter?: string;
    weights?: typeof MATCH_WEIGHTS;
    useHarmonicMean?: boolean;
  }
): MatchResult[] {
  const skillsByUser = new Map<number, UserSkill[]>();
  for (const sk of allSkills) {
    const arr = skillsByUser.get(sk.userId) ?? [];
    arr.push(sk);
    skillsByUser.set(sk.userId, arr);
  }

  const targetSkills = skillsByUser.get(target.id) ?? [];
  const results: MatchResult[] = [];

  for (const cand of allUsers) {
    if (cand.isAdmin || cand.id === target.id) continue;
    if (options?.departmentFilter && cand.department !== options.departmentFilter) {
      continue;
    }
    const candSkills = skillsByUser.get(cand.id) ?? [];
    const res = scoreCandidate(target, targetSkills, cand, candSkills, {
      weights: options?.weights,
      verifiedOnly: options?.verifiedOnly,
      useHarmonicMean: options?.useHarmonicMean,
    });
    if (res && res.reciprocalSkillScore > 0) {
      results.push(res);
    }
  }

  results.sort(
    (a, b) =>
      b.finalScore - a.finalScore ||
      b.reciprocalSkillScore - a.reciprocalSkillScore ||
      b.availabilityOverlap - a.availabilityOverlap
  );

  return results.slice(0, options?.topK ?? 10);
}

export interface NetworkNode {
  user: UserProfile;
  x: number;
  y: number;
  degree: number;
  offersSummary: string;
  wantsSummary: string;
}

export interface NetworkEdge {
  sourceId: number;
  targetId: number;
  pct: number;
}

export function buildSkillNetwork(
  allUsers: UserProfile[],
  allSkills: UserSkill[],
  options?: { departmentFilter?: string; verifiedOnly?: boolean; minScore?: number }
): { nodes: NetworkNode[]; edges: NetworkEdge[] } {
  const students = allUsers.filter(
    (u) =>
      !u.isAdmin &&
      (!options?.departmentFilter || u.department === options.departmentFilter)
  );
  const byUser = new Map<number, UserSkill[]>();
  for (const sk of allSkills) {
    const arr = byUser.get(sk.userId) ?? [];
    arr.push(sk);
    byUser.set(sk.userId, arr);
  }

  const minScore = options?.minScore ?? 0.35;
  const edges: NetworkEdge[] = [];
  const degreeMap = new Map<number, number>();
  students.forEach((s) => degreeMap.set(s.id, 0));

  for (let i = 0; i < students.length; i++) {
    for (let j = i + 1; j < students.length; j++) {
      const a = students[i];
      const b = students[j];
      const res = scoreCandidate(a, byUser.get(a.id) ?? [], b, byUser.get(b.id) ?? [], {
        verifiedOnly: options?.verifiedOnly,
      });
      if (res && res.reciprocalSkillScore > 0 && res.finalScore >= minScore) {
        edges.push({ sourceId: a.id, targetId: b.id, pct: res.compatibilityPct });
        degreeMap.set(a.id, (degreeMap.get(a.id) ?? 0) + 1);
        degreeMap.set(b.id, (degreeMap.get(b.id) ?? 0) + 1);
      }
    }
  }

  // Distribute active branches evenly around a circular canvas
  const deptBuckets = new Map<Department, UserProfile[]>();
  for (const s of students) {
    const arr = deptBuckets.get(s.department) ?? [];
    arr.push(s);
    deptBuckets.set(s.department, arr);
  }

  const activeDepts = Array.from(deptBuckets.keys());
  const nodes: NetworkNode[] = [];

  activeDepts.forEach((dept, dIdx) => {
    const bucket = deptBuckets.get(dept) ?? [];
    const clusterAngle = (2 * Math.PI * dIdx) / Math.max(activeDepts.length, 1);
    const ringRadius = activeDepts.length > 1 ? 140 : 0;
    const cx = 400 + ringRadius * Math.cos(clusterAngle);
    const cy = 245 + ringRadius * Math.sin(clusterAngle);
    const innerRadius = bucket.length > 1 ? Math.min(70, 26 + bucket.length * 6) : 0;

    bucket.forEach((u, idx) => {
      const angle = (2 * Math.PI * idx) / Math.max(bucket.length, 1);
      const uSkills = byUser.get(u.id) ?? [];
      const offers = uSkills.filter((s) => s.skillType === "offer").slice(0, 3);
      const wants = uSkills.filter((s) => s.skillType === "want").slice(0, 3);
      nodes.push({
        user: u,
        x: cx + innerRadius * Math.cos(angle),
        y: cy + innerRadius * Math.sin(angle),
        degree: degreeMap.get(u.id) ?? 0,
        offersSummary: offers.map((o) => o.skillName).join(", ") || "None",
        wantsSummary: wants.map((w) => w.skillName).join(", ") || "None",
      });
    });
  });

  return { nodes, edges };
}

export function detectThreeWayCycles(
  allUsers: UserProfile[],
  allSkills: UserSkill[],
  options?: { targetUserId?: number; verifiedOnly?: boolean; maxCycles?: number }
): ThreeWayCycle[] {
  const students = allUsers.filter((u) => !u.isAdmin);
  const byUser = new Map<number, UserSkill[]>();
  for (const sk of allSkills) {
    const arr = byUser.get(sk.userId) ?? [];
    arr.push(sk);
    byUser.set(sk.userId, arr);
  }

  const userMap = new Map<number, UserProfile>();
  students.forEach((s) => userMap.set(s.id, s));

  const adj = new Map<number, Map<number, string>>();
  for (const teacher of students) {
    const tOffers = (byUser.get(teacher.id) ?? [])
      .filter(
        (s) =>
          s.skillType === "offer" &&
          s.normalizedName &&
          (!options?.verifiedOnly || s.isVerified)
      )
      .map((s) => s.normalizedName);
    if (tOffers.length === 0) continue;

    const edges = new Map<number, string>();
    for (const learner of students) {
      if (learner.id === teacher.id) continue;
      const lWants = new Set(
        (byUser.get(learner.id) ?? [])
          .filter((s) => s.skillType === "want")
          .map((s) => s.normalizedName)
      );
      const match = tOffers.find((sk) => lWants.has(sk));
      if (match) edges.set(learner.id, match);
    }
    if (edges.size > 0) adj.set(teacher.id, edges);
  }

  const cycles: ThreeWayCycle[] = [];
  const seenTriples = new Set<string>();
  const maxCycles = options?.maxCycles ?? 8;

  for (const a of students) {
    const aEdges = adj.get(a.id);
    if (!aEdges) continue;
    for (const [bId, skillAB] of aEdges.entries()) {
      const bEdges = adj.get(bId);
      if (!bEdges) continue;
      for (const [cId, skillBC] of bEdges.entries()) {
        if (cId === a.id || cId === bId) continue;
        const cEdges = adj.get(cId);
        const skillCA = cEdges?.get(a.id);
        if (!skillCA) continue;

        if (
          options?.targetUserId !== undefined &&
          a.id !== options.targetUserId &&
          bId !== options.targetUserId &&
          cId !== options.targetUserId
        ) {
          continue;
        }

        const trio = [a.id, bId, cId];
        const minVal = Math.min(...trio);
        const minIdx = trio.indexOf(minVal);
        const rotated = [...trio.slice(minIdx), ...trio.slice(0, minIdx)];
        const key = rotated.join("-");
        if (seenTriples.has(key)) continue;
        seenTriples.add(key);

        const sA = userMap.get(a.id)!;
        const sB = userMap.get(bId)!;
        const sC = userMap.get(cId)!;
        const lblAB = displaySkillLabel(skillAB);
        const lblBC = displaySkillLabel(skillBC);
        const lblCA = displaySkillLabel(skillCA);

        cycles.push({
          students: [sA, sB, sC],
          transfers: [lblAB, lblBC, lblCA],
          summary: `${sA.fullName} teaches ${lblAB} → ${sB.fullName}; ${sB.fullName} teaches ${lblBC} → ${sC.fullName}; ${sC.fullName} teaches ${lblCA} → ${sA.fullName}.`,
        });

        if (cycles.length >= maxCycles) return cycles;
      }
    }
  }

  return cycles;
}
