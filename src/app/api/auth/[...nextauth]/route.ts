// NextAuth endpoint is deprecated in the Firebase client-only architecture.
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(
    {
      error: "Deprecated endpoint. Authentication is handled by Firebase client SDK.",
    },
    { status: 410 },
  );
}

export async function POST() {
  return NextResponse.json(
    {
      error: "Deprecated endpoint. Authentication is handled by Firebase client SDK.",
    },
    { status: 410 },
  );
}
