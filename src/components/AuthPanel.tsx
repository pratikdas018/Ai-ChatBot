"use client";

// Firebase Google login UI using client-side auth only.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, signInWithPopup } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import Loader from "@/components/Loader";
import { clientAuth, clientDb, googleProvider } from "@/lib/firebase-client";

interface AuthPanelProps {
  mode: "login" | "register";
}

export default function AuthPanel({ mode }: AuthPanelProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(clientAuth, (user) => {
      if (user) {
        router.replace("/chat");
      } else {
        setCheckingSession(false);
      }
    });

    return unsubscribe;
  }, [router]);

  async function handleGoogleAuth() {
    setLoading(true);
    setError(null);

    try {
      const result = await signInWithPopup(clientAuth, googleProvider);
      const now = Date.now();
      await setDoc(
        doc(clientDb, "users", result.user.uid),
        {
          id: result.user.uid,
          email: result.user.email ?? "",
          name: result.user.displayName ?? "NeuroChat User",
          image: result.user.photoURL ?? null,
          provider: "google",
          lastLoginAt: now,
          createdAt: now,
        },
        { merge: true },
      );

      router.push("/chat");
      router.refresh();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Authentication failed.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  if (checkingSession) {
    return <Loader label="Checking session..." />;
  }

  return (
    <div className="glass-panel animate-fade-up w-full max-w-md rounded-3xl p-8 sm:p-10">
      <div className="inline-flex items-center gap-2 rounded-full border border-cyan-300/30 bg-cyan-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-cyan-200">
        Secure Access
      </div>
      <h1 className="mt-5 text-3xl font-semibold text-white">
        {mode === "login" ? "Welcome back" : "Create your account"}
      </h1>
      <p className="mt-3 text-sm text-slate-300">
        Sign in with Google to access NeuroChat.
      </p>

      <button
        type="button"
        onClick={handleGoogleAuth}
        disabled={loading}
        className="panel-glow mt-8 w-full rounded-xl bg-gradient-to-r from-cyan-300 to-sky-400 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading
          ? mode === "login"
            ? "Signing you in..."
            : "Creating account..."
          : "Continue with Google"}
      </button>

      {loading ? <Loader className="mt-4" label="Finalizing secure login" /> : null}
      {error ? (
        <p className="mt-4 rounded-xl border border-rose-500/40 bg-rose-900/20 px-3 py-2 text-sm text-rose-300">
          {error}
        </p>
      ) : null}
    </div>
  );
}
