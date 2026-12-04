import "dotenv/config";
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import express from "express";
import type { NextFunction, Request, Response } from "express";
import { WebSocket, WebSocketServer } from "ws";

type Department =
  | "CSE"
  | "CSD/AIML"
  | "EEE"
  | "ECE"
  | "ISE"
  | "AI and Data Science"
  | "ENTC"
  | "Robotics and Automation"
  | "IT"
  | "Mechanical"
  | "Civil"
  | "Aerospace"
  | "Biotechnology"
  | "Chemical";

type Proficiency = "Beginner" | "Intermediate" | "Advanced";
type SkillRole = "offer" | "want";
type RequestStatus = "pending" | "accepted" | "rejected" | "completed";
type ReportStatus = "open" | "resolved" | "dismissed";
type ChatMessageKind = "text" | "swap_request" | "resource" | "doubt";

interface StoredUser {
  id: number;
  email: string;
  passwordHash: string;
  fullName: string;
  department: Department;
  semester: number;
  bio: string;
  availability: string[];
  consentGiven: boolean;
  isAdmin: boolean;
  joinedAt: string;
}

interface StoredSkill {
  id: number;
  userId: number;
  skillName: string;
  normalizedName: string;
  skillType: SkillRole;
  proficiency: Proficiency;
  isVerified: boolean;
  quizScore: number | null;
}

interface StoredRequest {
  id: number;
  senderId: number;
  receiverId: number;
  offeredSkill: string;
  wantedSkill: string;
  proposedSlot: string;
  message: string;
  status: RequestStatus;
  rating: number | null;
  feedback: string;
  createdAt: string;
}

interface StoredMessage {
  id: number;
  senderId: number;
  receiverId: number;
  kind: ChatMessageKind;
  text: string;
  resourceTitle?: string;
  resourceUrl?: string;
  requestId?: number;
  offeredSkill?: string;
  wantedSkill?: string;
  proposedSlot?: string;
  createdAt: string;
  readAt: string | null;
}

interface StoredReport {
  id: number;
  reporterId: number;
  reportedUserId: number | null;
  reason: string;
  status: ReportStatus;
  adminNotes: string;
  createdAt: string;
}

interface LiveStore {
  users: StoredUser[];
  skills: StoredSkill[];
  requests: StoredRequest[];
  messages: StoredMessage[];
  reports: StoredReport[];
}

const VALID_DEPARTMENTS = new Set<Department>([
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
]);

const VALID_PROFICIENCIES = new Set<Proficiency>([
  "Beginner",
  "Intermediate",
  "Advanced",
]);

const SKILL_SYNONYMS: Record<string, string> = {
  py: "python",
  python3: "python",
  "python 3": "python",
  "python programming": "python",
  "python backend engineering": "python",
  "embedded c": "embedded c",
  "embedded-c": "embedded c",
  embeddedc: "embedded c",
  js: "javascript",
  reactjs: "react",
  "react js": "react",
  "react and typescript": "react",
  "react typescript": "react",
  ml: "machine learning",
  dl: "deep learning pytorch",
  pytorch: "deep learning pytorch",
  "deep learning and pytorch": "deep learning pytorch",
  cv: "computer vision opencv",
  opencv: "computer vision opencv",
  genai: "generative ai llms",
  "generative ai and llms": "generative ai llms",
  nlp: "nlp transformers",
  dsa: "data structures and algorithms",
  "data structures and algorithms": "data structures and algorithms",
  "solid works": "solidworks",
  "solidworks cad and assemblies": "solidworks",
  "staad.pro": "staad pro",
  "staad pro structural analysis": "staad pro",
  autocad: "autocad",
  "autocad 2d 3d drafting": "autocad",
  "ui ux": "ui ux design",
  "ui ux design and figma": "ui ux design",
  figma: "ui ux design",
  verilog: "verilog hdl",
  "verilog hdl and fpga": "verilog hdl",
  pcb: "pcb design",
  kicad: "pcb design",
  "pcb design and kicad": "pcb design",
  ros2: "ros2 gazebo simulation",
  "ros2 and gazebo simulation": "ros2 gazebo simulation",
  plc: "plc scada automation",
  "plc and scada automation": "plc scada automation",
  slam: "sensor fusion slam",
  "sensor fusion and slam": "sensor fusion slam",
  matlab: "matlab",
  "matlab and simulink": "matlab",
  ansys: "ansys",
  "ansys fea simulation": "ansys",
  "dbms and sql databases": "sql",
  "sql databases": "sql",
};

