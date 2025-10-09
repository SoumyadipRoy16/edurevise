import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { readFile } from "fs/promises";
import { join } from "path";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    console.log("Fetching PDF with ID:", id);

    // Validate ObjectId
    if (!ObjectId.isValid(id)) {
      console.error("Invalid ObjectId:", id);
      return NextResponse.json(
        { error: "Invalid PDF ID" },
        { status: 400 }
      );
    }

    const { db } = await connectToDatabase();
    
    // Find the PDF document
    const pdf = await db.collection("pdfs").findOne({ 
      _id: new ObjectId(id) 
    });

    console.log("PDF found:", !!pdf);
    console.log("PDF filepath:", pdf?.filepath);

    if (!pdf) {
      return NextResponse.json(
        { error: "PDF not found" },
        { status: 404 }
      );
    }

    // Serve PDF from disk
    if (pdf.filepath) {
      const filepath = join(process.cwd(), 'uploads', pdf.filepath);
      try {
        const buffer = await readFile(filepath);
        
        console.log("PDF file loaded successfully, size:", buffer.length);
        
        return new NextResponse(new Blob([new Uint8Array(buffer)]), {
          status: 200,
          headers: {
            "Content-Type": "application/pdf",
            "Content-Length": buffer.length.toString(),
            "Content-Disposition": `inline; filename="${pdf.filename}"`,
            "Cache-Control": "public, max-age=31536000, immutable",
          },
        });
      } catch (error) {
        console.error("Error reading PDF file:", error);
        return NextResponse.json(
          { error: "PDF file not found on server" },
          { status: 404 }
        );
      }
    }

    console.error("PDF filepath not found in document");
    return NextResponse.json(
      { error: "PDF not available for download" },
      { status: 404 }
    );

  } catch (error) {
    console.error("Error fetching PDF:", error);
    return NextResponse.json(
      { error: "Failed to fetch PDF" },
      { status: 500 }
    );
  }
}