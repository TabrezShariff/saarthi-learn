"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CourseViewer } from "@/components/ui/course-viewer";
import { authClient } from "@/lib/auth-client";

interface CourseVideo {
  id: string;
  youtubeId: string;
  title: string;
  description: string;
  duration: number;
  position: number;
  thumbnailUrl: string;
  progress?: {
    watchedSeconds: number;
    completed: boolean;
    lastWatched: Date;
  };
}

interface CourseData {
  id: string;
  youtubeId: string;
  title: string;
  description: string;
  instructor: string;
  imageUrl: string;
  category: string;
  language: string;
  level: string;
  totalVideos: number;
  videos: CourseVideo[];
  enrollmentProgress?: number;
  lastAccessedVideo?: string;
}

export default function CourseViewerPage() {
  const params = useParams();
  const router = useRouter();
  const courseId = params.courseId as string;

  const [course, setCourse] = useState<CourseData | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Get current user session
  useEffect(() => {
    const getSession = async () => {
      try {
        const session = await authClient.getSession();
        if (session.data?.user) {
          setUserId(session.data.user.id);
        } else {
          setError("Please log in to view courses");
          setIsLoading(false);
        }
      } catch (error) {
        console.error("Error getting session:", error);
        setError("Authentication error");
        setIsLoading(false);
      }
    };

    getSession();
  }, []);

  // Fetch course data
  useEffect(() => {
    const fetchCourse = async () => {
      if (!userId || !courseId) return;

      try {
        setIsLoading(true);
        const response = await fetch(
          `/api/courses/${courseId}?userId=${userId}`
        );

        if (!response.ok) {
          throw new Error("Failed to fetch course");
        }

        const data = await response.json();

        // API returns course data directly, not wrapped in success/course
        if (data && data.id) {
          // Transform the API response to match CourseData interface
          const transformedCourse: CourseData = {
            id: data.id,
            youtubeId: data.youtubeId,
            title: data.title,
            description: data.description,
            instructor: data.instructor,
            imageUrl: data.imageUrl,
            category: data.category,
            language: data.language,
            level: data.level,
            totalVideos: data.totalVideos,
            enrollmentProgress: data.currentProgress,
            lastAccessedVideo: data.userProgress?.lastAccessDate
              ? data.videos[0]?.id
              : undefined,
            videos: data.videos.map(
              (video: {
                id: string;
                youtubeId: string;
                title: string;
                description: string;
                duration: number;
                position: number;
                thumbnailUrl: string;
                completed?: boolean;
                watchedSeconds?: number;
              }) => ({
                id: video.id,
                youtubeId: video.youtubeId,
                title: video.title,
                description: video.description,
                duration: video.duration,
                position: video.position,
                thumbnailUrl: video.thumbnailUrl,
                progress:
                  video.completed || video.watchedSeconds
                    ? {
                        watchedSeconds: video.watchedSeconds || 0,
                        completed: video.completed || false,
                        lastWatched: new Date(),
                      }
                    : undefined,
              })
            ),
          };

          console.log(
            "✅ Course data transformed:",
            transformedCourse.title,
            `(${transformedCourse.videos.length} videos)`
          );
          setCourse(transformedCourse);
        } else if (data.error) {
          setError(data.error);
        } else {
          setError("Course not found");
        }
      } catch (error) {
        console.error("Error fetching course:", error);
        setError("Failed to load course");
      } finally {
        setIsLoading(false);
      }
    };

    fetchCourse();
  }, [courseId, userId]);

  const handleBack = () => {
    router.push("/courses");
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <Loader2 className="h-12 w-12 text-primary animate-spin mb-4" />
        <p className="text-lg font-medium text-muted-foreground">
          Loading course...
        </p>
      </div>
    );
  }

  // Error state
  if (error || !course) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4">
        <div className="text-center space-y-4">
          <h2 className="text-2xl font-bold text-destructive">
            {error || "Course not found"}
          </h2>
          <p className="text-muted-foreground">
            Unable to load the requested course.
          </p>
          <Button onClick={handleBack} variant="default">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Courses
          </Button>
        </div>
      </div>
    );
  }

  // Render course viewer
  return <CourseViewer course={course} userId={userId!} onBack={handleBack} />;
}