const QUIZ_ALIASES: Record<string, string[]> = {
  python: ["python", "python backend engineering", "python data analysis"],
  "embedded-c": ["embedded c"],
  "machine-learning": ["machine learning", "deep learning pytorch", "nlp transformers"],
  react: ["react", "react typescript", "javascript", "ui ux design"],
  "robotics-cad": [
    "solidworks",
    "autocad",
    "ros2 gazebo simulation",
    "plc scada automation",
    "matlab",
  ],
};

function normalizeSkill(rawSkill: string): string {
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

const DATA_DIR = path.resolve(process.cwd(), "data");
const STORE_PATH = path.resolve(DATA_DIR, "live_store.json");
if (!STORE_PATH.startsWith(DATA_DIR + path.sep)) {
  throw new Error("Invalid data store path.");
}

function loadStore(): LiveStore {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(STORE_PATH)) {
    const empty: LiveStore = {
      users: [],
      skills: [],
      requests: [],
      messages: [],
      reports: [],
    };
    fs.writeFileSync(STORE_PATH, JSON.stringify(empty, null, 2), "utf8");
    return empty;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<LiveStore>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      skills: Array.isArray(parsed.skills) ? parsed.skills : [],
      requests: Array.isArray(parsed.requests) ? parsed.requests : [],
      messages: Array.isArray(parsed.messages) ? parsed.messages : [],
      reports: Array.isArray(parsed.reports) ? parsed.reports : [],
    };
  } catch {
    return {
      users: [],
      skills: [],
      requests: [],
      messages: [],
      reports: [],
    };
  }
}

let store: LiveStore = loadStore();

function saveStore() {
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), "utf8");
  fs.renameSync(tmpPath, STORE_PATH);
}

const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex");

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, hex] = parts;
  if (!salt || !hex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hex, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

interface TokenPayload {
  uid: number;
  exp: number;
}

function signToken(uid: number): string {
  const payload: TokenPayload = {
    uid,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): TokenPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expectedSig = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(encoded)
    .digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as TokenPayload;
    if (typeof parsed.uid !== "number" || typeof parsed.exp !== "number") {
      return null;
    }
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function isAllowedEmail(email: string): boolean {
  const cleaned = email.trim().toLowerCase();
  const atIndex = cleaned.lastIndexOf("@");
  if (atIndex <= 0) return false;
  const domain = cleaned.slice(atIndex + 1);
  return domain === "gmail.com" && /^[^\s@]+@gmail\.com$/.test(cleaned);
}

function validateSafeUrl(raw: unknown): string | undefined {
  if (typeof raw !== "string" || !raw.trim()) return undefined;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString().slice(0, 500);
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function sanitizePublicUser(
  user: StoredUser,
  viewerId: number,
  viewerIsAdmin: boolean,
  acceptedPeerIds: Set<number>
) {
  const revealEmail =
    viewerIsAdmin || user.id === viewerId || acceptedPeerIds.has(user.id);
  return {
    id: user.id,
    email: revealEmail ? user.email : "",
    fullName: user.fullName,
    department: user.department,
    semester: user.semester,
    bio: user.bio,
    availability: user.availability,
    consentGiven: user.consentGiven,
    isAdmin: user.isAdmin,
    joinedAt: user.joinedAt,
  };
}

function getAcceptedPeersFor(userId: number): Set<number> {
  const set = new Set<number>();
  for (const r of store.requests) {
    if (r.status === "accepted" || r.status === "completed") {
      if (r.senderId === userId) set.add(r.receiverId);
      if (r.receiverId === userId) set.add(r.senderId);
    }
  }
  return set;
}

function getPublicStats() {
  return {
    totalStudents: store.users.filter((u) => !u.isAdmin).length,
    totalSkills: store.skills.length,
    totalExchanges: store.requests.filter(
      (r) => r.status === "accepted" || r.status === "completed"
    ).length,
    totalMessages: store.messages.length,
    hasAdmin: store.users.some((u) => u.isAdmin),
    envAdminConfigured: Boolean(process.env.ADMIN_PASSCODE?.trim()),
  };
}

interface AuthedRequest extends Request {
  authUser?: StoredUser;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }
  const token = header.slice(7).trim();
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: "Invalid or expired session." });
    return;
  }
  const user = store.users.find((u) => u.id === payload.uid);
  if (!user) {
    res.status(401).json({ error: "Account not found." });
    return;
  }
  req.authUser = user;
  next();
}

const app = express();
app.use(express.json({ limit: "256kb" }));

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: "/ws" });
const socketsByUser = new Map<number, Set<WebSocket>>();

