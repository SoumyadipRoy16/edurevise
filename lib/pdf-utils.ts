// Using dynamic import to avoid webpack issues
export async function extractTextFromPDF(buffer: Buffer) {
  try {
    // Dynamic import of pdf-parse-fork
    const pdfParse = (await import('pdf-parse-fork')).default;
    
    const data = await pdfParse(buffer);
    
    return {
      text: data.text,
      numPages: data.numpages,
      info: data.info || {},
    };
  } catch (error) {
    console.error('PDF parsing error:', error);
    throw new Error('Failed to parse PDF');
  }
}

export function chunkText(text: string, chunkSize: number = 1000) {
  const chunks = [];
  const words = text.split(' ');
  
  for (let i = 0; i < words.length; i += chunkSize) {
    chunks.push(words.slice(i, i + chunkSize).join(' '));
  }
  
  return chunks;
}

export function estimatePageFromPosition(text: string, searchText: string, totalPages: number) {
  const position = text.indexOf(searchText);
  if (position === -1) return 1;
  
  const textLength = text.length;
  const estimatedPage = Math.ceil((position / textLength) * totalPages);
  
  return Math.max(1, Math.min(estimatedPage, totalPages));
}