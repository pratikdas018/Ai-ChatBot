// Conversation persistence is now handled directly from the Firebase client SDK.
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(
    {
      error: "Deprecated endpoint. Use Firebase client Firestore SDK directly.",
    },
    { status: 410 },
  );
}

export async function POST() {
  return NextResponse.json(
    {
      error: "Deprecated endpoint. Use Firebase client Firestore SDK directly.",
    },
    { status: 410 },
  );
}
