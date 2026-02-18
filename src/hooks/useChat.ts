"use client";

// Client hook that manages Firebase conversations, Firestore persistence, and streaming responses.
import { useCallback, useEffect, useState } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  writeBatch,
  where,
} from "firebase/firestore";
import { CHAT_MODEL_OPTIONS, getDefaultChatModel } from "@/constants/models";
import { clientAuth, clientDb } from "@/lib/firebase-client";
import type { ChatMessage, Conversation, MessageRole } from "@/types/chat";

interface UseChatResult {
  messages: ChatMessage[];
  conversations: Conversation[];
  activeConversationId: string | null;
  isLoading: boolean;
  deletingConversationId: string | null;
  error: string | null;
  selectedModel: string;
  modelOptions: readonly string[];
  setSelectedModel: (model: string) => void;
  sendMessage: (message: string) => Promise<void>;
  selectConversation: (conversationId: string) => Promise<void>;
  createConversation: () => Promise<void>;
  deleteConversation: (conversationId: string) => Promise<void>;
  deleteAllHistory: () => Promise<void>;
  isDeletingHistory: boolean;
}

interface ModelMessage {
  role: MessageRole;
  content: string;
}

const clientMessageLimitRaw = Number.parseInt(
  process.env.NEXT_PUBLIC_MAX_USER_MESSAGE_LENGTH ?? "2000",
  10,
);
const CLIENT_MAX_USER_MESSAGE_LENGTH =
  Number.isFinite(clientMessageLimitRaw) && clientMessageLimitRaw > 0
    ? clientMessageLimitRaw
    : 2000;
const CONVERSATION_PREVIEW_LENGTH = 300;

const STOP_WORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "that",
  "this",
  "from",
  "have",
  "your",
  "you",
  "are",
  "was",
  "were",
  "what",
  "when",
  "where",
  "how",
  "why",
  "can",
  "could",
  "should",
  "would",
  "about",
  "into",
  "than",
  "then",
  "them",
  "they",
  "our",
  "out",
  "use",
  "using",
  "new",
  "chat",
]);

function normalizeConversation(raw: Conversation): Conversation {
  return {
    ...raw,
    tags: Array.isArray(raw.tags)
      ? raw.tags
          .filter((entry): entry is string => typeof entry === "string")
          .map((entry) => entry.trim().toLowerCase())
          .filter((entry) => entry.length > 0)
      : [],
    model: typeof raw.model === "string" && raw.model.trim().length > 0
      ? raw.model
      : getDefaultChatModel(),
  };
}

function deriveTagsFromText(text: string) {
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .map((entry) => entry.trim())
    .filter(
      (entry) =>
        entry.length >= 3 &&
        entry.length <= 20 &&
        !STOP_WORDS.has(entry),
    );

  const unique: string[] = [];
  for (const token of tokens) {
    if (!unique.includes(token)) {
      unique.push(token);
    }
    if (unique.length >= 6) {
      break;
    }
  }

  return unique;
}

function mergeTags(...tagLists: Array<string[] | undefined>) {
  const merged: string[] = [];

  for (const list of tagLists) {
    if (!Array.isArray(list)) {
      continue;
    }

    for (const tag of list) {
      const normalized = tag.trim().toLowerCase();
      if (!normalized) {
        continue;
      }

      if (!merged.includes(normalized)) {
        merged.push(normalized);
      }

      if (merged.length >= 8) {
        return merged;
      }
    }
  }

  return merged;
}

function toReadableError(error: unknown) {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code?: string }).code)
      : "";

  if (code.includes("permission-denied")) {
    return "Firestore permission denied. Publish Firestore rules and verify Vercel Firebase env values match the same Firebase project.";
  }

  if (code.includes("failed-precondition")) {
    return "Firestore database is not initialized. Create it in Firebase Console.";
  }

  if (error instanceof Error && error.message === "Failed to fetch") {
    return "Chat API connection dropped. Restart dev server and verify GEMINI_API_KEY in .env.local.";
  }

  return error instanceof Error ? error.message : "Unexpected chat error.";
}

async function waitForAuthUser(timeoutMs = 7000) {
  const existing = clientAuth.currentUser;
  if (existing) {
    return existing;
  }

  return new Promise<User | null>((resolve) => {
    const timeout = window.setTimeout(() => {
      unsubscribe();
      resolve(null);
    }, timeoutMs);

    const unsubscribe = onAuthStateChanged(clientAuth, (user) => {
      window.clearTimeout(timeout);
      unsubscribe();
      resolve(user);
    });
  });
}

async function ensureFirestoreAuth(expectedUserId: string) {
  const currentUser = clientAuth.currentUser ?? (await waitForAuthUser());

  if (!currentUser) {
    throw new Error("Authentication session is not ready. Please sign in again.");
  }

  if (currentUser.uid !== expectedUserId) {
    throw new Error("Authenticated user mismatch. Verify Firebase project env values.");
  }

  await currentUser.getIdToken();
}

