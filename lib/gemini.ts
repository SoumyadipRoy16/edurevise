import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export const geminiModel = genAI.getGenerativeModel({ 
  model: 'gemini-2.5-pro'
});

export async function generateQuizQuestions(
  pdfText: string, 
  questionType: 'mcq' | 'saq' | 'laq',
  count: number = 5
) {
  const prompt = `You are an expert educator. Generate ${count} ${questionType.toUpperCase()} questions from the following textbook content.

For MCQ: Provide 4 options (A, B, C, D), correct answer, and explanation.
For SAQ: Provide question, expected answer (2-3 sentences), and explanation.
For LAQ: Provide question, detailed answer (5-7 sentences), and explanation.

Return ONLY valid JSON in this exact format:
{
  "questions": [
    {
      "type": "${questionType}",
      "question": "Question text here",
      "options": ["A) option1", "B) option2", "C) option3", "D) option4"], // only for MCQ
      "correctAnswer": "B", // for MCQ, or full answer text for SAQ/LAQ
      "explanation": "Detailed explanation here",
      "pageNumber": 1 // estimate from content
    }
  ]
}

Textbook Content:
${pdfText.slice(0, 4000)}

Generate diverse, challenging questions that test understanding, not just memorization.`;

  const result = await geminiModel.generateContent(prompt);
  const response = result.response.text();
  
  // Clean response to get valid JSON
  const jsonMatch = response.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('Failed to parse quiz questions');
  
  return JSON.parse(jsonMatch[0]);
}

export async function generateChatResponse(
  message: string,
  context: string,
  chatHistory: Array<{ role: string; content: string }>
) {
  const prompt = `You are a helpful virtual teacher assistant. Answer the student's question based on the textbook context provided. Always cite page numbers when referencing information.

Chat History:
${chatHistory.map(m => `${m.role}: ${m.content}`).join('\n')}

Textbook Context:
${context}

Student Question: ${message}

Provide a clear, educational response with citations like "According to page X: '...'". Keep it concise and student-friendly.`;

  const result = await geminiModel.generateContent(prompt);
  return result.response.text();
}

export async function recommendYouTubeTopics(pdfText: string) {
  const prompt = `Analyze this textbook content and extract 5 key topics/concepts that would benefit from video explanations. Return ONLY a JSON array of search queries.

Content:
${pdfText.slice(0, 3000)}

Return format:
["topic 1 explained", "topic 2 tutorial", "topic 3 physics", ...]`;

  const result = await geminiModel.generateContent(prompt);
  const response = result.response.text();
  const jsonMatch = response.match(/\[[\s\S]*\]/);
  if (!jsonMatch) throw new Error('Failed to parse topics');
  
  return JSON.parse(jsonMatch[0]);
}