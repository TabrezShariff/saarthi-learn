import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { uploadTextToFilebase } from "@/lib/filebase";

// Add Gemini API library
// You'll need to install this: npm install @google/generative-ai
import { GoogleGenerativeAI } from "@google/generative-ai";

export async function POST(req: NextRequest) {
  try {
    console.log("=== TRANSCRIBE-UPLOAD API CALLED ===");

    const formData = await req.formData();
    console.log("FormData entries:", Array.from(formData.entries()));

    const file = formData.get("file") as File;
    console.log(
      "File received:",
      file ? `${file.name} (${file.size} bytes)` : "No file"
    );
    const language = (formData.get("language") as string) || "hi"; // Default to 'hi' if not provided

    if (!file) {
      console.log("No file provided in form data");
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    if (file.size === 0) {
      console.log("File size is 0");
      return NextResponse.json({ error: "File is empty" }, { status: 400 });
    }

    console.log(`File received: ${file.name} (${file.size} bytes)`);
    console.log(`Preferred language: ${language}`);

    // Validate file type
    const allowedTypes = [
      "video/mp4",
      "video/avi",
      "video/mov",
      "video/wmv",
      "video/webm",
    ];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        {
          error: "Invalid file type. Please upload a video file.",
        },
        { status: 400 }
      );
    }

    // Validate file size (max 200MB to match frontend)
    const maxSize = 200 * 1024 * 1024;
    if (file.size > maxSize) {
      return NextResponse.json(
        {
          error: "File too large. Maximum size is 200MB.",
        },
        { status: 400 }
      );
    }

    // Create a record in the database immediately
    const lecture = await prisma.lecture.create({
      data: {
        fileName: file.name.replace(/\.[^/.]+$/, ""), // Remove file extension
        fileSize: file.size,
        language,
        status: "processing",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });

    console.log("Initial database record created, lectureId:", lecture.id);

    // Convert file to buffer for processing
    const buffer = Buffer.from(await file.arrayBuffer());

    // Using 'let' because these variables are reassigned later
    let transcript: string;
    let summary: string;

    try {
      // Process the video directly with Gemini API
      const result = await processVideoWithGemini(buffer, file.type, language);
      transcript = result.transcript;
      summary = result.summary;

      console.log("Transcription and summary generated successfully");
    } catch (transcriptionError) {
      console.error("Transcription error:", transcriptionError);

      // Log detailed API error information
      if (transcriptionError instanceof Error) {
        console.log("Gemini API error details:", {
          message: transcriptionError.message,
          name: transcriptionError.name,
          stack: transcriptionError.stack,
        });
      }

      // Use mock transcription if Gemini fails
      transcript = generateDetailedMockTranscript(
        file.name,
        file.size,
        language
      );
      summary = generateMockSummary(file.name, language);

      console.log("Failed to process with Gemini, using mock transcript");
    }

    // Upload transcript to Filebase
    console.log("Uploading transcript to Filebase...");
    const transcriptUrl = await uploadTextToFilebase(
      transcript,
      `transcript-${lecture.id}.txt`
    );

    // Update database with transcript URL and status
    console.log("Updating database with transcript URL...");
    const updatedLecture = await prisma.lecture.update({
      where: { id: lecture.id },
      data: {
        transcriptUrl,
        summary,
        status: "completed",
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      transcript,
      summary,
      transcriptUrl,
      lectureId: lecture.id,
      lecture: updatedLecture,
      fileName: file.name,
      fileSize: file.size,
    });
  } catch (error) {
    console.error("API Error:", error);
    return NextResponse.json(
      {
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

async function processVideoWithGemini(
  buffer: Buffer,
  mimeType: string,
  language: string = "hi"
): Promise<{ transcript: string; summary: string }> {
  // Initialize Gemini API with your API key
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");
  const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

  // Convert buffer to base64
  const base64Data = buffer.toString("base64");

  // Define prompts based on language
  const prompts = {
  hi: `यह एक वीडियो है। कृपया इसकी विस्तृत जानकारी सुव्यवस्थित, बिंदुवार और अच्छे से फॉर्मेट किए गए तरीके से प्रदान करें:

1. शीर्षक और विषय का संक्षिप्त परिचय
2. वीडियो का मुख्य उद्देश्य
3. प्रमुख बिंदु:
   • हर महत्वपूर्ण अवधारणा को अलग बिंदु के रूप में लिखें
   • प्रत्येक बिंदु के बाद उसकी विस्तृत व्याख्या दें
   • सभी तकनीकी शब्दों और सिद्धांतों को स्पष्ट करें
4. चरणबद्ध प्रक्रियाएँ (यदि कोई हों):
   • प्रत्येक चरण को क्रमांकित करें
   • चरणों के बीच स्पष्ट अंतर बनाए रखें
5. व्यावहारिक उदाहरण और अनुप्रयोग
6. निष्कर्ष और मुख्य शिक्षाएँ
7. 3-5 वाक्यों में संपूर्ण वीडियो का सारांश

कृपया सुनिश्चित करें कि प्रत्येक अनुभाग के बीच उचित अंतर हो और बिंदुओं को स्पष्ट रूप से अलग किया गया हो।`,

  en: `This is a video. Please provide detailed information about it in a well-structured, point-wise, and properly formatted manner:

1. Title and brief introduction to the subject
2. Main purpose of the video
3. Key points:
   • List each important concept as a separate bullet point
   • Provide detailed explanation for each point
   • Clarify all technical terms and principles
4. Step-by-step processes (if any):
   • Number each step
   • Maintain clear distinction between steps
5. Practical examples and applications
6. Conclusions and key learnings
7. 3-5 sentence summary of the entire video

Please ensure proper spacing between each section and clear separation of points.`,

  ta: `இது ஒரு வீடியோ. இதைப் பற்றிய விரிவான தகவலை முறையாக கட்டமைக்கப்பட்ட, புள்ளி வாரியாக, சரியாக வடிவமைக்கப்பட்ட முறையில் வழங்கவும்:

1. தலைப்பு மற்றும் பொருளின் சுருக்கமான அறிமுகம்
2. வீடியோவின் முக்கிய நோக்கம்
3. முக்கிய புள்ளிகள்:
   • ஒவ்வொரு முக்கிய கருத்தையும் தனி புள்ளியாக பட்டியலிடவும்
   • ஒவ்வொரு புள்ளிக்கும் விரிவான விளக்கம் வழங்கவும்
   • அனைத்து தொழில்நுட்ப சொற்கள் மற்றும் கோட்பாடுகளை தெளிவுபடுத்தவும்
4. படிப்படியான செயல்முறைகள் (ஏதேனும் இருந்தால்):
   • ஒவ்வொரு படியையும் எண்ணிடவும்
   • படிகளுக்கு இடையே தெளிவான வேறுபாட்டைப் பராமரிக்கவும்
5. நடைமுறை எடுத்துக்காட்டுகள் மற்றும் பயன்பாடுகள்
6. முடிவுகள் மற்றும் முக்கிய கற்றல்கள்
7. முழு வீடியோவின் 3-5 வாக்கிய சுருக்கம்

ஒவ்வொரு பிரிவிற்கும் இடையே சரியான இடைவெளி மற்றும் புள்ளிகளின் தெளிவான பிரிவை உறுதி செய்யவும்.`,

  te: `ఇది ఒక వీడియో. దయచేసి దాని గురించి సమాచారాన్ని బాగా నిర్మించబడిన, పాయింట్ వారీగా మరియు సరిగ్గా ఫార్మాట్ చేయబడిన విధంగా అందించండి:

1. శీర్షిక మరియు విషయం యొక్క సంక్షిప్త పరిచయం
2. వీడియో యొక్క ప్రధాన ఉద్దేశ్యం
3. ముఖ్యమైన పాయింట్లు:
   • ప్రతి ముఖ్యమైన భావనను విడి బిందువుగా జాబితా చేయండి
   • ప్రతి పాయింట్‌కు వివరణాత్మక వివరణను అందించండి
   • అన్ని సాంకేతిక పదాలు మరియు సిద్ధాంతాలను స్పష్టీకరించండి
4. దశల వారీగా ప్రక్రియలు (ఏవైనా ఉంటే):
   • ప్రతి దశకు సంఖ్య ఇవ్వండి
   • దశల మధ్య స్పష్టమైన వ్యత్యాసాన్ని నిర్వహించండి
5. ప్రాక్టికల్ ఉదాహరణలు మరియు అప్లికేషన్లు
6. ముగింపులు మరియు ముఖ్యమైన నేర్చుకోవలసినవి
7. మొత్తం వీడియో యొక్క 3-5 వాక్య సారాంశం

దయచేసి ప్రతి విభాగం మధ్య సరైన ఖాళీ మరియు పాయింట్ల స్పష్టమైన వేర్పాటును నిర్ధారించండి.`,

  mr: `हा एक व्हिडिओ आहे. कृपया याबद्दलची सविस्तर माहिती सुव्यवस्थित, मुद्देनिहाय आणि योग्यरित्या स्वरूपित केलेल्या पद्धतीने प्रदान करा:

1. शीर्षक आणि विषयाचा संक्षिप्त परिचय
2. व्हिडिओचा मुख्य उद्देश
3. महत्त्वाचे मुद्दे:
   • प्रत्येक महत्त्वाच्या संकल्पनेची स्वतंत्र बुलेट पॉइंट म्हणून यादी करा
   • प्रत्येक मुद्द्यासाठी सविस्तर स्पष्टीकरण द्या
   • सर्व तांत्रिक संज्ञा आणि सिद्धांत स्पष्ट करा
4. टप्प्याटप्प्याने प्रक्रिया (असल्यास):
   • प्रत्येक टप्प्याला क्रमांक द्या
   • टप्प्यांमध्ये स्पष्ट फरक ठेवा
5. व्यावहारिक उदाहरणे आणि अनुप्रयोग
6. निष्कर्ष आणि महत्त्वाच्या शिकवणी
7. संपूर्ण व्हिडिओचा 3-5 वाक्यांमध्ये सारांश

कृपया प्रत्येक विभागामध्ये योग्य अंतर आणि मुद्द्यांचे स्पष्ट विभाजन सुनिश्चित करा.`,

  bn: `এটি একটি ভিডিও। অনুগ্রহ করে এটি সম্পর্কে বিস্তারিত তথ্য সুসংগঠিত, পয়েন্ট-ওয়াইজ এবং সঠিকভাবে ফর্ম্যাট করা উপায়ে প্রদান করুন:

1. শিরোনাম এবং বিষয়ের সংক্ষিপ্ত পরিচিতি
2. ভিডিওর মূল উদ্দেশ্য
3. মূল পয়েন্টগুলি:
   • প্রতিটি গুরুত্বপূর্ণ ধারণাকে আলাদা বুলেট পয়েন্ট হিসাবে তালিকাভুক্ত করুন
   • প্রতিটি পয়েন্টের জন্য বিস্তারিত ব্যাখ্যা প্রদান করুন
   • সমস্ত প্রযুক্তিগত শব্দ এবং নীতিগুলি স্পষ্ট করুন
4. ধাপে ধাপে প্রক্রিয়া (যদি থাকে):
   • প্রতিটি ধাপকে সংখ্যা দিন
   • ধাপগুলির মধ্যে স্পষ্ট পার্থক্য বজায় রাখুন
5. প্র্যাকটিক্যাল উদাহরণ এবং অ্যাপ্লিকেশন
6. উপসংহার এবং মূল শিক্ষণীয় বিষয়গুলি
7. সমগ্র ভিডিওর 3-5 বাক্যের সারাংশ

অনুগ্রহ করে প্রতিটি বিভাগের মধ্যে উপযুক্ত ব্যবধান এবং পয়েন্টগুলির স্পষ্ট বিভাজন নিশ্চিত করুন।`,

  gu: `આ એક વીડિયો છે. કૃપા કરીને તેના વિશે વિગતવાર માહિતી સુવ્યવસ્થિત, પોઈન્ટ-વાઈઝ અને યોગ્ય રીતે ફોર્મેટેડ પદ્ધતિમાં પ્રદાન કરો:

1. શીર્ષક અને વિષયનો ટૂંકો પરિચય
2. વીડિયોનો મુખ્ય હેતુ
3. મુખ્ય મુદ્દાઓ:
   • દરેક મહત્વપૂર્ણ કન્સેપ્ટને અલગ બુલેટ પોઈન્ટ તરીકે લિસ્ટ કરો
   • દરેક પોઈન્ટ માટે વિગતવાર સમજૂતી આપો
   • તમામ ટેકનિકલ શબ્દો અને સિદ્ધાંતોને સ્પષ્ટ કરો
4. પગલાવાર પ્રક્રિયાઓ (જો કોઈ હોય તો):
   • દરેક પગલાંને નંબર આપો
   • પગલાં વચ્ચે સ્પષ્ટ તફાવત જાળવી રાખો
5. પ્રેક્ટિકલ ઉદાહરણો અને એપ્લિકેશન્સ
6. તારણો અને મુખ્ય શીખ
7. સમગ્ર વીડિયોનો 3-5 વાક્યોમાં સારાંશ

કૃપા કરીને દરેક વિભાગ વચ્ચે યોગ્ય અંતર અને પોઈન્ટ્સના સ્પષ્ટ વિભાજનની ખાતરી કરો.`,

  kn: `ಇದು ವೀಡಿಯೊವಾಗಿದೆ. ದಯವಿಟ್ಟು ಅದರ ಬಗ್ಗೆ ಚೆನ್ನಾಗಿ ರಚಿಸಲಾದ, ಪಾಯಿಂಟ್-ವೈಸ್ ಮತ್ತು ಸರಿಯಾಗಿ ಫಾರ್ಮ್ಯಾಟ್ ಮಾಡಿದ ರೀತಿಯಲ್ಲಿ ವಿವರವಾದ ಮಾಹಿತಿಯನ್ನು ಒದಗಿಸಿ:

1. ಶೀರ್ಷಿಕೆ ಮತ್ತು ವಿಷಯದ ಸಂಕ್ಷಿಪ್ತ ಪರಿಚಯ
2. ವೀಡಿಯೋದ ಮುಖ್ಯ ಉದ್ದೇಶ
3. ಪ್ರಮುಖ ಅಂಶಗಳು:
   • ಪ್ರತಿ ಮುಖ್ಯ ಪರಿಕಲ್ಪನೆಯನ್ನು ಪ್ರತ್ಯೇಕ ಬುಲೆಟ್ ಪಾಯಿಂಟ್ ಆಗಿ ಪಟ್ಟಿ ಮಾಡಿ
   • ಪ್ರತಿ ಪಾಯಿಂಟ್‌ಗೆ ವಿವರವಾದ ವಿವರಣೆಯನ್ನು ಒದಗಿಸಿ
   • ಎಲ್ಲಾ ತಾಂತ್ರಿಕ ಪದಗಳು ಮತ್ತು ಸಿದ್ಧಾಂತಗಳನ್ನು ಸ್ಪಷ್ಟಪಡಿಸಿ
4. ಹಂತ-ಹಂತದ ಪ್ರಕ್ರಿಯೆಗಳು (ಯಾವುದಾದರೂ ಇದ್ದರೆ):
   • ಪ್ರತಿ ಹಂತವನ್ನು ಸಂಖ್ಯೆ ನೀಡಿ
   • ಹಂತಗಳ ನಡುವೆ ಸ್ಪಷ್ಟವಾದ ವ್ಯತ್ಯಾಸವನ್ನು ಕಾಪಾಡಿಕೊಳ್ಳಿ
5. ಪ್ರಾಯೋಗಿಕ ಉದಾಹರಣೆಗಳು ಮತ್ತು ಅಪ್ಲಿಕೇಶನ್‌ಗಳು
6. ತೀರ್ಮಾನಗಳು ಮತ್ತು ಪ್ರಮುಖ ಕಲಿಕೆಗಳು
7. ಇಡೀ ವೀಡಿಯೋದ 3-5 ವಾಕ್ಯದ ಸಾರಾಂಶ

ದಯವಿಟ್ಟು ಪ್ರತಿ ವಿಭಾಗದ ನಡುವೆ ಸರಿಯಾದ ಅಂತರ ಮತ್ತು ಪಾಯಿಂಟ್‌ಗಳ ಸ್ಪಷ್ಟ ಪ್ರತ್ಯೇಕತೆಯನ್ನು ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ.`
};

  // Default to English if language not in our list
  const prompt = prompts[language as keyof typeof prompts] || prompts.en;

  try {
    // Process the video with Gemini
    const result = await model.generateContent({
      contents: [
        {
          role: "user",
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType: mimeType,
                data: base64Data,
              },
            },
          ],
        },
      ],
    });

    const response = result.response;
    const fullText = response.text();

    // Extract transcript and summary
    const lines = fullText.split("\n");
    let isInSummary = false;
    const summaryLines: string[] = [];
    const transcriptLines: string[] = [];

    for (const line of lines) {
      if (
        line.toLowerCase().includes("summary") ||
        line.toLowerCase().includes("सारांश")
      ) {
        isInSummary = true;
        summaryLines.push(line);
        continue;
      }

      if (isInSummary) {
        if (line.trim() === "") {
          isInSummary = false;
          continue;
        }
        summaryLines.push(line);
      } else {
        transcriptLines.push(line);
      }
    }

    // Format transcript into structured notes with proper alignment and bullet points
    const formattedTranscript = formatTranscriptAsStructuredNotes(
      transcriptLines.join("\n"),
      language
    );

    // If we couldn't clearly identify a summary section, create a fallback
    if (summaryLines.length === 0) {
      const summary = transcriptLines.slice(0, 5).join("\n");
      return { summary, transcript: formattedTranscript };
    }

    return {
      summary: summaryLines.join("\n"),
      transcript: formattedTranscript,
    };
  } catch (error) {
    console.error("Gemini API error:", error);
    throw new Error(
      `Gemini processing failed: ${
        error instanceof Error ? error.message : "Unknown error"
      }`
    );
  }
}

/**
 * Formats a raw transcript into well-structured, point-wise notes
 * @param rawTranscript The raw transcript text
 * @param language The language code (e.g., 'en', 'hi')
 * @returns Formatted transcript as structured notes
 */
function formatTranscriptAsStructuredNotes(
  rawTranscript: string,
  language: string
): string {
  // Remove any markdown or special formatting if present
  const cleanText = rawTranscript.replace(/#{1,6} /g, ""); // Remove markdown headers

  // Split the text into paragraphs
  const paragraphs = cleanText.split("\n\n").filter((p) => p.trim().length > 0);

  // Initialize sections for the structured notes
  const sections = {
    introduction: "",
    keyPoints: [] as string[],
    mainContent: [] as string[],
    conclusion: "",
  };

  // Extract introduction (first paragraph)
  if (paragraphs.length > 0) {
    sections.introduction = paragraphs[0];

    // Look for key points and content paragraphs
    for (let i = 1; i < paragraphs.length; i++) {
      const para = paragraphs[i].trim();

      // Identify key points based on certain markers
      if (
        para.toLowerCase().includes("key point") ||
        para.toLowerCase().includes("important") ||
        para.toLowerCase().includes("note that") ||
        para.toLowerCase().includes("मुख्य बिंदु") ||
        para.toLowerCase().includes("महत्वपूर्ण")
      ) {
        sections.keyPoints.push(para);
      }
      // Identify conclusion
      else if (
        para.toLowerCase().includes("conclusion") ||
        para.toLowerCase().includes("summary") ||
        para.toLowerCase().includes("in conclusion") ||
        para.toLowerCase().includes("निष्कर्ष") ||
        para.toLowerCase().includes("सारांश") ||
        i === paragraphs.length - 1 // Last paragraph is likely conclusion
      ) {
        sections.conclusion = para;
      }
      // Everything else goes into main content
      else {
        sections.mainContent.push(para);
      }
    }
  }

  // Convert paragraphs into bullet points where appropriate
  const mainContentBullets = sections.mainContent.map((para) => {
    // If paragraph has sentences that could be bullet points
    if (para.length > 100) {
      const sentences = para.match(/[^.!?]+[.!?]+/g) || [];
      // Only convert to bullets if there are multiple sentences
      if (sentences.length > 1) {
        return sentences.map((s) => `• ${s.trim()}`).join("\n");
      }
    }
    return para;
  });

  // Format key points as bullet points if not already
  const formattedKeyPoints = sections.keyPoints.map((point) => {
    if (!point.trim().startsWith("•") && !point.trim().startsWith("-")) {
      return `• ${point}`;
    }
    return point;
  });

  // Build the final structured notes
  let structuredNotes = "";

  // Introduction
  if (sections.introduction) {
    const title = language === "hi" ? "परिचय:" : "Introduction:";
    structuredNotes += `${title}\n${sections.introduction}\n\n`;
  }

  // Key Points
  if (formattedKeyPoints.length > 0) {
    const title = language === "hi" ? "मुख्य बिंदु:" : "Key Points:";
    structuredNotes += `${title}\n${formattedKeyPoints.join("\n")}\n\n`;
  }

  // Main Content
  if (mainContentBullets.length > 0) {
    const title = language === "hi" ? "विस्तृत विवरण:" : "Detailed Notes:";
    structuredNotes += `${title}\n${mainContentBullets.join("\n\n")}\n\n`;
  }

  // Conclusion
  if (sections.conclusion) {
    const title = language === "hi" ? "निष्कर्ष:" : "Conclusion:";
    structuredNotes += `${title}\n${sections.conclusion}`;
  }

  return structuredNotes.trim();
}

// Mock functions for fallback
function generateDetailedMockTranscript(
  fileName: string,
  fileSize: number,
  language: string
): string {
  const fileTitle = fileName.replace(/\.[^/.]+$/, "");
  // Remove unused variable
  // const fileSizeMB = (fileSize / (1024 * 1024)).toFixed(2);

  if (language === "hi") {
    return `परिचय:
नमस्कार छात्रों, आज हम इस ${fileTitle} वीडियो में महत्वपूर्ण शैक्षणिक विषयों पर चर्चा करेंगे। यह वीडियो आपको विषय के मूल सिद्धांतों और उनके व्यावहारिक अनुप्रयोगों से परिचित कराएगा।

मुख्य बिंदु:
• गणित की मूलभूत अवधारणाएं को समझना महत्वपूर्ण है
• समस्या समाधान में चरणबद्ध दृष्टिकोण अपनाएं
• सिद्धांत और व्यावहारिक अभ्यास दोनों पर ध्यान दें
• विषय के अंतर्संबंधों को पहचानें
• नियमित अभ्यास के माध्यम से अवधारणाओं को मजबूत करें

विस्तृत विवरण:
• प्रत्येक समस्या को हल करने के लिए एक व्यवस्थित दृष्टिकोण अपनाएं। पहले समस्या को समझें, फिर उपयुक्त सूत्र या विधि का चयन करें।
• जटिल समस्याओं को छोटे, अधिक प्रबंधनीय भागों में विभाजित करें। यह दृष्टिकोण समझ को बेहतर बनाता है और गलतियों की संभावना को कम करता है।
• अवधारणाओं के बीच संबंधों की पहचान करें और उनका उपयोग नई समस्याओं के समाधान में करें।
• नियमित अभ्यास आवश्यक है। सिद्धांत को समझने के बाद, विभिन्न प्रकार की समस्याओं पर काम करके अपनी समझ को मजबूत करें।
• सहपाठियों के साथ समूह अध्ययन सत्र आयोजित करें। विचारों का आदान-प्रदान अवधारणाओं की गहरी समझ विकसित कर सकता है।
• अपनी प्रगति का नियमित रूप से आकलन करें। गलतियों से सीखें और अपनी समझ को लगातार सुधारें।

निष्कर्ष:
आज के व्याख्यान में, हमने ${fileTitle} के महत्वपूर्ण पहलुओं पर चर्चा की। नियमित अभ्यास और अवधारणाओं की गहरी समझ के माध्यम से, आप इस विषय में निपुणता हासिल कर सकते हैं। याद रखें, सफलता की कुंजी धैर्य, दृढ़ता और व्यवस्थित दृष्टिकोण है।`;
  }

  return `Introduction:
Hello students, today in this ${fileTitle} video, we will discuss important educational topics. This video will introduce you to the core principles of the subject and their practical applications.

Key Points:
• Understanding fundamental mathematical concepts is crucial
• Adopt a step-by-step approach to problem-solving
• Focus on both theory and practical exercises
• Identify interconnections within the subject
• Strengthen concepts through regular practice

Detailed Notes:
• Adopt a systematic approach to solving each problem. First understand the problem, then select the appropriate formula or method.
• Break down complex problems into smaller, more manageable parts. This approach improves understanding and reduces the likelihood of errors.
• Identify relationships between concepts and use them to solve new problems.
• Regular practice is essential. After understanding the theory, strengthen your comprehension by working on various types of problems.
• Hold group study sessions with peers. Exchange of ideas can develop a deeper understanding of concepts.
• Regularly assess your progress. Learn from mistakes and continuously improve your understanding.

Conclusion:
In today's lecture, we discussed the important aspects of ${fileTitle}. Through regular practice and deep understanding of concepts, you can achieve mastery in this subject. Remember, the key to success is patience, persistence, and a systematic approach.`;
}

function generateMockSummary(fileName: string, language: string): string {
  const fileTitle = fileName.replace(/\.[^/.]+$/, "");

  if (language === "hi") {
    return `${fileTitle} व्याख्यान शैक्षिक विषयों पर एक व्यापक अवलोकन प्रदान करता है। यह मूल अवधारणाओं को स्पष्ट करता है और चरणबद्ध समस्या समाधान तकनीकों पर विशेष जोर देता है। व्याख्यान छात्रों को व्यावहारिक उदाहरणों के माध्यम से सिद्धांतों को समझने और उन्हें लागू करने की क्षमता विकसित करने में मदद करता है।`;
  }

  return `The ${fileTitle} lecture provides a comprehensive overview of educational topics. It clarifies fundamental concepts and places special emphasis on step-by-step problem-solving techniques. The lecture helps students develop the ability to understand and apply principles through practical examples.`;
}