export function useChat(
  userId: string,
  initialConversationId?: string,
): UseChatResult {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(
    initialConversationId ?? null,
  );
  const [isLoading, setIsLoading] = useState(false);
  const [isDeletingHistory, setIsDeletingHistory] = useState(false);
  const [deletingConversationId, setDeletingConversationId] = useState<string | null>(
    null,
  );
  const [selectedModel, setSelectedModel] = useState<string>(getDefaultChatModel());
  const [error, setError] = useState<string | null>(null);

  const loadConversations = useCallback(async () => {
    await ensureFirestoreAuth(userId);

    const conversationsRef = collection(clientDb, "conversations");
    const conversationQuery = query(conversationsRef, where("userId", "==", userId));
    const snapshot = await getDocs(conversationQuery);

    const items = snapshot.docs
      .map((entry) => normalizeConversation(entry.data() as Conversation))
      .sort((a, b) => b.updatedAt - a.updatedAt);

    setConversations(items);
  }, [userId]);

  const selectConversation = useCallback(async (conversationId: string) => {
    setError(null);
    setActiveConversationId(conversationId);

    const messagesRef = collection(clientDb, "conversations", conversationId, "messages");
    const messageQuery = query(messagesRef, orderBy("createdAt", "asc"));
    const snapshot = await getDocs(messageQuery);

    const nextMessages = snapshot.docs.map((entry) => entry.data() as ChatMessage);
    setMessages(nextMessages);

    const conversationSnapshot = await getDoc(
      doc(clientDb, "conversations", conversationId),
    );

    if (conversationSnapshot.exists()) {
      const conversationData = normalizeConversation(
        conversationSnapshot.data() as Conversation,
      );
      if (conversationData.model) {
        setSelectedModel(conversationData.model);
      }
    }
  }, []);

  const createConversation = useCallback(async () => {
    const conversationRef = doc(collection(clientDb, "conversations"));
    const now = Date.now();

    const conversation: Conversation = {
      id: conversationRef.id,
      userId,
      title: "New Chat",
      createdAt: now,
      updatedAt: now,
      lastMessage: "",
      model: selectedModel,
      tags: [],
    };

    await setDoc(conversationRef, conversation);
    setActiveConversationId(conversationRef.id);
    setMessages([]);
    await loadConversations();
  }, [loadConversations, selectedModel, userId]);

  const deleteAllHistory = useCallback(async () => {
    setError(null);
    setIsDeletingHistory(true);

    try {
      const conversationsRef = collection(clientDb, "conversations");
      const conversationQuery = query(conversationsRef, where("userId", "==", userId));
      const conversationSnapshot = await getDocs(conversationQuery);

      let batch = writeBatch(clientDb);
      let operationCount = 0;

      const commitBatchIfNeeded = async (force = false) => {
        if (force || operationCount >= 450) {
          if (operationCount > 0) {
            await batch.commit();
            batch = writeBatch(clientDb);
            operationCount = 0;
          }
        }
      };

      for (const conversationDoc of conversationSnapshot.docs) {
        const messagesRef = collection(
          clientDb,
          "conversations",
          conversationDoc.id,
          "messages",
        );
        const messagesSnapshot = await getDocs(messagesRef);

        for (const messageDoc of messagesSnapshot.docs) {
          batch.delete(messageDoc.ref);
          operationCount += 1;
          await commitBatchIfNeeded();
        }
      }

      await commitBatchIfNeeded(true);

      for (const conversationDoc of conversationSnapshot.docs) {
        batch.delete(conversationDoc.ref);
        operationCount += 1;
        await commitBatchIfNeeded();
      }

      await commitBatchIfNeeded(true);

      setMessages([]);
      setConversations([]);
      setActiveConversationId(null);
    } catch (err) {
      setError(toReadableError(err));
    } finally {
      setIsDeletingHistory(false);
    }
  }, [userId]);

  const deleteConversation = useCallback(
    async (conversationId: string) => {
      setError(null);
      setDeletingConversationId(conversationId);

      try {
        const messagesRef = collection(
          clientDb,
          "conversations",
          conversationId,
          "messages",
        );
        const messagesSnapshot = await getDocs(messagesRef);

        let batch = writeBatch(clientDb);
        let operationCount = 0;

        const commitBatchIfNeeded = async (force = false) => {
          if (force || operationCount >= 450) {
            if (operationCount > 0) {
              await batch.commit();
              batch = writeBatch(clientDb);
              operationCount = 0;
            }
          }
        };

        for (const messageDoc of messagesSnapshot.docs) {
          batch.delete(messageDoc.ref);
          operationCount += 1;
          await commitBatchIfNeeded();
        }

        await commitBatchIfNeeded(true);
        await deleteDoc(doc(clientDb, "conversations", conversationId));

        setConversations((previous) =>
          previous.filter((entry) => entry.id !== conversationId),
        );

        if (activeConversationId === conversationId) {
          setActiveConversationId(null);
          setMessages([]);
        } else {
          await loadConversations();
        }
      } catch (err) {
        setError(toReadableError(err));
      } finally {
        setDeletingConversationId(null);
      }
    },
    [activeConversationId, loadConversations],
  );

  useEffect(() => {
    void loadConversations().catch((err) => {
      setError(toReadableError(err));
    });
  }, [loadConversations]);

  useEffect(() => {
    if (!initialConversationId) {
      return;
    }

    void selectConversation(initialConversationId).catch((err) => {
      setError(toReadableError(err));
    });
  }, [initialConversationId, selectConversation]);

  const sendMessage = useCallback(
    async (rawMessage: string) => {
      const message = rawMessage.trim();
      if (!message || isLoading) {
        return;
      }

      if (message.length > CLIENT_MAX_USER_MESSAGE_LENGTH) {
        setError(
          `Message too long. Maximum allowed length is ${CLIENT_MAX_USER_MESSAGE_LENGTH} characters.`,
        );
        return;
      }

      setError(null);
      setIsLoading(true);

      let conversationId = activeConversationId;
      const now = Date.now();
      const derivedTags = deriveTagsFromText(message);
      const existingConversation = conversations.find(
        (entry) => entry.id === conversationId,
      );
      const conversationModel = selectedModel;
      const messagePreview = message.slice(0, CONVERSATION_PREVIEW_LENGTH);

      try {
        await ensureFirestoreAuth(userId);

        if (!conversationId) {
          const newConversationRef = doc(collection(clientDb, "conversations"));
          conversationId = newConversationRef.id;

          await setDoc(newConversationRef, {
            id: conversationId,
            userId,
            title: message.slice(0, 48),
            createdAt: now,
            updatedAt: now,
            lastMessage: messagePreview,
            model: conversationModel,
            tags: derivedTags,
          } as Conversation);

          setActiveConversationId(conversationId);
          setSelectedModel(conversationModel);
        }

        const userMessageRef = doc(
          collection(clientDb, "conversations", conversationId, "messages"),
        );
        const assistantMessageRef = doc(
          collection(clientDb, "conversations", conversationId, "messages"),
        );

        const userMessage: ChatMessage = {
          id: userMessageRef.id,
          conversationId,
          userId,
          role: "user",
          content: message,
          createdAt: now,
        };

        const assistantPlaceholder: ChatMessage = {
          id: assistantMessageRef.id,
          conversationId,
          userId,
          role: "assistant",
          content: "",
          createdAt: now + 1,
        };

        const historyForModel: ModelMessage[] = [
          ...messages.map((entry): ModelMessage => ({
            role: entry.role,
            content: entry.content,
          })),
          { role: "user", content: message },
        ];
        const recentHistory = historyForModel.slice(-20);

        setMessages((previous) => [...previous, userMessage, assistantPlaceholder]);

        await setDoc(userMessageRef, userMessage);
        await setDoc(
          doc(clientDb, "conversations", conversationId),
          {
            updatedAt: now,
            lastMessage: messagePreview,
            model: conversationModel,
            tags: mergeTags(existingConversation?.tags, derivedTags),
            title: existingConversation?.title ? existingConversation.title : message.slice(0, 48),
          },
          { merge: true },
        );

        const response = await fetch("/api/chat", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            history: recentHistory,
            userId,
            model: conversationModel,
          }),
        });

        if (!response.ok) {
          const payload = (await response.json().catch(() => null)) as
            | { error?: string }
            | null;
          throw new Error(payload?.error ?? "Chat request failed.");
        }

        const reader = response.body?.getReader();
        if (!reader) {
          throw new Error("Missing stream response body.");
        }

        const decoder = new TextDecoder();
        let assistantText = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) {
            break;
          }

          assistantText += decoder.decode(value, { stream: true });

          setMessages((previous) =>
            previous.map((entry) =>
              entry.id === assistantPlaceholder.id
                ? { ...entry, content: assistantText }
                : entry,
            ),
          );
        }

        const assistantMessage: ChatMessage = {
          ...assistantPlaceholder,
          content: assistantText,
          createdAt: Date.now(),
        };

        await setDoc(assistantMessageRef, assistantMessage);
        await setDoc(
          doc(clientDb, "conversations", conversationId),
          {
            updatedAt: Date.now(),
            lastMessage: assistantText.slice(0, 160),
          },
          { merge: true },
        );

        await loadConversations();
      } catch (err) {
        setError(toReadableError(err));
      } finally {
        setIsLoading(false);
      }
    },
    [
      activeConversationId,
      conversations,
      isLoading,
      loadConversations,
      messages,
      selectedModel,
      userId,
    ],
  );

  return {
    messages,
    conversations,
    activeConversationId,
    isLoading,
    deletingConversationId,
    error,
    selectedModel,
    modelOptions: CHAT_MODEL_OPTIONS,
    setSelectedModel,
    sendMessage,
    selectConversation,
    createConversation,
    deleteConversation,
    deleteAllHistory,
    isDeletingHistory,
  };
}