function getOnlineUserIds(): number[] {
  const ids: number[] = [];
  for (const [uid, set] of socketsByUser.entries()) {
    if (set.size > 0) ids.push(uid);
  }
  return ids;
}

function broadcastEvent(event: unknown, targetUserIds?: number[]) {
  const payload = JSON.stringify(event);
  if (targetUserIds) {
    for (const uid of targetUserIds) {
      const set = socketsByUser.get(uid);
      if (!set) continue;
      for (const sock of set) {
        if (sock.readyState === WebSocket.OPEN) {
          sock.send(payload);
        }
      }
    }
    return;
  }
  for (const set of socketsByUser.values()) {
    for (const sock of set) {
      if (sock.readyState === WebSocket.OPEN) {
        sock.send(payload);
      }
    }
  }
}

wss.on("connection", (ws, req) => {
  let authedUserId: number | null = null;

  try {
    const url = new URL(req.url || "/ws", "http://localhost");
    const token = url.searchParams.get("token");
    if (token) {
      const payload = verifyToken(token);
      if (payload && store.users.some((u) => u.id === payload.uid)) {
        authedUserId = payload.uid;
        const set = socketsByUser.get(authedUserId) ?? new Set<WebSocket>();
        set.add(ws);
        socketsByUser.set(authedUserId, set);
        broadcastEvent({
          type: "presence:update",
          onlineUserIds: getOnlineUserIds(),
        });
      }
    }
  } catch {
    // Ignore malformed query string
  }

  ws.on("message", (raw) => {
    if (authedUserId === null) return;
    try {
      const msg = JSON.parse(raw.toString()) as {
        type?: string;
        receiverId?: number;
        isTyping?: boolean;
      };
      if (
        msg.type === "dm:typing" &&
        typeof msg.receiverId === "number" &&
        typeof msg.isTyping === "boolean"
      ) {
        broadcastEvent(
          {
            type: "dm:typing",
            senderId: authedUserId,
            isTyping: msg.isTyping,
          },
          [msg.receiverId]
        );
      }
    } catch {
      // Ignore invalid WS payloads
    }
  });

  ws.on("close", () => {
    if (authedUserId !== null) {
      const set = socketsByUser.get(authedUserId);
      if (set) {
        set.delete(ws);
        if (set.size === 0) socketsByUser.delete(authedUserId);
      }
      broadcastEvent({
        type: "presence:update",
        onlineUserIds: getOnlineUserIds(),
      });
    }
  });
});

// --- Public Stats ---
app.get("/api/stats", (_req, res) => {
  res.json(getPublicStats());
});

// --- Auth ---
app.post("/api/auth/register", (req, res) => {
  const {
    fullName,
    email,
    department,
    semester,
    password,
    consentGiven,
    teachCourses,
    learnCourses,
  } = req.body as {
    fullName?: unknown;
    email?: unknown;
    department?: unknown;
    semester?: unknown;
    password?: unknown;
    consentGiven?: unknown;
    teachCourses?: unknown;
    learnCourses?: unknown;
  };

  if (typeof fullName !== "string" || fullName.trim().length < 2 || fullName.trim().length > 80) {
    res.status(400).json({ error: "Full name must be between 2 and 80 characters." });
    return;
  }
  if (typeof email !== "string" || !isAllowedEmail(email)) {
    res.status(400).json({ error: "Registration requires a valid @gmail.com address." });
    return;
  }
  if (typeof department !== "string" || !VALID_DEPARTMENTS.has(department as Department)) {
    res.status(400).json({ error: "Please select a valid B.Tech branch." });
    return;
  }
  const semNum = Number(semester);
  if (!Number.isInteger(semNum) || semNum < 1 || semNum > 8) {
    res.status(400).json({ error: "Semester must be between 1 and 8." });
    return;
  }
  if (typeof password !== "string" || password.length < 6 || password.length > 128) {
    res.status(400).json({ error: "Password must be 6–128 characters." });
    return;
  }
  if (consentGiven !== true) {
    res.status(400).json({ error: "You must consent to data use to register." });
    return;
  }

  const cleanedEmail = email.trim().toLowerCase();
  if (store.users.some((u) => u.email === cleanedEmail)) {
    res.status(409).json({ error: "An account with that email already exists. Please sign in." });
    return;
  }

  const nextUserId = Math.max(0, ...store.users.map((u) => u.id)) + 1;
  const newUser: StoredUser = {
    id: nextUserId,
    email: cleanedEmail,
    passwordHash: hashPassword(password),
    fullName: fullName.trim(),
    department: department as Department,
    semester: semNum,
    bio: "",
    availability: ["Saturday Mornings"],
    consentGiven: true,
    isAdmin: false,
    joinedAt: new Date().toISOString().slice(0, 10),
  };
  store.users.push(newUser);

  let nextSkillId = Math.max(0, ...store.skills.map((s) => s.id)) + 1;
  const seenSkillKeys = new Set<string>();

  const addStarterList = (items: unknown, role: SkillRole) => {
    if (!Array.isArray(items)) return;
    for (const raw of items.slice(0, 8)) {
      if (typeof raw !== "string") continue;
      const clean = raw.trim().replace(/\s+/g, " ").slice(0, 80);
      const norm = normalizeSkill(clean) || clean.toLowerCase();
      if (!norm) continue;
      const key = `${role}:${norm}`;
      if (seenSkillKeys.has(key)) continue;
      seenSkillKeys.add(key);
      store.skills.push({
        id: nextSkillId++,
        userId: newUser.id,
        skillName: clean,
        normalizedName: norm,
        skillType: role,
        proficiency: role === "offer" ? "Intermediate" : "Beginner",
        isVerified: false,
        quizScore: null,
      });
    }
  };

  addStarterList(teachCourses, "offer");
  addStarterList(learnCourses, "want");
  saveStore();

  broadcastEvent({ type: "directory:updated" });

  const token = signToken(newUser.id);
  const accepted = getAcceptedPeersFor(newUser.id);
  res.status(201).json({
    token,
    user: sanitizePublicUser(newUser, newUser.id, newUser.isAdmin, accepted),
  });
});

