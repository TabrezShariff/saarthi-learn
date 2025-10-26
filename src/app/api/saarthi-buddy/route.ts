import { NextRequest, NextResponse } from "next/server";
import { generateGeminiAnswer } from "@/lib/gemini";

interface StoredMessage {
  id: string;
  content: string;
  sender: "user" | "ai";
  subject?: string;
  timestamp: string;
  updatedAt?: string;
}

// In-memory store (for demo purposes - use database in production)
const messagesStore: StoredMessage[] = [];

export async function GET() {
  try {
    return NextResponse.json({
      success: true,
      messages: messagesStore,
      count: messagesStore.length,
    });
  } catch (error) {
    console.error("GET Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch messages",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { message, subject } = body || {};

    // Validate input
    if (!message || !String(message).trim()) {
      return NextResponse.json(
        {
          error: "Message is required",
        },
        { status: 400 }
      );
    }

    console.log("📨 Received message:", message);
    console.log("📚 Subject:", subject);

    // Store user message
    const userMessage: StoredMessage = {
      id: Date.now().toString(),
      content: String(message).trim(),
      sender: "user",
      subject: subject || undefined,
      timestamp: new Date().toISOString(),
    };
    messagesStore.push(userMessage);

    // Build context from recent chat history (last 10 messages)
    const recentMessages = messagesStore.slice(-10);
    const chatHistory = recentMessages
      .map(
        (m) =>
          `${m.sender === "user" ? "Student" : "Saarthi Buddy"}: ${m.content}`
      )
      .join("\n");

    // Construct enhanced prompt for Gemini
    const systemPrompt = [
      "You are Saarthi Buddy, an intelligent and friendly AI tutor on the Saarthi-Learn educational platform.",
      "Your role is to help students learn and understand concepts clearly.",
      "",
      "Guidelines:",
      "- Provide clear, accurate, and educational responses",
      "- Use simple language appropriate for students",
      "- Break down complex topics into easy-to-understand steps",
      "- Encourage learning and critical thinking",
      "- Be patient, supportive, and motivating",
      "- If asked about the platform, mention features like: Dashboard, Courses, Notes, Study Buddy, Community",
      "- Stay focused on educational content and avoid off-topic discussions",
      "",
      subject ? `Subject Context: ${subject}` : "Subject: General Learning",
      "",
      chatHistory ? `Recent Conversation:\n${chatHistory}\n` : "",
      `Current Question: ${String(message).trim()}`,
      "",
      "Please provide a helpful, educational response:",
    ]
      .filter(Boolean)
      .join("\n");

    console.log("🤖 Calling Gemini AI...");

    // Call Gemini API with error handling
    let aiText: string;
    try {
      aiText = await generateGeminiAnswer(systemPrompt);
      console.log("✅ AI response generated successfully");
    } catch (error) {
      console.error("❌ Gemini API Error:", error);
      const errorMsg = error instanceof Error ? error.message : String(error);

      // Check if it's an API key issue
      if (
        errorMsg.includes("GEMINI_API_KEY") ||
        errorMsg.includes("GOOGLE_AI_API_KEY")
      ) {
        aiText =
          "⚠️ AI service is not configured. Please contact the administrator to set up the GEMINI_API_KEY in the environment variables.";
      }
      // Check if it's a rate limit issue
      else if (
        errorMsg.includes("quota") ||
        errorMsg.includes("429") ||
        errorMsg.includes("capacity")
      ) {
        aiText =
          "⏳ I'm currently experiencing high demand. Please try again in a moment.";
      }
      // Generic error fallback
      else {
        aiText = `I apologize, but I encountered an issue processing your request. Please try:\n\n1. Rephrasing your question\n2. Checking your internet connection\n3. Trying again in a moment\n\nIf the problem persists, please contact support.`;
      }
    }

    // Store AI response
    const aiMessage: StoredMessage = {
      id: (Date.now() + 1).toString(),
      content: aiText,
      sender: "ai",
      subject: subject || undefined,
      timestamp: new Date().toISOString(),
    };
    messagesStore.push(aiMessage);

    console.log("✅ Response sent successfully");

    return NextResponse.json({
      success: true,
      userMessage,
      aiMessage,
    });
  } catch (error) {
    console.error("POST Error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to process message";
    return NextResponse.json(
      {
        success: false,
        error: message,
      },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, content } = body;

    const message = messagesStore.find((m) => m.id === id);
    if (!message) {
      return NextResponse.json({ error: "Message not found" }, { status: 404 });
    }

    message.content = content;
    message.updatedAt = new Date().toISOString();

    return NextResponse.json({ success: true, message });
  } catch (error) {
    console.error("PUT Error:", error);
    return NextResponse.json(
      { error: "Failed to update message" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, ...updates } = body;

    const message = messagesStore.find((m) => m.id === id);
    if (!message) {
      return NextResponse.json({ error: "Message not found" }, { status: 404 });
    }

    Object.assign(message, updates);
    message.updatedAt = new Date().toISOString();

    return NextResponse.json({ success: true, message });
  } catch (error) {
    console.error("PATCH Error:", error);
    return NextResponse.json(
      { error: "Failed to update message" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "Message ID required" },
        { status: 400 }
      );
    }

    const index = messagesStore.findIndex((m) => m.id === id);
    if (index === -1) {
      return NextResponse.json({ error: "Message not found" }, { status: 404 });
    }

    messagesStore.splice(index, 1);

    return NextResponse.json({ success: true, message: "Message deleted" });
  } catch (error) {
    console.error("DELETE Error:", error);
    return NextResponse.json(
      { error: "Failed to delete message" },
      { status: 500 }
    );
  }
}
