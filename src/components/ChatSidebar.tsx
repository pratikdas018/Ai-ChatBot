"use client";

// Conversation navigation sidebar with client-triggered conversation creation.
import { useMemo, useState } from "react";
import type { Conversation } from "@/types/chat";
import { cn } from "@/utils/cn";

interface ChatSidebarProps {
  conversations: Conversation[];
  activeConversationId: string | null;
  onSelectConversation: (conversationId: string) => Promise<void>;
  onCreateConversation: () => Promise<void>;
  onDeleteConversation: (conversationId: string) => Promise<void>;
  deletingConversationId: string | null;
  onDeleteAllHistory: () => Promise<void>;
  isDeletingHistory: boolean;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

function formatTime(timestamp: number) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(timestamp));
}

function matchesDateFilter(updatedAt: number, dateFilter: string) {
  if (dateFilter === "all") {
    return true;
  }

  const now = Date.now();
  const windowMs =
    dateFilter === "24h"
      ? 24 * 60 * 60 * 1000
      : dateFilter === "7d"
        ? 7 * 24 * 60 * 60 * 1000
        : dateFilter === "30d"
          ? 30 * 24 * 60 * 60 * 1000
          : 90 * 24 * 60 * 60 * 1000;

  return updatedAt >= now - windowMs;
}

