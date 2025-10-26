/**
 * YouTube Progress Tracker Service
 * Integrates YouTube IFrame API with progress tracking and database updates
 */

import { authClient } from "@/lib/auth-client";

// YouTube Player States
export enum PlayerState {
  UNSTARTED = -1,
  ENDED = 0,
  PLAYING = 1,
  PAUSED = 2,
  BUFFERING = 3,
  CUED = 5,
}

// Progress tracking events
export type ProgressEvent = "STARTED" | "PLAYING" | "PAUSED" | "ENDED";

export interface VideoProgressData {
  videoId: string;
  courseId: string;
  watchedSeconds: number;
  totalDuration: number;
  completed: boolean;
  event: ProgressEvent;
  timestamp: Date;
}

export interface CourseProgressData {
  courseId: string;
  totalVideos: number;
  completedVideos: number;
  overallProgress: number;
  enrollmentDate: Date;
  lastAccessDate: Date;
}

declare global {
  interface Window {
    YT: typeof YT;
    onYouTubeIframeAPIReady: () => void;
    __ytApiLoading?: boolean;
  }
}

class YouTubeProgressTracker {
  private player: YT.Player | null = null;
  private currentYouTubeVideoId: string | null = null; // YouTube video ID (e.g., -2OOBEBq9-4)
  private currentDatabaseVideoId: string | null = null; // Database video ID (MongoDB ObjectId)
  private currentCourseId: string | null = null;
  private progressInterval: NodeJS.Timeout | null = null;
  private hasStarted = false;
  private lastSavedProgress = 0;
  private readonly SAVE_INTERVAL = 10000; // Save every 10 seconds
  private readonly COMPLETION_THRESHOLD = 0.9; // 90% completion

  constructor() {
    this.loadYouTubeAPI();
  }

  /**
   * Load YouTube IFrame API
   */
  private async loadYouTubeAPI(): Promise<void> {
    return new Promise((resolve) => {
      if (typeof window === "undefined") {
        console.log("Window not available (SSR)");
        resolve();
        return;
      }

      if (window.YT && window.YT.Player) {
        console.log("✅ YouTube API already loaded");
        resolve();
        return;
      }

      console.log("📺 Loading YouTube IFrame API...");

      // Track if we've resolved
      let resolved = false;
      const safeResolve = () => {
        if (!resolved) {
          resolved = true;
          resolve();
        }
      };

      // Set up the callback BEFORE loading script
      window.onYouTubeIframeAPIReady = () => {
        console.log("✅ YouTube IFrame API loaded successfully");
        safeResolve();
      };

      // Check if script already exists or is loading
      const existingScript = document.querySelector(
        'script[src*="youtube.com/iframe_api"]'
      );

      if (!existingScript && !window.__ytApiLoading) {
        console.log("📥 Adding YouTube API script to page");
        window.__ytApiLoading = true;

        const script = document.createElement("script");
        script.src = "https://www.youtube.com/iframe_api";
        script.async = true;

        script.onload = () => {
          console.log("📜 YouTube API script loaded");
        };

        script.onerror = (error) => {
          console.error("❌ Failed to load YouTube API script:", error);
          window.__ytApiLoading = false;
          safeResolve(); // Resolve anyway to prevent hanging
        };

        document.head.appendChild(script);
      } else {
        console.log("📜 YouTube API script already exists or is loading");
      }

      // Poll for API readiness
      const startTime = Date.now();
      const checkInterval = setInterval(() => {
        if (window.YT && window.YT.Player) {
          clearInterval(checkInterval);
          console.log("✅ YouTube API ready");
          safeResolve();
        } else if (Date.now() - startTime > 10000) {
          // Timeout after 10 seconds
          clearInterval(checkInterval);
          console.error("⏱️ YouTube API load timeout - proceeding anyway");
          safeResolve();
        }
      }, 100);
    });
  }

