"use client";

// Top bar with app branding and authenticated user controls.
import { useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { clientAuth } from "@/lib/firebase-client";

interface ChatHeaderProps {
  name?: string | null;
  email?: string | null;
  image?: string | null;
}

export default function ChatHeader({ name, email, image }: ChatHeaderProps) {
  const router = useRouter();

  async function handleSignOut() {
    await signOut(clientAuth);
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="flex items-center justify-between border-b border-slate-700/70 bg-slate-900/45 px-4 py-4 backdrop-blur sm:px-6">
      <div>
        <h1 className="text-lg font-semibold text-white sm:text-xl">NeuroChat</h1>
        <p className="mono text-[11px] uppercase tracking-[0.18em] text-slate-400">
          AI Chatbot Workspace
        </p>
      </div>

      <div className="flex items-center gap-3">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image}
            alt={name ?? "User avatar"}
            className="h-9 w-9 rounded-full border border-slate-700 object-cover"
          />
        ) : (
          <div className="grid h-9 w-9 place-items-center rounded-full border border-slate-700 bg-slate-800 text-xs font-semibold text-slate-200">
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
          className="rounded-xl border border-slate-600/80 bg-slate-900/50 px-3 py-2 text-sm font-medium text-slate-200 transition hover:border-cyan-400/50 hover:bg-slate-800/80"
        >
          Sign out
        </button>
      </div>
    </header>
  );
}
