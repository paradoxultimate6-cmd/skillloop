import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  CheckCheck,
  Code2,
  Link2,
  MessageCircle,
  Repeat,
  Search,
  Send,
  UserPlus,
} from "lucide-react";
import { AVAILABILITY_SLOTS, DEPARTMENTS } from "../ml/engine";
import {
  ChatMessage,
  ChatMessageKind,
  ExchangeRequest,
  UserProfile,
  UserSkill,
} from "../types/skillloop";

interface ChatsViewProps {
  currentUser: UserProfile;
  allUsers: UserProfile[];
  allSkills: UserSkill[];
  requests: ExchangeRequest[];
  messages: ChatMessage[];
  onlineUserIds: number[];
  typingFromUsers: Record<number, boolean>;
  initialPeerId: number | null;
  onSelectPeer: (peerId: number | null) => void;
  onSendMessage: (payload: {
    receiverId: number;
    kind: ChatMessageKind;
    text: string;
    resourceTitle?: string;
    resourceUrl?: string;
  }) => Promise<boolean>;
  onSendSwapRequest: (payload: {
    receiverId: number;
    offeredSkill: string;
    wantedSkill: string;
    proposedSlot: string;
    message: string;
  }) => Promise<boolean>;
  onRespondRequest: (
    reqId: number,
    action: "accept" | "reject",
    slot?: string
  ) => Promise<void>;
  onCompleteSession: (reqId: number) => Promise<void>;
  onMarkThreadRead: (peerId: number) => void;
  onTypingChange: (peerId: number, isTyping: boolean) => void;
  onViewStudent: (userId: number) => void;
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

function formatClock(iso: string): string {
  try {
    const dt = new Date(iso);
    return dt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

export function ChatsView({
  currentUser,
  allUsers,
  allSkills,
  requests,
  messages,
  onlineUserIds,
  typingFromUsers,
  initialPeerId,
  onSelectPeer,
  onSendMessage,
  onSendSwapRequest,
  onRespondRequest,
  onCompleteSession,
  onMarkThreadRead,
  onTypingChange,
  onViewStudent,
}: ChatsViewProps) {
  const [sidebarTab, setSidebarTab] = useState<"chats" | "discover">("chats");
  const [searchQuery, setSearchQuery] = useState("");
  const [branchFilter, setBranchFilter] = useState("");
  const [draftText, setDraftText] = useState("");
  const [composerMode, setComposerMode] = useState<"text" | "doubt" | "resource">("text");
  const [resourceTitle, setResourceTitle] = useState("");
  const [resourceUrl, setResourceUrl] = useState("");

  const [showSwapModal, setShowSwapModal] = useState(false);
  const [swapOffer, setSwapOffer] = useState("");
  const [swapWant, setSwapWant] = useState("");
  const [swapSlot, setSwapSlot] = useState(AVAILABILITY_SLOTS[3]);
  const [swapNote, setSwapNote] = useState("");

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const typingTimerRef = useRef<number | null>(null);

  const onlineSet = new Set(onlineUserIds);
  const realPeers = useMemo(
    () => allUsers.filter((u) => !u.isAdmin && u.id !== currentUser.id),
    [allUsers, currentUser.id]
  );

  const peerThreads = useMemo(() => {
    const map = new Map<
      number,
      {
        peer: UserProfile;
        lastMessage: ChatMessage | null;
        unreadCount: number;
      }
    >();

    for (const m of messages) {
      const peerId = m.senderId === currentUser.id ? m.receiverId : m.senderId;
      const peer = realPeers.find((p) => p.id === peerId);
      if (!peer) continue;
      const existing = map.get(peerId) ?? {
        peer,
        lastMessage: null,
        unreadCount: 0,
      };
      if (
        !existing.lastMessage ||
        m.createdAt >= existing.lastMessage.createdAt
      ) {
        existing.lastMessage = m;
      }
      if (m.receiverId === currentUser.id && !m.readAt) {
        existing.unreadCount++;
      }
      map.set(peerId, existing);
    }

    if (initialPeerId !== null && !map.has(initialPeerId)) {
      const target = realPeers.find((p) => p.id === initialPeerId);
      if (target) {
        map.set(initialPeerId, {
          peer: target,
          lastMessage: null,
          unreadCount: 0,
        });
      }
    }

    return Array.from(map.values()).sort((a, b) => {
      const timeA = a.lastMessage?.createdAt ?? "";
      const timeB = b.lastMessage?.createdAt ?? "";
      return timeB.localeCompare(timeA);
    });
  }, [messages, realPeers, currentUser.id, initialPeerId]);

  const activePeer = useMemo(() => {
    if (initialPeerId !== null) {
      return realPeers.find((p) => p.id === initialPeerId) ?? null;
    }
    return peerThreads[0]?.peer ?? null;
  }, [initialPeerId, realPeers, peerThreads]);

  const activeThreadMessages = useMemo(() => {
    if (!activePeer) return [];
    return messages
      .filter(
        (m) =>
          (m.senderId === currentUser.id && m.receiverId === activePeer.id) ||
          (m.senderId === activePeer.id && m.receiverId === currentUser.id)
      )
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id - b.id);
  }, [messages, currentUser.id, activePeer]);

  const activeSwap = useMemo(() => {
    if (!activePeer) return null;
    return (
      requests.find(
        (r) =>
          (r.senderId === currentUser.id && r.receiverId === activePeer.id) ||
          (r.senderId === activePeer.id && r.receiverId === currentUser.id)
      ) ?? null
    );
  }, [requests, currentUser.id, activePeer]);

  useEffect(() => {
    if (activePeer) {
      const hasUnread = messages.some(
        (m) =>
          m.senderId === activePeer.id &&
          m.receiverId === currentUser.id &&
          !m.readAt
      );
      if (hasUnread) {
        onMarkThreadRead(activePeer.id);
      }
    }
  }, [activePeer, messages, currentUser.id, onMarkThreadRead]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeThreadMessages.length, activePeer?.id]);

  const myOffers = allSkills.filter(
    (s) => s.userId === currentUser.id && s.skillType === "offer"
  );
  const myWants = allSkills.filter(
    (s) => s.userId === currentUser.id && s.skillType === "want"
  );

  const openSwapDialog = () => {
    if (!activePeer) return;
    const peerOffers = allSkills.filter(
      (s) => s.userId === activePeer.id && s.skillType === "offer"
    );
    setSwapOffer(myOffers[0]?.skillName || "My Skill");
    setSwapWant(peerOffers[0]?.skillName || myWants[0]?.skillName || "Peer Skill");
    setSwapSlot(activePeer.availability[0] || AVAILABILITY_SLOTS[3]);
    setSwapNote("");
    setShowSwapModal(true);
  };

  const handleComposerChange = (val: string) => {
    setDraftText(val);
    if (!activePeer) return;
    onTypingChange(activePeer.id, val.trim().length > 0);
    if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
    typingTimerRef.current = window.setTimeout(() => {
      onTypingChange(activePeer.id, false);
    }, 1500);
  };

  const handleSendSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!activePeer || !draftText.trim()) return;
    const ok = await onSendMessage({
      receiverId: activePeer.id,
      kind: composerMode,
      text: draftText.trim(),
      resourceTitle:
        composerMode === "resource" ? resourceTitle.trim() : undefined,
      resourceUrl:
        composerMode === "resource" ? resourceUrl.trim() : undefined,
    });
    if (ok) {
      setDraftText("");
      setResourceTitle("");
      setResourceUrl("");
      setComposerMode("text");
      onTypingChange(activePeer.id, false);
    }
  };

  const handleSwapSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!activePeer || !swapOffer.trim() || !swapWant.trim()) return;
    const ok = await onSendSwapRequest({
      receiverId: activePeer.id,
      offeredSkill: swapOffer.trim(),
      wantedSkill: swapWant.trim(),
      proposedSlot: swapSlot,
      message:
        swapNote.trim() ||
        `Hey ${activePeer.fullName.split(" ")[0]}! Let's swap ${swapOffer.trim()} for ${swapWant.trim()}.`,
    });
    if (ok) setShowSwapModal(false);
  };

  const q = searchQuery.trim().toLowerCase();
  const filteredThreads = peerThreads.filter(({ peer }) =>
    q
      ? peer.fullName.toLowerCase().includes(q) ||
        peer.department.toLowerCase().includes(q)
      : true
  );
  const filteredDiscoverPeers = realPeers.filter((peer) => {
    if (branchFilter && peer.department !== branchFilter) return false;
    if (!q) return true;
    const skillText = allSkills
      .filter((s) => s.userId === peer.id)
      .map((s) => s.skillName.toLowerCase())
      .join(" ");
    return (
      peer.fullName.toLowerCase().includes(q) ||
      peer.department.toLowerCase().includes(q) ||
      skillText.includes(q)
    );
  });

  const requestById = new Map(requests.map((r) => [r.id, r]));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            Chats &amp; Skill-Swap DMs
          </h1>
          <p className="text-sm text-slate-600">
            Slide into peers&apos; DMs like WhatsApp to solve doubts, share
            resources, and swap skills in real time.
          </p>
        </div>
      </div>

      <div className="grid h-[640px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:grid-cols-12">
        {/* Left WhatsApp-style Conversation & Peer Sidebar */}
        <aside
          className={`flex h-full flex-col border-r border-slate-200 bg-white lg:col-span-4 ${
            activePeer ? "hidden lg:flex" : "flex"
          }`}
        >
          <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#3730A3] font-display text-xs font-bold text-white">
                  {initials(currentUser.fullName)}
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    {currentUser.fullName}
                  </div>
                  <div className="text-[11px] text-[#0D9488]">
                    {currentUser.department} · Sem {currentUser.semester}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  setSidebarTab((t) => (t === "chats" ? "discover" : "chats"))
                }
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{sidebarTab === "chats" ? "Find Peers" : "Chats"}</span>
              </button>
            </div>

            <div className="relative mt-3">
              <Search
                className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  sidebarTab === "chats"
                    ? "Search chats or students..."
                    : "Search real peers or skills..."
                }
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-3 pl-9 text-xs focus:border-[#0D9488] focus:outline-none"
              />
            </div>

            <div className="mt-2.5 grid grid-cols-2 rounded-lg bg-slate-200/70 p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setSidebarTab("chats")}
                className={`rounded-md py-1.5 transition-colors ${
                  sidebarTab === "chats"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600"
                }`}
              >
                Active Chats ({peerThreads.length})
              </button>
              <button
                type="button"
                onClick={() => setSidebarTab("discover")}
                className={`rounded-md py-1.5 transition-colors ${
                  sidebarTab === "discover"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600"
                }`}
              >
                All Peers ({realPeers.length})
              </button>
            </div>
          </div>

          {sidebarTab === "discover" && (
            <div className="border-b border-slate-200 px-3 py-2">
              <select
                value={branchFilter}
                onChange={(e) => setBranchFilter(e.target.value)}
                className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
              >
                <option value="">All B.Tech Branches</option>
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex-1 divide-y divide-slate-100 overflow-y-auto">
            {sidebarTab === "chats" ? (
              filteredThreads.length > 0 ? (
                filteredThreads.map(({ peer, lastMessage, unreadCount }) => {
                  const selected = activePeer?.id === peer.id;
                  const isOnline = onlineSet.has(peer.id);
                  const isTyping = Boolean(typingFromUsers[peer.id]);
                  return (
                    <button
                      key={peer.id}
                      type="button"
                      onClick={() => onSelectPeer(peer.id)}
                      className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors ${
                        selected ? "bg-indigo-50/70" : "hover:bg-slate-50"
                      }`}
                    >
                      <div className="relative shrink-0">
                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-200 font-display text-xs font-bold text-slate-800">
                          {initials(peer.fullName)}
                        </div>
                        <span
                          className={`absolute right-0 bottom-0 h-3 w-3 rounded-full border-2 border-white ${
                            isOnline ? "bg-[#0D9488]" : "bg-slate-300"
                          }`}
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-semibold text-slate-900">
                            {peer.fullName}
                          </span>
                          {lastMessage && (
                            <span className="shrink-0 text-[10px] text-slate-400 tabular-nums">
                              {formatClock(lastMessage.createdAt)}
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex items-center justify-between gap-2">
                          <span className="truncate text-xs text-slate-500">
                            {isTyping ? (
                              <span className="font-semibold text-[#0D9488]">
                                typing...
                              </span>
                            ) : lastMessage ? (
                              lastMessage.kind === "swap_request" ? (
                                `Swap Card: ${lastMessage.offeredSkill} ↔ ${lastMessage.wantedSkill}`
                              ) : (
                                lastMessage.text
                              )
                            ) : (
                              `${peer.department} · Start chatting`
                            )}
                          </span>
                          {unreadCount > 0 && (
                            <span className="inline-flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full bg-[#0D9488] px-1.5 text-[10px] font-bold text-white tabular-nums">
                              {unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              ) : (
                <div className="p-6 text-center text-xs text-slate-500">
                  No active chats yet. Switch to{" "}
                  <button
                    type="button"
                    onClick={() => setSidebarTab("discover")}
                    className="font-semibold text-[#3730A3] hover:underline"
                  >
                    All Peers
                  </button>{" "}
                  to slide into a classmate&apos;s DM!
                </div>
              )
            ) : filteredDiscoverPeers.length > 0 ? (
              filteredDiscoverPeers.map((peer) => {
                const offers = allSkills
                  .filter((s) => s.userId === peer.id && s.skillType === "offer")
                  .map((s) => s.skillName);
                const isOnline = onlineSet.has(peer.id);
                return (
                  <div
                    key={peer.id}
                    className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            isOnline ? "bg-[#0D9488]" : "bg-slate-300"
                          }`}
                        />
                        <span className="truncate text-sm font-semibold text-slate-900">
                          {peer.fullName}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {peer.department} · Sem {peer.semester}
                      </div>
                      <div className="mt-0.5 truncate text-[11px] text-slate-600">
                        Teaches: {offers.join(", ") || "Updating courses"}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectPeer(peer.id);
                        setSidebarTab("chats");
                      }}
                      className="shrink-0 rounded-lg bg-[#0D9488] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F766E]"
                    >
                      DM
                    </button>
                  </div>
                );
              })
            ) : (
              <div className="p-6 text-center text-xs text-slate-500">
                No other real peers registered yet. Share this app URL so real
                students can join and chat with you here!
              </div>
            )}
          </div>
        </aside>

        {/* Right WhatsApp-style Conversation Window */}
        <section
          className={`flex h-full flex-col lg:col-span-8 ${
            activePeer ? "flex" : "hidden lg:flex"
          }`}
        >
          {activePeer ? (
            <>
              {/* Chat Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onSelectPeer(null)}
                    aria-label="Back to chat list"
                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 lg:hidden"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <div className="relative">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#3730A3] font-display text-xs font-bold text-white">
                      {initials(activePeer.fullName)}
                    </div>
                    <span
                      className={`absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full border-2 border-white ${
                        onlineSet.has(activePeer.id)
                          ? "bg-[#0D9488]"
                          : "bg-slate-300"
                      }`}
                    />
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={() => onViewStudent(activePeer.id)}
                      className="font-display text-sm font-bold text-slate-900 hover:text-[#3730A3]"
                    >
                      {activePeer.fullName}
                    </button>
                    <div className="text-xs text-slate-500">
                      {typingFromUsers[activePeer.id] ? (
                        <span className="font-semibold text-[#0D9488]">
                          typing...
                        </span>
                      ) : (
                        <>
                          {activePeer.department} · Sem {activePeer.semester} ·{" "}
                          {onlineSet.has(activePeer.id) ? "online" : "offline"}
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={openSwapDialog}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D9488] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F766E]"
                  >
                    <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Request Skill Swap</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onViewStudent(activePeer.id)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Profile
                  </button>
                </div>
              </div>

              {/* Pinned Swap Banner if Exchange Request Exists */}
              {activeSwap && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-teal-200 bg-teal-50/90 px-4 py-2 text-xs">
                  <div>
                    <strong className="text-slate-900">
                      Skill Swap ({activeSwap.status}):
                    </strong>{" "}
                    {activeSwap.offeredSkill} &harr; {activeSwap.wantedSkill} ·{" "}
                    <span>{activeSwap.proposedSlot}</span>
                    {(activeSwap.status === "accepted" ||
                      activeSwap.status === "completed") &&
                      activePeer.email && (
                        <span className="ml-2 font-semibold text-[#0D9488]">
                          Email: {activePeer.email}
                        </span>
                      )}
                  </div>
                  {activeSwap.status === "pending" &&
                    activeSwap.receiverId === currentUser.id && (
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            onRespondRequest(activeSwap.id, "accept")
                          }
                          className="rounded-md bg-[#0D9488] px-2.5 py-1 font-semibold text-white"
                        >
                          Accept Swap
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onRespondRequest(activeSwap.id, "reject")
                          }
                          className="rounded-md border border-slate-300 bg-white px-2.5 py-1 font-semibold text-slate-700"
                        >
                          Decline
                        </button>
                      </div>
                    )}
                  {activeSwap.status === "accepted" && (
                    <button
                      type="button"
                      onClick={() => onCompleteSession(activeSwap.id)}
                      className="rounded-md bg-[#3730A3] px-2.5 py-1 font-semibold text-white"
                    >
                      Mark Completed
                    </button>
                  )}
                </div>
              )}

              {/* WhatsApp-style Message Stream */}
              <div className="flex-1 space-y-3 overflow-y-auto bg-[#EFEAE2]/70 p-4 sm:p-5">
                {activeThreadMessages.length === 0 ? (
                  <div className="mx-auto mt-10 max-w-sm rounded-xl border border-slate-200 bg-white/95 p-5 text-center shadow-xs">
                    <p className="text-sm font-semibold text-slate-900">
                      Say hi to {activePeer.fullName}!
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      Ask a doubt, share study notes, or send a Skill Swap
                      request directly inside this chat.
                    </p>
                  </div>
                ) : (
                  activeThreadMessages.map((msg) => {
                    const isMine = msg.senderId === currentUser.id;
                    const linkedReq = msg.requestId
                      ? requestById.get(msg.requestId)
                      : undefined;

                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isMine ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[82%] rounded-xl px-3.5 py-2.5 text-sm shadow-xs sm:max-w-[70%] ${
                            isMine
                              ? "rounded-tr-none bg-[#D9FDD3] text-slate-900"
                              : "rounded-tl-none bg-white text-slate-900"
                          }`}
                        >
                          {msg.kind === "swap_request" && (
                            <div className="mb-2 rounded-lg border border-teal-200 bg-white/90 p-2.5 text-xs">
                              <div className="font-bold text-[#0D9488]">
                                Skill Swap Proposal
                              </div>
                              <div className="mt-1 font-semibold text-slate-900">
                                {msg.offeredSkill} &harr; {msg.wantedSkill}
                              </div>
                              <div className="text-slate-600">
                                Slot: {msg.proposedSlot}
                                {linkedReq ? ` · Status: ${linkedReq.status}` : ""}
                              </div>
                              {linkedReq &&
                                linkedReq.status === "pending" &&
                                linkedReq.receiverId === currentUser.id && (
                                  <div className="mt-2 flex gap-2">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onRespondRequest(linkedReq.id, "accept")
                                      }
                                      className="rounded bg-[#0D9488] px-2.5 py-1 text-[11px] font-semibold text-white"
                                    >
                                      Accept
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onRespondRequest(linkedReq.id, "reject")
                                      }
                                      className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700"
                                    >
                                      Decline
                                    </button>
                                  </div>
                                )}
                            </div>
                          )}

                          {msg.kind === "doubt" && (
                            <div className="mb-1 text-[11px] font-bold uppercase tracking-wide text-[#3730A3]">
                              Doubt / Code Question
                            </div>
                          )}

                          {msg.kind === "doubt" ? (
                            <pre className="whitespace-pre-wrap rounded-md bg-slate-900/5 p-2 font-mono text-xs text-slate-800">
                              {msg.text}
                            </pre>
                          ) : (
                            <p className="whitespace-pre-wrap leading-relaxed">
                              {msg.text}
                            </p>
                          )}

                          {msg.resourceUrl && (
                            <a
                              href={msg.resourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-1.5 block rounded-md border border-slate-200 bg-white/80 px-2.5 py-1.5 text-xs font-semibold text-[#3730A3] hover:underline"
                            >
                              {msg.resourceTitle || msg.resourceUrl}
                            </a>
                          )}

                          <div className="mt-1 flex items-center justify-end gap-1 text-[10px] text-slate-500 tabular-nums">
                            <span>{formatClock(msg.createdAt)}</span>
                            {isMine && (
                              <CheckCheck
                                className={`h-3.5 w-3.5 ${
                                  msg.readAt ? "text-sky-600" : "text-slate-400"
                                }`}
                                aria-label={msg.readAt ? "Read" : "Delivered"}
                              />
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Composer */}
              <form
                onSubmit={handleSendSubmit}
                className="border-t border-slate-200 bg-slate-50 p-3"
              >
                <div className="mb-2 flex flex-wrap items-center gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setComposerMode("text")}
                    className={`rounded-md px-2.5 py-1 font-semibold ${
                      composerMode === "text"
                        ? "bg-[#3730A3] text-white"
                        : "bg-white text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    Chat
                  </button>
                  <button
                    type="button"
                    onClick={() => setComposerMode("doubt")}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold ${
                      composerMode === "doubt"
                        ? "bg-[#3730A3] text-white"
                        : "bg-white text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Ask Doubt / Code</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setComposerMode("resource")}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold ${
                      composerMode === "resource"
                        ? "bg-[#3730A3] text-white"
                        : "bg-white text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Share Notes / Link</span>
                  </button>
                </div>

                {composerMode === "resource" && (
                  <div className="mb-2 grid gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      value={resourceTitle}
                      onChange={(e) => setResourceTitle(e.target.value)}
                      placeholder="Resource title (e.g. ROS2 Cheatsheet)"
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs focus:border-[#0D9488] focus:outline-none"
                    />
                    <input
                      type="url"
                      required
                      value={resourceUrl}
                      onChange={(e) => setResourceUrl(e.target.value)}
                      placeholder="https://..."
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs focus:border-[#0D9488] focus:outline-none"
                    />
                  </div>
                )}

                <div className="flex items-end gap-2">
                  <textarea
                    rows={composerMode === "doubt" ? 2 : 1}
                    value={draftText}
                    onChange={(e) => handleComposerChange(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        void handleSendSubmit(e);
                      }
                    }}
                    placeholder={
                      composerMode === "doubt"
                        ? "Paste your code or technical doubt..."
                        : `Message ${activePeer.fullName}...`
                    }
                    className="flex-1 resize-none rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-[#0D9488] focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Send message"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0D9488] text-white transition-colors hover:bg-[#0F766E]"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </div>
              </form>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center bg-[#EFEAE2]/50 p-8 text-center">
              <MessageCircle
                className="h-12 w-12 text-slate-400"
                aria-hidden="true"
              />
              <h2 className="mt-3 font-display text-lg font-bold text-slate-900">
                Select a Peer to Start Chatting
              </h2>
              <p className="mt-1 max-w-sm text-sm text-slate-600">
                Pick any conversation or switch to &ldquo;All Peers&rdquo; in the
                left panel to slide into a real student&apos;s DM, clear doubts,
                and request a skill swap.
              </p>
            </div>
          )}
        </section>
      </div>

      {showSwapModal && activePeer && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <h3 className="font-display text-lg font-bold text-slate-900">
              Request Skill Swap with {activePeer.fullName}
            </h3>
            <p className="mt-1 text-xs text-slate-600">
              Sends an interactive Swap Card straight into this WhatsApp-style
              chat thread.
            </p>
            <form onSubmit={handleSwapSubmit} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-800">
                  Skill You Teach
                </label>
                <input
                  type="text"
                  required
                  value={swapOffer}
                  onChange={(e) => setSwapOffer(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-800">
                  Skill You Want to Learn
                </label>
                <input
                  type="text"
                  required
                  value={swapWant}
                  onChange={(e) => setSwapWant(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-800">
                  Proposed Time Slot
                </label>
                <select
                  value={swapSlot}
                  onChange={(e) => setSwapSlot(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {AVAILABILITY_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-800">
                  Note
                </label>
                <input
                  type="text"
                  value={swapNote}
                  onChange={(e) => setSwapNote(e.target.value)}
                  placeholder="Optional intro or doubt topic..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSwapModal(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F766E]"
                >
                  Send Swap Card
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
