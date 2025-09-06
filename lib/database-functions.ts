import { connectToPostgres, User, Friend, Group, Expense, ExpenseSplit, Receipt, Notification } from './db';
import { v4 as uuidv4 } from 'uuid';

// =============== USER & FRIENDS MANAGEMENT =================

// Add a new user
export async function addUser(user: User) {
  const db = await connectToPostgres();
  const query = `INSERT INTO users (id, name, email, phone, password, balance) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`;
  const values = [user.id, user.name, user.email, user.phone || null, user.password || null, user.balance || 0];
  const result = await db.query(query, values);
  return result.rows[0];
}

// Fetch user details
export async function getUser(userId: string) {
  const db = await connectToPostgres();
  const result = await db.query(`SELECT * FROM users WHERE id = $1`, [userId]);
  return result.rows[0] || null;
}

// Add a friend
export async function addFriend(userId: string, friendId: string) {
  const db = await connectToPostgres();
  const query = `INSERT INTO friends (user_id, friend_id) VALUES ($1, $2) RETURNING *`;
  const result = await db.query(query, [userId, friendId]);
  return result.rows[0];
}

// Delete a friend
export async function deleteFriend(userId: string, friendId: string) {
  const db = await connectToPostgres();
  const query = `DELETE FROM friends WHERE user_id = $1 AND friend_id = $2 RETURNING *`;
  const result = await db.query(query, [userId, friendId]);
  return result.rows[0];
}

// Check if friendship already exists
export async function checkFriendshipExists(userId: string, friendId: string) {
  const db = await connectToPostgres();
  const query = `SELECT 1 FROM friends WHERE user_id = $1 AND friend_id = $2 LIMIT 1`;
  const result = await db.query(query, [userId, friendId]);
  return result.rows.length > 0;
}

// List all friends for a user
export async function listFriends(userId: string) {
  const db = await connectToPostgres();
  const result = await db.query(
    `SELECT f.friend_id, u.name, u.email, u.phone 
     FROM friends f 
     JOIN users u ON f.friend_id = u.id 
     WHERE f.user_id = $1`,
    [userId]
  );
  return result.rows;
}

// Search friends by prefix
export async function searchFriends(userId: string, prefix: string) {
  const db = await connectToPostgres();
  const result = await db.query(
    `SELECT u.id, u.name, u.email, u.phone 
     FROM friends f 
     JOIN users u ON f.friend_id = u.id 
     WHERE f.user_id = $1 AND (u.name ILIKE $2 OR u.phone ILIKE $2)`,
    [userId, `${prefix}%`]
  );
  return result.rows;
}

// =============== GROUP MANAGEMENT =================

export async function createGroup(group: Group) {
  const db = await connectToPostgres();
  const query = `INSERT INTO groups (id, name, created_by) VALUES ($1, $2, $3) RETURNING *`;
  const result = await db.query(query, [group.id, group.name, group.createdBy]);
  return result.rows[0];
}

export async function getGroup(groupId: string) {
  const db = await connectToPostgres();
  const result = await db.query(`SELECT * FROM groups WHERE id = $1`, [groupId]);
  return result.rows[0];
}

export async function listGroups(userId: string) {
  const db = await connectToPostgres();
  const result = await db.query(
    `SELECT g.* FROM groups g 
     JOIN group_members gm ON gm.group_id = g.id 
     WHERE gm.user_id = $1`,
    [userId]
  );
  return result.rows;
}

export async function updateGroupMembers(groupId: string, members: string[]) {
  const db = await connectToPostgres();
  await db.query(`DELETE FROM group_members WHERE group_id = $1`, [groupId]);
  const insertPromises = members.map((m) =>
    db.query(`INSERT INTO group_members (group_id, user_id) VALUES ($1, $2)`, [
      groupId,
      m,
    ])
  );
  await Promise.all(insertPromises);
  return { groupId, members };
}

// =============== EXPENSE MANAGEMENT =================

