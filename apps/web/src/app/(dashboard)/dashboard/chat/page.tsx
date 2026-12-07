"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  AtSign,
  Bell,
  BellOff,
  BookOpen,
  Check,
  CheckCheck,
  Eraser,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  FolderKanban,
  Layers,
  Link2,
  Loader2,
  MessageSquare,
  MessageSquarePlus,
  Mic,
  PanelLeft,
  PanelLeftClose,
  Paperclip,
  Plus,
  Search,
  Send,
  Settings,
  Square,
  Trash2,
  Trophy,
  UserPlus,
  Users,
  VolumeX,
  X,
} from "lucide-react";
import { API_BASE_URL, ApiClient } from "@/lib/api";
import { useWorkspace } from "@/components/providers/workspace-provider";

interface PresenceMember {
  user_id: string;
  display_name: string;
  email?: string | null;
  role?: string | null;
  is_online?: boolean | null;
  last_seen_at?: string | null;
  presence_hidden: boolean;
  is_muted_by_me: boolean;
}

interface ThreadItem {
  id: string;
  workspace_id: string;
  thread_type: "dm" | "group";
  title: string;
  is_muted: boolean;
  unread_count: number;
  last_message_preview?: string | null;
  last_message_at?: string | null;
  peer?: PresenceMember | null;
  participant_count: number;
  participants: { user_id: string; display_name: string; role: string }[];
}

interface ChatAttachment {
  id?: string;
  name: string;
  mime_type?: string;
  size_bytes?: number;
  kind: "image" | "doc" | "audio" | "link";
  url: string;
}

interface ChatContextRef {
  resource_type: "project" | "research" | "competition";
  resource_id: string;
  title: string;
}

interface ChatMessageItem {
  id: string;
  thread_id: string;
  sender_id: string;
  sender_name: string;
  content: string;
  message_type: "text" | "audio" | "attachment" | "context";
  attachments: ChatAttachment[];
  context_refs: ChatContextRef[];
  mentions: string[];
  delivery_status?: "sending" | "sent" | "delivered" | "read" | null;
  created_at: string;
}

interface ContextOptions {
  projects: { id: string; title: string }[];
  competitions: { id: string; title: string }[];
  researches: { id: string; title: string }[];
}

