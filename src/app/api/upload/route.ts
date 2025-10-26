import { NextResponse } from "next/server";

// Placeholder route - not yet implemented
export async function POST() {
  return NextResponse.json(
    { error: "Upload functionality not yet implemented" },
    { status: 501 }
  );
}