app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body as {
    email?: unknown;
    password?: unknown;
  };
  if (typeof email !== "string" || !isAllowedEmail(email)) {
    res.status(400).json({ error: "Access is restricted to @gmail.com addresses." });
    return;
  }
  if (typeof password !== "string" || password.length === 0) {
    res.status(400).json({ error: "Password is required." });
    return;
  }
  const cleanedEmail = email.trim().toLowerCase();
  const user = store.users.find((u) => u.email === cleanedEmail);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    res.status(401).json({ error: "Invalid email or password." });
    return;
  }

  const token = signToken(user.id);
  const accepted = getAcceptedPeersFor(user.id);
  res.json({
    token,
    user: sanitizePublicUser(user, user.id, user.isAdmin, accepted),
  });
});

app.post("/api/auth/setup-admin", (req, res) => {
  const { fullName, email, password, passcode } = req.body as {
    fullName?: unknown;
    email?: unknown;
    password?: unknown;
    passcode?: unknown;
  };

  if (typeof email !== "string" || !isAllowedEmail(email)) {
    res.status(400).json({ error: "Admin account requires a valid @gmail.com email." });
    return;
  }
  const cleanedEmail = email.trim().toLowerCase();
  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  const existingAdmin = store.users.some((u) => u.isAdmin);

  if (envPasscode) {
    if (typeof passcode !== "string") {
      res.status(403).json({ error: "Valid admin passcode is required." });
      return;
    }
    const a = crypto.createHash("sha256").update(passcode).digest();
    const b = crypto.createHash("sha256").update(envPasscode).digest();
    if (!crypto.timingSafeEqual(a, b)) {
      res.status(403).json({ error: "Incorrect admin passcode." });
      return;
    }
  } else if (existingAdmin) {
    res.status(403).json({
      error: "Admin access has already been claimed. Sign in with your admin email and password.",
    });
    return;
  }

  if (typeof password !== "string" || password.length < 6) {
    res.status(400).json({ error: "Password must be at least 6 characters." });
    return;
  }

  let user = store.users.find((u) => u.email === cleanedEmail);
  if (user) {
    if (!verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: "Incorrect password for existing account." });
      return;
    }
    user.isAdmin = true;
  } else {
    const nextUserId = Math.max(0, ...store.users.map((u) => u.id)) + 1;
    user = {
      id: nextUserId,
      email: cleanedEmail,
      passwordHash: hashPassword(password),
      fullName:
        typeof fullName === "string" && fullName.trim().length >= 2
          ? fullName.trim().slice(0, 80)
          : "Campus Admin",
      department: "CSE",
      semester: 8,
      bio: "Campus SkillLoop Administrator",
      availability: [],
      consentGiven: true,
      isAdmin: true,
      joinedAt: new Date().toISOString().slice(0, 10),
    };
    store.users.push(user);
  }

  saveStore();
  const token = signToken(user.id);
  const accepted = getAcceptedPeersFor(user.id);
  res.json({
    token,
    user: sanitizePublicUser(user, user.id, true, accepted),
  });
});