export default function ChatSidebar({
  conversations,
  activeConversationId,
  onSelectConversation,
  onCreateConversation,
  onDeleteConversation,
  deletingConversationId,
  onDeleteAllHistory,
  isDeletingHistory,
  isMobileOpen,
  onCloseMobile,
}: ChatSidebarProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [dateFilter, setDateFilter] = useState("all");
  const [tagFilter, setTagFilter] = useState("all");
  const [modelFilter, setModelFilter] = useState("all");

  const availableTags = useMemo(() => {
    const tags: string[] = [];

    for (const conversation of conversations) {
      for (const tag of conversation.tags ?? []) {
        if (!tags.includes(tag)) {
          tags.push(tag);
        }
      }
    }

    return tags.sort((a, b) => a.localeCompare(b));
  }, [conversations]);

  const availableModels = useMemo(() => {
    const models: string[] = [];

    for (const conversation of conversations) {
      if (conversation.model && !models.includes(conversation.model)) {
        models.push(conversation.model);
      }
    }

    return models.sort((a, b) => a.localeCompare(b));
  }, [conversations]);

  const filteredConversations = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return conversations.filter((conversation) => {
      const searchableText = [
        conversation.title,
        conversation.lastMessage ?? "",
        (conversation.tags ?? []).join(" "),
        conversation.model ?? "",
      ]
        .join(" ")
        .toLowerCase();

      const queryMatch =
        normalizedQuery.length === 0 || searchableText.includes(normalizedQuery);
      const dateMatch = matchesDateFilter(conversation.updatedAt, dateFilter);
      const tagMatch =
        tagFilter === "all" || (conversation.tags ?? []).includes(tagFilter);
      const modelMatch =
        modelFilter === "all" || conversation.model === modelFilter;

      return queryMatch && dateMatch && tagMatch && modelMatch;
    });
  }, [conversations, dateFilter, modelFilter, searchQuery, tagFilter]);

  return (
    <>
      <button
        type="button"
        aria-label="Close sidebar"
        onClick={onCloseMobile}
        className={cn(
          "fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-sm transition-opacity md:hidden",
          isMobileOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0",
        )}
      />
      <aside
        className={cn(
          "glass-panel fixed inset-y-2 left-2 z-50 flex w-[88vw] max-w-sm flex-col rounded-2xl p-4 transition-transform duration-300 md:relative md:inset-auto md:z-auto md:m-4 md:h-[calc(100dvh-2rem)] md:w-80 md:shrink-0 md:rounded-3xl",
          isMobileOpen
            ? "translate-x-0 pointer-events-auto"
            : "-translate-x-[112%] pointer-events-none md:pointer-events-auto",
          "md:translate-x-0",
        )}
      >
        <div className="mb-3 flex items-center justify-between">
          <p className="mono text-[11px] uppercase tracking-[0.22em] text-slate-400">
            Conversations
          </p>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-md border border-slate-600/70 px-2 py-1 text-xs text-slate-300 transition hover:border-cyan-400/55 hover:text-cyan-200 md:hidden"
          >
            Close
          </button>
        </div>

        <button
          type="button"
          onClick={() => void onCreateConversation()}
          className="panel-glow w-full rounded-xl bg-gradient-to-r from-cyan-300 to-sky-400 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:scale-[1.01]"
        >
          + New conversation
        </button>
        <button
          type="button"
          onClick={() => {
            const shouldDelete = window.confirm(
              "Delete all chat history? This action cannot be undone.",
            );
            if (shouldDelete) {
              void onDeleteAllHistory();
            }
          }}
          disabled={conversations.length === 0 || isDeletingHistory}
          className="mt-2 w-full rounded-xl border border-rose-500/40 bg-rose-900/10 px-4 py-2 text-sm font-semibold text-rose-200 transition hover:bg-rose-900/30 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isDeletingHistory ? "Deleting history..." : "Delete all history"}
        </button>

        <div className="mt-3 space-y-2">
          <input
            type="text"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search title, message, tag..."
            className="w-full rounded-xl border border-slate-700/70 bg-slate-900/50 px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-cyan-400/60"
          />
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 md:grid-cols-3">
            <select
              value={dateFilter}
              onChange={(event) => setDateFilter(event.target.value)}
              className="mono rounded-lg border border-slate-700/70 bg-slate-900/50 px-2 py-2 text-[10px] uppercase tracking-[0.12em] text-slate-200 outline-none"
            >
              <option value="all">All Time</option>
              <option value="24h">24 Hours</option>
              <option value="7d">7 Days</option>
              <option value="30d">30 Days</option>
              <option value="90d">90 Days</option>
            </select>
            <select
              value={tagFilter}
              onChange={(event) => setTagFilter(event.target.value)}
              className="mono rounded-lg border border-slate-700/70 bg-slate-900/50 px-2 py-2 text-[10px] uppercase tracking-[0.12em] text-slate-200 outline-none"
            >
              <option value="all">All Tags</option>
              {availableTags.map((tag) => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              ))}
            </select>
            <select
              value={modelFilter}
              onChange={(event) => setModelFilter(event.target.value)}
              className="mono rounded-lg border border-slate-700/70 bg-slate-900/50 px-2 py-2 text-[10px] uppercase tracking-[0.12em] text-slate-200 outline-none"
            >
              <option value="all">All Models</option>
              {availableModels.map((model) => (
                <option key={model} value={model}>
                  {model}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 flex-1 space-y-2 overflow-y-auto pr-1">
          {conversations.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-600/70 p-3 text-sm text-slate-400">
              No conversations yet. Start a new one.
            </p>
          ) : filteredConversations.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-600/70 p-3 text-sm text-slate-400">
              No conversations match your search/filters.
            </p>
          ) : (
            filteredConversations.map((conversation) => {
              const isDeleting = deletingConversationId === conversation.id;

              return (
                <div key={conversation.id} className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      void onSelectConversation(conversation.id);
                    }}
                    disabled={isDeleting}
                    className={cn(
                      "w-full rounded-xl border px-3 py-3 pr-12 text-left transition disabled:cursor-not-allowed disabled:opacity-60",
                      activeConversationId === conversation.id
                        ? "border-cyan-400/50 bg-cyan-500/10"
                        : "border-slate-700/70 bg-slate-900/40 hover:border-cyan-500/40 hover:bg-slate-900/70",
                    )}
                  >
                    <p className="truncate text-sm font-medium text-slate-100">
                      {conversation.title}
                    </p>
                    <p className="mt-1 truncate text-xs text-slate-400">
                      {conversation.lastMessage || "No messages yet"}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {formatTime(conversation.updatedAt)}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-1">
                      {conversation.model ? (
                        <span className="mono rounded border border-slate-600/70 bg-slate-900/60 px-1.5 py-0.5 text-[10px] uppercase tracking-[0.14em] text-cyan-300">
                          {conversation.model}
                        </span>
                      ) : null}
                      {(conversation.tags ?? []).slice(0, 2).map((tag) => (
                        <span
                          key={tag}
                          className="rounded border border-slate-600/70 bg-slate-900/60 px-1.5 py-0.5 text-[10px] text-slate-300"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const shouldDelete = window.confirm(
                        "Delete this conversation? This action cannot be undone.",
                      );
                      if (shouldDelete) {
                        void onDeleteConversation(conversation.id);
                      }
                    }}
                    disabled={isDeleting || isDeletingHistory}
                    className="absolute right-2 top-2 rounded-md border border-rose-500/45 bg-rose-900/20 px-2 py-1 text-[11px] font-semibold text-rose-200 transition hover:bg-rose-900/40 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isDeleting ? "..." : "Del"}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </aside>
    </>
  );
}
