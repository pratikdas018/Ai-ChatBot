"use client";

// Top bar with app branding and authenticated user controls.
import { useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { clientAuth } from "@/lib/firebase-client";

interface ChatHeaderProps {
  name?: string | null;
  email?: string | null;
  image?: string | null;
  onOpenSidebar?: () => void;
  onCreateConversation?: () => Promise<void>;
}

export default function ChatHeader({
  name,
  email,
  image,
  onOpenSidebar,
  onCreateConversation,
}: ChatHeaderProps) {
  const router = useRouter();

  async function handleSignOut() {
    await signOut(clientAuth);
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="flex items-center justify-between gap-3 border-b border-slate-700/70 bg-slate-900/45 px-3 py-3 backdrop-blur sm:px-6 sm:py-4">
      <div className="min-w-0">
        <div className="mb-2 flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={onOpenSidebar}
            className="rounded-lg border border-slate-600/70 bg-slate-900/55 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-cyan-400/50 hover:bg-slate-800/80"
          >
            Chats
          </button>
          <button
            type="button"
            onClick={() => void onCreateConversation?.()}
            className="rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-2.5 py-1.5 text-xs font-medium text-cyan-100 transition hover:bg-cyan-500/25"
          >
            New
          </button>
        </div>
        <h1 className="text-lg font-semibold text-white sm:text-xl">NeuroChat</h1>
        <p className="mono text-[11px] uppercase tracking-[0.18em] text-slate-400">
          AI Chatbot Workspace
        </p>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image}
            alt={name ?? "User avatar"}
            className="h-8 w-8 rounded-full border border-slate-700 object-cover sm:h-9 sm:w-9"
          />
        ) : (
          <div className="grid h-8 w-8 place-items-center rounded-full border border-slate-700 bg-slate-800 text-xs font-semibold text-slate-200 sm:h-9 sm:w-9">
            {(name?.[0] ?? "U").toUpperCase()}
          </div>
        )}
        <div className="hidden text-right sm:block">
          <p className="text-sm font-medium text-slate-100">{name ?? "User"}</p>
          <p className="text-xs text-slate-400">{email ?? ""}</p>
        </div>
        <button
          type="button"
          onClick={() => void handleSignOut()}
          className="rounded-xl border border-slate-600/80 bg-slate-900/50 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-cyan-400/50 hover:bg-slate-800/80 sm:px-3 sm:py-2 sm:text-sm"
        >
          Sign out
        </button>
      </div>
    </header>
  );
}
