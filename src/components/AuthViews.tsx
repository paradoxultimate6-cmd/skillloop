import { FormEvent, useState } from "react";
import { BTECH_BRANCHES, getBranchCatalog } from "../data/btechCourses";
import { ALLOWED_EMAIL_DOMAIN, DEPARTMENTS } from "../ml/engine";
import { Department, NavView } from "../types/skillloop";

interface LoginViewProps {
  hasAdmin: boolean;
  envAdminConfigured: boolean;
  onLogin: (email: string, password: string) => Promise<string | null>;
  onSetupAdmin: (payload: {
    fullName: string;
    email: string;
    password: string;
    passcode: string;
  }) => Promise<string | null>;
  onNavigate: (view: NavView) => void;
  onSelectBranchForSignup: (branch: Department) => void;
}

export function LoginView({
  hasAdmin,
  envAdminConfigured,
  onLogin,
  onSetupAdmin,
  onNavigate,
  onSelectBranchForSignup,
}: LoginViewProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [adminName, setAdminName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [adminPasscode, setAdminPasscode] = useState("");

  const [previewBranch, setPreviewBranch] = useState<Department>("CSE");
  const branchCatalog = getBranchCatalog(previewBranch);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const err = await onLogin(email, password);
    setSubmitting(false);
    if (err) setError(err);
  };

  const handleAdminSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const err = await onSetupAdmin({
      fullName: adminName,
      email: adminEmail,
      password: adminPassword,
      passcode: adminPasscode,
    });
    setSubmitting(false);
    if (err) setError(err);
  };

  return (
    <div className="mx-auto grid max-w-6xl gap-8 pt-2 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <div className="rounded-xl border border-slate-200 bg-white p-7 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h1 className="font-display text-2xl font-bold text-slate-900">
              {showAdminPanel ? "Campus Admin Access" : "Sign In to SkillLoop"}
            </h1>
            <button
              type="button"
              onClick={() => {
                setShowAdminPanel((p) => !p);
                setError(null);
              }}
              className="text-xs font-semibold text-[#3730A3] hover:underline"
            >
              {showAdminPanel ? "Student Sign In" : "Admin Access"}
            </button>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Connect with real B.Tech peers using your{" "}
            <strong>@{ALLOWED_EMAIL_DOMAIN}</strong> account.
          </p>

          {error && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              {error}
            </div>
          )}

          {showAdminPanel ? (
            <form onSubmit={handleAdminSubmit} className="mt-5 space-y-4">
              <p className="rounded-lg border border-indigo-100 bg-indigo-50/70 p-3 text-xs text-slate-700">
                {envAdminConfigured
                  ? "Enter your email, password, and configured ADMIN_PASSCODE to open the moderation console."
                  : hasAdmin
                    ? "An administrator has already claimed access. Sign in via Student Sign In with that admin account."
                    : "First-run setup: claim the Campus Admin role for this workspace using your own email and chosen password."}
              </p>

              {!hasAdmin && !envAdminConfigured && (
                <div>
                  <label className="block text-sm font-semibold text-slate-800">
                    Admin Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    placeholder="e.g. Coordinator Name"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#3730A3] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-slate-800">
                  Admin Email
                </label>
                <input
                  type="email"
                  required
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder={`admin@${ALLOWED_EMAIL_DOMAIN}`}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#3730A3] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#3730A3] focus:outline-none"
                />
              </div>

              {envAdminConfigured && (
                <div>
                  <label className="block text-sm font-semibold text-slate-800">
                    Admin Passcode
                  </label>
                  <input
                    type="password"
                    required
                    value={adminPasscode}
                    onChange={(e) => setAdminPasscode(e.target.value)}
                    placeholder="Enter ADMIN_PASSCODE"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#3730A3] focus:outline-none"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || (hasAdmin && !envAdminConfigured)}
                className="w-full rounded-lg bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#312E81] disabled:opacity-50"
              >
                {submitting ? "Verifying..." : "Continue as Admin"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={`yourname@${ALLOWED_EMAIL_DOMAIN}`}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#3730A3] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#3730A3] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#312E81] disabled:opacity-50"
              >
                {submitting ? "Signing In..." : "Sign In"}
              </button>
            </form>
          )}

          <p className="mt-5 text-center text-sm text-slate-600">
            New student on SkillLoop?{" "}
            <button
              type="button"
              onClick={() => onNavigate("register")}
              className="font-semibold text-[#3730A3] hover:underline"
            >
              Create your account
            </button>
          </p>
        </div>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Explore B.Tech Branches &amp; Skill Courses
            </h2>
            <p className="text-xs text-slate-600">
              Upgrade your technical skills across {BTECH_BRANCHES.length} B.Tech
              branches via peer swaps &amp; live doubt-solving DMs.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSelectBranchForSignup(branchCatalog.code)}
            className="rounded-lg bg-[#0D9488] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F766E]"
          >
            Join {branchCatalog.code} &rarr;
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {BTECH_BRANCHES.map((b) => {
            const active = b.code === previewBranch;
            return (
              <button
                key={b.code}
                type="button"
                onClick={() => setPreviewBranch(b.code)}
                className={`rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors ${
                  active
                    ? "border-[#3730A3] bg-[#3730A3] text-white"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {b.code}
              </button>
            );
          })}
        </div>

        <div className="mt-5">
          <div className="text-sm font-semibold text-slate-900">
            {branchCatalog.code} — {branchCatalog.fullName}
          </div>
          <p className="mt-0.5 text-xs text-slate-600">{branchCatalog.focus}</p>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {branchCatalog.courses.map((c) => (
              <div
                key={c.id}
                className="rounded-lg border border-slate-200 bg-slate-50/70 p-3"
              >
                <div className="flex items-center justify-between text-[11px] font-semibold">
                  <span className="text-[#3730A3]">{c.category}</span>
                  <span className="text-slate-500">{c.level}</span>
                </div>
                <div className="mt-1 text-sm font-semibold text-slate-900">
                  {c.title}
                </div>
                <p className="mt-1 text-xs text-slate-600">{c.summary}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

interface RegisterViewProps {
  initialBranch?: Department;
  onRegister: (payload: {
    fullName: string;
    email: string;
    department: Department;
    semester: number;
    password: string;
    consentGiven: boolean;
    teachCourses: string[];
    learnCourses: string[];
  }) => Promise<string | null>;
  onNavigate: (view: NavView) => void;
}

export function RegisterView({
  initialBranch = "CSE",
  onRegister,
  onNavigate,
}: RegisterViewProps) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [department, setDepartment] = useState<Department>(initialBranch);
  const [semester, setSemester] = useState(4);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [consentGiven, setConsentGiven] = useState(false);
  const [teachCourses, setTeachCourses] = useState<string[]>([]);
  const [learnCourses, setLearnCourses] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const branchCatalog = getBranchCatalog(department);

  const toggleCourse = (
    title: string,
    list: string[],
    setList: (next: string[]) => void
  ) => {
    if (list.includes(title)) {
      setList(list.filter((t) => t !== title));
    } else if (list.length < 5) {
      setList([...list, title]);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setError(null);
    setSubmitting(true);
    const err = await onRegister({
      fullName,
      email,
      department,
      semester,
      password,
      consentGiven,
      teachCourses,
      learnCourses,
    });
    setSubmitting(false);
    if (err) setError(err);
  };

  return (
    <div className="mx-auto max-w-2xl pt-2">
      <div className="rounded-xl border border-slate-200 bg-white p-7 shadow-sm">
        <h1 className="font-display text-2xl font-bold text-slate-900">
          Create Your SkillLoop Account
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Join real peers across all B.Tech branches using your{" "}
          <strong>@{ALLOWED_EMAIL_DOMAIN}</strong> email.
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-semibold text-slate-800">
                Full Name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#3730A3] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-800">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={`yourname@${ALLOWED_EMAIL_DOMAIN}`}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#3730A3] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-semibold text-slate-800">
                B.Tech Branch
              </label>
              <select
                value={department}
                onChange={(e) => {
                  setDepartment(e.target.value as Department);
                  setTeachCourses([]);
                  setLearnCourses([]);
                }}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-[#3730A3] focus:outline-none"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-800">
                Semester
              </label>
              <select
                value={semester}
                onChange={(e) => setSemester(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-[#3730A3] focus:outline-none"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                  <option key={s} value={s}>
                    Semester {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="text-xs font-bold uppercase tracking-wide text-[#3730A3]">
              {branchCatalog.code} Course Track Selection (Optional)
            </div>
            <p className="mt-0.5 text-xs text-slate-600">
              Pick courses from {branchCatalog.fullName} you can help peers with
              or want to upgrade next.
            </p>

            <div className="mt-3 space-y-2.5">
              {branchCatalog.courses.map((course) => {
                const isTeach = teachCourses.includes(course.title);
                const isLearn = learnCourses.includes(course.title);
                return (
                  <div
                    key={course.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-slate-900">
                        {course.title}
                      </span>{" "}
                      <span className="text-slate-500">· {course.level}</span>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          toggleCourse(course.title, teachCourses, setTeachCourses)
                        }
                        className={`rounded-md px-2.5 py-1 font-semibold transition-colors ${
                          isTeach
                            ? "bg-[#3730A3] text-white"
                            : "border border-slate-300 text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {isTeach ? "Teaching ✓" : "+ Teach"}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          toggleCourse(course.title, learnCourses, setLearnCourses)
                        }
                        className={`rounded-md px-2.5 py-1 font-semibold transition-colors ${
                          isLearn
                            ? "bg-[#0D9488] text-white"
                            : "border border-slate-300 text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {isLearn ? "Learning ✓" : "+ Learn"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-semibold text-slate-800">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 6 characters"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#3730A3] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-800">
                Confirm Password
              </label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#3730A3] focus:outline-none"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 text-sm text-slate-600">
            <input
              type="checkbox"
              checked={consentGiven}
              onChange={(e) => setConsentGiven(e.target.checked)}
              className="mt-1 h-4 w-4 accent-[#3730A3]"
            />
            <span>
              I consent to SkillLoop storing my profile, branch courses, and
              availability for peer matching and chat, and I understand I can
              permanently delete my account and data at any time.
            </span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#312E81] disabled:opacity-50"
          >
            {submitting ? "Creating Account..." : "Create Account & Enter"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-600">
          Already registered?{" "}
          <button
            type="button"
            onClick={() => onNavigate("login")}
            className="font-semibold text-[#3730A3] hover:underline"
          >
            Sign in here
          </button>
        </p>
      </div>
    </div>
  );
}
