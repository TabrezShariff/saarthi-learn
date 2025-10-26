// app/api/generate-pdf/route.ts
import { NextRequest, NextResponse } from "next/server";
import PDFDocument from "pdfkit";
export async function POST(request: NextRequest) {
  try {
    const { transcript, fileName } = await request.json();

    if (!transcript) {
      return NextResponse.json(
        { error: "Transcript is required" },
        { status: 400 }
      );
    }

    // Using PDFKit for server-side PDF generation
    const doc = new PDFDocument({
      margin: 50,
      size: "A4",
    });

    const chunks: Buffer[] = [];

    doc.on("data", (chunk: Buffer) => chunks.push(chunk));

    // Add content
    doc.fontSize(20).text("Saarthi-Notes Transcript", { align: "center" });
    doc.moveDown();

    doc
      .fontSize(12)
      .text(`Generated on: ${new Date().toLocaleDateString()}`, {
        align: "right",
      });
    doc.moveDown(2);

    doc.fontSize(14).text(transcript, {
      align: "justify",
      lineGap: 5,
    });

    doc.end();

    return new Promise<NextResponse>((resolve) => {
      doc.on("end", () => {
        const pdfBuffer = Buffer.concat(chunks);

        resolve(
          new NextResponse(pdfBuffer, {
            headers: {
              "Content-Type": "application/pdf",
              "Content-Disposition": `attachment; filename="${
                fileName || "transcript"
              }.pdf"`,
            },
          })
        );
      });
    });
  } catch (error) {
    console.error("PDF generation error:", error);
    return NextResponse.json(
      { error: "Failed to generate PDF" },
      { status: 500 }
    );
  }
}
