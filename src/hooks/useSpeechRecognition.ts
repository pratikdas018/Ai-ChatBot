"use client";

// Browser Web Speech API wrapper for microphone speech-to-text.
import { useCallback, useMemo, useRef, useState } from "react";

interface RecognitionResultItemLike {
  transcript: string;
}

interface RecognitionResultLike {
  isFinal: boolean;
  0: RecognitionResultItemLike;
}

interface RecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<RecognitionResultLike>;
}

interface RecognitionErrorEventLike {
  error: string;
}

interface RecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: RecognitionEventLike) => void) | null;
  onerror: ((event: RecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type RecognitionConstructor = new () => RecognitionLike;

interface StartListeningOptions {
  lang?: string;
  onInterimText?: (text: string) => void;
  onFinalText?: (text: string) => void;
}

function getRecognitionConstructor(): RecognitionConstructor | null {
  if (typeof window === "undefined") {
    return null;
  }

  const browserWindow = window as unknown as {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  };

  return (
    browserWindow.SpeechRecognition ?? browserWindow.webkitSpeechRecognition ?? null
  );
}

export function useSpeechRecognition() {
  const recognitionRef = useRef<RecognitionLike | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSupported = useMemo(
    () => getRecognitionConstructor() !== null,
    [],
  );

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
  }, []);

  const startListening = useCallback((options: StartListeningOptions = {}) => {
    const Recognition = getRecognitionConstructor();
    if (!Recognition) {
      setError("Voice input is not supported in this browser.");
      return;
    }

    setError(null);

    const recognition = new Recognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = options.lang ?? "en-US";

    recognition.onresult = (event) => {
      let interimText = "";
      let finalText = "";

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const transcript = result?.[0]?.transcript?.trim() ?? "";

        if (!transcript) {
          continue;
        }

        if (result.isFinal) {
          finalText += `${finalText ? " " : ""}${transcript}`;
        } else {
          interimText += `${interimText ? " " : ""}${transcript}`;
        }
      }

      if (interimText) {
        options.onInterimText?.(interimText);
      }

      if (finalText) {
        options.onFinalText?.(finalText);
      }
    };

    recognition.onerror = (event) => {
      const kind = event.error;

      if (kind === "not-allowed") {
        setError("Microphone permission denied.");
      } else if (kind === "no-speech") {
        setError("No speech detected. Try again.");
      } else {
        setError(`Voice input error: ${kind}.`);
      }

      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
      setIsListening(true);
    } catch (speechError) {
      const message =
        speechError instanceof Error
          ? speechError.message
          : "Could not start voice input.";
      setError(message);
      setIsListening(false);
    }
  }, []);

  return {
    isSupported,
    isListening,
    error,
    clearError,
    startListening,
    stopListening,
  };
}
