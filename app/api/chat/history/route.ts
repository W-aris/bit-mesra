import { NextRequest, NextResponse } from 'next/server';
import { cache } from '@/lib/redis';

// POST: Save chat history for a user
export async function POST(req: NextRequest) {
  try {
    const { userId, history } = await req.json();
    if (!userId || !Array.isArray(history)) {
      return NextResponse.json({ error: 'Missing userId or history' }, { status: 400 });
    }
    await cache.set(`chat_history:${userId}`, history, 60 * 60 * 24 * 7); // 7 days expiry
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to save chat history' }, { status: 500 });
  }
}

// GET: Retrieve chat history for a user
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');
    if (!userId) {
      return NextResponse.json({ error: 'Missing userId' }, { status: 400 });
    }
    const history = await cache.get(`chat_history:${userId}`);
    console.log(history);
    
    return NextResponse.json({ history: history || [] });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to load chat history' }, { status: 500 });
  }
}
