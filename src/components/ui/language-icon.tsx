"use client";

import { Globe } from "lucide-react";
import { cn } from "@/lib/utils";

type LanguageIconProps = {
  language: string;
  className?: string;
  size?: number;
};

const flagEmoji = {
  english: "🇬🇧",
  hindi: "🇮🇳",
  kannada: "🇮🇳", // Using Indian flag with text for regional languages
  tamil: "🇮🇳",
  bengali: "🇮🇳",
  telugu: "🇮🇳",
  malayalam: "🇮🇳",
};

export function LanguageIcon({
  language,
  className,
  size = 24,
}: LanguageIconProps) {
  const normalizedLanguage = language?.toLowerCase() || "english";

  // For languages with flag emojis, show the flag
  if (normalizedLanguage in flagEmoji) {
    return (
      <div
        className={cn(
          "flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700",
          className
        )}
      >
        <span style={{ fontSize: `${size / 24}rem` }}>
          {flagEmoji[normalizedLanguage as keyof typeof flagEmoji]}
        </span>
        <span className="capitalize">{normalizedLanguage}</span>
      </div>
    );
  }

  // Fallback for other languages
  return (
    <div
      className={cn(
        "flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700",
        className
      )}
    >
      <Globe size={size} className="text-slate-500" />
      <span className="capitalize">{normalizedLanguage}</span>
    </div>
  );
}
