import { Loader2 } from "lucide-react";

interface PageLoaderProps {
  message?: string;
}

export function PageLoader({ message = "Loading..." }: PageLoaderProps) {
  return (
    <div className="flex flex-col items-center justify-center h-screen bg-gradient-to-br from-gray-50 to-blue-50/30">
      <div className="relative">
        {/* Outer rotating ring */}
        <div className="absolute inset-0 rounded-full border-4 border-cyan-200 animate-ping"></div>

        {/* Middle rotating ring */}
        <div className="relative rounded-full border-4 border-t-cyan-500 border-r-cyan-400 border-b-cyan-300 border-l-cyan-200 animate-spin h-16 w-16"></div>

        {/* Center icon */}
        <div className="absolute inset-0 flex items-center justify-center">
          <Loader2 className="h-8 w-8 text-cyan-600 animate-spin" />
        </div>
      </div>

      {message && (
        <p className="mt-6 text-sm font-medium text-cyan-600 animate-pulse">
          {message}
        </p>
      )}
    </div>
  );
}

export function InlineLoader({ message }: { message?: string }) {
  return (
    <div className="flex items-center gap-2">
      <Loader2 className="h-5 w-5 animate-spin text-cyan-500" />
      {message && <span className="text-sm text-gray-600">{message}</span>}
    </div>
  );
}
