import { HeroSection } from "@/components/ui/hero-section-dark"

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[radial-gradient(1000px_500px_at_50%_-20%,hsl(var(--primary)/0.06),transparent_60%)]">
      <HeroSection
        title="EduRevise"
        subtitle={{
          regular: "Master any subject with ",
          gradient: "adaptive AI revision.",
        }}
        description="Upload textbooks, generate quizzes with explanations, track your progress, and chat with an AI tutor. Learn faster with focused recommendations and instant insights."
        ctaText="Get Started"
        ctaHref="/login"
        bottomImage={{
          light: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?q=80&w=1600&auto=format&fit=crop",
          dark: "https://images.unsplash.com/photo-1553877522-43269d4ea984?q=80&w=1600&auto=format&fit=crop",
        }}
        gridOptions={{
          angle: 65,
          opacity: 0.35,
          cellSize: 56,
          lightLineColor: "#e5e7eb",
          darkLineColor: "#262626",
        }}
        className="relative"
      />
    </main>
  )
}