// --- Workspace Bootstrap (Authenticated) ---
app.get("/api/workspace", requireAuth, (req: AuthedRequest, res) => {
  const me = req.authUser!;
  const accepted = getAcceptedPeersFor(me.id);

  const users = store.users.map((u) =>
    sanitizePublicUser(u, me.id, me.isAdmin, accepted)
  );
  const requests = me.isAdmin
    ? store.requests
    : store.requests.filter(
        (r) => r.senderId === me.id || r.receiverId === me.id
      );
  const messages = store.messages.filter(
    (m) => m.senderId === me.id || m.receiverId === me.id
  );
  const reports = me.isAdmin
    ? store.reports
    : store.reports.filter((rep) => rep.reporterId === me.id);

  res.json({
    currentUserId: me.id,
    users,
    skills: store.skills,
    requests,
    messages,
    reports,
    onlineUserIds: getOnlineUserIds(),
  });
});

// --- Profile & Skills ---
app.put("/api/me", requireAuth, (req: AuthedRequest, res) => {
  const me = req.authUser!;
  const { fullName, department, semester, bio, availability } = req.body as {
    fullName?: unknown;
    department?: unknown;
    semester?: unknown;
    bio?: unknown;
    availability?: unknown;
  };

  if (typeof fullName === "string" && fullName.trim().length >= 2) {
    me.fullName = fullName.trim().slice(0, 80);
  }
  if (typeof department === "string" && VALID_DEPARTMENTS.has(department as Department)) {
    me.department = department as Department;
  }
  const semNum = Number(semester);
  if (Number.isInteger(semNum) && semNum >= 1 && semNum <= 8) {
    me.semester = semNum;
  }
  if (typeof bio === "string") {
    me.bio = bio.trim().slice(0, 400);
  }
  if (Array.isArray(availability)) {
    me.availability = availability
      .filter((s): s is string => typeof s === "string")
      .map((s) => s.trim().slice(0, 50))
      .slice(0, 10);
  }

  saveStore();
  broadcastEvent({ type: "directory:updated" });
  res.json({ ok: true });
});

app.delete("/api/me", requireAuth, (req: AuthedRequest, res) => {
  const uid = req.authUser!.id;
  store.users = store.users.filter((u) => u.id !== uid);
  store.skills = store.skills.filter((s) => s.userId !== uid);
  store.requests = store.requests.filter(
    (r) => r.senderId !== uid && r.receiverId !== uid
  );
  store.messages = store.messages.filter(
    (m) => m.senderId !== uid && m.receiverId !== uid
  );
  store.reports = store.reports.filter(
    (rep) => rep.reporterId !== uid && rep.reportedUserId !== uid
  );
  saveStore();

  const socks = socketsByUser.get(uid);
  if (socks) {
    for (const s of socks) s.close();
    socketsByUser.delete(uid);
  }
  broadcastEvent({
    type: "presence:update",
    onlineUserIds: getOnlineUserIds(),
  });
  broadcastEvent({ type: "directory:updated" });
  res.json({ ok: true });
});

app.post("/api/skills", requireAuth, (req: AuthedRequest, res) => {
  const me = req.authUser!;
  const { skillName, skillType, proficiency } = req.body as {
    skillName?: unknown;
    skillType?: unknown;
    proficiency?: unknown;
  };
  if (typeof skillName !== "string" || !skillName.trim()) {
    res.status(400).json({ error: "Skill name is required." });
    return;
  }
  if (skillType !== "offer" && skillType !== "want") {
    res.status(400).json({ error: "Skill role must be offer or want." });
    return;
  }
  const prof: Proficiency =
    typeof proficiency === "string" && VALID_PROFICIENCIES.has(proficiency as Proficiency)
      ? (proficiency as Proficiency)
      : "Intermediate";

  const clean = skillName.trim().replace(/\s+/g, " ").slice(0, 80);
  const norm = normalizeSkill(clean) || clean.toLowerCase();
  const duplicate = store.skills.some(
    (s) =>
      s.userId === me.id &&
      s.normalizedName === norm &&
      s.skillType === skillType
  );
  if (duplicate) {
    res.status(409).json({ error: `"${clean}" is already listed under your ${skillType} skills.` });
    return;
  }

  const nextId = Math.max(0, ...store.skills.map((s) => s.id)) + 1;
  const created: StoredSkill = {
    id: nextId,
    userId: me.id,
    skillName: clean,
    normalizedName: norm,
    skillType,
    proficiency: skillType === "offer" ? prof : "Beginner",
    isVerified: false,
    quizScore: null,
  };
  store.skills.push(created);
  saveStore();
  broadcastEvent({ type: "directory:updated" });
  res.status(201).json({ skill: created });
});

