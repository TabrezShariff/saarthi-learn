"use client";

import { useState, useRef, useEffect } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  RotateCcw,
  Sparkles,
  BookOpen,
  MessageCircle,
  Zap,
  Send,
  Mic,
  Paperclip,
  Smile,
  File,
  X,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { Message, QuickAction } from "./config";

// ==================== CHAT HEADER ====================
export interface ChatHeaderProps {
  onResetChat: () => void;
  onVoiceToggle: () => void;
  voiceEnabled: boolean;
}

export const ChatHeader: React.FC<ChatHeaderProps> = ({
  onResetChat,
  onVoiceToggle,
  voiceEnabled,
}) => {
  return (
    <div className="px-5 py-3 bg-gradient-to-r from-[var(--brand-blue-1)] to-[var(--brand-blue-2)] flex-shrink-0">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2.5">
          <div className="relative">
            <Avatar className="h-8 w-8 ring-2 ring-white/80">
              <AvatarImage src="/saarthi-avatar.png" />
              <AvatarFallback className="bg-white text-brand-1 font-bold text-sm">
                S
              </AvatarFallback>
            </Avatar>
            <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-green-400 border-2 border-white rounded-full"></div>
          </div>
          <div>
            <h2 className="text-white font-semibold text-sm leading-tight">
              Saarthi Buddy
            </h2>
            <p className="text-white/90 text-xs leading-tight flex items-center gap-1">
              <Sparkles className="h-3 w-3" />
              Your AI Learning Companion
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className={`h-7 w-7 rounded-full transition-all ${
              voiceEnabled
                ? "bg-white/20 hover:bg-white/30"
                : "bg-white/10 hover:bg-white/20"
            }`}
            onClick={onVoiceToggle}
          >
            {voiceEnabled ? (
              <Volume2 className="h-3.5 w-3.5 text-white" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-white" />
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 rounded-full bg-white/10 hover:bg-white/20 transition-all"
            onClick={onResetChat}
          >
            <RotateCcw className="h-3.5 w-3.5 text-white" />
          </Button>
        </div>
      </div>
    </div>
  );
};

// ==================== EMPTY STATE ====================
function EmptyState() {
  return (
    <div className="flex items-center justify-center h-full min-h-[500px]">
      <div className="text-center space-y-5 max-w-md px-6">
        <div className="relative w-20 h-20 mx-auto">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-400 to-purple-400 opacity-20 rounded-full animate-pulse"></div>
          <div className="absolute inset-2 bg-white rounded-full flex items-center justify-center shadow-md">
            <Sparkles className="h-10 w-10 text-blue-600" />
          </div>
        </div>
        <div className="space-y-2.5">
          <h2 className="text-2xl font-bold text-gray-900">
            Welcome to Saarthi Buddy!
          </h2>
          <p className="text-gray-600 text-sm leading-relaxed">
            Your AI learning companion is ready to help you excel in your
            studies. Ask me anything or choose a quick topic to get started!
          </p>
        </div>
        <div className="flex items-center justify-center gap-4 text-xs text-gray-500">
          <div className="flex items-center gap-1.5">
            <BookOpen className="h-4 w-4" />
            <span>All Subjects</span>
          </div>
          <div className="flex items-center gap-1.5">
            <MessageCircle className="h-4 w-4" />
            <span>24/7 Available</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Zap className="h-4 w-4" />
            <span>Instant Help</span>
          </div>
        </div>
      </div>
    </div>
  );
}
// ==================== TYPING INDICATOR ====================
function TypingIndicator() {
  return (
    <div className="flex justify-start mb-3">
      <div className="flex items-center gap-2 bg-gray-100 rounded-2xl px-4 py-2.5">
        <Avatar className="h-6 w-6">
          <AvatarImage src="/saarthi-avatar.png" />
          <AvatarFallback className="bg-brand-1 text-white font-bold text-xs">
            S
          </AvatarFallback>
        </Avatar>
        <div className="flex space-x-1">
          <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce"></div>
          <div
            className="w-2 h-2 bg-blue-600 rounded-full animate-bounce"
            style={{ animationDelay: "150ms" }}
          ></div>
          <div
            className="w-2 h-2 bg-blue-600 rounded-full animate-bounce"
            style={{ animationDelay: "300ms" }}
          ></div>
        </div>
      </div>
    </div>
  );
}

// ==================== CHAT AREA ====================
interface ChatAreaProps {
  messages: Message[];
  isTyping?: boolean;
  onResetChat?: () => void;
  onVoiceToggle?: () => void;
  voiceEnabled?: boolean;
}

export function ChatArea({
  messages,
  isTyping,
  onResetChat,
  onVoiceToggle,
  voiceEnabled,
}: ChatAreaProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTop =
        messagesContainerRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      <ChatHeader
        onResetChat={onResetChat || (() => {})}
        onVoiceToggle={onVoiceToggle || (() => {})}
        voiceEnabled={!!voiceEnabled}
      />
      {messages.length === 0 ? (
        <EmptyState />
      ) : (
        <div
          ref={messagesContainerRef}
          className="flex-1 overflow-y-auto bg-gradient-to-br from-gray-50 to-blue-50/30"
          style={{ scrollbarGutter: "stable" }}
        >
          <div className="max-w-4xl mx-auto space-y-3 p-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${
                  message.sender === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`flex items-start gap-2 max-w-[80%] ${
                    message.sender === "user" ? "flex-row-reverse" : "flex-row"
                  }`}
                >
                  <Avatar className="h-7 w-7 flex-shrink-0">
                    {message.sender === "user" ? (
                      <>
                        <AvatarImage src="/user-avatar.png" />
                        <AvatarFallback className="bg-brand-1 text-white font-bold text-xs">
                          U
                        </AvatarFallback>
                      </>
                    ) : (
                      <>
                        <AvatarImage src="/saarthi-avatar.png" />
                        <AvatarFallback className="bg-brand-1 text-white font-bold text-xs">
                          S
                        </AvatarFallback>
                      </>
                    )}
                  </Avatar>
                  <div className="flex flex-col gap-1">
                    <div
                      className={`rounded-2xl px-4 py-2.5 ${
                        message.sender === "user"
                          ? "bg-gradient-to-br from-blue-600 to-blue-700 text-white"
                          : "bg-white shadow-sm border border-gray-200"
                      }`}
                    >
                      {message.subject && (
                        <div className="flex items-center gap-1.5 mb-1.5">
                          <Sparkles className="h-3 w-3" />
                          <span className="text-xs font-medium opacity-90">
                            {message.subject}
                          </span>
                        </div>
                      )}
                      <p
                        className={`text-sm leading-relaxed whitespace-pre-wrap ${
                          message.sender === "user"
                            ? "text-white"
                            : "text-gray-800"
                        }`}
                      >
                        {message.content}
                      </p>
                    </div>
                    <span
                      className={`text-xs text-gray-500 px-2 ${
                        message.sender === "user" ? "text-right" : "text-left"
                      }`}
                    >
                      {message.timestamp}
                    </span>
                  </div>
                </div>
              </div>
            ))}
            {isTyping && <TypingIndicator />}
            <div ref={messagesEndRef} />
          </div>
        </div>
      )}
    </div>
  );
}

