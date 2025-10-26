"use client";

import { useState } from "react";
import Image from "next/image";
import { Star, Users, Clock, ChevronRight, Play } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { LanguageIcon } from "@/components/ui/language-icon";
import { cn } from "@/lib/utils";

export interface CourseCardProps {
  id: string;
  title: string;
  description: string;
  instructor: string;
  rating: number;
  students: number;
  duration: string;
  language: string;
  image: string;
  progress?: number;
  enrolled?: boolean;
  featured?: boolean;
  price?: string;
  videoCount?: number;
  onClick?: () => void;
  className?: string;
}

export function CourseCard({
  id,
  title,
  description,
  instructor,
  rating,
  students,
  duration,
  language,
  image,
  progress = 0,
  enrolled = false,
  featured = false,
  price = "Free",
  videoCount,
  onClick,
  className,
}: CourseCardProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <Card
      className={cn(
        "overflow-hidden hover:shadow-lg transition-shadow border border-slate-200",
        featured ? "border-2 border-brand-1/20" : "",
        className
      )}
    >
      {/* Large thumbnail image at the top */}
      <div className="relative">
        <Image
          src={imgError ? "/logo.jpg" : image}
          alt={title}
          width={640}
          height={360}
          className="w-full h-48 object-cover"
          onError={() => setImgError(true)}
          id={`CourseImage-${id}`}
        />
        {featured && (
          <Badge className="absolute top-2 right-2 bg-blue-500 hover:bg-blue-600">
            Featured
          </Badge>
        )}
      </div>

      <CardHeader className="pb-2">
        <div className="flex justify-between items-start">
          {/* Language indicator */}
          <LanguageIcon language={language} />

          {/* Rating */}
          <div className="flex items-center">
            <Star className="h-4 w-4 fill-yellow-400 text-yellow-400 mr-1" />
            <span className="text-sm font-medium">{rating.toFixed(1)}</span>
          </div>
        </div>

        {/* Course title */}
        <CardTitle className="text-lg font-semibold mt-1 line-clamp-2">
          {title}
        </CardTitle>

        {/* Instructor name */}
        <div className="text-sm text-slate-600 font-medium">{instructor}</div>
      </CardHeader>

      <CardContent className="pt-0">
        {/* Course description */}
        <p className="text-sm text-slate-600 mb-3 line-clamp-2">
          {description}
        </p>

        {/* Course stats */}
        <div className="flex items-center gap-4 text-xs text-slate-500 mb-4">
          <div className="flex items-center">
            <Users className="h-3 w-3 mr-1" />
            <span>{students.toLocaleString()} students</span>
          </div>
          <div className="flex items-center">
            <Clock className="h-3 w-3 mr-1" />
            <span>{duration}</span>
          </div>
          {videoCount && (
            <div className="flex items-center">
              <Play className="h-3 w-3 mr-1" />
              <span>{videoCount} lessons</span>
            </div>
          )}
        </div>

        {/* Progress bar for enrolled courses */}
        {enrolled && progress > 0 && (
          <div className="mb-3">
            <div className="flex justify-between text-xs mb-1">
              <span className="font-medium">Your progress</span>
              <span>{progress}%</span>
            </div>
            <Progress value={progress} className="h-1.5" />
          </div>
        )}

        {/* Call to action button */}
        <div className="flex justify-between items-center">
          <div className="text-lg font-bold text-brand-1">{price}</div>
          <Button
            onClick={onClick}
            size="sm"
            className="bg-brand-1 hover:bg-brand-2"
          >
            {enrolled ? "Continue" : "Enroll Now"}
            <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