function formatLastSeen(iso?: string | null, isOnline?: boolean | null, hidden?: boolean): string {
  if (hidden || (isOnline === null && !iso)) return "Status hidden";
  if (isOnline) return "Online";
  if (!iso) return "Offline";
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return "Last seen just now";
  if (diffSec < 3600) return `Last seen ${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `Last seen ${Math.floor(diffSec / 3600)}h ago`;
  return `Last seen ${new Date(iso).toLocaleDateString()}`;
}

function resolveAttachmentUrl(url: string): string {
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  const origin = API_BASE_URL.replace(/\/api\/v1\/?$/, "");
  const token = ApiClient.getToken();
  const sep = url.includes("?") ? "&" : "?";
  return token ? `${origin}${url}${sep}token=${encodeURIComponent(token)}` : `${origin}${url}`;
}

function ChatContent() {
  const searchParams = useSearchParams();
  const initialThreadId = searchParams.get("thread");
  const { user, activeWorkspace } = useWorkspace();

  const [threads, setThreads] = useState<ThreadItem[]>([]);
  const [members, setMembers] = useState<PresenceMember[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(initialThreadId);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);

  // Composer state
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [stagedAttachments, setStagedAttachments] = useState<ChatAttachment[]>([]);
  const [stagedContexts, setStagedContexts] = useState<ChatContextRef[]>([]);
  const [stagedMentions, setStagedMentions] = useState<string[]>([]);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Voice Note recording
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Popovers & Modals
  const [chatSidebarOpen, setChatSidebarOpen] = useState(true);
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [memberSearch, setMemberSearch] = useState("");
  const [newGroupOpen, setNewGroupOpen] = useState(false);
  const [groupTitle, setGroupTitle] = useState("");
  const [groupMemberIds, setGroupMemberIds] = useState<string[]>([]);
  const [contextPickerOpen, setContextPickerOpen] = useState(false);
  const [contextOptions, setContextOptions] = useState<ContextOptions>({
    projects: [],
    competitions: [],
    researches: [],
  });
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkTitle, setLinkTitle] = useState("");
  const [mentionOpen, setMentionOpen] = useState(false);
  const [mentionQuery, setMentionQuery] = useState("");
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [showOnlineStatus, setShowOnlineStatus] = useState(true);
  const [showLastSeen, setShowLastSeen] = useState(true);
  const [showReadReceipts, setShowReadReceipts] = useState(true);
  const [threadMenu, setThreadMenu] = useState<{ thread: ThreadItem; x: number; y: number } | null>(null);
  const [confirmAction, setConfirmAction] = useState<{ type: "clear" | "delete"; thread: ThreadItem } | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressTriggeredRef = useRef(false);
  const pollEpochRef = useRef(0);
  const sendingCountRef = useRef(0);
  const recentlySentIdsRef = useRef<Set<string>>(new Set());

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const activeThread = useMemo(
    () => threads.find((t) => t.id === activeThreadId) || null,
    [threads, activeThreadId]
  );

  const loadSidebarData = useCallback(async () => {
    if (!activeWorkspace) {
      setLoadingThreads(false);
      return;
    }
    const [tRes, mRes] = await Promise.all([
      ApiClient.request<ThreadItem[]>(`/chat/threads?workspace_id=${activeWorkspace.id}`),
      ApiClient.request<PresenceMember[]>(`/chat/members?workspace_id=${activeWorkspace.id}`),
    ]);
    if (tRes.success && tRes.data) {
      setThreads(tRes.data);
      if (!activeThreadId && tRes.data.length > 0 && !initialThreadId) {
        setActiveThreadId(tRes.data[0].id);
      }
    }
    if (mRes.success && mRes.data && mRes.data.length > 0) {
      setMembers(mRes.data);
    } else {
      // Fallback to workspace members endpoint if chat/members is empty or errored
      const wsMemRes = await ApiClient.request<
        { user_id: string; user_display_name?: string; user_email?: string; role?: string }[]
      >(`/workspaces/${activeWorkspace.id}/members`);
      if (wsMemRes.success && wsMemRes.data) {
        setMembers(
          wsMemRes.data.map((wm) => ({
            user_id: wm.user_id,
            display_name: wm.user_display_name || wm.user_email || "Member",
            email: wm.user_email || null,
            role: wm.role || "member",
            is_online: false,
            last_seen_at: null,
            presence_hidden: false,
            is_muted_by_me: false,
          }))
        );
      }
    }
    setLoadingThreads(false);
  }, [activeWorkspace, activeThreadId, initialThreadId]);

  const loadPresenceSettings = useCallback(async () => {
    const res = await ApiClient.request<{
      show_online_status: boolean;
      show_last_seen: boolean;
      show_read_receipts?: boolean;
    }>("/chat/presence/settings");
    if (res.success && res.data) {
      setShowOnlineStatus(res.data.show_online_status);
      setShowLastSeen(res.data.show_last_seen);
      if (typeof res.data.show_read_receipts === "boolean") {
        setShowReadReceipts(res.data.show_read_receipts);
      }
    }
  }, []);

  const loadMessages = useCallback(async (threadId: string, silent = false) => {
    if (silent && sendingCountRef.current > 0) return;
    const reqEpoch = pollEpochRef.current;
    if (!silent) setLoadingMessages(true);
    const res = await ApiClient.request<ChatMessageItem[]>(`/chat/threads/${threadId}/messages`);
    if (res.success && res.data) {
      // Discard stale poll responses if a newer send or thread switch happened mid-flight
      if (silent && reqEpoch !== pollEpochRef.current) {
        return;
      }
      setMessages((prev) => {
        const serverIds = new Set(res.data!.map((m) => m.id));
        const pendingOptimistic = prev.filter((m) => m.id.startsWith("temp-") && m.thread_id === threadId);
        const recentlyConfirmed = prev.filter(
          (m) =>
            !m.id.startsWith("temp-") &&
            m.thread_id === threadId &&
            !serverIds.has(m.id) &&
            recentlySentIdsRef.current.has(m.id)
        );
        return [...res.data!, ...recentlyConfirmed, ...pendingOptimistic];
      });
    }
    if (!silent) setLoadingMessages(false);
  }, []);

  useEffect(() => {
    loadSidebarData();
    loadPresenceSettings();
  }, [loadSidebarData, loadPresenceSettings]);

  useEffect(() => {
    if (initialThreadId) setActiveThreadId(initialThreadId);
  }, [initialThreadId]);

  useEffect(() => {
    if (!activeThreadId) {
      setMessages([]);
      return;
    }
    loadMessages(activeThreadId);
    const msgTimer = setInterval(() => {
      if (typeof document === "undefined" || document.visibilityState === "visible") {
        loadMessages(activeThreadId, true);
      }
    }, 2000);
    const sideTimer = setInterval(() => {
      if (typeof document === "undefined" || document.visibilityState === "visible") {
        loadSidebarData();
      }
    }, 8000);
    const onSwMessage = (ev: MessageEvent) => {
      if (ev.data?.type === "VOID_PUSH_RECEIVED") {
        loadMessages(activeThreadId, true);
        loadSidebarData();
      }
    };
    if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.addEventListener("message", onSwMessage);
    }
    return () => {
      clearInterval(msgTimer);
      clearInterval(sideTimer);
      if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
        navigator.serviceWorker.removeEventListener("message", onSwMessage);
      }
    };
  }, [activeThreadId, loadMessages, loadSidebarData]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const startDmWithMember = async (peerId: string) => {
    if (!activeWorkspace) return;
    const res = await ApiClient.request<{ id: string }>("/chat/threads/dm", {
      method: "POST",
      body: JSON.stringify({ workspace_id: activeWorkspace.id, peer_user_id: peerId }),
    });
    if (res.success && res.data) {
      await loadSidebarData();
      setActiveThreadId(res.data.id);
    } else if (res.error) {
      setErrorMsg(res.error.message);
    }
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspace || !groupTitle.trim()) return;
    const res = await ApiClient.request<{ id: string }>("/chat/threads/group", {
      method: "POST",
      body: JSON.stringify({
        workspace_id: activeWorkspace.id,
        title: groupTitle.trim(),
        member_ids: groupMemberIds,
      }),
    });
    if (res.success && res.data) {
      setNewGroupOpen(false);
      setGroupTitle("");
      setGroupMemberIds([]);
      await loadSidebarData();
      setActiveThreadId(res.data.id);
    }
  };

  const handleToggleThreadMute = async (targetThread: ThreadItem | null = activeThread) => {
    if (!targetThread) return;
    const res = await ApiClient.request(`/chat/threads/${targetThread.id}/mute`, {
      method: "PATCH",
      body: JSON.stringify({ is_muted: !targetThread.is_muted }),
    });
    if (res.success) {
      setThreads((prev) =>
        prev.map((t) => (t.id === targetThread.id ? { ...t, is_muted: !t.is_muted } : t))
      );
    }
  };

  const executeClearOrDelete = async () => {
    if (!confirmAction) return;
    setConfirmBusy(true);
    const { type, thread } = confirmAction;
    if (type === "clear") {
      const res = await ApiClient.request(`/chat/threads/${thread.id}/clear`, {
        method: "POST",
      });
      setConfirmBusy(false);
      if (res.success) {
        setConfirmAction(null);
        if (activeThreadId === thread.id) {
          setMessages([]);
        }
        await loadSidebarData();
      } else if (res.error) {
        setErrorMsg(res.error.message || "Failed to clear chat.");
      }
    } else {
      const res = await ApiClient.request(`/chat/threads/${thread.id}`, {
        method: "DELETE",
      });
      setConfirmBusy(false);
      if (res.success) {
        setConfirmAction(null);
        setThreads((prev) => prev.filter((t) => t.id !== thread.id));
        if (activeThreadId === thread.id) {
          setActiveThreadId(null);
          setMessages([]);
        }
        await loadSidebarData();
      } else if (res.error) {
        setErrorMsg(res.error.message || "Failed to delete chat.");
      }
    }
  };

  const handleTogglePersonMute = async (targetUserId: string, currentMuted: boolean) => {
    if (!activeWorkspace) return;
    const res = await ApiClient.request("/chat/mutes/user", {
      method: "POST",
      body: JSON.stringify({
        workspace_id: activeWorkspace.id,
        target_user_id: targetUserId,
        is_muted: !currentMuted,
      }),
    });
    if (res.success) {
      await loadSidebarData();
    }
  };

  const updatePrivacy = async (
    nextOnline: boolean,
    nextLastSeen: boolean,
    nextReadReceipts: boolean = showReadReceipts
  ) => {
    setShowOnlineStatus(nextOnline);
    setShowLastSeen(nextLastSeen);
    setShowReadReceipts(nextReadReceipts);
    await ApiClient.request("/chat/presence/settings", {
      method: "PATCH",
      body: JSON.stringify({
        show_online_status: nextOnline,
        show_last_seen: nextLastSeen,
        show_read_receipts: nextReadReceipts,
      }),
    });
    loadSidebarData();
    if (activeThreadId) loadMessages(activeThreadId, true);
  };

  const openContextPicker = async () => {
    if (!activeWorkspace) return;
    setContextPickerOpen((v) => !v);
    const res = await ApiClient.request<ContextOptions>(
      `/chat/context-options?workspace_id=${activeWorkspace.id}`
    );
    if (res.success && res.data) {
      setContextOptions(res.data);
    }
  };

  const uploadBlobOrFile = async (file: File | Blob, filename: string, mime: string, kind: "image" | "doc" | "audio") => {
    if (!activeWorkspace) return null;
    setUploadingFile(true);
    setErrorMsg(null);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("Failed to read file"));
        reader.readAsDataURL(file);
      });
      const res = await ApiClient.request<ChatAttachment>("/chat/attachments", {
        method: "POST",
        body: JSON.stringify({
          workspace_id: activeWorkspace.id,
          filename,
          mime_type: mime,
          kind,
          data_base64: dataUrl,
        }),
      });
      setUploadingFile(false);
      if (res.success && res.data) {
        return res.data;
      }
      setErrorMsg(res.error?.message || "Failed to upload attachment.");
      return null;
    } catch {
      setUploadingFile(false);
      setErrorMsg("Failed to encode attachment.");
      return null;
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg("File exceeds 5 MB attachment limit.");
      return;
    }
    const kind: "image" | "doc" | "audio" = file.type.startsWith("image/")
      ? "image"
      : file.type.startsWith("audio/")
      ? "audio"
      : "doc";
    const uploaded = await uploadBlobOrFile(file, file.name, file.type || "application/octet-stream", kind);
    if (uploaded) {
      setStagedAttachments((prev) => [...prev, uploaded]);
    }
  };

  const toggleRecording = async () => {
    if (recording) {
      mediaRecorderRef.current?.stop();
      setRecording(false);
      if (recordTimerRef.current) clearInterval(recordTimerRef.current);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || "audio/webm" });
        const uploaded = await uploadBlobOrFile(
          blob,
          `voice-note-${Date.now()}.webm`,
          recorder.mimeType || "audio/webm",
          "audio"
        );
        if (uploaded) {
          setStagedAttachments((prev) => [...prev, uploaded]);
        }
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecordSeconds(0);
      setRecording(true);
      recordTimerRef.current = setInterval(() => setRecordSeconds((s) => s + 1), 1000);
    } catch {
      setErrorMsg("Microphone access denied or unavailable.");
    }
  };

  const handleTextChange = (val: string) => {
    setText(val);
    const atMatch = val.match(/@([a-zA-Z0-9._-]*)$/);
    if (atMatch) {
      setMentionOpen(true);
      setMentionQuery(atMatch[1].toLowerCase());
    } else {
      setMentionOpen(false);
    }
  };

  const insertMention = (m: PresenceMember) => {
    const replaced = text.replace(/@([a-zA-Z0-9._-]*)$/, `@${m.display_name} `);
    setText(replaced);
    setStagedMentions((prev) => (prev.includes(m.user_id) ? prev : [...prev, m.user_id]));
    setMentionOpen(false);
  };

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!activeThreadId) return;
    const trimmed = text.trim();
    if (!trimmed && stagedAttachments.length === 0 && stagedContexts.length === 0) return;

    const msgType: ChatMessageItem["message_type"] =
      stagedAttachments.some((a) => a.kind === "audio") && !trimmed
        ? "audio"
        : stagedContexts.length > 0 && !trimmed
        ? "context"
        : stagedAttachments.length > 0 && !trimmed
        ? "attachment"
        : "text";

    const snapshotAttachments = [...stagedAttachments];
    const snapshotContexts = [...stagedContexts];
    const snapshotMentions = [...stagedMentions];
    const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    // Optimistic UI: show bubble immediately with fluid pop-in animation
    const optimisticMsg: ChatMessageItem = {
      id: tempId,
      thread_id: activeThreadId,
      sender_id: user?.id || "me",
      sender_name: user?.display_name || "You",
      content: trimmed,
      message_type: msgType,
      attachments: snapshotAttachments,
      context_refs: snapshotContexts,
      mentions: snapshotMentions,
      delivery_status: "sending",
      created_at: new Date().toISOString(),
    };
    pollEpochRef.current += 1;
    sendingCountRef.current += 1;
    setMessages((prev) => [...prev, optimisticMsg]);
    setText("");
    setStagedAttachments([]);
    setStagedContexts([]);
    setStagedMentions([]);

    try {
      const res = await ApiClient.request<ChatMessageItem>(`/chat/threads/${activeThreadId}/messages`, {
        method: "POST",
        body: JSON.stringify({
          content: trimmed,
          message_type: msgType,
          attachments: snapshotAttachments,
          context_refs: snapshotContexts,
          mentions: snapshotMentions,
        }),
      });
      if (res.success && res.data) {
        const confirmed = res.data;
        recentlySentIdsRef.current.add(confirmed.id);
        setTimeout(() => recentlySentIdsRef.current.delete(confirmed.id), 15000);
        pollEpochRef.current += 1;
        setMessages((prev) => {
          const hasTemp = prev.some((m) => m.id === tempId);
          if (hasTemp) {
            return prev.map((m) => (m.id === tempId ? confirmed : m));
          }
          if (prev.some((m) => m.id === confirmed.id)) {
            return prev.map((m) => (m.id === confirmed.id ? confirmed : m));
          }
          return [...prev, confirmed];
        });
        loadSidebarData();
      } else {
        setMessages((prev) => prev.filter((m) => m.id !== tempId));
        setText(trimmed);
        setStagedAttachments(snapshotAttachments);
        setStagedContexts(snapshotContexts);
        setStagedMentions(snapshotMentions);
        if (res.error) {
          setErrorMsg(res.error.message || "Failed to send message.");
        }
      }
    } finally {
      sendingCountRef.current = Math.max(0, sendingCountRef.current - 1);
    }
  };

  const addLinkAttachment = () => {
    if (!linkUrl.trim()) return;
    setStagedAttachments((prev) => [
      ...prev,
      {
        name: linkTitle.trim() || linkUrl.trim(),
        kind: "link",
        url: linkUrl.trim(),
      },
    ]);
    setLinkUrl("");
    setLinkTitle("");
    setLinkModalOpen(false);
  };

  const contextRoute = (c: ChatContextRef) => {
    if (c.resource_type === "project") return `/dashboard/projects/${c.resource_id}`;
    if (c.resource_type === "research") return `/dashboard/researches/${c.resource_id}`;
    return `/dashboard/competitions/${c.resource_id}`;
  };

  const otherMembers = members.filter((m) => m.user_id !== user?.id);

  return (
    <div className="h-[calc(100vh-8rem)] min-h-[540px] flex flex-col md:flex-row rounded-[10px] border border-border-primary bg-surface-primary overflow-hidden">
      {/* Left Pane: Threads & Members (smoothly collapsible) */}
      <aside
        aria-hidden={!chatSidebarOpen}
        className={`flex flex-col bg-surface-primary flex-shrink-0 overflow-hidden transition-all duration-200 ease-out ${
          chatSidebarOpen
            ? "w-full md:w-72 max-h-72 md:max-h-none opacity-100 border-b md:border-b-0 md:border-r border-border-subtle"
            : "h-0 md:h-auto w-full md:w-0 opacity-0 border-0 pointer-events-none"
        }`}
      >
        <div className="p-3 border-b border-border-subtle flex items-center justify-between gap-2 min-w-[260px]">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-text-secondary" />
            <span className="text-xs font-semibold text-text-primary">Workspace Chat</span>
          </div>
          <div className="flex items-center gap-1 relative">
            <button
              type="button"
              onClick={() => {
                setNewChatOpen(true);
                setMemberSearch("");
                loadSidebarData();
              }}
              title="Start New Chat (All Members)"
              className="p-1.5 rounded-[5px] border border-border-primary bg-surface-secondary text-text-primary hover:border-border-strong"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setNewGroupOpen(true)}
              title="New Group Chat"
              className="p-1.5 rounded-[5px] border border-border-primary bg-surface-secondary text-text-secondary hover:text-text-primary"
            >
              <Users className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setPrivacyOpen((v) => !v)}
              title="Online & Last Seen Privacy"
              className="p-1.5 rounded-[5px] border border-border-primary bg-surface-secondary text-text-secondary hover:text-text-primary"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setChatSidebarOpen(false)}
              title="Collapse chat sidebar"
              className="p-1.5 rounded-[5px] border border-border-primary bg-surface-secondary text-text-secondary hover:text-text-primary"
            >
              <PanelLeftClose className="w-3.5 h-3.5" />
            </button>

            {privacyOpen && (
              <div className="absolute right-0 top-9 z-40 w-60 rounded-[8px] border border-border-strong bg-surface-elevated p-3 shadow-xl space-y-2.5 text-xs">
                <div className="text-[10px] font-mono uppercase tracking-wider text-text-muted">
                  Presence Privacy
                </div>
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <span className="text-text-primary flex items-center gap-1.5">
                    {showOnlineStatus ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    Show Online Dot
                  </span>
                  <input
                    type="checkbox"
                    checked={showOnlineStatus}
                    onChange={(e) => updatePrivacy(e.target.checked, showLastSeen)}
                    className="accent-white"
                  />
                </label>
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <span className="text-text-primary">Show Last Seen</span>
                  <input
                    type="checkbox"
                    checked={showLastSeen}
                    onChange={(e) => updatePrivacy(showOnlineStatus, e.target.checked, showReadReceipts)}
                    className="accent-white"
                  />
                </label>
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <span className="text-text-primary">Read Receipts</span>
                  <input
                    type="checkbox"
                    checked={showReadReceipts}
                    onChange={(e) => updatePrivacy(showOnlineStatus, showLastSeen, e.target.checked)}
                    className="accent-white"
                  />
                </label>
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-4">
          {/* Active Threads */}
          <div className="space-y-1">
            <div className="px-2 text-[10px] font-mono uppercase tracking-wider text-text-muted">
              Conversations ({threads.length})
            </div>
            {loadingThreads ? (
              <div className="px-2 py-4 text-[11px] font-mono text-text-muted flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Loading...
              </div>
            ) : threads.length === 0 ? (
              <div className="px-2 py-2 text-[11px] text-text-muted">
                No conversations yet. Pick a member below or create a group.
              </div>
            ) : (
              threads.map((t) => {
                const active = t.id === activeThreadId;
                const openMenuAt = (clientX: number, clientY: number) => {
                  setThreadMenu({ thread: t, x: clientX, y: clientY });
                };
                return (
                  <button
                    key={t.id}
                    type="button"
                    onPointerDown={(e) => {
                      longPressTriggeredRef.current = false;
                      const cx = e.clientX;
                      const cy = e.clientY;
                      if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
                      longPressTimerRef.current = setTimeout(() => {
                        longPressTriggeredRef.current = true;
                        openMenuAt(cx, cy);
                      }, 480);
                    }}
                    onPointerUp={() => {
                      if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
                    }}
                    onPointerLeave={() => {
                      if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
                    }}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      openMenuAt(e.clientX, e.clientY);
                    }}
                    onClick={() => {
                      if (longPressTriggeredRef.current) {
                        longPressTriggeredRef.current = false;
                        return;
                      }
                      setActiveThreadId(t.id);
                    }}
                    className={`w-full px-2.5 py-2 rounded-[6px] text-left flex items-center justify-between gap-2 transition-colors select-none ${
                      active
                        ? "bg-surface-elevated border border-border-strong text-text-primary"
                        : "hover:bg-surface-secondary text-text-secondary"
                    }`}
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <div className="relative flex-shrink-0">
                        {t.thread_type === "group" ? (
                          <Users className="w-3.5 h-3.5 text-text-muted" />
                        ) : (
                          <span
                            className={`block w-2 h-2 rounded-full ${
                              t.peer?.is_online
                                ? "bg-semantic-success"
                                : t.peer?.presence_hidden
                                ? "bg-border-primary"
                                : "bg-text-muted/50"
                            }`}
                          />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-text-primary truncate flex items-center gap-1">
                          <span>{t.title}</span>
                          {t.is_muted && <BellOff className="w-3 h-3 text-text-muted flex-shrink-0" />}
                        </div>
                        {t.last_message_preview && (
                          <div className="text-[10px] text-text-muted truncate">
                            {t.last_message_preview}
                          </div>
                        )}
                      </div>
                    </div>
                    {t.unread_count > 0 && (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-white text-[#080809] font-semibold">
                        {t.unread_count}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>

          {/* Direct Message Quick-Start Members */}
          <div className="space-y-1">
            <div className="px-2 text-[10px] font-mono uppercase tracking-wider text-text-muted">
              Workspace Members ({otherMembers.length})
            </div>
            {otherMembers.map((m) => (
              <button
                key={m.user_id}
                type="button"
                onClick={() => startDmWithMember(m.user_id)}
                className="w-full px-2.5 py-1.5 rounded-[6px] hover:bg-surface-secondary text-left flex items-center justify-between gap-2"
              >
                <div className="min-w-0 flex items-center gap-2">
                  <span
                    className={`w-2 h-2 rounded-full flex-shrink-0 ${
                      m.is_online
                        ? "bg-semantic-success"
                        : m.presence_hidden
                        ? "bg-border-primary"
                        : "bg-text-muted/50"
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="text-xs text-text-primary truncate">{m.display_name}</div>
                    <div className="text-[10px] font-mono text-text-muted truncate">
                      {formatLastSeen(m.last_seen_at, m.is_online, m.presence_hidden)}
                    </div>
                  </div>
                </div>
                {m.is_muted_by_me && <VolumeX className="w-3 h-3 text-text-muted flex-shrink-0" />}
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Right Pane: Active Conversation */}
      <section className="flex-1 flex flex-col min-w-0 bg-[#080809]">
        {!activeThread ? (
          <div className="flex-1 flex flex-col">
            {!chatSidebarOpen && (
              <div className="px-4 py-3 border-b border-border-subtle bg-surface-primary flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setChatSidebarOpen(true)}
                  className="p-1.5 rounded-[5px] border border-border-primary bg-surface-secondary text-text-secondary hover:text-text-primary"
                  title="Expand chat sidebar"
                >
                  <PanelLeft className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs font-medium text-text-primary">Workspace Chat</span>
              </div>
            )}
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
              <MessageSquare className="w-7 h-7 text-text-muted" />
              <div className="text-sm font-medium text-text-primary">Select a conversation</div>
              <p className="text-xs text-text-muted max-w-sm">
                Start a private 1:1 DM with any workspace member, create a group chat, send voice notes, attachments, or share Projects, Researches, and Hackathons.
              </p>
              <button
                type="button"
                onClick={() => {
                  setNewChatOpen(true);
                  setMemberSearch("");
                  loadSidebarData();
                }}
                className="px-3 py-1.5 rounded-[6px] bg-white text-[#080809] text-xs font-medium flex items-center gap-1.5"
              >
                <MessageSquarePlus className="w-3.5 h-3.5" />
                <span>New Chat</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Conversation Header */}
            <header className="px-4 py-3 border-b border-border-subtle bg-surface-primary flex items-center justify-between gap-3">
              <div className="min-w-0 flex items-center gap-2">
                {!chatSidebarOpen && (
                  <button
                    type="button"
                    onClick={() => setChatSidebarOpen(true)}
                    title="Expand chat sidebar"
                    className="p-1.5 rounded-[5px] border border-border-primary bg-surface-secondary text-text-secondary hover:text-text-primary flex-shrink-0"
                  >
                    <PanelLeft className="w-3.5 h-3.5" />
                  </button>
                )}
                <div className="text-sm font-medium text-text-primary truncate flex items-center gap-2">
                  <span>{activeThread.title}</span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded border border-border-subtle text-text-muted">
                    {activeThread.thread_type === "group"
                      ? `${activeThread.participant_count} members`
                      : formatLastSeen(
                          activeThread.peer?.last_seen_at,
                          activeThread.peer?.is_online,
                          activeThread.peer?.presence_hidden
                        )}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => handleToggleThreadMute(activeThread)}
                  className={`px-2.5 py-1 rounded-[5px] border text-[11px] font-mono flex items-center gap-1 ${
                    activeThread.is_muted
                      ? "border-border-strong bg-surface-elevated text-text-primary"
                      : "border-border-primary bg-surface-secondary text-text-secondary hover:text-text-primary"
                  }`}
                >
                  {activeThread.is_muted ? <BellOff className="w-3 h-3" /> : <Bell className="w-3 h-3" />}
                  <span className="hidden sm:inline">{activeThread.is_muted ? "Muted" : "Mute Chat"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setConfirmAction({ type: "clear", thread: activeThread })}
                  title="Clear all messages in this chat"
                  className="px-2.5 py-1 rounded-[5px] border border-border-primary bg-surface-secondary text-[11px] font-mono text-text-secondary hover:text-text-primary flex items-center gap-1"
                >
                  <Eraser className="w-3 h-3" />
                  <span className="hidden sm:inline">Clear</span>
                </button>

                <button
                  type="button"
                  onClick={() => setConfirmAction({ type: "delete", thread: activeThread })}
                  title="Delete this chat"
                  className="px-2.5 py-1 rounded-[5px] border border-border-primary bg-surface-secondary text-[11px] font-mono text-text-muted hover:text-semantic-danger hover:border-semantic-danger/40 flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" />
                  <span className="hidden sm:inline">Delete</span>
                </button>

                {activeThread.thread_type === "dm" && activeThread.peer && (
                  <button
                    type="button"
                    onClick={() =>
                      handleTogglePersonMute(
                        activeThread.peer!.user_id,
                        activeThread.peer!.is_muted_by_me
                      )
                    }
                    className={`px-2.5 py-1 rounded-[5px] border text-[11px] font-mono flex items-center gap-1 ${
                      activeThread.peer.is_muted_by_me
                        ? "border-semantic-danger/40 bg-semantic-danger/10 text-semantic-danger"
                        : "border-border-primary bg-surface-secondary text-text-secondary hover:text-text-primary"
                    }`}
                  >
                    <VolumeX className="w-3 h-3" />
                    <span>{activeThread.peer.is_muted_by_me ? "Person Muted" : "Mute Person"}</span>
                  </button>
                )}
              </div>
            </header>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {loadingMessages ? (
                <div className="py-10 flex items-center justify-center gap-2 text-xs font-mono text-text-muted">
                  <Loader2 className="w-4 h-4 animate-spin" /> Loading messages...
                </div>
              ) : messages.length === 0 ? (
                <div className="py-12 text-center text-xs font-mono text-text-muted">
                  No messages yet. Say hello, attach a file, record a voice note, or share workspace context.
                </div>
              ) : (
                messages.map((m) => {
                  const mine = m.sender_id === user?.id;
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col animate-chat-pop ${mine ? "items-end" : "items-start"}`}
                    >
                      <div className="text-[10px] font-mono text-text-muted mb-1 px-1 flex items-center gap-1">
                        <span>
                          {mine ? "You" : m.sender_name} ·{" "}
                          {new Date(m.created_at).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                        {mine && (
                          <span className="inline-flex items-center" title={m.delivery_status || "sent"}>
                            {m.delivery_status === "read" ? (
                              <CheckCheck className="w-3.5 h-3.5 text-[#38bdf8]" />
                            ) : m.delivery_status === "delivered" ? (
                              <CheckCheck className="w-3.5 h-3.5 text-text-muted" />
                            ) : (
                              <Check className="w-3.5 h-3.5 text-text-muted/70" />
                            )}
                          </span>
                        )}
                      </div>

                      <div
                        className={`max-w-[85%] sm:max-w-[70%] rounded-[10px] border p-3 space-y-2 text-xs ${
                          mine
                            ? "border-border-strong bg-[#18181b] text-white"
                            : "border-border-primary bg-surface-primary text-text-primary"
                        }`}
                      >
                        {m.content && (
                          <div className="whitespace-pre-wrap leading-relaxed">
                            {m.content.split(/(@[A-Za-z0-9._-]+)/g).map((part, idx) =>
                              part.startsWith("@") ? (
                                <span
                                  key={idx}
                                  className="px-1 py-0.5 rounded bg-white/15 text-white font-medium"
                                >
                                  {part}
                                </span>
                              ) : (
                                <React.Fragment key={idx}>{part}</React.Fragment>
                              )
                            )}
                          </div>
                        )}

                        {/* Shared Context Cards */}
                        {m.context_refs && m.context_refs.length > 0 && (
                          <div className="space-y-1.5">
                            {m.context_refs.map((c, idx) => (
                              <Link
                                key={idx}
                                href={contextRoute(c)}
                                className="flex items-center justify-between gap-3 px-2.5 py-2 rounded-[6px] border border-border-strong bg-surface-secondary hover:bg-surface-elevated transition-colors"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  {c.resource_type === "project" ? (
                                    <FolderKanban className="w-3.5 h-3.5 text-text-secondary flex-shrink-0" />
                                  ) : c.resource_type === "research" ? (
                                    <BookOpen className="w-3.5 h-3.5 text-text-secondary flex-shrink-0" />
                                  ) : (
                                    <Trophy className="w-3.5 h-3.5 text-text-secondary flex-shrink-0" />
                                  )}
                                  <div className="min-w-0">
                                    <div className="text-[9px] font-mono uppercase text-text-muted">
                                      {c.resource_type}
                                    </div>
                                    <div className="text-xs font-medium text-text-primary truncate">
                                      {c.title}
                                    </div>
                                  </div>
                                </div>
                                <ExternalLink className="w-3 h-3 text-text-muted flex-shrink-0" />
                              </Link>
                            ))}
                          </div>
                        )}

                        {/* Attachments: Audio, Image, Doc, Link */}
                        {m.attachments && m.attachments.length > 0 && (
                          <div className="space-y-2">
                            {m.attachments.map((att, idx) => {
                              const resolvedUrl = resolveAttachmentUrl(att.url);
                              if (att.kind === "audio") {
                                return (
                                  <div key={idx} className="pt-1">
                                    <audio controls preload="auto" src={resolvedUrl} className="h-8 max-w-full" />
                                  </div>
                                );
                              }
                              if (att.kind === "image") {
                                return (
                                  <a
                                    key={idx}
                                    href={resolvedUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="block rounded-[6px] overflow-hidden border border-border-subtle"
                                  >
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                      src={resolvedUrl}
                                      alt={att.name}
                                      className="max-h-56 w-auto object-contain bg-black"
                                    />
                                  </a>
                                );
                              }
                              return (
                                <a
                                  key={idx}
                                  href={resolvedUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-[6px] border border-border-subtle bg-surface-secondary hover:border-border-strong text-[11px] font-mono text-text-primary"
                                >
                                  {att.kind === "link" ? (
                                    <Link2 className="w-3.5 h-3.5 text-text-muted flex-shrink-0" />
                                  ) : (
                                    <FileText className="w-3.5 h-3.5 text-text-muted flex-shrink-0" />
                                  )}
                                  <span className="truncate">{att.name}</span>
                                  <ExternalLink className="w-3 h-3 text-text-muted flex-shrink-0 ml-auto" />
                                </a>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Error Banner */}
            {errorMsg && (
              <div className="mx-4 mb-2 px-3 py-1.5 rounded-[6px] border border-semantic-danger/40 bg-semantic-danger/10 text-[11px] text-semantic-danger flex items-center justify-between">
                <span>{errorMsg}</span>
                <button type="button" onClick={() => setErrorMsg(null)}>
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}

            {/* Staged Chips */}
            {(stagedAttachments.length > 0 || stagedContexts.length > 0) && (
              <div className="px-4 py-2 border-t border-border-subtle bg-surface-primary/60 flex flex-wrap gap-1.5">
                {stagedContexts.map((c, idx) => (
                  <span
                    key={`ctx-${idx}`}
                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded border border-border-strong bg-surface-secondary text-[11px] font-mono text-text-primary"
                  >
                    <Layers className="w-3 h-3" />
                    <span>
                      {c.resource_type}: {c.title}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setStagedContexts((prev) => prev.filter((_, i) => i !== idx))
                      }
                    >
                      <X className="w-3 h-3 text-text-muted hover:text-white" />
                    </button>
                  </span>
                ))}
                {stagedAttachments.map((a, idx) => (
                  <span
                    key={`att-${idx}`}
                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded border border-border-primary bg-surface-secondary text-[11px] font-mono text-text-primary"
                  >
                    <span>
                      {a.kind}: {a.name}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setStagedAttachments((prev) => prev.filter((_, i) => i !== idx))
                      }
                    >
                      <X className="w-3 h-3 text-text-muted hover:text-white" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {/* Composer */}
            <form
              onSubmit={handleSend}
              className="p-3 border-t border-border-subtle bg-surface-primary relative space-y-2"
            >
              {/* @Mention Popover */}
              {mentionOpen && (
                <div className="absolute bottom-full left-3 mb-2 w-64 rounded-[8px] border border-border-strong bg-surface-elevated shadow-xl py-1 z-30 max-h-48 overflow-y-auto">
                  <div className="px-2.5 py-1 text-[10px] font-mono uppercase text-text-muted">
                    Tag Member
                  </div>
                  {members
                    .filter((m) => m.display_name.toLowerCase().includes(mentionQuery))
                    .map((m) => (
                      <button
                        key={m.user_id}
                        type="button"
                        onClick={() => insertMention(m)}
                        className="w-full px-2.5 py-1.5 text-left text-xs text-text-primary hover:bg-surface-hover flex items-center justify-between"
                      >
                        <span>{m.display_name}</span>
                        <span className="text-[10px] font-mono text-text-muted">{m.role}</span>
                      </button>
                    ))}
                </div>
              )}

              {/* Context Picker Popover */}
              {contextPickerOpen && (
                <div className="absolute bottom-full right-3 mb-2 w-72 rounded-[8px] border border-border-strong bg-surface-elevated shadow-xl p-2.5 z-30 max-h-64 overflow-y-auto space-y-2">
                  <div className="flex items-center justify-between text-[10px] font-mono uppercase text-text-muted">
                    <span>Share Workspace Context</span>
                    <button type="button" onClick={() => setContextPickerOpen(false)}>
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {(
                    [
                      ["project", "Projects", contextOptions.projects],
                      ["research", "Researches", contextOptions.researches],
                      ["competition", "Hackathons & Events", contextOptions.competitions],
                    ] as const
                  ).map(([rtype, heading, list]) =>
                    list.length > 0 ? (
                      <div key={rtype} className="space-y-1">
                        <div className="text-[10px] font-mono text-text-muted px-1">{heading}</div>
                        {list.slice(0, 6).map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setStagedContexts((prev) => [
                                ...prev,
                                { resource_type: rtype, resource_id: item.id, title: item.title },
                              ]);
                              setContextPickerOpen(false);
                            }}
                            className="w-full px-2 py-1 rounded text-left text-xs text-text-primary hover:bg-surface-hover truncate"
                          >
                            {item.title}
                          </button>
                        ))}
                      </div>
                    ) : null
                  )}
                </div>
              )}

              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  onChange={handleFileChange}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingFile}
                  title="Attach image or document (max 5MB)"
                  className="p-2 rounded-[6px] border border-border-primary bg-surface-secondary text-text-secondary hover:text-text-primary disabled:opacity-40"
                >
                  {uploadingFile ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Paperclip className="w-4 h-4" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={toggleRecording}
                  title={recording ? "Stop recording voice note" : "Record voice note"}
                  className={`p-2 rounded-[6px] border flex items-center gap-1 ${
                    recording
                      ? "border-semantic-danger bg-semantic-danger/20 text-semantic-danger"
                      : "border-border-primary bg-surface-secondary text-text-secondary hover:text-text-primary"
                  }`}
                >
                  {recording ? (
                    <>
                      <Square className="w-3.5 h-3.5" />
                      <span className="text-[10px] font-mono">{recordSeconds}s</span>
                    </>
                  ) : (
                    <Mic className="w-4 h-4" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setLinkModalOpen(true)}
                  title="Attach link"
                  className="p-2 rounded-[6px] border border-border-primary bg-surface-secondary text-text-secondary hover:text-text-primary"
                >
                  <Link2 className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={openContextPicker}
                  title="Share Project, Research, or Hackathon"
                  className="p-2 rounded-[6px] border border-border-primary bg-surface-secondary text-text-secondary hover:text-text-primary"
                >
                  <Layers className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setText((prev) => `${prev}@`);
                    setMentionOpen(true);
                    setMentionQuery("");
                  }}
                  title="Tag member (@mention)"
                  className="p-2 rounded-[6px] border border-border-primary bg-surface-secondary text-text-secondary hover:text-text-primary hidden sm:flex"
                >
                  <AtSign className="w-4 h-4" />
                </button>

                <input
                  type="text"
                  value={text}
                  onChange={(e) => handleTextChange(e.target.value)}
                  placeholder="Message workspace... (type @ to tag someone)"
                  className="flex-1 min-w-0 px-3 py-2 rounded-[6px] bg-surface-secondary border border-border-primary text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:border-border-strong"
                />

                <button
                  type="submit"
                  disabled={sending}
                  className="px-3 py-2 rounded-[6px] bg-white text-[#080809] hover:bg-zinc-200 disabled:opacity-50 text-xs font-medium flex items-center gap-1.5"
                >
                  {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">Send</span>
                </button>
              </div>
            </form>
          </>
        )}
      </section>

      {/* Long-Press / Right-Click Sidebar Thread Context Menu */}
      {threadMenu && (
        <div
          className="fixed inset-0 z-50"
          onClick={() => setThreadMenu(null)}
          onContextMenu={(e) => {
            e.preventDefault();
            setThreadMenu(null);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              left: Math.min(threadMenu.x, typeof window !== "undefined" ? window.innerWidth - 200 : threadMenu.x),
              top: Math.min(threadMenu.y, typeof window !== "undefined" ? window.innerHeight - 160 : threadMenu.y),
            }}
            className="fixed w-48 rounded-[8px] border border-border-strong bg-surface-elevated shadow-2xl py-1 text-xs"
          >
            <div className="px-3 py-1.5 border-b border-border-subtle text-[10px] font-mono text-text-muted truncate">
              {threadMenu.thread.title}
            </div>
            <button
              type="button"
              onClick={() => {
                handleToggleThreadMute(threadMenu.thread);
                setThreadMenu(null);
              }}
              className="w-full px-3 py-2 text-left text-text-primary hover:bg-surface-hover flex items-center gap-2"
            >
              {threadMenu.thread.is_muted ? (
                <Bell className="w-3.5 h-3.5 text-text-muted" />
              ) : (
                <BellOff className="w-3.5 h-3.5 text-text-muted" />
              )}
              <span>{threadMenu.thread.is_muted ? "Unmute Chat" : "Mute Chat"}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmAction({ type: "clear", thread: threadMenu.thread });
                setThreadMenu(null);
              }}
              className="w-full px-3 py-2 text-left text-text-primary hover:bg-surface-hover flex items-center gap-2"
            >
              <Eraser className="w-3.5 h-3.5 text-text-muted" />
              <span>Clear Chat</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmAction({ type: "delete", thread: threadMenu.thread });
                setThreadMenu(null);
              }}
              className="w-full px-3 py-2 text-left text-semantic-danger hover:bg-semantic-danger/10 flex items-center gap-2"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete Chat</span>
            </button>
          </div>
        </div>
      )}

      {/* Clear / Delete Confirmation Popup */}
      {confirmAction && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !confirmBusy && setConfirmAction(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-[10px] border border-border-strong bg-surface-primary p-5 space-y-4"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-semantic-danger flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="text-sm font-medium text-text-primary">
                  {confirmAction.type === "clear" ? "Clear Chat Messages?" : "Delete Chat?"}
                </h3>
                <p className="text-xs text-text-secondary leading-relaxed">
                  {confirmAction.type === "clear"
                    ? `This will permanently clear all messages in "${confirmAction.thread.title}". The conversation will remain in your sidebar.`
                    : `This will delete "${confirmAction.thread.title}" and remove its conversation history.`}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => setConfirmAction(null)}
                className="px-3 py-1.5 rounded-[6px] border border-border-primary text-xs text-text-secondary hover:text-text-primary"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={confirmBusy}
                onClick={executeClearOrDelete}
                className="px-3 py-1.5 rounded-[6px] bg-semantic-danger text-white hover:opacity-90 disabled:opacity-50 text-xs font-medium flex items-center gap-1.5"
              >
                {confirmBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{confirmAction.type === "clear" ? "Clear Chat" : "Delete Chat"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Start New Chat Modal (All Workspace Members) */}
      {newChatOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setNewChatOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[10px] border border-border-strong bg-surface-primary p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium text-text-primary flex items-center gap-2">
                <MessageSquarePlus className="w-4 h-4" />
                <span>Start a Chat</span>
              </h2>
              <button type="button" onClick={() => setNewChatOpen(false)}>
                <X className="w-4 h-4 text-text-muted" />
              </button>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                placeholder="Search workspace members..."
                className="w-full pl-8 pr-3 py-2 rounded-[6px] bg-surface-secondary border border-border-primary text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:border-border-strong"
              />
            </div>

            <div className="space-y-1.5 max-h-64 overflow-y-auto">
              {otherMembers.filter((m) => {
                const q = memberSearch.trim().toLowerCase();
                if (!q) return true;
                return (
                  m.display_name.toLowerCase().includes(q) ||
                  (m.email || "").toLowerCase().includes(q) ||
                  (m.role || "").toLowerCase().includes(q)
                );
              }).length === 0 ? (
                <div className="py-6 text-center text-xs font-mono text-text-muted">
                  No other workspace members found. Invite or provision members in Members &amp; Private IDs.
                </div>
              ) : (
                otherMembers
                  .filter((m) => {
                    const q = memberSearch.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      m.display_name.toLowerCase().includes(q) ||
                      (m.email || "").toLowerCase().includes(q) ||
                      (m.role || "").toLowerCase().includes(q)
                    );
                  })
                  .map((m) => (
                    <button
                      key={m.user_id}
                      type="button"
                      onClick={() => {
                        setNewChatOpen(false);
                        startDmWithMember(m.user_id);
                      }}
                      className="w-full px-3 py-2 rounded-[6px] border border-border-subtle bg-surface-secondary/50 hover:border-border-strong hover:bg-surface-elevated text-left flex items-center justify-between gap-2 transition-colors"
                    >
                      <div className="min-w-0 flex items-center gap-2.5">
                        <span
                          className={`w-2 h-2 rounded-full flex-shrink-0 ${
                            m.is_online
                              ? "bg-semantic-success"
                              : m.presence_hidden
                              ? "bg-border-primary"
                              : "bg-text-muted/50"
                          }`}
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-text-primary truncate">
                            {m.display_name}
                          </div>
                          <div className="text-[10px] font-mono text-text-muted truncate">
                            {m.email ? `${m.email} · ` : ""}
                            {formatLastSeen(m.last_seen_at, m.is_online, m.presence_hidden)}
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded border border-border-subtle text-text-muted flex-shrink-0">
                        {m.role || "member"}
                      </span>
                    </button>
                  ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* New Group Modal */}
      {newGroupOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setNewGroupOpen(false)}
        >
          <form
            onSubmit={handleCreateGroup}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[10px] border border-border-strong bg-surface-primary p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium text-text-primary flex items-center gap-2">
                <UserPlus className="w-4 h-4" />
                <span>Create Group Chat</span>
              </h2>
              <button type="button" onClick={() => setNewGroupOpen(false)}>
                <X className="w-4 h-4 text-text-muted" />
              </button>
            </div>

            <input
              type="text"
              required
              value={groupTitle}
              onChange={(e) => setGroupTitle(e.target.value)}
              placeholder="Group name (e.g. Hackathon Core Team)"
              className="w-full px-3 py-2 rounded-[6px] bg-surface-secondary border border-border-primary text-xs text-text-primary"
            />

            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              <div className="text-[10px] font-mono uppercase text-text-muted">Select Members</div>
              {otherMembers.map((m) => {
                const checked = groupMemberIds.includes(m.user_id);
                return (
                  <label
                    key={m.user_id}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded border border-border-subtle bg-surface-secondary/50 text-xs cursor-pointer"
                  >
                    <span className="text-text-primary">{m.display_name}</span>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setGroupMemberIds((prev) =>
                          e.target.checked
                            ? [...prev, m.user_id]
                            : prev.filter((id) => id !== m.user_id)
                        )
                      }
                      className="accent-white"
                    />
                  </label>
                );
              })}
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNewGroupOpen(false)}
                className="px-3 py-1.5 rounded-[6px] border border-border-primary text-xs text-text-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3 py-1.5 rounded-[6px] bg-white text-[#080809] text-xs font-medium flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Group</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Attach Link Modal */}
      {linkModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLinkModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-[10px] border border-border-strong bg-surface-primary p-4 space-y-3"
          >
            <div className="flex items-center justify-between text-xs font-medium text-text-primary">
              <span>Attach Link</span>
              <button type="button" onClick={() => setLinkModalOpen(false)}>
                <X className="w-4 h-4 text-text-muted" />
              </button>
            </div>
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-3 py-2 rounded-[6px] bg-surface-secondary border border-border-primary text-xs font-mono text-text-primary"
            />
            <input
              type="text"
              value={linkTitle}
              onChange={(e) => setLinkTitle(e.target.value)}
              placeholder="Label (optional)"
              className="w-full px-3 py-2 rounded-[6px] bg-surface-secondary border border-border-primary text-xs text-text-primary"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setLinkModalOpen(false)}
                className="px-3 py-1.5 rounded-[6px] border border-border-primary text-xs text-text-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={addLinkAttachment}
                className="px-3 py-1.5 rounded-[6px] bg-white text-[#080809] text-xs font-medium"
              >
                Attach
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense
      fallback={
        <div className="py-16 flex items-center justify-center text-xs font-mono text-text-muted">
          Loading Workspace Chat...
        </div>
      }
    >
      <ChatContent />
    </Suspense>
  );
}