app.delete("/api/skills/:id", requireAuth, (req: AuthedRequest, res) => {
  const me = req.authUser!;
  const skillId = Number(req.params.id);
  const target = store.skills.find((s) => s.id === skillId);
  if (!target) {
    res.status(404).json({ error: "Skill not found." });
    return;
  }
  if (target.userId !== me.id && !me.isAdmin) {
    res.status(403).json({ error: "Not authorized to remove this skill." });
    return;
  }
  store.skills = store.skills.filter((s) => s.id !== skillId);
  saveStore();
  broadcastEvent({ type: "directory:updated" });
  res.json({ ok: true });
});

app.post("/api/quizzes/complete", requireAuth, (req: AuthedRequest, res) => {
  const me = req.authUser!;
  const { slug, score } = req.body as { slug?: unknown; score?: unknown };
  const numScore = Number(score);
  if (typeof slug !== "string" || !QUIZ_ALIASES[slug] || !Number.isInteger(numScore) || numScore < 0 || numScore > 5) {
    res.status(400).json({ error: "Invalid quiz submission." });
    return;
  }

  const passed = numScore >= 4;
  const aliases = new Set(QUIZ_ALIASES[slug]);
  const verifiedNames: string[] = [];

  store.skills = store.skills.map((sk) => {
    if (sk.userId === me.id && sk.skillType === "offer" && aliases.has(sk.normalizedName)) {
      if (passed) verifiedNames.push(sk.skillName);
      return {
        ...sk,
        quizScore: Math.max(sk.quizScore ?? 0, numScore),
        isVerified: passed ? true : sk.isVerified,
      };
    }
    return sk;
  });

  saveStore();
  broadcastEvent({ type: "directory:updated" });
  res.json({ passed, verifiedNames });
});

// --- Exchange Requests & Swap Cards ---
app.post("/api/requests", requireAuth, (req: AuthedRequest, res) => {
  const me = req.authUser!;
  const { receiverId, offeredSkill, wantedSkill, proposedSlot, message } =
    req.body as {
      receiverId?: unknown;
      offeredSkill?: unknown;
      wantedSkill?: unknown;
      proposedSlot?: unknown;
      message?: unknown;
    };

  const rId = Number(receiverId);
  const receiver = store.users.find((u) => u.id === rId && !u.isAdmin);
  if (!receiver || receiver.id === me.id) {
    res.status(400).json({ error: "Valid recipient student is required." });
    return;
  }
  if (typeof offeredSkill !== "string" || !offeredSkill.trim() || typeof wantedSkill !== "string" || !wantedSkill.trim()) {
    res.status(400).json({ error: "Offered and wanted skills are required." });
    return;
  }

  const cleanOffer = offeredSkill.trim().slice(0, 80);
  const cleanWant = wantedSkill.trim().slice(0, 80);
  const cleanSlot =
    typeof proposedSlot === "string" && proposedSlot.trim()
      ? proposedSlot.trim().slice(0, 60)
      : "Flexible Slot";
  const cleanMsg =
    typeof message === "string" ? message.trim().slice(0, 500) : "";

  const duplicate = store.requests.some(
    (r) =>
      r.senderId === me.id &&
      r.receiverId === rId &&
      r.wantedSkill.toLowerCase() === cleanWant.toLowerCase() &&
      r.status === "pending"
  );
  if (duplicate) {
    res.status(409).json({ error: "You already have a pending swap request for that skill with this peer." });
    return;
  }

  const nextReqId = Math.max(0, ...store.requests.map((r) => r.id)) + 1;
  const createdReq: StoredRequest = {
    id: nextReqId,
    senderId: me.id,
    receiverId: rId,
    offeredSkill: cleanOffer,
    wantedSkill: cleanWant,
    proposedSlot: cleanSlot,
    message: cleanMsg || `Hey! Would love to swap ${cleanOffer} for ${cleanWant}.`,
    status: "pending",
    rating: null,
    feedback: "",
    createdAt: new Date().toISOString().slice(0, 10),
  };
  store.requests.unshift(createdReq);

  const nextMsgId = Math.max(0, ...store.messages.map((m) => m.id)) + 1;
  const dmCard: StoredMessage = {
    id: nextMsgId,
    senderId: me.id,
    receiverId: rId,
    kind: "swap_request",
    text: createdReq.message,
    requestId: createdReq.id,
    offeredSkill: cleanOffer,
    wantedSkill: cleanWant,
    proposedSlot: cleanSlot,
    createdAt: new Date().toISOString(),
    readAt: null,
  };
  store.messages.push(dmCard);
  saveStore();

  broadcastEvent({ type: "workspace:sync" }, [me.id, rId]);
  broadcastEvent({ type: "dm:new", message: dmCard }, [me.id, rId]);
  res.status(201).json({ request: createdReq, message: dmCard });
});

