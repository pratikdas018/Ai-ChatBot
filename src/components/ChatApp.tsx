"use client";

// Main authenticated chat workspace composed of reusable UI pieces.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import ChatHeader from "@/components/ChatHeader";
import ChatInput from "@/components/ChatInput";
import ChatMessage from "@/components/ChatMessage";
import MobileChatNav from "@/components/MobileChatNav";
import ChatSidebar from "@/components/ChatSidebar";
import Footer from "@/components/Footer";
import Loader from "@/components/Loader";
import { clientAuth } from "@/lib/firebase-client";
import { useChat } from "@/hooks/useChat";

const inputLimitRaw = Number.parseInt(
  process.env.NEXT_PUBLIC_MAX_USER_MESSAGE_LENGTH ?? "2000",
  10,
);
const INPUT_MAX_USER_MESSAGE_LENGTH =
  Number.isFinite(inputLimitRaw) && inputLimitRaw > 0 ? inputLimitRaw : 2000;

interface ChatAppProps {
  userId: string;
  user: {
    name?: string | null;
    email?: string | null;
    image?: string | null;
  };
  initialConversationId?: string;
}

export default function ChatApp({
  userId,
  user,
  initialConversationId,
}: ChatAppProps) {
  const router = useRouter();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const {
    messages,
    conversations,
    activeConversationId,
    isLoading,
    deletingConversationId,
    error,
    selectedModel,
    modelOptions,
    setSelectedModel,
    sendMessage,
    selectConversation,
    createConversation,
    deleteConversation,
    deleteAllHistory,
    isDeletingHistory,
  } = useChat(userId, initialConversationId);

  async function handleCreateConversation() {
    await createConversation();
    setIsSidebarOpen(false);
  }

  async function handleSelectConversation(conversationId: string) {
    await selectConversation(conversationId);
    setIsSidebarOpen(false);
  }

  async function handleSignOut() {
    await signOut(clientAuth);
    setIsSettingsOpen(false);
    router.push("/login");
    router.refresh();
  }

  return (
    <main className="relative flex h-[100dvh] w-full overflow-hidden text-slate-100">
      <div className="pointer-events-none absolute -left-24 top-16 h-80 w-80 rounded-full bg-cyan-400/15 blur-3xl" />
      <div className="pointer-events-none absolute -right-28 bottom-24 h-96 w-96 rounded-full bg-blue-500/15 blur-3xl" />

      <ChatSidebar
        conversations={conversations}
        activeConversationId={activeConversationId}
        onSelectConversation={handleSelectConversation}
        onCreateConversation={handleCreateConversation}
        onDeleteConversation={deleteConversation}
        deletingConversationId={deletingConversationId}
        onDeleteAllHistory={deleteAllHistory}
        isDeletingHistory={isDeletingHistory}
        isMobileOpen={isSidebarOpen}
        onCloseMobile={() => setIsSidebarOpen(false)}
      />

      <section className="glass-panel m-2 flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl md:m-4 md:rounded-3xl">
        <ChatHeader name={user.name} email={user.email} image={user.image} />

        <div className="relative flex-1 overflow-y-auto p-3 sm:p-7">
          <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
            {messages.length === 0 ? (
              <div className="glass-panel animate-fade-up rounded-3xl border-dashed p-6 text-center sm:p-10">
                <p className="text-xl font-semibold text-slate-100">
                  Start chatting with NeuroChat
                </p>
                <p className="mx-auto mt-3 max-w-xl text-sm text-slate-300">
                  Ask technical questions, brainstorm ideas, or draft content.
                </p>
              </div>
            ) : (
              messages.map((message, index) => {
                const streaming =
                  isLoading &&
                  index === messages.length - 1 &&
                  message.role === "assistant";

                return (
                  <ChatMessage
                    key={message.id}
                    message={message}
                    isStreaming={streaming}
                  />
                );
              })
            )}

            {isLoading ? <Loader label="NeuroChat is typing..." /> : null}
            {error ? (
              <p className="animate-fade-up rounded-2xl border border-rose-500/40 bg-rose-900/20 p-3 text-sm text-rose-300">
                {error}
              </p>
            ) : null}
          </div>
        </div>

        <ChatInput
          onSend={sendMessage}
          isLoading={isLoading}
          maxLength={INPUT_MAX_USER_MESSAGE_LENGTH}
          selectedModel={selectedModel}
          modelOptions={modelOptions}
          onChangeModel={setSelectedModel}
        />
        <MobileChatNav
          onOpenSidebar={() => setIsSidebarOpen(true)}
          onCreateConversation={handleCreateConversation}
          onOpenSettings={() => setIsSettingsOpen(true)}
        />
        <div className="hidden md:block">
          <Footer compact />
        </div>
      </section>

      {isSettingsOpen ? (
        <div className="fixed inset-0 z-[60] flex items-end bg-slate-950/75 p-3 backdrop-blur-sm md:hidden">
          <div className="glass-panel w-full rounded-2xl p-4">
            <div className="mb-3">
              <p className="mono text-[11px] uppercase tracking-[0.18em] text-cyan-300">
                Account
              </p>
              <p className="mt-2 text-sm font-medium text-slate-100">
                {user.name ?? "NeuroChat User"}
              </p>
              <p className="text-xs text-slate-400">{user.email ?? ""}</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setIsSettingsOpen(false)}
                className="rounded-xl border border-slate-600/70 bg-slate-900/55 px-3 py-2 text-sm font-medium text-slate-200 transition hover:border-cyan-400/50 hover:bg-slate-800/80"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="rounded-xl border border-rose-500/45 bg-rose-900/20 px-3 py-2 text-sm font-medium text-rose-200 transition hover:bg-rose-900/35"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
