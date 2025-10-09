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
  let prompt = '';
  
  if (questionType === 'mcq') {
    prompt = `You are an expert educator. Generate ${count} multiple choice questions from the following textbook content.

CRITICAL: Return ONLY valid JSON with NO additional text, markdown, or formatting.

JSON Format (copy exactly):
{
  "questions": [
    {
      "type": "mcq",
      "question": "What is the primary function of mitochondria?",
      "options": ["A) Photosynthesis", "B) Energy production", "C) Protein synthesis", "D) Cell division"],
      "correctAnswer": "B",
      "explanation": "Mitochondria are known as the powerhouse of the cell because they produce ATP through cellular respiration.",
      "pageNumber": 1
    }
  ]
}

Rules:
- Generate exactly ${count} questions
- Each question must have 4 options (A, B, C, D)
- correctAnswer must be a single letter: "A", "B", "C", or "D"
- Make questions challenging but fair
- Test understanding, not just memorization
- Include clear explanations

Textbook Content:
${pdfText.slice(0, 5000)}

Return ONLY the JSON object:`;

  } else if (questionType === 'saq') {
    prompt = `You are an expert educator. Generate ${count} short answer questions from the following textbook content.

CRITICAL: Return ONLY valid JSON with NO additional text, markdown, or formatting.

JSON Format (copy exactly):
{
  "questions": [
    {
      "type": "saq",
      "question": "Explain the process of photosynthesis in 2-3 sentences.",
      "correctAnswer": "Photosynthesis is the process by which plants convert light energy into chemical energy. Chlorophyll in chloroplasts absorbs sunlight, which splits water molecules and combines carbon dioxide to produce glucose and oxygen. This process occurs in two stages: light-dependent reactions and the Calvin cycle.",
      "explanation": "A good answer should mention: light energy conversion, role of chlorophyll, inputs (water, CO2, light), and outputs (glucose, oxygen).",
      "pageNumber": 1
    }
  ]
}

Rules:
- Generate exactly ${count} questions
- Expected answers should be 2-3 sentences
- Questions should test conceptual understanding
- Provide clear grading criteria in explanation

Textbook Content:
${pdfText.slice(0, 5000)}

Return ONLY the JSON object:`;

  } else { // laq
    prompt = `You are an expert educator. Generate ${count} long answer questions from the following textbook content.

CRITICAL: Return ONLY valid JSON with NO additional text, markdown, or formatting.

JSON Format (copy exactly):
{
  "questions": [
    {
      "type": "laq",
      "question": "Discuss the impact of climate change on ocean ecosystems. Include effects on marine biodiversity, food chains, and human communities.",
      "correctAnswer": "Climate change significantly affects ocean ecosystems through multiple mechanisms. Rising temperatures cause coral bleaching and shift species distributions poleward. Ocean acidification from increased CO2 absorption threatens shell-forming organisms like mollusks and corals. Melting ice caps alter salinity and ocean currents, disrupting marine food chains. These changes cascade through ecosystems, affecting fish populations that billions depend on for food. Coastal communities face threats from sea level rise and more intense storms. The loss of marine biodiversity reduces ecosystem resilience and services. Addressing these issues requires global cooperation on emissions reduction and marine conservation.",
      "explanation": "A comprehensive answer should cover: temperature effects, ocean acidification, ecosystem disruption, impacts on biodiversity and food chains, human/economic impacts, and potential solutions. Look for structured arguments with supporting evidence.",
      "pageNumber": 1
    }
  ]
}

Rules:
- Generate exactly ${count} questions
- Expected answers should be 5-7 sentences
- Questions should require analysis and synthesis
- Test deep understanding and critical thinking

Textbook Content:
${pdfText.slice(0, 5000)}

Return ONLY the JSON object:`;
  }

  try {
    const result = await geminiModel.generateContent(prompt);
    const response = result.response.text();
    
    console.log('Raw Gemini response:', response);
    
    // Remove markdown code blocks if present
    let cleanedResponse = response.trim();
    if (cleanedResponse.startsWith('```json')) {
      cleanedResponse = cleanedResponse.replace(/^```json\s*/, '').replace(/\s*```$/, '');
    } else if (cleanedResponse.startsWith('```')) {
      cleanedResponse = cleanedResponse.replace(/^```\s*/, '').replace(/\s*```$/, '');
    }
    
    // Try to extract JSON object
    const jsonMatch = cleanedResponse.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Failed to extract valid JSON from response');
    }
    
    const parsedData = JSON.parse(jsonMatch[0]);
    
    // Validate the structure
    if (!parsedData.questions || !Array.isArray(parsedData.questions)) {
      throw new Error('Invalid response structure: missing questions array');
    }
    
    if (parsedData.questions.length === 0) {
      throw new Error('No questions generated');
    }
    
    console.log(`Successfully generated ${parsedData.questions.length} questions`);
    return parsedData;
    
  } catch (error: any) {
    console.error('Gemini API error:', error);
    throw new Error(`Failed to generate quiz: ${error.message}`);
  }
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