app.patch("/api/requests/:id", requireAuth, (req: AuthedRequest, res) => {
  const me = req.authUser!;
  const reqId = Number(req.params.id);
  const target = store.requests.find((r) => r.id === reqId);
  if (!target) {
    res.status(404).json({ error: "Exchange request not found." });
    return;
  }

  const { action, slot, rating, feedback } = req.body as {
    action?: unknown;
    slot?: unknown;
    rating?: unknown;
    feedback?: unknown;
  };

  if (action === "accept" || action === "reject") {
    if (target.receiverId !== me.id) {
      res.status(403).json({ error: "Only the recipient can accept or decline this request." });
      return;
    }
    if (target.status !== "pending") {
      res.status(400).json({ error: "This request has already been processed." });
      return;
    }
    target.status = action === "accept" ? "accepted" : "rejected";
    if (typeof slot === "string" && slot.trim()) {
      target.proposedSlot = slot.trim().slice(0, 60);
    }

    const nextMsgId = Math.max(0, ...store.messages.map((m) => m.id)) + 1;
    const statusNote: StoredMessage = {
      id: nextMsgId,
      senderId: me.id,
      receiverId: target.senderId,
      kind: "text",
      text:
        action === "accept"
          ? `Accepted skill swap (${target.offeredSkill} ↔ ${target.wantedSkill}) for ${target.proposedSlot}. Let's start learning!`
          : `Declined the swap request for ${target.wantedSkill}.`,
      createdAt: new Date().toISOString(),
      readAt: null,
    };
    store.messages.push(statusNote);
    saveStore();
    broadcastEvent({ type: "workspace:sync" }, [target.senderId, target.receiverId]);
    broadcastEvent({ type: "dm:new", message: statusNote }, [target.senderId, target.receiverId]);
    res.json({ request: target });
    return;
  }

  if (action === "complete") {
    if (target.senderId !== me.id && target.receiverId !== me.id) {
      res.status(403).json({ error: "Not authorized." });
      return;
    }
    if (target.status !== "accepted") {
      res.status(400).json({ error: "Only accepted sessions can be completed." });
      return;
    }
    target.status = "completed";
    saveStore();
    broadcastEvent({ type: "workspace:sync" }, [target.senderId, target.receiverId]);
    res.json({ request: target });
    return;
  }

  if (action === "rate") {
    if (target.senderId !== me.id && target.receiverId !== me.id) {
      res.status(403).json({ error: "Not authorized." });
      return;
    }
    if (target.status !== "completed") {
      res.status(400).json({ error: "Complete the session before rating." });
      return;
    }
    const rNum = Number(rating);
    if (!Number.isInteger(rNum) || rNum < 1 || rNum > 5) {
      res.status(400).json({ error: "Rating must be between 1 and 5." });
      return;
    }
    target.rating = rNum;
    target.feedback =
      typeof feedback === "string" ? feedback.trim().slice(0, 400) : "";
    saveStore();
    broadcastEvent({ type: "workspace:sync" }, [target.senderId, target.receiverId]);
    res.json({ request: target });
    return;
  }

  res.status(400).json({ error: "Unknown action." });
});

