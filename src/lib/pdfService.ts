// lib/pdfService.ts
import jsPDF from 'jspdf';
// import * as PDFDocument from 'pdfkit';

export function generatePDF(transcript: string, fileName: string): Blob {
  const doc = new jsPDF();
  try{
    // Set font for better text rendering
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(12);
    
    // Add title
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('Saarthi-Notes Transcript', 20, 20);
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 20, 30);
    doc.text(`File: ${fileName}`, 20, 37);
    
    // Add content with proper page handling
    doc.setFontSize(12);
    const pageHeight = doc.internal.pageSize.height;
    const margin = 20;
    const lineHeight = 7;
    let yPosition = 50;
    const splitText = doc.splitTextToSize(transcript, 170);
    
    for (let i = 0; i < splitText.length; i++) {
      if (yPosition > pageHeight - margin) {
        doc.addPage();
        yPosition = margin;
      }
      doc.text(splitText[i], margin, yPosition);
      yPosition += lineHeight;
    }
    
    return doc.output('blob');
  } catch (error) {
    console.error('PDF generation error:', error);
    throw new Error('Failed to generate PDF');
  }
  
}


// app/api/generate-pdf/route.ts
export async function generatePDFFromAPI(transcript: string): Promise<Buffer> {
  try {
    // Use dynamic import instead of require
    const PDFDocument = (await import('pdfkit')).default;
    const doc = new PDFDocument();
    
    const chunks: Buffer[] = [];
    
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    
    return new Promise((resolve, reject) => {
      doc.on('end', () => {
        resolve(Buffer.concat(chunks));
      });
      
      doc.on('error', reject);
      
      // Add content
      doc.fontSize(16).text('Saarthi-Notes Transcript', 50, 50);
      doc.fontSize(10).text(`Generated on: ${new Date().toLocaleDateString()}`, 50, 70);
      doc.fontSize(12).text(transcript, 50, 90);
      
      doc.end();
    });
  } catch (error) {
    console.error('Server PDF generation error:', error);
    throw new Error('Failed to generate PDF on server');
  }
}

// Helper: Download PDF function
export function downloadPDF(transcript: string, fileName: string): void {
  try {
    const pdfBlob = generatePDF(transcript, fileName);
    const url = URL.createObjectURL(pdfBlob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `${fileName}-transcript.pdf`;
    link.style.display = 'none';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // Clean up
    setTimeout(() => URL.revokeObjectURL(url), 100);
  } catch (error) {
    console.error('PDF download error:', error);
    throw error;
  }
}