import { PDFParse } from "pdf-parse";

// The text of a PDF file, its lines in reading order. A test checks a
// document by what it says, not by its bytes: a document carries the
// moment it was made, so no two downloads are the same file.
export async function pdfText(file: Buffer): Promise<string> {
  const parser = new PDFParse({ data: file });
  try {
    const { text } = await parser.getText();
    return text;
  } finally {
    await parser.destroy();
  }
}
