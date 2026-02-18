"use client";

// Main authenticated chat workspace composed of reusable UI pieces.
import { useState } from "react";
import ChatHeader from "@/components/ChatHeader";
import ChatInput from "@/components/ChatInput";
import ChatMessage from "@/components/ChatMessage";
import ChatSidebar from "@/components/ChatSidebar";
import Footer from "@/components/Footer";
import Loader from "@/components/Loader";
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
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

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
        <ChatHeader
          name={user.name}
          email={user.email}
          image={user.image}
          onOpenSidebar={() => setIsSidebarOpen(true)}
          onCreateConversation={handleCreateConversation}
        />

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
        <Footer compact />
      </section>
    </main>
  );
}
