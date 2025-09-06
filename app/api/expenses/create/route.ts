import { NextRequest, NextResponse } from 'next/server';
import { connectToPostgres } from '../../../../lib/db';
import { v4 as uuidv4 } from 'uuid';
import { cache, invalidateCache } from '../../../../lib/redis';

export async function POST(request: NextRequest) {
  try {
    const { userId, expense } = await request.json();

    console.log('Creating expense with data:', { userId, expense });

    if (!userId || !expense) {
      return NextResponse.json(
        { error: 'userId and expense are required' },
        { status: 400 }
      );
    }

    const db = await connectToPostgres();

    // Generate expense ID
    const expenseId = uuidv4();

    // Get the correct amount (support both totalAmount and amount fields)
    const totalAmount = expense.totalAmount || expense.amount || 0;
    console.log('Total amount to save:', totalAmount);

    // Insert the main expense record
    await db.query(
      `INSERT INTO expenses (id, user_id, category, subcategory, amount, description, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW())`,
      [
        expenseId,
        userId,
        expense.category || 'Miscellaneous',
        expense.subcategory || null,
        totalAmount,
        expense.description || ''
      ]
    );

    // Calculate and insert splits
    const splits = [];
    
    // Use Gemini's pre-calculated splits if available
    if (expense.splits && expense.splits.length > 0) {
      console.log('Using Gemini-calculated splits:', expense.splits);
      
      for (const split of expense.splits) {
        await db.query(
          `INSERT INTO expense_splits (expense_id, user_id, amount, created_at)
           VALUES ($1, $2, $3, NOW())`,
          [expenseId, split.userId, split.amount]
        );

        splits.push({
          userId: split.userId,
          userName: split.userName,
          amount: split.amount,
          percentage: split.percentage
        });

        // Create notification for each friend involved (except the creator)
        if (split.userId !== userId) {
          await db.query(
            `INSERT INTO notifications (id, user_id, type, data, created_at, is_read)
             VALUES (gen_random_uuid(), $1, 'expense_split', $2, NOW(), false)`,
            [
              split.userId,
              JSON.stringify({
                expenseId: expenseId,
                amount: split.amount,
                description: expense.description,
                createdBy: userId,
                message: `You owe $${split.amount.toFixed(2)} for "${expense.description}"`
              })
            ]
          );
        }
      }
    } else {
      // Fallback to equal split if no pre-calculated splits
      console.log('Falling back to equal split calculation');
      const participants = expense.allParticipants || [];
      const equalShare = totalAmount / participants.length;

      for (const participant of participants) {
        const splitAmount = Math.round(equalShare * 100) / 100;
        
        await db.query(
          `INSERT INTO expense_splits (expense_id, user_id, amount, created_at)
           VALUES ($1, $2, $3, NOW())`,
          [expenseId, participant.id, splitAmount]
        );

        // Create notification for each participant (except the creator)
        if (participant.id !== userId) {
          await db.query(
            `INSERT INTO notifications (id, user_id, type, data, created_at, is_read)
             VALUES (gen_random_uuid(), $1, 'expense_split', $2, NOW(), false)`,
            [
              participant.id,
              JSON.stringify({
                expenseId,
                amount: splitAmount,
                paidBy: expense.paidBy || userId,
                description: expense.description || 'Expense',
                message: `You owe $${splitAmount.toFixed(2)} for "${expense.description || 'Expense'}"`
              })
            ]
          );
        }

        splits.push({
          userId: participant.id,
          userName: participant.name,
          amount: splitAmount,
          percentage: Math.round((splitAmount / totalAmount) * 100 * 100) / 100
        });
      }
    }

    // Update user balances (optional - depends on your business logic)
    // For now, we'll just return the split information

    // Invalidate relevant caches
    await invalidateCache.expenses(userId);
    await invalidateCache.balances(userId);
    await invalidateCache.dashboard(userId);
    
    // Invalidate cache for all participants
    const allParticipants = expense.splits || expense.allParticipants || [];
    for (const participant of allParticipants) {
      const participantId = participant.userId || participant.id;
      if (participantId && participantId !== userId) {
        await invalidateCache.expenses(participantId);
        await invalidateCache.balances(participantId);
        await invalidateCache.notifications(participantId);
        await invalidateCache.dashboard(participantId);
      }
    }

    return NextResponse.json({
      success: true,
      expenseId,
      splits,
      message: 'Expense created successfully'
    });

  } catch (error) {
    console.error('Error creating expense:', error);
    return NextResponse.json(
      { error: 'Failed to create expense' },
      { status: 500 }
    );
  }
}
