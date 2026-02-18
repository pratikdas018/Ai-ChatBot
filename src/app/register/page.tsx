"use client";

// Register page reuses Google authentication for account provisioning.
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import AuthPanel from "@/components/AuthPanel";
import Footer from "@/components/Footer";
import { clientAuth } from "@/lib/firebase-client";

export default function RegisterPage() {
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
    <main className="relative flex min-h-screen flex-col overflow-hidden">
      <div className="pointer-events-none absolute -left-10 bottom-10 h-60 w-60 rounded-full bg-cyan-400/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-12 top-10 h-64 w-64 rounded-full bg-blue-500/20 blur-3xl" />
      <div className="grid flex-1 place-items-center px-6">
        <AuthPanel mode="register" />
      </div>
      <Footer />
    </main>
  );
}