  /**
   * Initialize YouTube player
   */
  async initializePlayer(
    containerId: string,
    youtubeVideoId: string,
    databaseVideoId: string,
    courseId: string,
    options: {
      width?: number;
      height?: number;
      startTime?: number;
    } = {}
  ): Promise<YT.Player> {
    await this.loadYouTubeAPI();

    // Clean up existing player if any
    if (this.player) {
      console.log("Destroying existing player before creating new one");
      try {
        this.player.destroy();
      } catch (e) {
        console.error("Error destroying player:", e);
      }
      this.player = null;
    }

    return new Promise((resolve, reject) => {
      try {
        this.currentYouTubeVideoId = youtubeVideoId;
        this.currentDatabaseVideoId = databaseVideoId;
        this.currentCourseId = courseId;

        console.log("🎬 Initializing player with:", {
          youtubeVideoId: this.currentYouTubeVideoId,
          databaseVideoId: this.currentDatabaseVideoId,
          courseId: this.currentCourseId,
        });
        this.hasStarted = false;

        this.player = new window.YT.Player(containerId, {
          width: options.width || 640,
          height: options.height || 360,
          videoId: youtubeVideoId, // Use YouTube ID for the player
          playerVars: {
            autoplay: 0,
            controls: 1,
            disablekb: 0,
            enablejsapi: 1,
            fs: 1,
            modestbranding: 1,
            playsinline: 1,
            rel: 0, // Hide related videos from other channels
            showinfo: 0, // Hide video title and uploader before video starts
            iv_load_policy: 3, // Hide video annotations
            start: options.startTime || 0,
          },
          events: {
            onReady: (event) => {
              console.log("Player ready for video:", youtubeVideoId);
              this.startProgressTracking();
              resolve(event.target);
            },
            onStateChange: (event) => {
              this.handleStateChange(event);
            },
            onError: (event) => {
              console.error("YouTube player error:", event.data);
              reject(new Error(`YouTube player error: ${event.data}`));
            },
          },
        });
      } catch (error) {
        console.error("Error initializing YouTube player:", error);
        reject(error);
      }
    });
  }

  /**
   * Handle player state changes
   */
  private handleStateChange(event: YT.OnStateChangeEvent): void {
    const state = event.data;
    console.log("Player state changed:", state);

    switch (state) {
      case PlayerState.PLAYING:
        if (!this.hasStarted) {
          this.hasStarted = true;
          this.trackProgress("STARTED");
        } else {
          this.trackProgress("PLAYING");
        }
        break;

      case PlayerState.PAUSED:
        this.trackProgress("PAUSED");
        break;

      case PlayerState.ENDED:
        this.trackProgress("ENDED");
        this.stopProgressTracking();
        break;

      case PlayerState.BUFFERING:
        // Continue tracking during buffering
        break;

      default:
        break;
    }
  }

  /**
   * Start progress tracking interval
   */
  private startProgressTracking(): void {
    if (this.progressInterval) {
      clearInterval(this.progressInterval);
    }

    this.progressInterval = setInterval(() => {
      if (this.player && this.currentDatabaseVideoId && this.currentCourseId) {
        const currentTime = this.player.getCurrentTime();
        const duration = this.player.getDuration();

        // Save progress every SAVE_INTERVAL seconds
        if (currentTime - this.lastSavedProgress >= this.SAVE_INTERVAL / 1000) {
          this.saveProgress(currentTime, duration, "PLAYING");
          this.lastSavedProgress = currentTime;
        }

        // Check for completion
        if (
          duration > 0 &&
          currentTime / duration >= this.COMPLETION_THRESHOLD
        ) {
          this.trackProgress("ENDED");
          this.stopProgressTracking();
        }
      }
    }, 1000); // Check every second
  }

  /**
   * Stop progress tracking
   */
  private stopProgressTracking(): void {
    if (this.progressInterval) {
      clearInterval(this.progressInterval);
      this.progressInterval = null;
    }
  }

  /**
   * Track progress event
   */
  private trackProgress(event: ProgressEvent): void {
    if (!this.player || !this.currentDatabaseVideoId || !this.currentCourseId)
      return;

    const currentTime = this.player.getCurrentTime();
    const duration = this.player.getDuration();

    this.saveProgress(currentTime, duration, event);
  }

