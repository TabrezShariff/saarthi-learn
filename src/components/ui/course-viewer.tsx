"use client";

import { useState, useEffect, useCallback, useRef, useMemo, memo } from "react";
import {
  ArrowLeft,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  CheckCircle,
  Circle,
  Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useYouTubePlayer, PlayerState } from "@/lib/youtubeTracker";
import { cn } from "@/lib/utils";

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

const formatTime = (seconds: number): string => {
  if (!seconds || isNaN(seconds)) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
};

// ============================================================================
// MEMOIZED COMPONENTS
// ============================================================================

// Video Controls Component - Fully isolated from parent re-renders
const VideoControls = memo(
  ({
    isPreviousDisabled,
    isNextDisabled,
    isPlaying,
    isMuted,
    volume,
    currentTime,
    duration,
    onPrevious,
    onNext,
    onPlayPause,
    onMute,
    onVolumeChange,
  }: {
    isPreviousDisabled: boolean;
    isNextDisabled: boolean;
    isPlaying: boolean;
    isMuted: boolean;
    volume: number;
    currentTime: string;
    duration: string;
    onPrevious: () => void;
    onNext: () => void;
    onPlayPause: () => void;
    onMute: () => void;
    onVolumeChange: (v: number) => void;
  }) => (
    <div className="flex items-center justify-between flex-wrap gap-4">
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="default"
          onClick={onPrevious}
          disabled={isPreviousDisabled}
        >
          <SkipBack className="h-4 w-4 mr-2" />
          Previous
        </Button>

        <Button
          variant="default"
          size="default"
          onClick={onPlayPause}
          className="px-6"
        >
          {isPlaying ? (
            <>
              <Pause className="h-4 w-4 mr-2" />
              Pause
            </>
          ) : (
            <>
              <Play className="h-4 w-4 mr-2" />
              Play
            </>
          )}
        </Button>

        <Button
          variant="outline"
          size="default"
          onClick={onNext}
          disabled={isNextDisabled}
        >
          Next
          <SkipForward className="h-4 w-4 ml-2" />
        </Button>

        <Separator orientation="vertical" className="h-8 mx-2" />

        <Button variant="ghost" size="icon" onClick={onMute}>
          {isMuted ? (
            <VolumeX className="h-5 w-5" />
          ) : (
            <Volume2 className="h-5 w-5" />
          )}
        </Button>

        <input
          type="range"
          min="0"
          max="100"
          value={volume}
          onChange={(e) => onVolumeChange(parseInt(e.target.value))}
          className="w-24 h-2 bg-secondary/50 rounded-full cursor-pointer accent-primary"
        />
      </div>

      <span className="text-sm font-medium text-muted-foreground tabular-nums">
        {currentTime} / {duration}
      </span>
    </div>
  )
);

VideoControls.displayName = "VideoControls";

// Progress Bar Component - Isolated and GPU-accelerated
const ProgressBar = memo(
  ({
    progress,
    onClick,
  }: {
    progress: number;
    onClick: (e: React.MouseEvent<HTMLDivElement>) => void;
  }) => (
    <div
      className="w-full h-2 bg-secondary/50 rounded-full cursor-pointer hover:h-2.5 transition-all"
      onClick={onClick}
    >
      <div
        className="h-full bg-primary rounded-full progress-bar-fill"
        style={{
          width: `${progress}%`,
          transition: "width 0.5s linear",
        }}
      />
    </div>
  )
);

ProgressBar.displayName = "ProgressBar";

