"use client";

// Protected chat workspace page using Firebase client auth.
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { onAuthStateChanged, type User } from "firebase/auth";
import ChatApp from "@/components/ChatApp";
import Loader from "@/components/Loader";
import { clientAuth } from "@/lib/firebase-client";

function ChatPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [user, setUser] = useState<User | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(clientAuth, (nextUser) => {
      if (!nextUser) {
        setUser(null);
        router.replace("/login");
        return;
      }

      setUser(nextUser);
    });

    return unsubscribe;
  }, [router]);

  if (!user) {
    return (
      <main className="grid min-h-screen place-items-center px-4">
        <Loader label="Loading chat workspace..." />
      </main>
    );
  }

  return (
    <ChatApp
      userId={user.uid}
      user={{
        name: user.displayName,
        email: user.email,
        image: user.photoURL,
      }}
      initialConversationId={searchParams.get("conversationId") ?? undefined}
    />
  );
}

export default function ChatPage() {
  return (
    <Suspense
      fallback={
        <main className="grid min-h-screen place-items-center px-4">
          <Loader label="Loading chat workspace..." />
        </main>
      }
    >
      <ChatPageContent />
    </Suspense>
  );
}
