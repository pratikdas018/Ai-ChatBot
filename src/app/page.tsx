"use client";

// Marketing-style root page that routes authenticated users directly to chat.
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import Loader from "@/components/Loader";
import Footer from "@/components/Footer";
import { clientAuth } from "@/lib/firebase-client";

export default function HomePage() {
  const router = useRouter();
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(clientAuth, (user) => {
      if (user) {
        router.replace("/chat");
        return;
      }

      setCheckingSession(false);
    });

    return unsubscribe;
  }, [router]);

  if (checkingSession) {
    return (
      <main className="grid min-h-screen place-items-center">
        <Loader label="Checking session..." />
      </main>
    );
  }

  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden">
      <div className="pointer-events-none absolute -left-20 top-10 h-64 w-64 rounded-full bg-cyan-400/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-16 bottom-20 h-72 w-72 rounded-full bg-blue-500/20 blur-3xl" />

      <div className="flex flex-1 items-center justify-center px-6 py-16">
        <section className="glass-panel animate-fade-up w-full max-w-4xl rounded-3xl p-10 sm:p-14">
          <div className="animate-fade-up stagger-1 inline-flex items-center gap-2 rounded-full border border-cyan-300/35 bg-cyan-500/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-cyan-200">
            <span className="pulse-ring h-2 w-2 rounded-full bg-cyan-300" />
            NeuroChat SaaS
          </div>

          <h1 className="animate-fade-up stagger-2 mt-7 text-4xl font-semibold leading-tight text-white sm:text-6xl">
            NeuroChat is a modern
            <span className="brand-gradient"> full-stack AI chatbot SaaS</span>
          </h1>

          <p className="animate-fade-up stagger-3 mt-6 max-w-3xl text-base text-slate-300 sm:text-lg">
            Built with Next.js 14, TypeScript, Tailwind CSS, Firebase Auth, and
            Firestore, NeuroChat delivers real-time Gemini streaming, persistent
            multi-thread conversations, secure user-based access control, and a
            production-ready interface engineered for SaaS teams.
          </p>

          <div className="animate-fade-up stagger-3 mt-10 flex flex-wrap items-center gap-3">
            <Link
              href="/login"
              className="panel-glow rounded-xl bg-gradient-to-r from-cyan-300 to-sky-400 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:scale-[1.02]"
            >
              Start Chatting
            </Link>
            <Link
              href="/register"
              className="rounded-xl border border-slate-600/80 bg-slate-900/60 px-6 py-3 text-sm font-semibold text-slate-100 transition hover:border-cyan-300/60 hover:bg-slate-800/80"
            >
              Create Account
            </Link>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            <article className="rounded-2xl border border-slate-700/70 bg-slate-900/50 p-4">
              <p className="mono text-[11px] uppercase tracking-[0.2em] text-cyan-300">
                Core Features
              </p>
              <p className="mt-3 text-sm text-slate-300">
                Google login, protected chat workspace, voice dictation, copy
                actions, per-thread deletion, and full history management.
              </p>
            </article>

            <article className="rounded-2xl border border-slate-700/70 bg-slate-900/50 p-4">
              <p className="mono text-[11px] uppercase tracking-[0.2em] text-cyan-300">
                AI Pipeline
              </p>
              <p className="mt-3 text-sm text-slate-300">
                Server-side Gemini streaming API with model fallback, quota-safe
                controls, message limits, and rate-limited request handling.
              </p>
            </article>

            <article className="rounded-2xl border border-slate-700/70 bg-slate-900/50 p-4">
              <p className="mono text-[11px] uppercase tracking-[0.2em] text-cyan-300">
                Data & Security
              </p>
              <p className="mt-3 text-sm text-slate-300">
                Firestore-backed conversations with strict validation rules,
                ownership checks, timestamp constraints, and scoped access.
              </p>
            </article>
          </div>
        </section>
      </div>

      <Footer />
    </main>
  );
}