// ==================== CHAT INPUT ====================
// Speech Recognition TypeScript interfaces
interface SpeechRecognitionEvent {
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
    };
  };
}

interface SpeechRecognition extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
}

interface WindowWithSpeechRecognition extends Window {
  SpeechRecognition?: new () => SpeechRecognition;
  webkitSpeechRecognition?: new () => SpeechRecognition;
}

interface ChatInputProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onFileUpload?: (file: File) => void;
  disabled?: boolean;
  recLang?: string;
}

export function ChatInput({
  value,
  onChange,
  onSend,
  onFileUpload,
  disabled = false,
  recLang = "en-US",
}: ChatInputProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const [micError, setMicError] = useState<string | null>(null);

  // Initialize speech recognition
  useEffect(() => {
    const w = window as WindowWithSpeechRecognition;
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (SR) {
      recognitionRef.current = new SR();
      recognitionRef.current.lang = recLang;
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
    }
  }, [recLang]);

  const toggleRecording = () => {
    if (!recognitionRef.current) {
      setMicError("Speech recognition not supported in this browser");
      return;
    }

    if (!isRecording) {
      try {
        recognitionRef.current.start();
        setIsRecording(true);
        setMicError(null);

        recognitionRef.current.onresult = (event: SpeechRecognitionEvent) => {
          const transcript = event.results[0][0].transcript;
          onChange(value + " " + transcript);
          setIsRecording(false);
        };

        recognitionRef.current.onerror = () => {
          setMicError("Failed to recognize speech. Please try again.");
          setIsRecording(false);
        };

        recognitionRef.current.onend = () => {
          setIsRecording(false);
        };
      } catch {
        setMicError("Unable to start recording");
        setIsRecording(false);
      }
    } else {
      try {
        recognitionRef.current.stop();
      } catch (err) {
        console.error("Error stopping recording:", err);
      }
      setIsRecording(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !disabled) {
      e.preventDefault();
      onSend();
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      if (onFileUpload) {
        onFileUpload(file);
      }
    }
  };

  const clearSelectedFile = () => {
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="px-4 py-3 border-t bg-white flex-shrink-0">
      {selectedFile && (
        <div className="mb-2 flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-lg px-3 py-2">
          <File className="h-4 w-4 text-blue-600" />
          <span className="text-sm text-gray-700 flex-1 truncate">
            {selectedFile.name}
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={clearSelectedFile}
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}

      {micError && (
        <div className="mb-2 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          <p className="text-sm text-red-600">{micError}</p>
        </div>
      )}

      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9 rounded-full flex-shrink-0"
          onClick={() => fileInputRef.current?.click()}
          disabled={disabled}
        >
          <Paperclip className="h-4 w-4 text-gray-600" />
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className={`h-9 w-9 rounded-full flex-shrink-0 transition-all ${
            isRecording ? "bg-red-100 text-red-600 animate-pulse" : ""
          }`}
          onClick={toggleRecording}
          disabled={disabled}
        >
          <Mic className="h-4 w-4" />
        </Button>

        <div className="flex-1 relative">
          <Input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Ask me anything..."
            onKeyDown={handleKeyPress}
            disabled={disabled}
            className="pr-10 rounded-full border-gray-300 focus:border-blue-500 focus:ring-blue-500"
          />
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 rounded-full"
            disabled={disabled}
          >
            <Smile className="h-4 w-4 text-gray-500" />
          </Button>
        </div>

        <Button
          onClick={onSend}
          disabled={!value.trim() || disabled}
          className="h-9 w-9 rounded-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 p-0"
        >
          <Send className="h-4 w-4 text-white" />
        </Button>
      </div>

      <div className="mt-2 flex items-center justify-center">
        <p className="text-xs text-gray-500 flex items-center gap-1">
          <Sparkles className="h-3 w-3" />
          Powered by Google Gemini AI
        </p>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={handleFileSelect}
        accept="image/*,.pdf,.doc,.docx"
      />
    </div>
  );
}

// ==================== QUICK ACTIONS ====================
interface QuickActionsProps {
  actions: QuickAction[];
  onActionClick: (action: QuickAction) => void;
}

export function QuickActions({ actions, onActionClick }: QuickActionsProps) {
  return (
    <div className="w-full h-full flex flex-col bg-gradient-to-br from-gray-50 to-blue-50/30">
      <div className="p-4 flex-shrink-0 border-b bg-white/80 backdrop-blur-sm">
        <h3 className="text-sm font-semibold text-gray-900 mb-1">
          Quick Help Topics
        </h3>
        <p className="text-xs text-gray-500">
          Choose a topic to start learning
        </p>
      </div>
      <div
        className="flex-1 overflow-y-auto p-4"
        style={{ scrollbarGutter: "stable" }}
      >
        <div className="space-y-2.5">
          {actions.map((action, index) => {
            const Icon = action.icon;
            return (
              <button
                key={index}
                onClick={() => onActionClick(action)}
                className="w-full text-left p-3.5 rounded-xl bg-white hover:bg-gradient-to-br hover:from-blue-50 hover:to-purple-50 border border-gray-200 hover:border-blue-300 transition-all hover:shadow-sm group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-50 to-purple-50 group-hover:from-blue-100 group-hover:to-purple-100 flex items-center justify-center flex-shrink-0 transition-colors">
                    <Icon
                      className={`h-4.5 w-4.5 ${
                        action.color || "text-blue-600"
                      }`}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-sm text-gray-900 mb-0.5">
                      {action.label}
                    </h4>
                    <p className="text-xs text-gray-600 line-clamp-1">
                      {action.subject}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
