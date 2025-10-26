"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2 } from "lucide-react";
import { PageLoader } from "@/components/ui/page-loader";
import {
  Mail,
  Calendar,
  BookOpen,
  Trophy,
  Clock,
  Edit,
  Camera,
  Save,
  Award,
  Target,
} from "lucide-react";

interface UserProfile {
  id: string;
  name: string;
  email: string;
  image?: string;
  role?: string;
  language?: string;
  createdAt: string;
  emailVerified: boolean;
}

interface LearningStats {
  totalCourses: number;
  completedCourses: number;
  totalHours: number;
  certificates: number;
  currentStreak: number;
  longestStreak: number;
  averageScore: number;
  rank: number;
}

interface Achievement {
  title: string;
  description: string;
  date: string;
  icon: string;
}

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Trophy,
  Target,
  Award,
};

export default function ProfilePage() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [learningStats, setLearningStats] = useState<LearningStats | null>(
    null
  );
  const [recentAchievements, setRecentAchievements] = useState<Achievement[]>(
    []
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState<Partial<UserProfile>>({
    name: "",
    image: "",
    role: "",
    language: "",
  });

  // Fetch user data and stats from API
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const [profileResponse, statsResponse] = await Promise.all([
          fetch("/api/profile"),
          fetch("/api/profile/stats"),
        ]);

        if (profileResponse.ok) {
          const data = await profileResponse.json();
          setUser(data.user);
          setFormData({
            name: data.user.name || "",
            image: data.user.image || "",
            role: data.user.role || "",
            language: data.user.language || "English",
          });
        }

        if (statsResponse.ok) {
          const statsData = await statsResponse.json();
          setLearningStats(statsData.stats);
          setRecentAchievements(statsData.achievements);
        }
      } catch (error) {
        console.error("Error fetching profile:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const response = await fetch("/api/profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        const data = await response.json();
        setUser(data.user);
        setIsEditing(false);
      } else {
        console.error("Failed to update profile");
      }
    } catch (error) {
      console.error("Error updating profile:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  if (isLoading) {
    return <PageLoader message="Loading your profile..." />;
  }

  if (!user || !learningStats) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Card className="p-6">
          <p className="text-center text-gray-600">
            Please log in to view your profile
          </p>
        </Card>
      </div>
    );
  }

  const joinDate = new Date(user.createdAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="bg-gradient-to-r from-brand-1 to-brand-2 rounded-lg p-6 text-white">
        <h1 className="text-3xl font-bold mb-2 text-neutral-700">My Profile</h1>
        <p className="text-cyan-500">
          Manage your account and learning preferences
        </p>
      </div>

      <Tabs defaultValue="profile" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="stats">Learning Stats</TabsTrigger>
          <TabsTrigger value="achievements">Achievements</TabsTrigger>
        </TabsList>

        {/* Profile Tab */}
        <TabsContent value="profile" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Profile Card */}
            <Card className="lg:col-span-1">
              <CardHeader className="text-center">
                <div className="relative mx-auto">
                  <Avatar className="h-24 w-24 mx-auto">
                    <AvatarImage
                      src={formData.image || user.image || undefined}
                    />
                    <AvatarFallback className="bg-brand-1 text-white text-2xl">
                      {(formData.name || user.name || "U")
                        .split(" ")
                        .map((n: string) => n[0])
                        .join("")
                        .toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  {isEditing && (
                    <Button
                      size="sm"
                      className="absolute -bottom-2 -right-2 rounded-full h-8 w-8 p-0 bg-brand-1 hover:bg-brand-2"
                    >
                      <Camera className="h-4 w-4" />
                    </Button>
                  )}
                </div>
                <CardTitle className="mt-4">
                  {formData.name || user.name}
                </CardTitle>
                <p className="text-sm text-gray-600">
                  {formData.role || user.role || "Student"}
                </p>
                <Badge variant="outline" className="mt-2">
                  {formData.language || user.language || "English"}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center space-x-3 text-sm">
                  <Mail className="h-4 w-4 text-gray-500" />
                  <span className="truncate">{user.email}</span>
                </div>
                <div className="flex items-center space-x-3 text-sm">
                  <Calendar className="h-4 w-4 text-gray-500" />
                  <span suppressHydrationWarning>Joined {joinDate}</span>
                </div>
              </CardContent>
            </Card>

            {/* Profile Details */}
            <Card className="lg:col-span-2">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Profile Information</CardTitle>
                <Button
                  variant={isEditing ? "default" : "outline"}
                  onClick={isEditing ? handleSave : () => setIsEditing(true)}
                  disabled={isSaving}
                  className={isEditing ? "bg-brand-1 hover:bg-brand-2" : ""}
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : isEditing ? (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Save Changes
                    </>
                  ) : (
                    <>
                      <Edit className="h-4 w-4 mr-2" />
                      Edit Profile
                    </>
                  )}
                </Button>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Name</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) =>
                        handleInputChange("name", e.target.value)
                      }
                      disabled={!isEditing}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <Input
                      id="email"
                      type="email"
                      value={user.email}
                      disabled
                      className="bg-gray-50"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="role">Role</Label>
                    <Input
                      id="role"
                      value={formData.role}
                      onChange={(e) =>
                        handleInputChange("role", e.target.value)
                      }
                      disabled={!isEditing}
                      placeholder="e.g., Student, Teacher, etc."
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="language">Preferred Language</Label>
                    <Input
                      id="language"
                      value={formData.language}
                      onChange={(e) =>
                        handleInputChange("language", e.target.value)
                      }
                      disabled={!isEditing}
                      placeholder="e.g., English, Hindi, etc."
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="image">Profile Image URL</Label>
                    <Input
                      id="image"
                      value={formData.image}
                      onChange={(e) =>
                        handleInputChange("image", e.target.value)
                      }
                      disabled={!isEditing}
                      placeholder="Enter image URL"
                    />
                  </div>
                </div>

                <Separator />

                <div className="space-y-2">
                  <Label>Account Information</Label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
                    <div>
                      <span className="font-medium">User ID:</span>
                      <p className="mt-1 font-mono text-xs bg-gray-50 p-2 rounded">
                        {user.id}
                      </p>
                    </div>
                    <div>
                      <span className="font-medium">Email Verified:</span>
                      <p className="mt-1">
                        {user.emailVerified ? (
                          <Badge className="bg-green-100 text-green-800">
                            Verified
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="text-orange-600 border-orange-600"
                          >
                            Not Verified
                          </Badge>
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Learning Stats Tab */}
        <TabsContent value="stats" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Total Courses
                </CardTitle>
                <BookOpen className="h-4 w-4 text-brand-1" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-brand-1">
                  {learningStats.totalCourses}
                </div>
                <p className="text-xs text-muted-foreground">
                  {learningStats.completedCourses} completed
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Study Time
                </CardTitle>
                <Clock className="h-4 w-4 text-brand-2" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-brand-2">
                  {learningStats.totalHours}h
                </div>
                <p className="text-xs text-muted-foreground">
                  Total learning time
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Current Streak
                </CardTitle>
                <Target className="h-4 w-4 text-brand-3" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-brand-3">
                  {learningStats.currentStreak}
                </div>
                <p className="text-xs text-muted-foreground">days in a row</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Average Score
                </CardTitle>
                <Trophy className="h-4 w-4 text-yellow-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-yellow-600">
                  {learningStats.averageScore}%
                </div>
                <p className="text-xs text-muted-foreground">
                  Rank #{learningStats.rank}
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Learning Progress Overview</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center">
                  <div className="text-3xl font-bold text-brand-1 mb-2">
                    {learningStats.certificates}
                  </div>
                  <p className="text-sm text-gray-600">Certificates Earned</p>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-brand-2 mb-2">
                    {learningStats.longestStreak}
                  </div>
                  <p className="text-sm text-gray-600">Longest Streak (days)</p>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-brand-3 mb-2">
                    #{learningStats.rank}
                  </div>
                  <p className="text-sm text-gray-600">Current Rank</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Achievements Tab */}
        <TabsContent value="achievements" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {recentAchievements.map((achievement, index) => {
              const Icon = iconMap[achievement.icon] || Trophy;
              return (
                <Card key={index} className="p-6">
                  <div className="flex items-start space-x-4">
                    <div className="p-3 rounded-full bg-yellow-100 text-yellow-600">
                      <Icon className="h-6 w-6" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900">
                        {achievement.title}
                      </h3>
                      <p className="text-sm text-gray-600 mt-1">
                        {achievement.description}
                      </p>
                      <p className="text-xs text-gray-500 mt-2">
                        {new Date(achievement.date).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Achievement Progress</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">
                    Course Completion Master
                  </span>
                  <span className="text-sm text-gray-500">
                    {learningStats.completedCourses}/
                    {learningStats.totalCourses} courses
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-brand-1 h-2 rounded-full"
                    style={{
                      width: `${
                        (learningStats.completedCourses /
                          learningStats.totalCourses) *
                        100
                      }%`,
                    }}
                  ></div>
                </div>
              </div>
              <Separator className="my-4" />
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">
                    Study Time Champion
                  </span>
                  <span className="text-sm text-gray-500">
                    {learningStats.totalHours}/100 hours
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-brand-2 h-2 rounded-full"
                    style={{
                      width: `${Math.min(
                        (learningStats.totalHours / 100) * 100,
                        100
                      )}%`,
                    }}
                  ></div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
