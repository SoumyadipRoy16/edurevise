<p align="center">
  <img src="https://github.com/user-attachments/assets/accffc0a-394f-4f54-a526-d6e3e45ee2d6" height="160" alt="EduRevise AI Logo" />
</p>

<h2 align="center"><b>⚡ EduRevise AI – Your Smart Revision Buddy 🚀</b></h2>
<p align="center">An AI-powered assistant that transforms static PDFs into an interactive learning journey.<br/>
Generate quizzes, chat with an AI tutor, track progress, and get video recommendations — all in one place.</p>

---

<p align="center">
  <!-- Frontend -->
  <img src="https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="TailwindCSS" />
  <img src="https://img.shields.io/badge/shadcn%2Fui-0F172A?style=for-the-badge" alt="shadcn/ui" />
</p>

<p align="center">
  <!-- Backend & DB -->
  <img src="https://img.shields.io/badge/Next.js%20API%20Routes-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Next.js API Routes" />
  <img src="https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB" />
  <img src="https://img.shields.io/badge/Local_File_System-6B7280?style=for-the-badge" alt="Local File Storage" />
</p>

<p align="center">
  <!-- AI/ML -->
  <img src="https://img.shields.io/badge/Google%20Gemini-4285F4?style=for-the-badge&logo=google&logoColor=white" alt="Google Gemini" />
</p>

---

## ✨ Features

| Feature Area | Key Capabilities |
| :--- | :--- |
| **📚 Source Management** | Upload your own PDFs or use seeded NCERT textbooks (Class XI Physics) with a simple selector. |
| **🔍 Integrated PDF Viewer** | View your documents side-by-side with chat and quiz interfaces in a split-screen layout. |
| **🧠 AI Quiz Engine** | Generate Multiple Choice (MCQs), Short Answer (SAQs), and Long Answer Questions (LAQs) from your PDFs. Get automatic scoring and detailed explanations. |
| **💬 AI Teaching Companion** | ChatGPT-inspired interface to ask questions about your materials, with conversation history in a left drawer. |
| **📈 Progress Tracking** | Personal dashboard that visualizes your learning journey, tracks quiz performance, and identifies strengths and weaknesses. |
| **🎥 Video Recommendations** | Get relevant educational YouTube video suggestions based on the content of your selected PDF. |

## 🛠️ Tech Stack

- **Frontend:** Next.js, TypeScript, Tailwind CSS
- **Backend:** Next.js API Routes
- **AI/ML:** Google Gemini LLM
- **Database:** MongoDB
- **File Storage:** Local file system (for uploaded PDFs)
- **UI Components:** shadcn/ui

## 📦 Installation & Setup

Follow these steps to get EduRevise AI running on your local machine.

### Prerequisites

- **Node.js** (Version 18 or higher)
- **MongoDB** database (Local instance or cloud-based like MongoDB Atlas)
- **Google AI Studio API Key** (For Gemini LLM integration)

### 1. Clone the Repository

```bash
git clone https://github.com/SoumyadipRoy16/edurevise.git
cd edurevise
```

### 2. Install Dependencies

```bash
npm install --legacy-peer-deps
# or
yarn install --legacy-peer-deps
# or
pnpm install --legacy-peer-deps
```

### 3. Environment Configuration
Create a .env file in the project root and configure the following variables:

```env
# MongoDB Connection String
MONGODB_URI="your_mongodb_connection_string_here"

# Google Gemini API Key
GOOGLE_AI_API_KEY="your_google_gemini_api_key_here"

# Optional: YouTube Data API v3 Key (for video recommendations)
YOUTUBE_API_KEY="your_youtube_api_key_here"
```

### 4. Database Setup
The application will automatically create the necessary collections in MongoDB upon first run. Ensure your MONGODB_URI is correctly set to point to your database.

### 5. Run the Development Server
```bash
npm run dev
# or
yarn dev
# or
pnpm dev
```
Open http://localhost:3000 in your browser to use the application.

## 🎯 How to Use
Upload or Select a PDF: Start by uploading your own coursebook or selecting from the pre-seeded NCERT Physics PDFs.

Generate Quizzes: Navigate to the Quiz section, select your desired PDF, and let the AI generate a set of practice questions.

Chat with the AI: Use the Chat interface to ask specific questions about the textbook content. The AI will provide answers based on the uploaded material.

Track Your Progress: Visit your personal Dashboard to see insights from your quiz attempts and chat history.

---

## 🔧 How It Was Built
EduRevise AI is a full-stack application built with a modern, reactive architecture. The frontend uses Next.js and Tailwind CSS for a responsive user interface. The backend is implemented as Next.js API Routes, handling file uploads, AI interactions, and database operations.

AI Integration: The core functionality is powered by the Google Gemini LLM, which is used for quiz generation, answer evaluation, and powering the chat interface via Retrieval-Augmented Generation (RAG).

File Processing: Uploaded PDFs are processed and parsed to extract textual content, which is then used for RAG and quiz generation.

Real-time Interactivity: The app provides a seamless, real-time experience for quiz taking and chatting, with immediate feedback and scoring.

## 🚀 What's Done & What's Next
### ✅ Fully Implemented (Must-Have Features)
PDF Upload & Source Selection

Integrated PDF Viewer

AI-Powered Quiz Generation (MCQs, SAQs, LAQs) with Scoring & Explanations

Progress Tracking Dashboard

Chat UI with Conversation History

### ✅ Fully Implemented (Nice-to-Have Features)
RAG-powered Chat with Source Citations (Page Numbers & Snippets)

YouTube Video Recommender

### 🔮 Potential Future Enhancements
- Social features and peer learning groups

- Support for more file formats (e.g., DOCX, EPUB)

- Spaced repetition system for quiz review

- Voice interaction with the AI assistant

- Mobile app version

## 🤖 LLM Usage in This Project

Large Language Models were aggressively used to accelerate development, as per the assignment's spirit. The Google Gemini API powers the following core features:

| Feature | LLM Application |
| :--- | :--- |
| **Quiz Generation** | Generating contextually relevant MCQs, SAQs, and LAQs from the provided PDF text. |
| **Answer Explanation** | Creating detailed, student-friendly explanations for quiz answers to enhance understanding. |
| **Chat Interface (RAG)** | Acting as a virtual teacher, answering student questions based on the coursebook content and citing specific page numbers and snippets. |
| **Content Summarization** | (Potential use) Condensing lengthy textbook sections for quicker revision. |

## 📸 Screenshots & Demos

### Main Dashboard
![Main Dashboard](/public/screenshots/main-dashboard.png)
A view of the main application dashboard showing the PDF selector and recent activity.

### Quiz Interface  
![Quiz Interface](/public/screenshots/quiz-interface.png)
The quiz generation and taking interface, showing a generated MCQ and the explanation panel.

### Chat with Citations
![Chat Interface](/public/screenshots/chat-with-citations.png)
The chat UI in action, demonstrating a RAG response that cites a specific page number and text snippet from the PDF.

### Progress Dashboard
![Progress Dashboard](/public/screenshots/progress-dashboard.png)
The progress tracking dashboard, visualizing user strengths and weaknesses.

> **Tip:** You can use tools like Awesome Screenshot to capture and annotate your screenshots clearly.

## 👨‍💻 Developer

**Soumyadip Roy** - [GitHub Profile](https://github.com/SoumyadipRoy16)

---

> **Note:** This project was developed as an assignment to demonstrate the rapid creation of a functional web application using modern technologies and aggressive LLM integration.
