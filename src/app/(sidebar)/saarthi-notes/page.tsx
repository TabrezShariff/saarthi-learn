"use client";
import React, { useState, useRef } from "react";
import {
  Upload,
  FileVideo,
  Download,
  Play,
  Volume2,
  FileText,
  Loader2,
} from "lucide-react";

export default function SaarthiNotesPage() {
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [language, setLanguage] = useState<string>("hi"); // Default language
  const [isUploading, setIsUploading] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcriptingProgress, setTranscriptingProgress] = useState(0);
  const [transcript, setTranscript] = useState("");
  const [isComplete, setIsComplete] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 🔥 LANGUAGE OPTIONS
  const languageOptions = [
    { code: "hi", name: "हिंदी (Hindi)", flag: "🇮🇳" },
    { code: "en", name: "English", flag: "🇺🇸" },
    { code: "ta", name: "தமிழ் (Tamil)", flag: "🇮🇳" },
    { code: "te", name: "తెలుగు (Telugu)", flag: "🇮🇳" },
    { code: "mr", name: "मराठी (Marathi)", flag: "🇮🇳" },
    { code: "bn", name: "বাংলা (Bengali)", flag: "🇮🇳" },
    { code: "gu", name: "ગુજરાતી (Gujarati)", flag: "🇮🇳" },
    { code: "kn", name: "ಕನ್ನಡ (Kannada)", flag: "🇮🇳" },
  ];

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const handleFileUpload = async (file: File) => {
    setError("");

    // Validate file size (200MB)
    if (file.size > 200 * 1024 * 1024) {
      setError("File size must be less than 200MB");
      return;
    }

    // Validate file type
    const allowedTypes = [
      "video/mp4",
      "video/avi",
      "video/mov",
      "video/wmv",
      "video/webm",
    ];
    if (!allowedTypes.includes(file.type)) {
      setError("Please upload a valid video file (MP4, AVI, MOV, WMV, WebM)");
      return;
    }

    setUploadedFile(file);
    await uploadVideo(file);
  };

  const uploadVideo = async (file: File) => {
    setIsUploading(true);
    setIsTranscribing(true);
    setTranscriptingProgress(0);

    // Simulate progress for better UX
    const progressInterval = setInterval(() => {
      setTranscriptingProgress((prev) => {
        if (prev >= 90) {
          return 90;
        }
        return prev + Math.random() * 5;
      });
    }, 1000);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("language", language);

      // Use the new combined API endpoint
      const response = await fetch("/api/transcribe-upload", {
        method: "POST",
        body: formData,
      });

      const result = await response.json();
      console.log("Upload and transcribe result:", result);

      if (!result.success) {
        throw new Error(result.error || "Upload and transcription failed");
      }

      clearInterval(progressInterval);
      setTranscriptingProgress(100);

      // Store lectureId if needed for future reference
      // result.lectureId contains the ID if we need it later
      setTranscript(result.transcript);
      setIsUploading(false);
      setIsTranscribing(false);
      setIsComplete(true);
    } catch (error) {
      clearInterval(progressInterval);
      console.error("Upload and transcribe error:", error);
      setError(error instanceof Error ? error.message : "Process failed");
      setIsUploading(false);
      setIsTranscribing(false);
    }
  };

  const downloadTranscript = () => {
    const element = document.createElement("a");
    const file = new Blob([transcript], { type: "text/plain" });
    element.href = URL.createObjectURL(file);
    element.download = `saarthi-notes-${
      uploadedFile?.name || "transcript"
    }.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const downloadPDF = async () => {
    try {
      // Import libraries dynamically to avoid SSR issues
      const [{ jsPDF }, { default: autoTable }] = await Promise.all([
        import("jspdf"),
        import("jspdf-autotable"),
      ]);

      // Create document with default font (supports most basic Latin characters)
      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      // Add simple header
      doc.setFontSize(16);
      doc.text("Saarthi-Notes Transcript", 20, 20);

      // Add metadata
      doc.setFontSize(10);
      doc.text(`Generated: ${new Date().toLocaleDateString()}`, 20, 30);
      doc.text(`File: ${uploadedFile?.name || "Unknown"}`, 20, 35);

      // Use autotable for better text handling and multi-language support
      autoTable(doc, {
        startY: 45,
        head: [["Transcript Content"]],
        body: [[transcript]],
        styles: {
          overflow: "linebreak",
          cellPadding: 4,
          fontSize: 10,
          textColor: [0, 0, 0],
        },
        columnStyles: {
          0: { cellWidth: "auto" },
        },
        didDrawPage: (data) => {
          // Add page number at the bottom
          const pageSize = doc.internal.pageSize;
          const pageHeight = pageSize.height
            ? pageSize.height
            : pageSize.getHeight();
          doc.setFontSize(8);
          doc.text(
            `Page ${data.pageNumber} of ${doc.getNumberOfPages()}`,
            data.settings.margin.left,
            pageHeight - 10
          );
        },
      });

      // Create a data URL for preview
      const pdfBlob = doc.output("blob");
      const pdfUrl = URL.createObjectURL(pdfBlob);

      // Create link to download the PDF
      const link = document.createElement("a");
      link.href = pdfUrl;
      link.download = `saarthi-notes-${uploadedFile?.name || "transcript"}.pdf`;
      link.click();

      // Clean up
      setTimeout(() => URL.revokeObjectURL(pdfUrl), 100);
    } catch (error) {
      console.error("PDF generation error:", error);
      setError(
        `Failed to generate PDF: ${
          error instanceof Error ? error.message : String(error)
        }`
      );
    }
  };

  const resetUpload = () => {
    setUploadedFile(null);
    setIsUploading(false);
    setIsTranscribing(false);
    setTranscriptingProgress(0);
    setTranscript("");
    setIsComplete(false);
    setError("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Saarthi-Notes
          </h1>
          <p className="text-blue-600 text-lg">
            Transform your video lectures into detailed notes in your native
            language
          </p>
        </div>

        {/* Error Display */}
        {error && (
          <div className="mb-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg">
            {error}
          </div>
        )}

        {/* Main Upload Card */}
        {!uploadedFile && (
          <div className="bg-white rounded-2xl shadow-lg p-8 border">
            <div className="text-center mb-6">
              <h2 className="text-2xl font-semibold text-gray-900 mb-2">
                Upload Video Lecture
              </h2>
              <p className="text-gray-600">
                Upload your video lecture and get AI-generated notes in your
                native language
              </p>
            </div>

            {/* Language Selector */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-3">
                {/* <Languages className="inline w-4 h-4 mr-2" /> */}
                Select Preferred Language for Transcription
              </label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {languageOptions.map((lang) => (
                  <button
                    key={lang.code}
                    onClick={() => setLanguage(lang.code)}
                    className={`p-3 rounded-lg border text-left transition-all ${
                      language === lang.code
                        ? "border-blue-500 bg-blue-50 text-blue-700"
                        : "border-gray-200 hover:border-gray-300 text-gray-700"
                    }`}
                  >
                    <div className="text-lg mb-1">{lang.flag}</div>
                    <div className="text-sm font-medium">
                      {lang.name.split(" ")[0]}
                    </div>
                    <div className="text-xs text-gray-500">
                      {lang.code.toUpperCase()}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div
              className={`border-2 border-dashed rounded-lg p-12 text-center transition-colors ${
                dragActive
                  ? "border-blue-500 bg-blue-50"
                  : "border-gray-300 hover:border-gray-400"
              }`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              <FileVideo className="mx-auto h-16 w-16 text-gray-400 mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Drop your video here or click to browse
              </h3>
              <p className="text-gray-600 mb-6">
                Supports MP4, AVI, MOV, WMV, WebM (Max 200MB)
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept="video/*"
                onChange={(e) =>
                  e.target.files?.[0] && handleFileUpload(e.target.files[0])
                }
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg transition-colors flex items-center mx-auto"
              >
                <Upload className="mr-2 h-4 w-4" />
                Choose Video File
              </button>
            </div>

            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center p-4">
                <div className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium mb-3 inline-block">
                  AI Powered
                </div>
                <p className="text-gray-600 text-sm">
                  Advanced AI transcription technology
                </p>
              </div>
              <div className="text-center p-4">
                <div className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-medium mb-3 inline-block">
                  Native Language
                </div>
                <p className="text-gray-600 text-sm">
                  Notes in your preferred language
                </p>
              </div>
              <div className="text-center p-4">
                <div className="bg-purple-100 text-purple-800 px-3 py-1 rounded-full text-sm font-medium mb-3 inline-block">
                  Multiple Formats
                </div>
                <p className="text-gray-600 text-sm">Download as TXT or PDF</p>
              </div>
            </div>
          </div>
        )}

        {/* Processing/Results Grid */}
        {uploadedFile && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left: Video Processing */}
            <div className="bg-white rounded-2xl shadow-lg p-6 border">
              <div className="flex items-center mb-4">
                <FileVideo className="mr-2 h-5 w-5 text-gray-700" />
                <h2 className="text-xl font-semibold text-gray-900">
                  Video Processing
                </h2>
              </div>

              <div className="space-y-4">
                <div className="bg-gray-100 rounded-lg p-6 aspect-video flex items-center justify-center">
                  <div className="text-center">
                    <Play className="mx-auto h-12 w-12 text-gray-500 mb-2" />
                    <p className="text-gray-900 font-medium">
                      {uploadedFile.name}
                    </p>
                    <p className="text-gray-600 text-sm">
                      {(uploadedFile.size / (1024 * 1024)).toFixed(1)} MB
                    </p>
                  </div>
                </div>

                {isUploading && (
                  <div className="flex items-center text-blue-600">
                    <Loader2 className="animate-spin mr-2 h-4 w-4" />
                    Uploading video...
                  </div>
                )}

                {isTranscribing && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-gray-600 text-sm">
                      <span>Transcribing...</span>
                      <span>{Math.round(transcriptingProgress)}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${transcriptingProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                {isComplete && (
                  <div className="flex items-center text-green-600">
                    <div className="w-2 h-2 bg-green-600 rounded-full mr-2"></div>
                    Processing Complete
                  </div>
                )}

                <button
                  onClick={resetUpload}
                  className="w-full border border-gray-300 text-gray-700 hover:bg-gray-50 px-4 py-2 rounded-lg transition-colors"
                >
                  Upload New Video
                </button>
              </div>
            </div>

            {/* Right: Transcript Preview */}
            <div className="bg-white rounded-2xl shadow-lg p-6 border">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center">
                  <FileText className="mr-2 h-5 w-5 text-gray-700" />
                  <h2 className="text-xl font-semibold text-gray-900">
                    Transcript Preview
                  </h2>
                </div>
                {isComplete && (
                  <div className="flex space-x-2">
                    <button
                      onClick={downloadTranscript}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm transition-colors flex items-center"
                    >
                      <Download className="mr-1 h-4 w-4" />
                      TXT
                    </button>
                    <button
                      onClick={downloadPDF}
                      className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm transition-colors flex items-center"
                    >
                      <Download className="mr-1 h-4 w-4" />
                      PDF
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                {(isUploading || isTranscribing) && (
                  <div className="text-center py-12">
                    <Loader2 className="animate-spin h-8 w-8 text-blue-600 mx-auto mb-4" />
                    <p className="text-gray-600">
                      {isUploading
                        ? "Uploading video..."
                        : "Generating transcript..."}
                    </p>
                  </div>
                )}

                {isComplete && (
                  <textarea
                    value={transcript}
                    onChange={(e) => setTranscript(e.target.value)}
                    className="w-full h-96 p-4 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Transcript will appear here..."
                  />
                )}

                {!isUploading && !isTranscribing && !isComplete && (
                  <div className="text-center py-12 text-gray-500">
                    <FileText className="mx-auto h-12 w-12 mb-4" />
                    <p>Transcript will appear here after processing</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Feature Information */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl shadow-lg p-6 text-center border">
            <Volume2 className="mx-auto h-12 w-12 text-blue-600 mb-4" />
            <h3 className="text-gray-900 font-semibold mb-2 text-lg">
              Audio Recognition
            </h3>
            <p className="text-gray-600 text-sm">
              Advanced AI recognizes speech in multiple languages and dialects
            </p>
          </div>

          <div className="bg-white rounded-2xl shadow-lg p-6 text-center border">
            <FileText className="mx-auto h-12 w-12 text-green-600 mb-4" />
            <h3 className="text-gray-900 font-semibold mb-2 text-lg">
              Smart Notes
            </h3>
            <p className="text-gray-600 text-sm">
              Converts speech to structured notes with key points and summaries
            </p>
          </div>

          <div className="bg-white rounded-2xl shadow-lg p-6 text-center border">
            <Download className="mx-auto h-12 w-12 text-purple-600 mb-4" />
            <h3 className="text-gray-900 font-semibold mb-2 text-lg">
              Multiple Formats
            </h3>
            <p className="text-gray-600 text-sm">
              Download your notes in TXT or PDF format for offline study
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
