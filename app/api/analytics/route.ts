import { NextRequest, NextResponse } from 'next/server';
import { connectToPostgres } from '../../../lib/db';
import { cache, cacheKeys, cacheTTL } from '../../../lib/redis';

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const userId = url.searchParams.get('userId');
    const type = url.searchParams.get('type');
    const timeframe = url.searchParams.get('timeframe') || 'this_month';
    const category = url.searchParams.get('category');
    const subcategory = url.searchParams.get('subcategory');
    const friendId = url.searchParams.get('friendId');

    console.log('Analytics API called with:', { userId, type, timeframe, category, subcategory, friendId });

    if (!userId) {
      return NextResponse.json(
        { error: 'userId is required' },
        { status: 400 }
      );
    }

    // Generate cache key for analytics
    const cacheKey = cacheKeys.analytics(
      userId, 
      type || 'total_spent', 
      timeframe, 
      category || undefined, 
      subcategory || undefined
    );
    
    // Try to get from cache first
    const cachedAnalytics = await cache.get(cacheKey);
    if (cachedAnalytics) {
      console.log('Cache hit for analytics:', cacheKey);
      return NextResponse.json({
        success: true,
        data: cachedAnalytics,
        cached: true
      });
    }

    console.log('Cache miss for analytics:', cacheKey);

    const db = await connectToPostgres();

    // Determine date range based on timeframe
    let dateCondition = '';
    let dateParams: string[] = [];
    const now = new Date();
    
    switch (timeframe) {
      case 'this_month':
        const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        dateCondition = `AND e.created_at >= $2`;
        dateParams.push(thisMonthStart.toISOString());
        break;
      case 'last_month':
        const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
        dateCondition = `AND e.created_at >= $2 AND e.created_at <= $3`;
        dateParams.push(lastMonthStart.toISOString(), lastMonthEnd.toISOString());
        break;
      case 'this_year':
        const thisYearStart = new Date(now.getFullYear(), 0, 1);
        dateCondition = `AND e.created_at >= $2`;
        dateParams.push(thisYearStart.toISOString());
        break;
      case 'last_week':
        const lastWeekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        dateCondition = `AND e.created_at >= $2`;
        dateParams.push(lastWeekStart.toISOString());
        break;
      case 'all_time':
      default:
        dateCondition = '';
        break;
    }

    let result;

    switch (type) {
      case 'total_spent':
        let totalQuery = `
          SELECT COALESCE(SUM(es.amount), 0) as total_spent
          FROM expense_splits es
          INNER JOIN expenses e ON es.expense_id = e.id
          WHERE es.user_id = $1 ${dateCondition}
        `;
        let queryParams = [userId, ...dateParams];
        
        if (category || subcategory) {
          const categoryParamIndex = queryParams.length + 1;
          let conditions = [];
          let params = [];
          
          if (category && subcategory) {
            // Both category and subcategory provided - exact match with case insensitive
            conditions.push(`(LOWER(TRIM(e.category)) = LOWER(TRIM($${categoryParamIndex})) AND LOWER(TRIM(COALESCE(e.subcategory, ''))) = LOWER(TRIM($${categoryParamIndex + 1})))`);
            params.push(category, subcategory);
          } else if (subcategory) {
            // Only subcategory provided - case insensitive match
            conditions.push(`LOWER(TRIM(COALESCE(e.subcategory, ''))) = LOWER(TRIM($${categoryParamIndex}))`);
            params.push(subcategory);
          } else if (category) {
            // Only category provided - case insensitive match
            conditions.push(`LOWER(TRIM(e.category)) = LOWER(TRIM($${categoryParamIndex}))`);
            params.push(category);
          }
          
          totalQuery += ` AND ${conditions[0]}`;
          queryParams.push(...params);
        }
        
        console.log('Total spent query:', totalQuery);
        console.log('Query params:', queryParams);
        
        const totalResult = await db.query(totalQuery, queryParams);
        console.log('Total spent result:', totalResult.rows);
        
        // If no results and category/subcategory was specified, show available categories and subcategories
        if (totalResult.rows[0]?.total_spent === '0' && (category || subcategory)) {
          const categoriesQuery = `
            SELECT DISTINCT e.category, e.subcategory, e.created_at, es.amount
            FROM expenses e 
            INNER JOIN expense_splits es ON e.id = es.expense_id 
            WHERE es.user_id = $1
            ORDER BY e.created_at DESC
            LIMIT 20
          `;
          const categoriesResult = await db.query(categoriesQuery, [userId]);
          console.log('Recent expenses with categories and subcategories for user:', 
            categoriesResult.rows.map(r => ({ 
              category: r.category, 
              subcategory: r.subcategory, 
              created_at: r.created_at,
              amount: r.amount
            })));

          // Also check for coffee specifically
          const coffeeQuery = `
            SELECT e.id, e.description, e.category, e.subcategory, e.created_at, es.amount
            FROM expenses e 
            INNER JOIN expense_splits es ON e.id = es.expense_id 
            WHERE es.user_id = $1 AND LOWER(TRIM(COALESCE(e.subcategory, ''))) = 'coffee'
            ORDER BY e.created_at DESC
          `;
          const coffeeResult = await db.query(coffeeQuery, [userId]);
          console.log('Coffee expenses found:', 
            coffeeResult.rows.map(r => ({ 
              id: r.id,
              description: r.description,
              category: r.category, 
              subcategory: r.subcategory, 
              created_at: r.created_at,
              amount: r.amount
            })));
        }
        
        result = {
          total_spent: parseFloat(totalResult.rows[0]?.total_spent || '0'),
          timeframe,
          category
        };
        break;

      case 'category_breakdown':
        const categoryQuery = `
          SELECT 
            e.category,
            e.subcategory,
            COALESCE(SUM(es.amount), 0) as amount,
            COUNT(*) as count
          FROM expense_splits es
          INNER JOIN expenses e ON es.expense_id = e.id
          WHERE es.user_id = $1 ${dateCondition}
          GROUP BY e.category, e.subcategory
          ORDER BY amount DESC
        `;
        const categoryResult = await db.query(categoryQuery, [userId, ...dateParams]);
        result = {
          categories: categoryResult.rows.map(row => ({
            category: row.category,
            subcategory: row.subcategory,
            amount: parseFloat(row.amount),
            count: parseInt(row.count)
          })),
          timeframe
        };
        break;

      case 'friend_expenses':
        let friendQuery = `
          SELECT 
            u.name as friend_name,
            u.id as friend_id,
            COALESCE(SUM(es2.amount), 0) as total_amount,
            COUNT(DISTINCT e.id) as expense_count
          FROM expenses e
          INNER JOIN expense_splits es1 ON e.id = es1.expense_id AND es1.user_id = $1
          INNER JOIN expense_splits es2 ON e.id = es2.expense_id AND es2.user_id != $1
          INNER JOIN users u ON es2.user_id = u.id
          WHERE 1=1 ${dateCondition}
        `;
        let friendQueryParams = [userId, ...dateParams];
        
        if (friendId) {
          const friendParamIndex = friendQueryParams.length + 1;
          friendQuery += ` AND u.id = $${friendParamIndex}`;
          friendQueryParams.push(friendId);
        }
        
        friendQuery += ` GROUP BY u.id, u.name ORDER BY total_amount DESC`;
        
        const friendResult = await db.query(friendQuery, friendQueryParams);
        result = {
          friend_expenses: friendResult.rows.map(row => ({
            friend_name: row.friend_name,
            friend_id: row.friend_id,
            total_amount: parseFloat(row.total_amount),
            expense_count: parseInt(row.expense_count)
          })),
          timeframe
        };
        break;

      case 'monthly_comparison':
        const comparisonQuery = `
          SELECT 
            DATE_TRUNC('month', e.created_at) as month,
            COALESCE(SUM(es.amount), 0) as amount
          FROM expense_splits es
          INNER JOIN expenses e ON es.expense_id = e.id
          WHERE es.user_id = $1 
          AND e.created_at >= NOW() - INTERVAL '12 months'
          GROUP BY DATE_TRUNC('month', e.created_at)
          ORDER BY month DESC
          LIMIT 12
        `;
        const comparisonResult = await db.query(comparisonQuery, [userId]);
        result = {
          monthly_data: comparisonResult.rows.map(row => ({
            month: row.month,
            amount: parseFloat(row.amount)
          }))
        };
        break;

      default:
        return NextResponse.json(
          { error: 'Invalid analytics type' },
          { status: 400 }
        );
    }

    // Cache the analytics result
    await cache.set(cacheKey, result, cacheTTL.MEDIUM);
    console.log('Cached analytics result:', cacheKey);

    return NextResponse.json({
      success: true,
      type,
      timeframe,
      data: result,
      cached: false
    });

  } catch (error) {
    console.error('Error fetching analytics:', error);
    return NextResponse.json(
      { error: 'Failed to fetch analytics' },
      { status: 500 }
    );
  }
}
