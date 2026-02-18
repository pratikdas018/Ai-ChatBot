"use client";

// Login page for Firebase Google authentication.
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import AuthPanel from "@/components/AuthPanel";
import { clientAuth } from "@/lib/firebase-client";

export default function LoginPage() {
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(clientAuth, (user) => {
      if (user) {
        router.replace("/chat");
      }
    });

    return unsubscribe;
  }, [router]);

  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden px-6">
      <div className="pointer-events-none absolute -left-16 top-20 h-56 w-56 rounded-full bg-cyan-400/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-16 bottom-14 h-64 w-64 rounded-full bg-sky-500/20 blur-3xl" />
      <AuthPanel mode="login" />
    </main>
  );
}
