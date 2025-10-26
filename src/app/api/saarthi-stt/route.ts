import { NextRequest, NextResponse } from "next/server";
import { transcribeGeminiAudio } from "@/lib/gemini";

interface STTRequestBody {
  audioBase64?: string;
  mimeType?: string;
  lang?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: STTRequestBody = await request.json();
    const { audioBase64, mimeType, lang } = body || {};

    // Validate required fields
    if (!audioBase64 || !mimeType) {
      return NextResponse.json(
        {
          success: false,
          error: "audioBase64 and mimeType are required",
        },
        { status: 400 }
      );
    }

    console.log("🎤 Received audio for transcription");
    console.log("📝 MIME Type:", mimeType);
    console.log("🌍 Language hint:", lang || "en-US");

    try {
      // Call Gemini API for audio transcription
      const transcript = await transcribeGeminiAudio({
        audioBase64,
        mimeType,
        langHint: lang || "en-US",
      });

      console.log("✅ Transcription successful");
      console.log("📄 Transcript:", transcript);

      return NextResponse.json({
        success: true,
        transcript,
      });
    } catch (error) {
      console.error("❌ Transcription Error:", error);
      const errorMsg = error instanceof Error ? error.message : String(error);

      // Provide user-friendly error messages
      let userMessage: string;
      if (
        errorMsg.includes("GEMINI_API_KEY") ||
        errorMsg.includes("GOOGLE_AI_API_KEY")
      ) {
        userMessage =
          "Speech-to-text service is not configured. Please contact the administrator.";
      } else if (
        errorMsg.includes("quota") ||
        errorMsg.includes("429") ||
        errorMsg.includes("capacity")
      ) {
        userMessage =
          "Speech-to-text service is experiencing high demand. Please try again in a moment.";
      } else if (
        errorMsg.includes("unsupported") ||
        errorMsg.includes("format")
      ) {
        userMessage =
          "Audio format not supported. Please try a different recording format.";
      } else {
        userMessage = "Failed to transcribe audio. Please try again.";
      }

      return NextResponse.json(
        {
          success: false,
          error: userMessage,
          details: errorMsg,
        },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("STT POST Error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to process audio";
    return NextResponse.json(
      {
        success: false,
        error: message,
      },
      { status: 500 }
    );
  }
}
