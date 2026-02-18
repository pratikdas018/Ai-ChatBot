"use client";

// Message input area with keyboard shortcuts and send action.
import { FormEvent, useRef, useState } from "react";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";

interface ChatInputProps {
  onSend: (message: string) => Promise<void>;
  isLoading: boolean;
  maxLength?: number;
  selectedModel: string;
  modelOptions: readonly string[];
  onChangeModel: (model: string) => void;
}

export default function ChatInput({
  onSend,
  isLoading,
  maxLength = 2000,
  selectedModel,
  modelOptions,
  onChangeModel,
}: ChatInputProps) {
  const [value, setValue] = useState("");
  const dictatedBaseRef = useRef("");
  const {
    isSupported,
    isListening,
    error: voiceError,
    clearError,
    startListening,
    stopListening,
  } = useSpeechRecognition();

  async function submitMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const message = value.trim();
    if (!message || isLoading) {
      return;
    }

    if (isListening) {
      stopListening();
    }

    setValue("");
    dictatedBaseRef.current = "";
    await onSend(message);
  }

  async function quickSend() {
    const message = value.trim();
    if (!message || isLoading) {
      return;
    }

    if (isListening) {
      stopListening();
    }

    setValue("");
    dictatedBaseRef.current = "";
    await onSend(message);
  }

  function startVoiceCapture() {
    clearError();
    dictatedBaseRef.current = value.trim();

    startListening({
      lang: "en-US",
      onInterimText: (interimText) => {
        const spacer = dictatedBaseRef.current && interimText ? " " : "";
        const nextValue = `${dictatedBaseRef.current}${spacer}${interimText}`.slice(
          0,
          maxLength,
        );
        setValue(nextValue);
      },
      onFinalText: (finalText) => {
        const spacer = dictatedBaseRef.current && finalText ? " " : "";
        const nextBase = `${dictatedBaseRef.current}${spacer}${finalText}`
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, maxLength);
        dictatedBaseRef.current = nextBase;
        setValue(nextBase);
      },
    });
  }

  return (
    <form
      onSubmit={submitMessage}
      className="border-t border-slate-700/70 bg-slate-900/40 p-3 backdrop-blur sm:p-4"
    >
      <div className="glass-panel panel-glow mx-auto flex max-w-4xl flex-col gap-2 rounded-2xl p-3 sm:flex-row sm:items-end sm:gap-3">
        <textarea
          rows={1}
          value={value}
          maxLength={maxLength}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              void quickSend();
            }
          }}
          placeholder="Ask NeuroChat anything..."
          className="max-h-40 min-h-10 w-full flex-1 resize-y bg-transparent text-sm text-slate-100 outline-none placeholder:text-slate-500"
        />
        <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto sm:flex-nowrap">
          <label className="mono sr-only" htmlFor="model-select">
            Model
          </label>
          <select
            id="model-select"
            value={selectedModel}
            onChange={(event) => onChangeModel(event.target.value)}
            disabled={isLoading}
            className="mono min-w-[150px] flex-1 rounded-xl border border-slate-600/70 bg-slate-900/70 px-2 py-2 text-[11px] uppercase tracking-[0.08em] text-slate-200 outline-none transition hover:border-cyan-400/60 disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none"
          >
            {modelOptions.map((model) => (
              <option key={model} value={model}>
                {model}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              if (isListening) {
                stopListening();
              } else {
                startVoiceCapture();
              }
            }}
            disabled={!isSupported || isLoading}
            className="rounded-xl border border-slate-600/70 bg-slate-900/70 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/60 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isListening ? "Stop" : "Voice"}
          </button>
          <button
            type="submit"
            disabled={isLoading || !value.trim()}
            className="w-full rounded-xl bg-gradient-to-r from-cyan-300 to-sky-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            Send
          </button>
        </div>
      </div>
      <p className="mono mx-auto mt-2 max-w-4xl text-[10px] uppercase tracking-[0.12em] text-slate-500 sm:text-[11px]">
        Press Enter to send, Shift + Enter for a new line. {value.length}/{maxLength}
      </p>
      {isListening ? (
        <p className="mono mx-auto mt-1 max-w-4xl text-[11px] uppercase tracking-[0.12em] text-cyan-300">
          Listening... speak now
        </p>
      ) : null}
      {voiceError ? (
        <p className="mx-auto mt-1 max-w-4xl text-xs text-rose-300">{voiceError}</p>
      ) : null}
    </form>
  );
}