// --- WhatsApp-Style Real-Time Direct Messages ---
app.post("/api/messages", requireAuth, (req: AuthedRequest, res) => {
  const me = req.authUser!;
  const { receiverId, kind, text, resourceTitle, resourceUrl } = req.body as {
    receiverId?: unknown;
    kind?: unknown;
    text?: unknown;
    resourceTitle?: unknown;
    resourceUrl?: unknown;
  };

  const rId = Number(receiverId);
  const receiver = store.users.find((u) => u.id === rId && u.id !== me.id);
  if (!receiver) {
    res.status(400).json({ error: "Valid recipient user is required." });
    return;
  }
  if (typeof text !== "string" || !text.trim()) {
    res.status(400).json({ error: "Message text cannot be empty." });
    return;
  }

  const msgKind: ChatMessageKind =
    kind === "doubt" || kind === "resource" ? kind : "text";

  const safeUrl = validateSafeUrl(resourceUrl);
  if (typeof resourceUrl === "string" && resourceUrl.trim() && !safeUrl) {
    res.status(400).json({ error: "Resource links must start with http:// or https://." });
    return;
  }

  const nextId = Math.max(0, ...store.messages.map((m) => m.id)) + 1;
  const created: StoredMessage = {
    id: nextId,
    senderId: me.id,
    receiverId: rId,
    kind: msgKind,
    text: text.trim().slice(0, 2000),
    resourceTitle:
      typeof resourceTitle === "string" && resourceTitle.trim()
        ? resourceTitle.trim().slice(0, 120)
        : undefined,
    resourceUrl: safeUrl,
    createdAt: new Date().toISOString(),
    readAt: null,
  };
  store.messages.push(created);
  saveStore();

  broadcastEvent({ type: "dm:new", message: created }, [me.id, rId]);
  res.status(201).json({ message: created });
});

app.post("/api/messages/:peerId/read", requireAuth, (req: AuthedRequest, res) => {
  const me = req.authUser!;
  const peerId = Number(req.params.peerId);
  if (!Number.isInteger(peerId)) {
    res.status(400).json({ error: "Invalid peer id." });
    return;
  }
  const now = new Date().toISOString();
  let updated = false;
  store.messages = store.messages.map((m) => {
    if (m.senderId === peerId && m.receiverId === me.id && !m.readAt) {
      updated = true;
      return { ...m, readAt: now };
    }
    return m;
  });
  if (updated) {
    saveStore();
    broadcastEvent(
      { type: "dm:read", readerId: me.id, peerId, readAt: now },
      [peerId, me.id]
    );
  }
  res.json({ ok: true });
});

// --- Moderation & Admin ---
app.post("/api/reports", requireAuth, (req: AuthedRequest, res) => {
  const me = req.authUser!;
  const { reportedUserId, reason } = req.body as {
    reportedUserId?: unknown;
    reason?: unknown;
  };
  if (typeof reason !== "string" || reason.trim().length < 3) {
    res.status(400).json({ error: "Please describe the issue." });
    return;
  }
  const nextId = Math.max(0, ...store.reports.map((r) => r.id)) + 1;
  const created: StoredReport = {
    id: nextId,
    reporterId: me.id,
    reportedUserId: typeof reportedUserId === "number" ? reportedUserId : null,
    reason: reason.trim().slice(0, 500),
    status: "open",
    adminNotes: "",
    createdAt: new Date().toISOString().slice(0, 10),
  };
  store.reports.unshift(created);
  saveStore();
  res.status(201).json({ report: created });
});

app.patch("/api/admin/reports/:id", requireAuth, (req: AuthedRequest, res) => {
  const me = req.authUser!;
  if (!me.isAdmin) {
    res.status(403).json({ error: "Admin access required." });
    return;
  }
  const repId = Number(req.params.id);
  const target = store.reports.find((r) => r.id === repId);
  if (!target) {
    res.status(404).json({ error: "Report not found." });
    return;
  }
  const { status, adminNotes } = req.body as {
    status?: unknown;
    adminNotes?: unknown;
  };
  if (status === "open" || status === "resolved" || status === "dismissed") {
    target.status = status;
  }
  if (typeof adminNotes === "string") {
    target.adminNotes = adminNotes.trim().slice(0, 300);
  }
  saveStore();
  res.json({ report: target });
});

app.delete("/api/admin/users/:id", requireAuth, (req: AuthedRequest, res) => {
  const me = req.authUser!;
  if (!me.isAdmin) {
    res.status(403).json({ error: "Admin access required." });
    return;
  }
  const uid = Number(req.params.id);
  if (uid === me.id) {
    res.status(400).json({ error: "Cannot delete your own active admin account here." });
    return;
  }
  store.users = store.users.filter((u) => u.id !== uid);
  store.skills = store.skills.filter((s) => s.userId !== uid);
  store.requests = store.requests.filter(
    (r) => r.senderId !== uid && r.receiverId !== uid
  );
  store.messages = store.messages.filter(
    (m) => m.senderId !== uid && m.receiverId !== uid
  );
  store.reports = store.reports.filter(
    (rep) => rep.reporterId !== uid && rep.reportedUserId !== uid
  );
  saveStore();
  broadcastEvent({ type: "directory:updated" });
  res.json({ ok: true });
});

async function startServer() {
  const PORT = Number(process.env.PORT || 3000);

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.resolve(distDir, "index.html"));
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`SkillLoop server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