  /**
   * Save progress to database
   */
  private async saveProgress(
    currentTime: number,
    duration: number,
    event: ProgressEvent
  ): Promise<void> {
    if (!this.currentDatabaseVideoId || !this.currentCourseId) {
      console.warn(
        "Missing database video ID or course ID, skipping progress save"
      );
      return;
    }

    try {
      const session = await authClient.getSession();
      if (!session?.data?.user) {
        console.warn("No user session found, skipping progress save");
        return;
      }

      const completed =
        event === "ENDED" ||
        currentTime / duration >= this.COMPLETION_THRESHOLD;

      const progressData: VideoProgressData = {
        videoId: this.currentDatabaseVideoId, // Use database ID
        courseId: this.currentCourseId,
        watchedSeconds: Math.floor(currentTime),
        totalDuration: Math.floor(duration),
        completed,
        event,
        timestamp: new Date(),
      };

      console.log("💾 Saving progress with data:", {
        userId: session.data.user.id,
        videoId: this.currentDatabaseVideoId,
        watchedSeconds: progressData.watchedSeconds,
        completed: progressData.completed,
        event: progressData.event,
      });

      // Save to database via API
      const response = await fetch("/api/progress", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: session.data.user.id,
          videoId: this.currentDatabaseVideoId, // Use database ID
          watchedSeconds: progressData.watchedSeconds,
          completed: progressData.completed,
          event: progressData.event,
        }),
      });

      if (!response.ok) {
        console.error("Failed to save progress:", await response.text());
      } else {
        console.log(`Progress saved: ${event} at ${currentTime}s/${duration}s`);
      }
    } catch (error) {
      console.error("Error saving progress:", error);
    }
  }

  /**
   * Load video by ID
   */
  loadVideo(
    youtubeVideoId: string,
    databaseVideoId: string,
    startTime?: number
  ): void {
    if (this.player && youtubeVideoId) {
      this.currentYouTubeVideoId = youtubeVideoId;
      this.currentDatabaseVideoId = databaseVideoId;
      this.hasStarted = false;
      this.lastSavedProgress = 0;
      this.player.loadVideoById(youtubeVideoId, startTime || 0);
    }
  }

  /**
   * Get player controls
   */
  getControls() {
    return {
      play: () => {
        if (this.player && typeof this.player.playVideo === "function") {
          this.player.playVideo();
        }
      },
      pause: () => {
        if (this.player && typeof this.player.pauseVideo === "function") {
          this.player.pauseVideo();
        }
      },
      seekTo: (seconds: number) => {
        if (this.player && typeof this.player.seekTo === "function") {
          this.player.seekTo(seconds, true);
        }
      },
      getCurrentTime: () => {
        if (this.player && typeof this.player.getCurrentTime === "function") {
          return this.player.getCurrentTime();
        }
        return 0;
      },
      getDuration: () => {
        if (this.player && typeof this.player.getDuration === "function") {
          return this.player.getDuration();
        }
        return 0;
      },
      getPlayerState: () => {
        if (this.player && typeof this.player.getPlayerState === "function") {
          return this.player.getPlayerState();
        }
        return PlayerState.UNSTARTED;
      },
      setVolume: (volume: number) => {
        if (this.player && typeof this.player.setVolume === "function") {
          this.player.setVolume(volume);
        }
      },
      mute: () => {
        if (this.player && typeof this.player.mute === "function") {
          this.player.mute();
        }
      },
      unmute: () => {
        if (this.player && typeof this.player.unMute === "function") {
          this.player.unMute();
        }
      },
      isMuted: () => {
        if (this.player && typeof this.player.isMuted === "function") {
          return this.player.isMuted();
        }
        return false;
      },
    };
  }

  /**
   * Cleanup
   */
  destroy(): void {
    this.stopProgressTracking();
    if (this.player) {
      this.player.destroy();
      this.player = null;
    }
    this.currentYouTubeVideoId = null;
    this.currentDatabaseVideoId = null;
    this.currentCourseId = null;
  }
}

// Singleton instance
let trackerInstance: YouTubeProgressTracker | null = null;

/**
 * Get YouTube tracker instance
 */
