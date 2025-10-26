import { Skeleton } from "@/components/ui/skeleton";
import { Loader2 } from "lucide-react";

export default function Loading() {
  return (
    <div className="space-y-6">
      {/* Header Section Skeleton */}
      <Skeleton className="h-24 w-full rounded-lg" />

      {/* Featured Courses Skeleton */}
      <div>
        <Skeleton className="h-8 w-64 mb-4" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-[360px] w-full rounded-md" />
          ))}
        </div>
      </div>

      {/* Language Tabs Skeleton */}
      <Skeleton className="h-12 w-full rounded-lg mb-6" />

      {/* Search and Filters Skeleton */}
      <Skeleton className="h-40 w-full rounded-lg mb-6" />

      {/* Loading indicator */}
      <div className="flex flex-col items-center justify-center py-12">
        <Loader2 className="h-12 w-12 text-brand-1 animate-spin mb-4" />
        <h3 className="text-xl font-medium text-gray-900">Loading Courses</h3>
        <p className="text-gray-500 mt-2">
          Fetching educational content for you...
        </p>
      </div>
    </div>
  );
}
