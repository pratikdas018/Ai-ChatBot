# NeuroChat - Full Stack AI Chatbot SaaS

Production-ready AI chatbot SaaS built with Next.js 14 App Router, TypeScript, Tailwind CSS, Firebase client SDK (Auth + Firestore), and Gemini streaming.

## Tech Stack

- Next.js 14 (App Router)
- TypeScript
- Tailwind CSS
- Firebase Authentication (Google)
- Firestore (client SDK)
- Gemini API streaming responses
- Vercel-ready deployment

## Folder Structure

```txt
src/
|-- app/
|   |-- api/
|   |   |-- auth/[...nextauth]/route.ts    (deprecated)
|   |   |-- chat/route.ts
|   |   `-- conversation/route.ts          (deprecated)
|   |-- chat/page.tsx
|   |-- login/page.tsx
|   |-- register/page.tsx
|   |-- layout.tsx
|   `-- page.tsx
|-- components/
|   |-- AuthPanel.tsx
|   |-- ChatHeader.tsx
|   |-- ChatInput.tsx
|   |-- ChatMessage.tsx
|   |-- ChatSidebar.tsx
|   |-- ChatApp.tsx
|   `-- Loader.tsx
|-- hooks/
|   `-- useChat.ts
|-- lib/
|   |-- firebase-client.ts
|   `-- openai.ts
|-- models/
|   |-- Chat.ts
|   `-- User.ts
|-- types/
|   `-- chat.ts
`-- utils/
    |-- cn.ts
    `-- rateLimit.ts
```

## Environment Variables

Copy `.env.example` to `.env.local` and set values.

Required:

- `GEMINI_API_KEY`
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`

No Firebase Admin service account is required in this architecture.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Core Features

- Google sign-in via Firebase Auth (client-side)
- Client-side protected chat experience with auth state checks
- Streaming AI responses from Gemini API route
- Multiple conversations + message history in Firestore
- Reusable chat UI components
- Custom `useChat` hook for chat state and persistence
- Basic API rate limiting utility
