"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  BookOpen,
  Clock,
  Trophy,
  Play,
  Award,
  ArrowRight,
  Calendar,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import Image from "next/image";
import Link from "next/link";

// Define types for dashboard data
interface DashboardData {
  stats: {
    totalCourses: number;
    completedCourses: number;
    studyTimeHours: number;
    certificateCount: number;
  };
  continueWatching: Array<{
    id: string;
    title: string;
    imageUrl: string;
    progress: number;
    lastAccessed: string;
    videoCount: number;
    youtubeId: string;
  }>;
  recommendations: Array<{
    id: string;
    title: string;
    imageUrl: string;
    level: string;
    category: string;
    youtubeId: string;
  }>;
  achievements: Array<{
    id: string;
    type: string;
    title: string;
    description: string;
    imageUrl?: string;
    awardedAt: string;
  }>;
}

export default function HomePage() {
 // Use Better Auth's getSession method with useState
  interface SessionUser {
    name?: string;
    email?: string;
    [key: string]: unknown;
  }
  interface Session {
    user?: SessionUser | null;
    [key: string]: unknown;
  }

  const [session, setSession] = useState<Session | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [sessionError, setSessionError] = useState<unknown>(null);
  
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const user = session?.user;
  const isAuthenticated = !!session && !!session.user;

  // Fetch session data on component mount
  useEffect(() => {
    async function fetchSession() {
      try {
        setSessionLoading(true);
        const sessionData = await authClient.getSession();
        setSession(sessionData.data);
        setSessionError(null);
      } catch (err) {
        console.error("Session error:", err);
        setSessionError(err);
        setSession(null);
      } finally {
        setSessionLoading(false);
      }
    }

    fetchSession();
  }, []);

  // Fetch dashboard data
  useEffect(() => {
    async function fetchDashboardData() {
      try {
        setLoading(true);
        setError(null);

        // Wait for session to load first
        if (sessionLoading) return;

        if (!isAuthenticated || !user) {
          // Default empty state for users who aren't logged in
          const emptyData: DashboardData = {
            stats: {
              totalCourses: 0,
              completedCourses: 0,
              studyTimeHours: 0,
              certificateCount: 0,
            },
            continueWatching: [],
            recommendations: [],
            achievements: [],
          };

          setDashboardData(emptyData);
          setLoading(false);
          return;
        }

        // Fetch real data from the API with proper headers
        const response = await fetch("/api/user/dashboard", {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include", // Important for session cookies
        });

        if (!response.ok) {
          if (response.status === 401) {
            // Handle unauthorized - maybe redirect to login
            setError("Please log in to view your dashboard");
            setLoading(false);
            return;
          }
          throw new Error(`Failed to fetch dashboard data: ${response.status}`);
        }

        const data = await response.json();
        setDashboardData(data);
        setLoading(false);
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
        setError("Failed to load dashboard data");
        setLoading(false);
      }
    }

    fetchDashboardData();
  }, [user, isAuthenticated, sessionLoading]);

  // Handle session errors
  useEffect(() => {
    if (sessionError) {
      console.error("Session error:", sessionError);
      setError("Authentication error occurred");
    }
  }, [sessionError]);

  // Loading state - show while session or data is loading
  if (sessionLoading || loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin h-8 w-8 border-4 border-brand-1 rounded-full border-t-transparent mx-auto"></div>
          <p className="mt-4 text-muted-foreground">
            {sessionLoading ? "Authenticating..." : "Loading your dashboard..."}
          </p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 max-w-md">
            <h3 className="text-lg font-semibold text-red-800 mb-2">
              Something went wrong
            </h3>
            <p className="text-red-600 mb-4">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="bg-white rounded-lg p-6 border shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2 text-neutral-700">
              {isAuthenticated && user?.name
                ? `Welcome back, ${user.name}!`
                : "Welcome to Saarthi Learn!"}
            </h1>
            <p className="text-lg text-brand-1">
              {isAuthenticated
                ? "Ready to continue your learning journey today?"
                : "Start your learning journey today!"}
            </p>
          </div>
          <div className="hidden md:block">
            <div className="bg-brand-1/10 rounded-lg p-4">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-brand-1/20 rounded-full">
                  <Trophy className="h-6 w-6 text-brand-1" />
                </div>
                <div>
                  <p className="font-semibold text-neutral-700">
                    Learning Streak
                  </p>
                  <p className="text-2xl font-bold text-brand-1">
                    {isAuthenticated ? "7 days" : "0 days"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Courses</CardTitle>
            <div className="p-1 bg-brand-1/20 rounded-full">
              <BookOpen className="h-4 w-4 text-brand-1" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-brand-1">
              {dashboardData?.stats.totalCourses || 0}
            </div>
            <p className="text-xs text-muted-foreground">Enrolled courses</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <div className="p-1 bg-brand-2/20 rounded-full">
              <Trophy className="h-4 w-4 text-brand-2" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-brand-2">
              {dashboardData?.stats.completedCourses || 0}
            </div>
            <p className="text-xs text-muted-foreground">
              {dashboardData?.stats.totalCourses
                ? `${Math.round(
                    (dashboardData.stats.completedCourses /
                      dashboardData.stats.totalCourses) *
                      100
                  )}% completion rate`
                : "No courses enrolled"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Study Time</CardTitle>
            <div className="p-1 bg-brand-3/20 rounded-full">
              <Clock className="h-4 w-4 text-brand-3" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-brand-3">
              {dashboardData?.stats.studyTimeHours || 0}h
            </div>
            <p className="text-xs text-muted-foreground">This month</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Certificates</CardTitle>
            <div className="p-1 bg-brand-4/20 rounded-full">
              <Award className="h-4 w-4 text-brand-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-brand-4">
              {dashboardData?.stats.certificateCount || 0}
            </div>
            <p className="text-xs text-muted-foreground">Earned certificates</p>
          </CardContent>
        </Card>
      </div>

      {/* Continue Learning Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Continue Learning</CardTitle>
                <Link
                  href="/courses"
                  className="text-sm text-brand-1 flex items-center hover:text-brand-2 transition-colors"
                >
                  All Courses <ArrowRight className="ml-1 h-4 w-4" />
                </Link>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {isAuthenticated && dashboardData?.continueWatching.length ? (
                dashboardData.continueWatching.map((course) => (
                  <div
                    key={course.id}
                    className="flex items-center space-x-4 p-3 border rounded-lg hover:bg-slate-50 transition-colors"
                  >
                    <div className="relative flex-shrink-0 h-16 w-24 rounded-md overflow-hidden">
                      <Image
                        src={course.imageUrl || "/logo.jpg"}
                        alt={course.title}
                        fill
                        className="object-cover"
                      />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="bg-black/50 rounded-full p-2">
                          <Play className="h-4 w-4 text-white" />
                        </div>
                      </div>
                    </div>
                    <div className="flex-grow">
                      <h4 className="font-medium text-sm line-clamp-1">
                        {course.title}
                      </h4>
                      <div className="h-1.5 bg-gray-200 rounded-full mt-2">
                        <div
                          className="bg-brand-1 h-full rounded-full"
                          style={{ width: `${course.progress}%` }}
                        ></div>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {course.progress}% complete •{" "}
                        {new Date(course.lastAccessed).toLocaleDateString()}
                      </p>
                    </div>
                    <Link
                      href={`/courses/${course.id}`}
                      className="flex-shrink-0 bg-brand-1/10 text-brand-1 p-2 rounded-full hover:bg-brand-1/20 transition-colors"
                    >
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                ))
              ) : (
                <div className="text-center py-6">
                  <div className="bg-brand-1/10 rounded-full p-3 w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                    <BookOpen className="h-8 w-8 text-brand-1" />
                  </div>
                  <p className="text-neutral-700 font-medium mb-1">
                    {isAuthenticated 
                      ? "No courses in progress" 
                      : "Sign in to track your progress"}
                  </p>
                  <p className="text-muted-foreground mb-4">
                    {isAuthenticated
                      ? "You haven't started any courses yet."
                      : "Sign in to see your enrolled courses and progress."}
                  </p>
                  <Link
                    href={isAuthenticated ? "/courses" : "/sign-in"}
                    className="bg-brand-1 text-white px-4 py-2 rounded-md hover:bg-brand-2 transition-colors inline-flex items-center"
                  >
                    {isAuthenticated ? "Browse courses" : "Sign In"}
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Recommendations and Achievements - keeping existing code but with authentication checks */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Recommended For You</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {isAuthenticated && dashboardData?.recommendations.length ? (
                dashboardData.recommendations.map((course) => (
                  <Link
                    key={course.id}
                    href={`/courses/${course.id}`}
                    className="block"
                  >
                    <div className="flex items-center space-x-3 p-2 rounded-lg hover:bg-slate-50 transition-colors border">
                      <div className="relative flex-shrink-0 h-12 w-12 rounded-md overflow-hidden">
                        <Image
                          src={course.imageUrl || "/logo.jpg"}
                          alt={course.title}
                          fill
                          className="object-cover"
                        />
                      </div>
                      <div>
                        <h4 className="text-sm font-medium line-clamp-1">
                          {course.title}
                        </h4>
                        <p className="text-xs text-muted-foreground">
                          {course.level} • {course.category}
                        </p>
                      </div>
                      <div className="ml-auto">
                        <div className="bg-brand-1/10 text-brand-1 p-1.5 rounded-full">
                          <ArrowRight className="h-3 w-3" />
                        </div>
                      </div>
                    </div>
                  </Link>
                ))
              ) : (
                <div className="text-center p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-muted-foreground">
                    {isAuthenticated 
                      ? "No recommendations available yet" 
                      : "Sign in to get personalized recommendations"}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent Achievements</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {isAuthenticated && dashboardData?.achievements.length ? (
                dashboardData.achievements.map((achievement) => (
                  <div
                    key={achievement.id}
                    className="flex items-center space-x-3"
                  >
                    <div className="flex-shrink-0 h-10 w-10 rounded-full bg-brand-1/20 flex items-center justify-center">
                      <Award className="h-5 w-5 text-brand-1" />
                    </div>
                    <div>
                      <h4 className="text-sm font-medium">{achievement.title}</h4>
                      <p className="text-xs text-muted-foreground line-clamp-1">
                        {achievement.description}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-muted-foreground">
                    {isAuthenticated 
                      ? "No achievements yet" 
                      : "Sign in to track achievements"}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Bottom sections - keeping existing layout but with auth checks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Upcoming Sessions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {isAuthenticated ? (
              <>
                <div className="flex items-center justify-between p-3 border rounded-lg hover:bg-slate-50 transition-colors">
                  <div className="flex items-center space-x-3">
                    <div className="flex-shrink-0 h-10 w-10 rounded-full bg-brand-1/20 flex items-center justify-center">
                      <Calendar className="h-5 w-5 text-brand-1" />
                    </div>
                    <div>
                      <h4 className="font-medium text-sm">Live Q&A: Mathematics</h4>
                      <p className="text-xs text-muted-foreground mt-1">
                        Tomorrow, 3:00 PM
                      </p>
                    </div>
                  </div>
                  <button className="bg-brand-1 text-white px-3 py-1 text-xs rounded-full hover:bg-brand-2 transition-colors">
                    Join
                  </button>
                </div>
                <div className="flex items-center justify-between p-3 border rounded-lg hover:bg-slate-50 transition-colors">
                  <div className="flex items-center space-x-3">
                    <div className="flex-shrink-0 h-10 w-10 rounded-full bg-brand-1/20 flex items-center justify-center">
                      <Calendar className="h-5 w-5 text-brand-1" />
                    </div>
                    <div>
                      <h4 className="font-medium text-sm">Science Group Study</h4>
                      <p className="text-xs text-muted-foreground mt-1">
                        Friday, 5:30 PM
                      </p>
                    </div>
                  </div>
                  <button className="bg-brand-1 text-white px-3 py-1 text-xs rounded-full hover:bg-brand-2 transition-colors">
                    Join
                  </button>
                </div>
              </>
            ) : (
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-muted-foreground">
                  Sign in to view upcoming sessions
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Learning Streak</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-7 gap-2">
              {Array.from({ length: 7 }).map((_, i) => (
                <div
                  key={i}
                  className={`h-10 rounded-md flex items-center justify-center text-xs font-medium ${
                    isAuthenticated && i < 5
                      ? "bg-brand-1/20 text-brand-1"
                      : "bg-gray-100 text-gray-400"
                  }`}
                >
                  {["M", "T", "W", "T", "F", "S", "S"][i]}
                </div>
              ))}
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-brand-1">
                Current streak: {isAuthenticated ? "5 days" : "0 days"}
              </span>
              <span className="text-xs text-muted-foreground">
                Best: {isAuthenticated ? "14 days" : "0 days"}
              </span>
            </div>
            <div className="text-xs text-brand-1/80 font-medium">
              {isAuthenticated 
                ? "Study every day to maintain your streak and earn rewards!"
                : "Sign in to start tracking your learning streak!"}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}