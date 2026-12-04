import { FormEvent, useState } from "react";
import {
  AVAILABILITY_SLOTS,
  DEPARTMENTS,
  PROFICIENCY_LEVELS,
} from "../ml/engine";
import {
  Department,
  ExchangeRequest,
  Proficiency,
  SkillRole,
  UserProfile,
  UserSkill,
} from "../types/skillloop";

interface ProfileViewProps {
  currentUser: UserProfile;
  skills: UserSkill[];
  onSaveProfile: (updates: {
    fullName: string;
    department: Department;
    semester: number;
    bio: string;
    availability: string[];
  }) => void;
  onAddSkill: (
    skillName: string,
    skillType: SkillRole,
    proficiency: Proficiency
  ) => void;
  onDeleteSkill: (skillId: number) => void;
  onDeleteAccount: () => void;
}

export function ProfileView({
  currentUser,
  skills,
  onSaveProfile,
  onAddSkill,
  onDeleteSkill,
  onDeleteAccount,
}: ProfileViewProps) {
  const [fullName, setFullName] = useState(currentUser.fullName);
  const [department, setDepartment] = useState<Department>(
    currentUser.department
  );
  const [semester, setSemester] = useState(currentUser.semester);
  const [bio, setBio] = useState(currentUser.bio);
  const [availability, setAvailability] = useState<string[]>(
    currentUser.availability
  );

  const [newSkillName, setNewSkillName] = useState("");
  const [newSkillType, setNewSkillType] = useState<SkillRole>("offer");
  const [newProficiency, setNewProficiency] =
    useState<Proficiency>("Intermediate");
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const offered = skills.filter(
    (s) => s.userId === currentUser.id && s.skillType === "offer"
  );
  const wanted = skills.filter(
    (s) => s.userId === currentUser.id && s.skillType === "want"
  );

  const toggleSlot = (slot: string) => {
    setAvailability((prev) =>
      prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot]
    );
  };

  const handleProfileSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSaveProfile({ fullName, department, semester, bio, availability });
  };

  const handleAddSkillSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!newSkillName.trim()) return;
    onAddSkill(newSkillName, newSkillType, newProficiency);
    setNewSkillName("");
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
          My Profile &amp; Skills
        </h1>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-600">
          <span>{currentUser.email}</span>
          <span aria-hidden="true">·</span>
          <span>{currentUser.department}</span>
          <span aria-hidden="true">·</span>
          <span>Semester {currentUser.semester}</span>
        </div>
      </div>

      <div className="grid items-start gap-7 lg:grid-cols-12">
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
          <div className="border-b border-slate-200 pb-4">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Student Details &amp; Availability
            </h2>
            <p className="text-sm text-slate-600">
              Keep your B.Tech branch, bio, and weekly time slots accurate.
            </p>
          </div>

          <form onSubmit={handleProfileSubmit} className="mt-5 space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-800">
                Full Name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#3730A3] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-slate-800">
                  B.Tech Branch
                </label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value as Department)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#3730A3] focus:outline-none"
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
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#3730A3] focus:outline-none"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                    <option key={s} value={s}>
                      Semester {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-800">
                Short Bio
              </label>
              <textarea
                rows={3}
                maxLength={400}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Share what you enjoy building or learning..."
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#3730A3] focus:outline-none"
              />
            </div>

            <div>
              <span className="block text-sm font-semibold text-slate-800">
                Weekly Availability Slots
              </span>
              <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
                {AVAILABILITY_SLOTS.map((slot) => (
                  <label
                    key={slot}
                    className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700"
                  >
                    <input
                      type="checkbox"
                      checked={availability.includes(slot)}
                      onChange={() => toggleSlot(slot)}
                      className="h-4 w-4 accent-[#0D9488]"
                    />
                    <span>{slot}</span>
                  </label>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="rounded-lg bg-[#3730A3] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#312E81]"
            >
              Save Profile
            </button>
          </form>
        </section>

        <div className="space-y-6 lg:col-span-5">
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="border-b border-slate-200 pb-3">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Add a Skill or Course
              </h2>
              <p className="text-xs text-slate-600">
                Messy inputs (e.g. &quot;Embedded-C&quot;, &quot;ROS2&quot;,
                &quot;PyTorch&quot;) are normalized automatically.
              </p>
            </div>
            <form onSubmit={handleAddSkillSubmit} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-800">
                  Skill / Course Name
                </label>
                <input
                  type="text"
                  required
                  value={newSkillName}
                  onChange={(e) => setNewSkillName(e.target.value)}
                  placeholder="e.g. Python, ROS2, Verilog, PyTorch"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#3730A3] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-800">
                    Role
                  </label>
                  <select
                    value={newSkillType}
                    onChange={(e) => setNewSkillType(e.target.value as SkillRole)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm"
                  >
                    <option value="offer">Skill I Teach</option>
                    <option value="want">Skill I Want</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-800">
                    Proficiency
                  </label>
                  <select
                    value={newProficiency}
                    onChange={(e) =>
                      setNewProficiency(e.target.value as Proficiency)
                    }
                    disabled={newSkillType === "want"}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm disabled:bg-slate-100"
                  >
                    {PROFICIENCY_LEVELS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="rounded-lg bg-[#0D9488] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F766E]"
              >
                Add Skill
              </button>
            </form>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Skills I Teach ({offered.length})
            </h2>
            {offered.length > 0 ? (
              <ul className="mt-3 divide-y divide-slate-200">
                {offered.map((sk) => (
                  <li
                    key={sk.id}
                    className="flex items-center justify-between py-2.5 text-sm"
                  >
                    <div>
                      <div className="font-semibold text-slate-900">
                        {sk.skillName}
                      </div>
                      <div className="text-xs text-slate-500">
                        {sk.proficiency} ·{" "}
                        <span
                          className={
                            sk.isVerified
                              ? "font-semibold text-[#0D9488]"
                              : "text-slate-500"
                          }
                        >
                          {sk.isVerified ? "Verified" : "Self-Reported"}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteSkill(sk.id)}
                      className="rounded-md px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-red-700"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-slate-500">
                No offered skills added yet.
              </p>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Skills I Want to Learn ({wanted.length})
            </h2>
            {wanted.length > 0 ? (
              <ul className="mt-3 divide-y divide-slate-200">
                {wanted.map((sk) => (
                  <li
                    key={sk.id}
                    className="flex items-center justify-between py-2.5 text-sm"
                  >
                    <span className="font-semibold text-slate-900">
                      {sk.skillName}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteSkill(sk.id)}
                      className="rounded-md px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-red-700"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-slate-500">
                No wanted skills added yet.
              </p>
            )}
          </section>
        </div>
      </div>

      <section className="rounded-xl border border-red-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-red-700">
              Delete My Account &amp; Data
            </h2>
            <p className="text-sm text-slate-600">
              Permanently erase your profile, skills, exchange requests, chat
              messages, and reports. This action cascades immediately.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowDeleteModal(true)}
            className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
          >
            Delete My Account &amp; Data
          </button>
        </div>
      </section>

      {showDeleteModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <h3 className="font-display text-lg font-bold text-red-700">
              Confirm Permanent Deletion
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Are you sure you want to permanently delete your SkillLoop account
              and all associated skills, chats, and session history?
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false);
                  onDeleteAccount();
                }}
                className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
              >
                Yes, Delete Everything
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface StudentDetailViewProps {
  viewer: UserProfile;
  student: UserProfile;
  skills: UserSkill[];
  requests: ExchangeRequest[];
  onBack: () => void;
  onOpenChat: (peerId: number) => void;
}

export function StudentDetailView({
  viewer,
  student,
  skills,
  requests,
  onBack,
  onOpenChat,
}: StudentDetailViewProps) {
  const showContact =
    viewer.id === student.id ||
    requests.some(
      (r) =>
        (r.status === "accepted" || r.status === "completed") &&
        ((r.senderId === viewer.id && r.receiverId === student.id) ||
          (r.senderId === student.id && r.receiverId === viewer.id))
    );

  const offered = skills.filter(
    (s) => s.userId === student.id && s.skillType === "offer"
  );
  const wanted = skills.filter(
    (s) => s.userId === student.id && s.skillType === "want"
  );

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="text-sm font-semibold text-[#3730A3] hover:underline"
      >
        &larr; Back
      </button>

      <div className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            {student.fullName}
          </h1>
          <div className="mt-1 text-sm text-slate-600">
            {student.department} · Semester {student.semester}
          </div>
          <p className="mt-4 text-sm text-slate-700">
            {student.bio || "No bio provided yet."}
          </p>
        </div>

        {viewer.id !== student.id && (
          <button
            type="button"
            onClick={() => onOpenChat(student.id)}
            className="rounded-lg bg-[#0D9488] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F766E]"
          >
            Slide into DM
          </button>
        )}

        <div className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
          <strong className="text-slate-900">Contact Email: </strong>
          {showContact && student.email ? (
            <span className="font-medium text-[#0D9488]">{student.email}</span>
          ) : (
            <span className="text-slate-500">
              Hidden until an exchange request is mutually accepted.
            </span>
          )}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Skills Offered
          </h2>
          {offered.length > 0 ? (
            <ul className="mt-3 divide-y divide-slate-200">
              {offered.map((sk) => (
                <li
                  key={sk.id}
                  className="flex items-center justify-between py-2.5 text-sm"
                >
                  <div>
                    <span className="font-semibold text-slate-900">
                      {sk.skillName}
                    </span>
                    <span className="mx-1.5 text-slate-300">·</span>
                    <span className="text-slate-600">{sk.proficiency}</span>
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
            <p className="mt-3 text-sm text-slate-500">None listed yet.</p>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Skills Wanted &amp; Availability
          </h2>
          {wanted.length > 0 ? (
            <ul className="mt-3 divide-y divide-slate-200">
              {wanted.map((sk) => (
                <li
                  key={sk.id}
                  className="flex items-center justify-between py-2.5 text-sm"
                >
                  <span className="font-semibold text-slate-900">
                    {sk.skillName}
                  </span>
                  <span className="text-xs text-slate-500">Learning Goal</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-slate-500">None listed yet.</p>
          )}
          <div className="mt-4 border-t border-slate-200 pt-3 text-xs text-slate-600">
            <strong>Weekly Availability:</strong>{" "}
            {student.availability.join(" · ") || "Not specified"}
          </div>
        </section>
      </div>
    </div>
  );
}
