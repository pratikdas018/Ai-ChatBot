"use client";

import { useState } from "react";
import { LayoutGrid, Plus, Settings2 } from "lucide-react";

interface MobileChatNavProps {
  onOpenSidebar: () => void;
  onCreateConversation: () => Promise<void>;
  onOpenSettings: () => void;
}

// Mobile-only bottom tab bar for quick workspace actions.
export default function MobileChatNav({
  onOpenSidebar,
  onCreateConversation,
  onOpenSettings,
}: MobileChatNavProps) {
  const [isCreating, setIsCreating] = useState(false);

  async function handleCreate() {
    if (isCreating) {
      return;
    }

    setIsCreating(true);
    try {
      await onCreateConversation();
    } finally {
      setIsCreating(false);
    }
  }

  return (
    <nav className="border-t border-slate-700/70 bg-slate-950/75 px-3 py-2 backdrop-blur md:hidden">
      <div className="glass-panel mx-auto grid max-w-4xl grid-cols-3 gap-2 rounded-2xl p-2">
        <button
          type="button"
          onClick={onOpenSidebar}
          className="flex flex-col items-center justify-center rounded-xl border border-slate-600/70 bg-slate-900/55 px-2 py-2 text-[11px] font-medium text-slate-200 transition hover:border-cyan-400/55 hover:text-cyan-200"
        >
          <LayoutGrid className="h-4 w-4" />
          <span className="mt-1">Chats</span>
        </button>
        <button
          type="button"
          onClick={() => void handleCreate()}
          disabled={isCreating}
          className="flex flex-col items-center justify-center rounded-xl border border-cyan-400/45 bg-cyan-500/15 px-2 py-2 text-[11px] font-medium text-cyan-100 transition hover:bg-cyan-500/25 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Plus className="h-4 w-4" />
          <span className="mt-1">{isCreating ? "Creating..." : "New"}</span>
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          className="flex flex-col items-center justify-center rounded-xl border border-slate-600/70 bg-slate-900/55 px-2 py-2 text-[11px] font-medium text-slate-200 transition hover:border-cyan-400/55 hover:text-cyan-200"
        >
          <Settings2 className="h-4 w-4" />
          <span className="mt-1">Settings</span>
        </button>
      </div>
    </nav>
  );
}
