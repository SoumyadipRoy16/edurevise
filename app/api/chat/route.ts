import { NextRequest, NextResponse } from 'next/server';
import { getCollections } from '@/lib/mongodb';
import { generateChatResponse, recommendYouTubeTopics } from '@/lib/gemini';
import { ObjectId } from 'mongodb';

export async function POST(request: NextRequest) {
  try {
    // Parse JSON body
    const body = await request.json();
    const { message, pdfId, chatId, hasAttachment, fileName } = body;

    if (!message || !pdfId) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const { pdfs, chatHistory } = await getCollections();

    // Get PDF context
    const pdf = await pdfs.findOne({ _id: new ObjectId(pdfId) });
    if (!pdf) {
      return NextResponse.json({ error: 'PDF not found' }, { status: 404 });
    }

    // Get chat history if chatId provided
    let history: any[] = [];
    let currentChatId = chatId;

    if (chatId) {
      const chat = await chatHistory.findOne({ _id: new ObjectId(chatId) });
      if (chat) {
        history = chat.messages || [];
      }
    }

    // Handle PDF attachment case
    if (hasAttachment && fileName) {
      // Save user message with attachment
      const newMessage = {
        role: 'user',
        content: `📎 Attached: ${fileName}`,
        fileName: fileName,
        timestamp: new Date(),
      };

      // Generate video recommendations
      const topics = await recommendYouTubeTopics(pdf.text);
      const videoCount = topics?.length || 0;

      // Create assistant response about video generation
      const assistantMessage = {
        role: 'assistant',
        content: `I've analyzed the PDF and generated ${videoCount} video recommendations based on the key topics. You can see them in the "Recommended Videos" panel on the right. Feel free to ask me any questions about the content!`,
        timestamp: new Date(),
      };

      if (!currentChatId) {
        // Create new chat
        const result = await chatHistory.insertOne({
          pdfId: new ObjectId(pdfId),
          messages: [newMessage, assistantMessage],
          createdAt: new Date(),
          updatedAt: new Date(),
        });
        currentChatId = result.insertedId.toString();
      } else {
        // Update existing chat
        await chatHistory.updateOne(
          { _id: new ObjectId(currentChatId) },
          {
            $push: { messages: { $each: [newMessage, assistantMessage] } } as any,
            $set: { updatedAt: new Date() },
          }
        );
      }

      return NextResponse.json({
        success: true,
        response: assistantMessage.content,
        chatId: currentChatId,
        videoCount,
      });
    }

    // Regular chat message handling
    // Generate response using Gemini with RAG
    const context = pdf.text.slice(0, 5000); // Use first 5000 chars for context
    const response = await generateChatResponse(message, context, history);

    // Save to chat history
    const newMessage = {
      role: 'user',
      content: message,
      timestamp: new Date(),
    };
    const assistantMessage = {
      role: 'assistant',
      content: response,
      timestamp: new Date(),
    };

    if (!currentChatId) {
      // Create new chat
      const result = await chatHistory.insertOne({
        pdfId: new ObjectId(pdfId),
        messages: [newMessage, assistantMessage],
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      currentChatId = result.insertedId.toString();
    } else {
      // Update existing chat
      await chatHistory.updateOne(
        { _id: new ObjectId(currentChatId) },
        {
          $push: { messages: { $each: [newMessage, assistantMessage] } } as any,
          $set: { updatedAt: new Date() },
        }
      );
    }

    return NextResponse.json({
      success: true,
      response,
      chatId: currentChatId,
    });
  } catch (error: any) {
    console.error('Chat error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const chatId = searchParams.get('chatId');
    const pdfId = searchParams.get('pdfId');

    const { chatHistory } = await getCollections();

    if (chatId) {
      // Get specific chat and transform messages
      const chat = await chatHistory.findOne({ _id: new ObjectId(chatId) });
      if (chat && chat.messages) {
        // Transform messages to include id and createdAt
        const transformedMessages = chat.messages.map((msg: any, index: number) => ({
          id: `${chatId}-${index}`,
          role: msg.role,
          content: msg.content,
          fileName: msg.fileName,
          createdAt: msg.timestamp?.toISOString() || new Date().toISOString(),
        }));
        return NextResponse.json(transformedMessages);
      }
      return NextResponse.json([]);
    }

    if (pdfId) {
      // Handle "all" case and validate ObjectId
      if (pdfId === "all") {
        // Get all chats without filtering by pdfId
        const chats = await chatHistory
          .find({})
          .sort({ updatedAt: -1 })
          .toArray();
        
        // Transform chats to include required fields
        const transformedChats = chats.map((chat: any) => ({
          id: chat._id.toString(),
          title: chat.title || chat.messages?.[0]?.content?.slice(0, 50) || 'Untitled Chat', // Use stored title first
          firstMessagePreview: chat.messages?.[0]?.content?.slice(0, 100),
          createdAt: chat.createdAt?.toISOString() || new Date().toISOString(),
        }));
        
        return NextResponse.json({ chats: transformedChats });
      } else {
        // Validate if it's a proper ObjectId
        if (!ObjectId.isValid(pdfId)) {
          return NextResponse.json({ error: 'Invalid PDF ID' }, { status: 400 });
        }
        
        // Get all chats for a specific PDF
        const chats = await chatHistory
          .find({ pdfId: new ObjectId(pdfId) })
          .sort({ updatedAt: -1 })
          .toArray();
        
        // Transform chats to include required fields
        const transformedChats = chats.map((chat: any) => ({
          id: chat._id.toString(),
          title: chat.title || chat.messages?.[0]?.content?.slice(0, 50) || 'Untitled Chat', // Use stored title first
          firstMessagePreview: chat.messages?.[0]?.content?.slice(0, 100),
          createdAt: chat.createdAt?.toISOString() || new Date().toISOString(),
        }));
        
        return NextResponse.json({ chats: transformedChats });
      }
    }

    // Get all chats as fallback
    const allChats = await chatHistory
      .find({})
      .sort({ updatedAt: -1 })
      .limit(50)
      .toArray();
    
    const transformedChats = allChats.map((chat: any) => ({
      id: chat._id.toString(),
      title: chat.title || chat.messages?.[0]?.content?.slice(0, 50) || 'Untitled Chat', // Use stored title first
      firstMessagePreview: chat.messages?.[0]?.content?.slice(0, 100),
      createdAt: chat.createdAt?.toISOString() || new Date().toISOString(),
    }));
    
    return NextResponse.json({ chats: transformedChats });
  } catch (error: any) {
    console.error('Chat fetch error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { chatId, title } = await request.json();
    
    if (!chatId || !title) {
      return NextResponse.json(
        { error: 'Missing chatId or title' },
        { status: 400 }
      );
    }

    const { chatHistory } = await getCollections();
    
    await chatHistory.updateOne(
      { _id: new ObjectId(chatId) },
      { 
        $set: { 
          title, 
          updatedAt: new Date() 
        } 
      }
    );

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Chat update error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const chatId = searchParams.get('chatId');

    if (!chatId) {
      return NextResponse.json(
        { error: 'Missing chatId' },
        { status: 400 }
      );
    }

    const { chatHistory } = await getCollections();
    
    await chatHistory.deleteOne({ _id: new ObjectId(chatId) });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Chat delete error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}