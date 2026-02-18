# NeuroChat

NeuroChat is a modern full-stack AI chatbot SaaS built with Next.js 14, TypeScript, Tailwind CSS, Firebase, and Gemini streaming.

## Highlights

- Google sign-in with Firebase Authentication
- Protected chat workspace with session-aware routing
- Real-time streaming responses from Gemini
- Multi-conversation history stored in Firestore
- Conversation search and filters (text, date, tag, model)
- Voice input (Web Speech API) and assistant text-to-speech
- Copy message action
- Per-conversation delete and delete-all history
- Rate limiting and message-length limits
- Strict Firestore security rules with field validation
- Dark, modern SaaS UI with reusable components

## Tech Stack

- Next.js 14 (App Router)
- TypeScript
- Tailwind CSS
- Firebase Auth + Firestore (client SDK)
- Gemini API via `@google/generative-ai`
- `react-markdown` + `remark-gfm`
- `lucide-react`

## Project Structure

```txt
src/
  app/
    api/
      chat/route.ts
      auth/[...nextauth]/route.ts      # deprecated (returns 410)
      conversation/route.ts            # deprecated (returns 410)
    chat/page.tsx
    login/page.tsx
    register/page.tsx
    layout.tsx
    page.tsx
    globals.css
  components/
    AuthPanel.tsx
    ChatApp.tsx
    ChatHeader.tsx
    ChatInput.tsx
    ChatMessage.tsx
    ChatSidebar.tsx
    Footer.tsx
    Loader.tsx
  constants/
    models.ts
  hooks/
    useChat.ts
    useSpeechRecognition.ts
  lib/
    firebase-client.ts
    openai.ts
  models/
    Chat.ts
    User.ts
  types/
    chat.ts
  utils/
    cn.ts
    rateLimit.ts
firestore.rules
```

## Environment Variables

Copy `.env.example` to `.env.local`.

```bash
cp .env.example .env.local
```

Required:

- `GEMINI_API_KEY`
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`

Optional tuning:

- `GEMINI_MODEL`
- `NEXT_PUBLIC_DEFAULT_MODEL`
- `MAX_MESSAGES_PER_MINUTE`
- `MAX_MESSAGES_PER_HOUR`
- `MAX_MESSAGES_PER_DAY`
- `MAX_USER_MESSAGE_LENGTH`
- `MAX_HISTORY_MESSAGE_LENGTH`
- `NEXT_PUBLIC_MAX_USER_MESSAGE_LENGTH`

## Firebase Setup

1. Create a Firebase project.
2. Enable Authentication -> Sign-in method -> Google.
3. Create Firestore Database (production or test mode).
4. Publish the rules from `firestore.rules`.
5. Add your local domain (for development) in Firebase authorized domains if needed.

If Firestore rules are not published, chat create/read/delete calls will fail with `permission-denied`.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## How Chat Works

1. User sends a message from `ChatInput`.
2. `useChat` writes the user message to Firestore and calls `/api/chat`.
3. `/api/chat` validates payload, applies rate limits, and streams Gemini output.
4. UI updates token-by-token while streaming.
5. Final assistant message is persisted in Firestore and conversation metadata is updated.

## Security and Limits

- Firestore rules enforce:
  - owner-only access
  - strict document shapes
  - field length caps
  - timestamp sanity checks
- API safeguards enforce:
  - per-minute/hour/day request limits
  - user message max length
  - history item length limit

Note: `src/utils/rateLimit.ts` is in-memory per runtime instance. For distributed production scale, replace with Redis/Upstash.

## Troubleshooting

- `Missing or insufficient permissions`:
  - publish `firestore.rules`
  - ensure user is authenticated
- `Failed to fetch` or `ERR_EMPTY_RESPONSE` on `/api/chat`:
  - check server console
  - confirm `GEMINI_API_KEY` in `.env.local`
  - restart dev server after env changes
- `404 model not found`:
  - pick a supported model in `src/constants/models.ts`
  - or set `GEMINI_MODEL`/`NEXT_PUBLIC_DEFAULT_MODEL`
- `429 quota exceeded`:
  - Gemini key/project quota is exhausted or disabled
  - enable billing or increase quotas in Google AI Studio / Google Cloud

## Scripts

- `npm run dev` - start development server
- `npm run build` - create production build
- `npm run start` - run production server
- `npm run lint` - run ESLint

## Deploy on Vercel

1. Push this repo to GitHub.
2. Import project in Vercel.
3. Add all variables from `.env.example` to Vercel project settings.
4. Deploy.

## Author

Developed by [Pratik Das](https://pratik-web.vercel.app/)