export async function addExpense(expense: Expense) {
  const db = await connectToPostgres();
  const query = `
    INSERT INTO expenses (id, user_id, group_id, category, subcategory, amount, description, created_at)
    VALUES ($1, $2, $3, $4, $5, $6, $7, NOW()) RETURNING *`;
  const values = [
    expense.id,
    expense.userId,
    expense.groupId || null,
    expense.category,
    expense.subcategory,
    expense.amount,
    expense.description || null,
  ];
  const result = await db.query(query, values);
  return result.rows[0];
}

export async function splitExpense(expenseId: string, splits: { userId: string; amount: number }[]) {
  const db = await connectToPostgres();
  const insertPromises = splits.map((s) =>
    db.query(
      `INSERT INTO expense_splits (expense_id, user_id, amount) VALUES ($1, $2, $3) RETURNING *`,
      [expenseId, s.userId, s.amount]
    )
  );
  return Promise.all(insertPromises);
}

export async function listExpenses(userId: string, filters?: { category?: string; startDate?: string; endDate?: string }) {
  const db = await connectToPostgres();
  let query = `SELECT * FROM expenses WHERE user_id = $1`;
  const values: any[] = [userId];
  if (filters?.category) {
    query += ` AND category = $${values.length + 1}`;
    values.push(filters.category);
  }
  if (filters?.startDate && filters?.endDate) {
    query += ` AND created_at BETWEEN $${values.length + 1} AND $${values.length + 2}`;
    values.push(filters.startDate, filters.endDate);
  }
  query += ` ORDER BY created_at DESC`;
  const result = await db.query(query, values);
  return result.rows;
}

// =============== RECEIPTS & MEDIA =================

export async function uploadReceipt(expenseId: string, fileUrl: string) {
  const db = await connectToPostgres();
  const query = `INSERT INTO receipts (expense_id, file_url, uploaded_at) VALUES ($1, $2, NOW()) RETURNING *`;
  const result = await db.query(query, [expenseId, fileUrl]);
  return result.rows[0];
}

export async function getReceipts(expenseId: string) {
  const db = await connectToPostgres();
  const result = await db.query(`SELECT * FROM receipts WHERE expense_id = $1`, [expenseId]);
  return result.rows;
}

// =============== ANALYTICS =================

export async function getSpendByCategory(userId: string, month: number, year: number) {
  const db = await connectToPostgres();
  const result = await db.query(
    `SELECT category, SUM(amount) as total
     FROM expenses
     WHERE user_id = $1 AND EXTRACT(MONTH FROM created_at) = $2 AND EXTRACT(YEAR FROM created_at) = $3
     GROUP BY category`,
    [userId, month, year]
  );
  return result.rows;
}

export async function getMonthlySummary(userId: string) {
  const db = await connectToPostgres();
  const result = await db.query(
    `SELECT DATE_TRUNC('month', created_at) as month, SUM(amount) as total
     FROM expenses
     WHERE user_id = $1
     GROUP BY month
     ORDER BY month DESC`,
    [userId]
  );
  return result.rows;
}

export async function getFriendContributions(groupId: string) {
  const db = await connectToPostgres();
  const result = await db.query(
    `SELECT u.name, SUM(es.amount) as contribution
     FROM expense_splits es
     JOIN users u ON es.user_id = u.id
     WHERE es.expense_id IN (SELECT id FROM expenses WHERE group_id = $1)
     GROUP BY u.name`,
    [groupId]
  );
  return result.rows;
}

export async function getWeeklySummary(userId: string) {
  const db = await connectToPostgres();
  const result = await db.query(
    `SELECT DATE_TRUNC('week', created_at) as week, SUM(amount) as total
     FROM expenses
     WHERE user_id = $1
     GROUP BY week
     ORDER BY week DESC`,
    [userId]
  );
  return result.rows;
}

export async function getCategorySpending(userId: string, category: string, startDate?: string, endDate?: string) {
  const db = await connectToPostgres();
  let query = `
    SELECT subcategory, SUM(amount) as total, COUNT(*) as count
    FROM expenses
    WHERE user_id = $1 AND category = $2`;
  const values: any[] = [userId, category];
  
  if (startDate && endDate) {
    query += ` AND created_at BETWEEN $3 AND $4`;
    values.push(startDate, endDate);
  }
  
  query += ` GROUP BY subcategory ORDER BY total DESC`;
  const result = await db.query(query, values);
  return result.rows;
}

