"use client";

// Individual chat bubble with markdown rendering and streaming cursor effect.
import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { ChatMessage as ChatMessageType } from "@/types/chat";
import { cn } from "@/utils/cn";

interface ChatMessageProps {
  message: ChatMessageType;
  isStreaming?: boolean;
}

export default function ChatMessage({
  message,
  isStreaming = false,
}: ChatMessageProps) {
  const isUser = message.role === "user";
  const [copied, setCopied] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    setSpeechSupported(typeof window !== "undefined" && "speechSynthesis" in window);
  }, []);

  async function handleCopy() {
    if (!message.content.trim()) {
      return;
    }

    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  function handleSpeak() {
    if (!speechSupported || !message.content.trim()) {
      return;
    }

    const synth = window.speechSynthesis;
    if (speaking) {
      synth.cancel();
      setSpeaking(false);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(message.content);
    utterance.rate = 1;
    utterance.pitch = 1;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);

    synth.cancel();
    synth.speak(utterance);
    setSpeaking(true);
  }

  return (
    <article
      className={cn(
        "animate-fade-up flex w-full",
        isUser ? "justify-end" : "justify-start",
      )}
    >
      <div
        className={cn(
          "relative max-w-[92%] rounded-2xl border px-4 py-3 text-sm shadow-lg sm:max-w-3xl",
          isUser
            ? "border-cyan-400/40 bg-gradient-to-r from-cyan-500/16 to-sky-500/14 text-cyan-50"
            : "border-slate-600/70 bg-slate-900/70 text-slate-100",
        )}
      >
        <div>
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
              ul: ({ children }) => <ul className="mb-2 list-disc pl-5">{children}</ul>,
              ol: ({ children }) => (
                <ol className="mb-2 list-decimal pl-5">{children}</ol>
              ),
              code: ({ children }) => (
                <code className="rounded bg-slate-950/80 px-1 py-0.5 text-cyan-300">
                  {children}
                </code>
              ),
              pre: ({ children }) => (
                <pre className="mb-2 overflow-x-auto rounded-lg border border-slate-700/70 bg-slate-950 p-3 text-xs">
                  {children}
                </pre>
              ),
              a: ({ href, children }) => (
                <a
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  className="text-cyan-300 underline"
                >
                  {children}
                </a>
              ),
            }}
          >
            {message.content || (isStreaming ? " " : "")}
          </ReactMarkdown>
        </div>

        <div className="mt-3 flex items-center justify-end gap-2">
          {!isUser ? (
            <button
              type="button"
              onClick={handleSpeak}
              disabled={!speechSupported || !message.content.trim()}
              className="rounded-md border border-slate-600/80 bg-slate-900/50 px-2 py-1 text-[11px] text-slate-300 transition hover:border-cyan-400/55 hover:bg-slate-800/80 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {speaking ? "Stop" : "Speak"}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => void handleCopy()}
            disabled={!message.content.trim()}
            className="rounded-md border border-slate-600/80 bg-slate-900/50 px-2 py-1 text-[11px] text-slate-300 transition hover:border-cyan-400/55 hover:bg-slate-800/80 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {copied ? "Copied" : "Copy"}
          </button>
        </div>

        {isStreaming ? (
          <span className="ml-1 inline-block h-4 w-2 animate-pulse rounded-sm bg-cyan-300 align-middle" />
        ) : null}
      </div>
    </article>
  );
}
