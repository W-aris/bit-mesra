import { NextRequest, NextResponse } from 'next/server';
import { getUserByEmail, getUserByPhone, addFriend } from '../../../../lib/database-functions';

export async function POST(request: NextRequest) {
  try {
    const { userId, email, phone } = await request.json();

    if (!userId || (!email && !phone)) {
      return NextResponse.json({ 
        error: 'User ID and either email or phone are required' 
      }, { status: 400 });
    }

    // First, check if user exists by email
    let existingUser = null;
    if (email) {
      existingUser = await getUserByEmail(email);
    }
    
    // If not found by email, check by phone
    if (!existingUser && phone) {
      existingUser = await getUserByPhone(phone);
    }

    // User must exist in the system to be added as friend
    if (!existingUser) {
      return NextResponse.json({ 
        error: 'User not found. They need to sign up first before you can add them as a friend.' 
      }, { status: 404 });
    }

    // Check if trying to add themselves
    if (existingUser.id === userId) {
      return NextResponse.json({ 
        error: 'You cannot add yourself as a friend.' 
      }, { status: 400 });
    }

    // Add friend relationship (bidirectional)
    await addFriend(userId, existingUser.id);
    await addFriend(existingUser.id, userId);
    
    // Remove password from response for security
    const { password, ...friendData } = existingUser;
    
    return NextResponse.json({ 
      success: true, 
      message: 'Friend added successfully',
      friend: friendData 
    });

  } catch (error) {
    console.error('Error adding friend:', error);
    return NextResponse.json({ 
      error: 'Failed to add friend. They might already be in your friends list.' 
    }, { status: 500 });
  }
}