// =============== NOTIFICATIONS =================

export async function pushNotification(userId: string, message: string) {
  const db = await connectToPostgres();
  const query = `INSERT INTO notifications (user_id, message, status, created_at) VALUES ($1, $2, 'pending', NOW()) RETURNING *`;
  const result = await db.query(query, [userId, message]);
  return result.rows[0];
}

export async function listNotifications(userId: string) {
  const db = await connectToPostgres();
  const result = await db.query(`SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC`, [userId]);
  return result.rows;
}

export async function acknowledgeNotification(notificationId: string) {
  const db = await connectToPostgres();
  const result = await db.query(
    `UPDATE notifications SET status = 'read' WHERE id = $1 RETURNING *`,
    [notificationId]
  );
  return result.rows[0];
}

// =============== UTILITY FUNCTIONS =================

export async function getUserByEmail(email: string) {
  const db = await connectToPostgres();
  const result = await db.query(`SELECT * FROM users WHERE email = $1`, [email]);
  return result.rows[0] || null;
}

export async function getUserByPhone(phone: string) {
  const db = await connectToPostgres();
  const result = await db.query(`SELECT * FROM users WHERE phone = $1`, [phone]);
  return result.rows[0] || null;
}

export async function searchAllUsers(searchTerm: string) {
  const db = await connectToPostgres();
  const result = await db.query(
    `SELECT id, name, email, phone 
     FROM users 
     WHERE name ILIKE $1 OR email ILIKE $1 OR phone ILIKE $1`,
    [`%${searchTerm}%`]
  );
  return result.rows;
}

export async function createExpenseWithSplit(
  userId: string,
  amount: number,
  category: string,
  subcategory: string,
  description: string,
  friendIds: string[],
  splitType: 'equal' | 'custom' = 'equal',
  customSplits?: { userId: string; amount: number }[]
) {
  const db = await connectToPostgres();
  const expenseId = uuidv4();
  
  try {
    await db.query('BEGIN');
    
    // Create expense
    const expense = await addExpense({
      id: expenseId,
      userId,
      category,
      subcategory,
      amount,
      description,
    });
    
    // Calculate splits
    let splits: { userId: string; amount: number }[];
    
    if (splitType === 'equal') {
      const totalPeople = friendIds.length + 1; // Include the user who paid
      const splitAmount = amount / totalPeople;
      splits = [
        { userId, amount: splitAmount },
        ...friendIds.map(fId => ({ userId: fId, amount: splitAmount }))
      ];
    } else {
      splits = customSplits || [];
    }
    
    // Create splits
    await splitExpense(expenseId, splits);
    
    // Send notifications to friends
    for (const friendId of friendIds) {
      await pushNotification(
        friendId,
        `You have been added to a ${category} expense of $${amount} by ${userId}`
      );
    }
    
    await db.query('COMMIT');
    return { expense, splits };
  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  }
}

// Get balance between user and a friend (how much friend owes user, positive if friend owes user, negative if user owes friend)
export async function getFriendBalance(userId: string, friendId: string) {
  const db = await connectToPostgres();
  // Sum of what friend owes user
  const owedToUserResult = await db.query(`
    SELECT COALESCE(SUM(es.amount), 0) as total
    FROM expenses e
    JOIN expense_splits es ON e.id = es.expense_id
    WHERE e.user_id = $1 AND es.user_id = $2
  `, [userId, friendId]);
  // Sum of what user owes friend
  const userOwesResult = await db.query(`
    SELECT COALESCE(SUM(es.amount), 0) as total
    FROM expenses e
    JOIN expense_splits es ON e.id = es.expense_id
    WHERE e.user_id = $2 AND es.user_id = $1
  `, [userId, friendId]);
  const owedToUser = parseFloat(owedToUserResult.rows[0].total);
  const userOwes = parseFloat(userOwesResult.rows[0].total);
  // Net balance: positive means friend owes user, negative means user owes friend
  return owedToUser - userOwes;
}
