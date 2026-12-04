import { useState } from "react";
import { Menu, MessageCircle, X } from "lucide-react";
import { NavView, UserProfile } from "../types/skillloop";

interface NavbarProps {
  currentUser: UserProfile | null;
  activeView: NavView;
  unreadChatCount: number;
  onNavigate: (view: NavView) => void;
  onLogout: () => void;
}

export function Navbar({
  currentUser,
  activeView,
  unreadChatCount,
  onNavigate,
  onLogout,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (view: NavView) => {
    onNavigate(view);
    setMobileOpen(false);
  };

  const navLinks: { label: string; view: NavView; badge?: number }[] = currentUser
    ? [
        { label: "Dashboard", view: "dashboard" },
        { label: "Chats", view: "chats", badge: unreadChatCount },
        { label: "AI Matches", view: "matches" },
        { label: "Branch Courses", view: "courses" },
        { label: "Requests", view: "requests" },
        { label: "Network", view: "network" },
        { label: "Progress", view: "progress" },
        ...(currentUser.isAdmin
          ? [{ label: "Admin", view: "admin" as NavView }]
          : []),
      ]
    : [
        { label: "How It Works", view: "landing" },
        { label: "Sign In", view: "login" },
      ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
        <button
          type="button"
          onClick={() => handleNav(currentUser ? "dashboard" : "landing")}
          className="shrink-0 whitespace-nowrap font-display text-xl font-bold tracking-tight text-slate-900"
        >
          Skill<span className="text-[#0D9488]">Loop</span>
        </button>

        <nav
          className="hidden items-center gap-5 lg:flex"
          aria-label="Primary Navigation"
        >
          {navLinks.map((item) => {
            const isActive =
              activeView === item.view ||
              (item.view === "requests" && activeView === "sessions") ||
              (item.view === "progress" && activeView === "quizzes");
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => handleNav(item.view)}
                className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 py-1 text-sm font-medium transition-colors ${
                  isActive
                    ? "border-[#3730A3] text-[#3730A3]"
                    : "border-transparent text-slate-600 hover:text-[#3730A3]"
                }`}
              >
                {item.view === "chats" && (
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{item.label}</span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#0D9488] px-1 text-[10px] font-bold text-white tabular-nums">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="hidden shrink-0 items-center gap-3 lg:flex">
          {currentUser ? (
            <>
              <button
                type="button"
                onClick={() => handleNav("profile")}
                className="shrink-0 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50"
              >
                My Profile
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="shrink-0 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
              >
                Sign Out
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => handleNav("register")}
              className="shrink-0 whitespace-nowrap rounded-lg bg-[#3730A3] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#312E81]"
            >
              Join Free
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
          className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-800 lg:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-2">
            {currentUser ? (
              <>
                {(
                  [
                    ["Dashboard", "dashboard"],
                    [
                      unreadChatCount > 0
                        ? `Chats (${unreadChatCount} unread)`
                        : "Chats",
                      "chats",
                    ],
                    ["AI Matches", "matches"],
                    ["Branch Courses", "courses"],
                    ["My Profile", "profile"],
                    ["Requests", "requests"],
                    ["Sessions", "sessions"],
                    ["Skill Quizzes", "quizzes"],
                    ["Progress & Badges", "progress"],
                    ["Network Graph", "network"],
                  ] as [string, NavView][]
                ).map(([label, view]) => (
                  <button
                    key={view}
                    type="button"
                    onClick={() => handleNav(view)}
                    className={`rounded-lg px-3 py-2 text-left text-sm font-medium ${
                      activeView === view
                        ? "bg-indigo-50 text-[#3730A3]"
                        : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {label}
                  </button>
                ))}
                {currentUser.isAdmin && (
                  <button
                    type="button"
                    onClick={() => handleNav("admin")}
                    className="rounded-lg px-3 py-2 text-left text-sm font-medium text-[#3730A3] hover:bg-indigo-50"
                  >
                    Admin Console
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onLogout();
                  }}
                  className="mt-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-800"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleNav("login")}
                  className="rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-700"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => handleNav("register")}
                  className="rounded-lg bg-[#3730A3] px-3 py-2 text-center text-sm font-semibold text-white"
                >
                  Join Free
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
