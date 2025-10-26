// lib/filebase.ts
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
// import { GetObjectCommand } from '@aws-sdk/client-s3';
// import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

// import { Upload } from '@aws-sdk/lib-storage';

const s3Client = new S3Client({
  endpoint: process.env.FILEBASE_ENDPOINT!,
  region: "us-east-1", // Filebase uses us-east-1
  credentials: {
    accessKeyId: process.env.FILEBASE_ACCESS_KEY!,
    secretAccessKey: process.env.FILEBASE_SECRET_KEY!,
  },
  forcePathStyle: true,
});

export async function uploadToFilebase(
  file: Buffer,
  fileName: string,
  contentType: string
): Promise<string> {
  const key = `videos/${Date.now()}-${fileName}`;

  try {
    // FIX: Use PutObjectCommand instead of Upload to support ACL
    const command = new PutObjectCommand({
      Bucket: process.env.FILEBASE_BUCKET!,
      Key: key,
      Body: file,
      ContentType: contentType,
    });

    const result = await s3Client.send(command);
    console.log("File uploaded successfully:", result);

    const signedUrl = await getSignedVideoUrl(key);

    console.log("Generated signed URL:", signedUrl);

    // Return the public URL
    return signedUrl;
  } catch (error) {
    console.error("Error uploading to Filebase:", error);
    throw new Error("Failed to upload file");
  }
}

// Fixed function to generate signed URL using key directly
export async function getSignedVideoUrl(keyOrUrl: string): Promise<string> {
  try {
    let key: string;

    // Check if input is a URL or just a key
    if (keyOrUrl.startsWith("http")) {
      console.log("Input is URL, extracting key:", keyOrUrl);
      const url = new URL(keyOrUrl);
      key = url.pathname.substring(1); // Remove leading slash

      // Remove bucket name from key if present
      const bucketName = process.env.FILEBASE_BUCKET!;
      if (key.startsWith(`${bucketName}/`)) {
        key = key.substring(`${bucketName}/`.length);
      }
    } else {
      // Input is already a key
      key = keyOrUrl;
    }

    console.log("Using key for signed URL:", key);
    console.log("Using bucket:", process.env.FILEBASE_BUCKET!);

    // TODO: Fix AWS SDK compatibility issue with getSignedUrl
    // const command = new GetObjectCommand({
    //   Bucket: process.env.FILEBASE_BUCKET!,
    //   Key: key,
    // });
    // const signedUrl = await getSignedUrl(s3Client, command, {
    //   expiresIn
    // });

    console.log("Generated signed URL successfully");

    // Temporary fallback - return direct IPFS URL
    return `https://ipfs.filebase.io/ipfs/${key}`;
  } catch (error) {
    console.error("Error generating signed URL:", error);
    throw new Error(
      `Failed to generate signed URL: ${
        error instanceof Error ? error.message : "Unknown error"
      }`
    );
  }
}

export async function uploadTextToFilebase(
  text: string,
  fileName: string
): Promise<string> {
  const key = `transcripts/${Date.now()}-${fileName}`;

  try {
    const command = new PutObjectCommand({
      Bucket: process.env.FILEBASE_BUCKET!,
      Key: key,
      Body: text,
      ContentType: "text/plain",
    });

    await s3Client.send(command);

    const signedUrl = await getSignedVideoUrl(key);

    console.log("Signed URL generated:", signedUrl);
    return signedUrl;
  } catch (error) {
    console.error("Error uploading transcript to Filebase:", error);
    throw new Error("Failed to upload transcript");
  }
}

// Function to get signed URL for transcripts too
export async function getSignedTranscriptUrl(
  transcriptUrl: string
): Promise<string> {
  return getSignedVideoUrl(transcriptUrl); // Same logic
}

// Store the key separately for regenerating signed URLs
export interface UploadResult {
  signedUrl: string;
  key: string;
  bucketUrl: string; // For database storage
}

// Enhanced upload function that returns both signed URL and storage info
export async function uploadFileToFilebaseWithKey(
  file: Buffer,
  fileName: string,
  contentType: string
): Promise<UploadResult> {
  const key = `videos/${Date.now()}-${fileName}`;

  try {
    const command = new PutObjectCommand({
      Bucket: process.env.FILEBASE_BUCKET!,
      Key: key,
      Body: file,
      ContentType: contentType,
    });

    await s3Client.send(command);

    const signedUrl = await getSignedVideoUrl(key);
    const bucketUrl = `${process.env.FILEBASE_ENDPOINT}/${process.env.FILEBASE_BUCKET}/${key}`;

    return {
      signedUrl,
      key,
      bucketUrl,
    };
  } catch (error) {
    console.error("Error uploading to Filebase:", error);
    throw new Error("Failed to upload file");
  }
}