// Video List Item - Memoized for playlist performance
const VideoListItem = memo(
  ({
    video,
    index,
    isCurrentVideo,
    onSelect,
  }: {
    video: CourseVideo;
    index: number;
    isCurrentVideo: boolean;
    onSelect: () => void;
  }) => {
    const isCompleted = video.progress?.completed;
    const hasProgress = video.progress && video.progress.watchedSeconds > 0;
    const progressPercent =
      video.duration > 0 && hasProgress
        ? (video.progress!.watchedSeconds / video.duration) * 100
        : 0;

    return (
      <button
        onClick={onSelect}
        className={cn(
          "w-full p-3 text-left rounded-lg transition-all duration-200",
          "hover:bg-accent/80 hover:shadow-sm border border-transparent",
          isCurrentVideo && "bg-primary/15 border-primary/50 shadow-md"
        )}
      >
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0 mt-0.5">
            {isCompleted ? (
              <CheckCircle className="h-5 w-5 text-green-500" />
            ) : isCurrentVideo ? (
              <Play className="h-5 w-5 text-primary fill-primary" />
            ) : (
              <Circle className="h-5 w-5 text-muted-foreground" />
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-1">
              <p
                className={cn(
                  "font-medium text-sm leading-snug line-clamp-2",
                  isCurrentVideo && "text-primary font-semibold"
                )}
              >
                {video.title}
              </p>
              <Badge
                variant={isCurrentVideo ? "default" : "outline"}
                className="text-xs flex-shrink-0"
              >
                {index + 1}
              </Badge>
            </div>

            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" />
              <span>{formatTime(video.duration)}</span>
              {isCompleted && (
                <>
                  <span>•</span>
                  <span className="text-green-600 dark:text-green-400 font-semibold">
                    ✓ Done
                  </span>
                </>
              )}
            </div>

            {hasProgress && !isCompleted && (
              <div className="mt-2">
                <Progress value={progressPercent} className="h-1" />
                <p className="text-xs text-muted-foreground mt-0.5">
                  {Math.round(progressPercent)}% watched
                </p>
              </div>
            )}
          </div>
        </div>
      </button>
    );
  }
);

VideoListItem.displayName = "VideoListItem";

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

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

interface CourseViewerProps {
  course: CourseData;
  userId: string;
  onBack: () => void;
}

interface CourseProgress {
  overallProgress: number;
  completedVideos: number;
  totalVideos: number;
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export function CourseViewer({ course, userId, onBack }: CourseViewerProps) {
  // ============================================================================
  // STATE MANAGEMENT
  // ============================================================================

  const [currentVideoIndex, setCurrentVideoIndex] = useState(() => {
    // Initialize with last accessed video if available
    if (course?.videos && course.lastAccessedVideo) {
      const lastIndex = course.videos.findIndex(
        (v) => v.id === course.lastAccessedVideo
      );
      return lastIndex !== -1 ? lastIndex : 0;
    }
    return 0;
  });

  const [volume, setVolume] = useState(50);
  const [isMuted, setIsMuted] = useState(false);
  const [courseProgress, setCourseProgress] = useState<CourseProgress | null>(
    null
  );
  const [throttledProgress, setThrottledProgress] = useState(0);

  // ============================================================================
  // REFS FOR OPTIMIZATION
  // ============================================================================

  const progressFetchedRef = useRef(false);
  const lastProgressUpdateRef = useRef(0);
  const prevVideoIndexRef = useRef(currentVideoIndex);

  // ============================================================================
  // CURRENT VIDEO DATA
  // ============================================================================

  const currentVideo = useMemo(
    () => course?.videos[currentVideoIndex],
    [course?.videos, currentVideoIndex]
  );

  // ============================================================================
  // YOUTUBE PLAYER HOOK
  // ============================================================================

  const { isReady, playerState, currentTime, duration, controls, loadVideo } =
    useYouTubePlayer(
      "youtube-player-container",
      currentVideo?.youtubeId || "",
      currentVideo?.id || "",
      course?.id || "",
      {
        width: 640,
        height: 360,
        startTime: currentVideo?.progress?.watchedSeconds || 0,
      }
    );

  // ============================================================================
  // FETCH COURSE PROGRESS (ONCE)
  // ============================================================================

  useEffect(() => {
    if (!course?.id || !userId || progressFetchedRef.current) return;

    progressFetchedRef.current = true;

    const fetchProgress = async () => {
      try {
        const response = await fetch(
          `/api/progress?courseId=${course.id}&userId=${userId}`
        );
        if (response.ok) {
          const data = await response.json();
          setCourseProgress(data.courseProgress);
        }
      } catch (error) {
        console.error("Error fetching course progress:", error);
      }
    };

    fetchProgress();
  }, [course?.id, userId]);

  // ============================================================================
  // VIDEO LOADING EFFECT
  // ============================================================================

  useEffect(() => {
    if (!isReady || !currentVideo?.youtubeId || !currentVideo?.id) return;

    // Only load if video index actually changed
    if (prevVideoIndexRef.current !== currentVideoIndex) {
      loadVideo?.(
        currentVideo.youtubeId,
        currentVideo.id,
        currentVideo.progress?.watchedSeconds || 0
      );
      prevVideoIndexRef.current = currentVideoIndex;
    }
  }, [currentVideoIndex, isReady, currentVideo, loadVideo]);

  // ============================================================================
  // MUTE STATE SYNC
  // ============================================================================

  useEffect(() => {
    if (!isReady || !controls || typeof controls.isMuted !== "function") return;

    try {
      setIsMuted(controls.isMuted());
    } catch (error) {
      console.error("Error checking mute state:", error);
    }
  }, [isReady, controls, playerState]);

  // ============================================================================
  // THROTTLED PROGRESS UPDATE
  // ============================================================================

  const videoProgressPercent = useMemo(() => {
    if (duration <= 0) return 0;
    const percent = (currentTime / duration) * 100;
    return Math.round(percent * 10) / 10; // Round to 1 decimal
  }, [currentTime, duration]);

  useEffect(() => {
    const now = Date.now();
    if (now - lastProgressUpdateRef.current >= 500) {
      lastProgressUpdateRef.current = now;
      setThrottledProgress(videoProgressPercent);
    }
  }, [videoProgressPercent]);

  // ============================================================================
  // MEMOIZED CALCULATIONS
  // ============================================================================

  const overallProgress = useMemo(
    () => courseProgress?.overallProgress || 0,
    [courseProgress?.overallProgress]
  );

  const currentTimeFormatted = useMemo(
    () => formatTime(Math.floor(currentTime)),
    [currentTime]
  );

  const durationFormatted = useMemo(() => formatTime(duration), [duration]);

  const isPreviousDisabled = currentVideoIndex === 0;
  const isNextDisabled = currentVideoIndex === course.videos.length - 1;
  const isPlaying = playerState === PlayerState.PLAYING;

  // ============================================================================
  // EVENT HANDLERS
  // ============================================================================

  const handleVideoSelect = useCallback(
    (index: number) => {
      if (index >= 0 && index < course.videos.length) {
        setCurrentVideoIndex(index);
      }
    },
    [course.videos.length]
  );

  const handlePrevious = useCallback(() => {
    handleVideoSelect(currentVideoIndex - 1);
  }, [currentVideoIndex, handleVideoSelect]);

  const handleNext = useCallback(() => {
    handleVideoSelect(currentVideoIndex + 1);
  }, [currentVideoIndex, handleVideoSelect]);

  const handlePlayPause = useCallback(() => {
    if (playerState === PlayerState.PLAYING) {
      controls?.pause?.();
    } else {
      controls?.play?.();
    }
  }, [playerState, controls]);

  const handleMute = useCallback(() => {
    if (!isReady || !controls) return;

    try {
      if (controls.isMuted?.()) {
        controls.unmute?.();
        setIsMuted(false);
      } else {
        controls.mute?.();
        setIsMuted(true);
      }
    } catch (error) {
      console.error("Error toggling mute:", error);
    }
  }, [isReady, controls]);

  const handleVolumeChange = useCallback(
    (newVolume: number) => {
      setVolume(newVolume);
      if (isReady && controls?.setVolume) {
        controls.setVolume(newVolume);
      }
    },
    [isReady, controls]
  );

  const handleProgressClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (!duration || !controls?.seekTo) return;

      const rect = event.currentTarget.getBoundingClientRect();
      const clickX = event.clientX - rect.left;
      const progressPercent = clickX / rect.width;
      const seekTime = progressPercent * duration;

      controls.seekTo(seekTime);
    },
    [duration, controls]
  );

  // ============================================================================
  // RENDER
  // ============================================================================

  return (
    <div className="min-h-screen bg-background">
      {/* Header with Back Button */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={onBack}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="flex-1 min-w-0">
              <h1 className="text-xl font-bold line-clamp-1">{course.title}</h1>
              <p className="text-sm text-muted-foreground">
                {course.instructor} • {course.totalVideos} lessons
              </p>
            </div>
            <Badge
              variant="secondary"
              className="text-sm px-3 py-1.5 font-semibold"
            >
              Progress: {overallProgress}%
            </Badge>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Video Section - Takes 2 columns */}
          <div className="lg:col-span-2 space-y-4">
            {/* Video Player Card */}
            <Card>
              <CardContent className="p-0">
                {/* Video Player */}
                <div className="relative bg-black aspect-video overflow-hidden">
                  <div
                    id="youtube-player-container"
                    className="w-full h-full relative"
                  />
                  {!isReady && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/90 z-50">
                      <div className="text-white text-center p-4">
                        <div className="animate-spin h-12 w-12 border-4 border-white rounded-full border-t-transparent mx-auto mb-4"></div>
                        <p className="text-lg">Loading video player...</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Video Controls */}
                <div className="p-4 space-y-4">
                  {/* Progress Bar */}
                  <ProgressBar
                    progress={throttledProgress}
                    onClick={handleProgressClick}
                  />

                  {/* Control Buttons */}
                  <VideoControls
                    isPreviousDisabled={isPreviousDisabled}
                    isNextDisabled={isNextDisabled}
                    isPlaying={isPlaying}
                    isMuted={isMuted}
                    volume={volume}
                    currentTime={currentTimeFormatted}
                    duration={durationFormatted}
                    onPrevious={handlePrevious}
                    onNext={handleNext}
                    onPlayPause={handlePlayPause}
                    onMute={handleMute}
                    onVolumeChange={handleVolumeChange}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Video Info Card */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="line-clamp-2">{currentVideo?.title}</span>
                  <Badge variant="outline">
                    Lesson {currentVideoIndex + 1} of {course.totalVideos}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Clock className="h-4 w-4" />
                    {formatTime(currentVideo?.duration || 0)}
                  </span>
                  <span>•</span>
                  <span>{course.category}</span>
                  <span>•</span>
                  <span>{course.level}</span>
                </div>
                {currentVideo?.description && (
                  <p className="text-sm text-muted-foreground mt-2">
                    {currentVideo.description}
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Playlist Sidebar - Takes 1 column */}
          <div className="lg:col-span-1">
            <Card className="sticky top-24 h-[calc(100vh-7rem)]">
              <CardHeader>
                <CardTitle className="text-base">Course Content</CardTitle>
                <div className="mt-2">
                  <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
                    <span className="font-medium">Course Progress</span>
                    <span className="font-semibold text-primary">
                      {overallProgress}%
                    </span>
                  </div>
                  <Progress value={overallProgress} className="h-2" />
                  <p className="text-xs text-muted-foreground mt-1.5">
                    {courseProgress?.completedVideos || 0} of{" "}
                    {course.totalVideos} completed
                  </p>
                </div>
              </CardHeader>
              <ScrollArea className="h-[calc(100%-180px)]">
                <CardContent className="space-y-1 px-3">
                  {course.videos.map((video, index) => (
                    <div key={video.id}>
                      <VideoListItem
                        video={video}
                        index={index}
                        isCurrentVideo={index === currentVideoIndex}
                        onSelect={() => handleVideoSelect(index)}
                      />

                      {index < course.videos.length - 1 && (
                        <Separator className="my-1" />
                      )}
                    </div>
                  ))}
                </CardContent>
              </ScrollArea>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