export function getYouTubeTracker(): YouTubeProgressTracker {
  if (!trackerInstance) {
    trackerInstance = new YouTubeProgressTracker();
  }
  return trackerInstance;
}

/**
 * React hook for YouTube player with progress tracking
 */
import { useEffect, useRef, useState } from "react";

export function useYouTubePlayer(
  containerId: string,
  youtubeVideoId: string,
  databaseVideoId: string,
  courseId: string,
  options: {
    width?: number;
    height?: number;
    startTime?: number;
  } = {}
) {
  const [player, setPlayer] = useState<YT.Player | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [playerState, setPlayerState] = useState<PlayerState>(
    PlayerState.UNSTARTED
  );
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const trackerRef = useRef<YouTubeProgressTracker | null>(null);
  const isInitializing = useRef(false);

  // Extract options to primitive values to avoid re-initialization
  const width = options.width || 640;
  const height = options.height || 360;
  const startTime = options.startTime || 0;

  useEffect(() => {
    // Check for valid, non-empty IDs
    if (
      !youtubeVideoId ||
      !databaseVideoId ||
      !courseId ||
      youtubeVideoId.trim() === "" ||
      databaseVideoId.trim() === "" ||
      courseId.trim() === ""
    ) {
      // Don't log warning if all are empty (initial state)
      if (youtubeVideoId || databaseVideoId || courseId) {
        console.log(
          "useYouTubePlayer: Skipping initialization - missing or invalid IDs"
        );
      }
      return;
    }

    // Prevent duplicate initialization
    if (isInitializing.current) {
      console.log("useYouTubePlayer: Already initializing, skipping...");
      return;
    }

    const initPlayer = async () => {
      try {
        isInitializing.current = true;

        // Wait for container to be available in DOM with a small delay
        await new Promise((resolve) => setTimeout(resolve, 100));

        const container = document.getElementById(containerId);
        if (!container) {
          console.error(`Container ${containerId} not found in DOM`);
          isInitializing.current = false;
          return;
        }

        console.log(
          `✅ Container found, initializing YouTube player for video: ${youtubeVideoId} (DB ID: ${databaseVideoId})`
        );
        trackerRef.current = getYouTubeTracker();
        const playerInstance = await trackerRef.current.initializePlayer(
          containerId,
          youtubeVideoId,
          databaseVideoId,
          courseId,
          { width, height, startTime }
        );
        setPlayer(playerInstance);
        setIsReady(true);
        console.log(`✅ Player ready for video: ${youtubeVideoId}`);

        // Update state periodically
        const updateInterval = setInterval(() => {
          if (playerInstance) {
            setCurrentTime(playerInstance.getCurrentTime() || 0);
            setDuration(playerInstance.getDuration() || 0);
            setPlayerState(
              playerInstance.getPlayerState() || PlayerState.UNSTARTED
            );
          }
        }, 1000);

        return () => {
          clearInterval(updateInterval);
          isInitializing.current = false;
        };
      } catch (error) {
        console.error("Failed to initialize player:", error);
        isInitializing.current = false;
      }
    };

    initPlayer();

    return () => {
      if (trackerRef.current) {
        trackerRef.current.destroy();
      }
      isInitializing.current = false;
    };
  }, [
    containerId,
    youtubeVideoId,
    databaseVideoId,
    courseId,
    width,
    height,
    startTime,
  ]); // Use primitive values instead of options object

  const controls = trackerRef.current?.getControls() || {
    play: () => {},
    pause: () => {},
    seekTo: () => {},
    getCurrentTime: () => 0,
    getDuration: () => 0,
    getPlayerState: () => PlayerState.UNSTARTED,
    setVolume: () => {},
    mute: () => {},
    unmute: () => {},
    isMuted: () => false,
  };

  return {
    player,
    isReady,
    playerState,
    currentTime,
    duration,
    controls,
    loadVideo: (
      newYouTubeVideoId: string,
      newDatabaseVideoId: string,
      startTime?: number
    ) => {
      trackerRef.current?.loadVideo(
        newYouTubeVideoId,
        newDatabaseVideoId,
        startTime
      );
    },
  };
}
