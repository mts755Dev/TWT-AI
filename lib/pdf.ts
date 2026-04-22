"use client";

// pdfjs-dist is loaded dynamically to keep it out of the initial bundle and
// to avoid any SSR execution (it only runs in the browser).
export async function extractPdfText(file: File): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  // Point the worker at the matching CDN build so we don't need to bundle it.
  const version = (pdfjs as unknown as { version: string }).version;
  pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${version}/pdf.worker.min.mjs`;

  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({ data: buffer });
  const doc = await loadingTask.promise;

  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const strings = content.items
      .map((item) => ("str" in item ? (item as { str: string }).str : ""))
      .filter(Boolean);
    pages.push(strings.join(" "));
  }
  return pages.join("\n\n").replace(/\s+\n/g, "\n").trim();
}

export async function extractTextFromFile(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf") || file.type === "application/pdf") {
    return extractPdfText(file);
  }
  if (
    name.endsWith(".txt") ||
    name.endsWith(".md") ||
    file.type.startsWith("text/")
  ) {
    return file.text();
  }
  throw new Error(
    "Unsupported file type. Please upload a .txt, .md, or .pdf file.",
  );
}
