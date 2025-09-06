import { logNotification, checkNotificationSent } from './database-functions';

// Email notification stub (to be integrated with SendGrid later)
export async function sendEmailNotification(
  recipientEmail: string, 
  subject: string, 
  message: string
): Promise<boolean> {
  try {
    console.log(`[EMAIL NOTIFICATION STUB]`);
    console.log(`To: ${recipientEmail}`);
    console.log(`Subject: ${subject}`);
    console.log(`Message: ${message}`);
    console.log(`Timestamp: ${new Date().toISOString()}`);
    
    // TODO: Integrate with SendGrid
    // const sgMail = require('@sendgrid/mail');
    // sgMail.setApiKey(process.env.SENDGRID_API_KEY);
    // await sgMail.send({
    //   to: recipientEmail,
    //   from: 'notifications@expenseai.com',
    //   subject: subject,
    //   text: message,
    //   html: `<p>${message}</p>`
    // });
    
    return true;
  } catch (error) {
    console.error('Error sending email notification:', error);
    return false;
  }
}

// WhatsApp notification stub (to be integrated with Twilio later)
export async function sendWhatsAppNotification(
  recipientPhone: string, 
  message: string
): Promise<boolean> {
  try {
    console.log(`[WHATSAPP NOTIFICATION STUB]`);
    console.log(`To: ${recipientPhone}`);
    console.log(`Message: ${message}`);
    console.log(`Timestamp: ${new Date().toISOString()}`);
    
    // TODO: Integrate with Twilio WhatsApp API
    // const twilio = require('twilio');
    // const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
    // await client.messages.create({
    //   body: message,
    //   from: 'whatsapp:+14155238886', // Twilio WhatsApp number
    //   to: `whatsapp:${recipientPhone}`
    // });
    
    return true;
  } catch (error) {
    console.error('Error sending WhatsApp notification:', error);
    return false;
  }
}

// Check child spending and trigger notifications if necessary
export async function checkSpendingThresholds(relationshipId: string, childId: string, parentEmail: string, parentPhone: string, childName: string, currentSpending: number, thresholdAmount: number) {
  try {
    if (thresholdAmount <= 0) return; // No threshold set
    
    const progressPercentage = (currentSpending / thresholdAmount) * 100;
    
    // Define threshold levels
    const thresholds = [
      { level: 50, alertType: 'threshold_50', message: `${childName} has spent 50% of their threshold ($${currentSpending.toFixed(2)} of $${thresholdAmount.toFixed(2)})` },
      { level: 90, alertType: 'threshold_90', message: `${childName} has spent 90% of their threshold ($${currentSpending.toFixed(2)} of $${thresholdAmount.toFixed(2)}) - Close to limit!` },
      { level: 100, alertType: 'threshold_100', message: `${childName} has exceeded their spending threshold! ($${currentSpending.toFixed(2)} of $${thresholdAmount.toFixed(2)})` }
    ];
    
    for (const threshold of thresholds) {
      if (progressPercentage >= threshold.level) {
        // Check if we've already sent this notification
        const alreadySent = await checkNotificationSent(relationshipId, threshold.alertType);
        
        if (!alreadySent) {
          // Send email notification
          const emailSubject = progressPercentage >= 100 
            ? `🚨 Child Spending Alert: Threshold Exceeded`
            : `⚠️ Child Spending Alert: ${threshold.level}% Threshold Reached`;
          
          await sendEmailNotification(parentEmail, emailSubject, threshold.message);
          
          // Send WhatsApp notification if phone available
          if (parentPhone) {
            await sendWhatsAppNotification(parentPhone, threshold.message);
          }
          
          // Log notification to prevent duplicates
          await logNotification(relationshipId, 'spending_threshold', threshold.alertType, threshold.message);

          // Also store in main notifications table for the parent
          try {
            // Get parent ID from relationship
            const { connectToPostgres } = await import('./db');
            const pool = await connectToPostgres();
            const parentQuery = `SELECT parent_id FROM parent_child_relationships WHERE relationship_id = $1`;
            const parentResult = await pool.query(parentQuery, [relationshipId]);
            
            if (parentResult.rows.length > 0) {
              const parentId = parentResult.rows[0].parent_id;
              
              // Insert into notifications table
              const notificationQuery = `
                INSERT INTO notifications (id, user_id, type, message, data, created_at, is_read)
                VALUES (gen_random_uuid(), $1, $2, $3, $4, NOW(), false)
              `;
              
              await pool.query(notificationQuery, [
                parentId,
                'spending_threshold',
                threshold.message,
                JSON.stringify({
                  childName,
                  childId,
                  currentSpending,
                  thresholdAmount,
                  progressPercentage,
                  relationshipId,
                  alertType: threshold.alertType,
                  level: threshold.level
                })
              ]);
            }
          } catch (dbError) {
            console.error('Error storing notification in notifications table:', dbError);
          }
          
          console.log(`Spending threshold notification sent for ${childName}: ${threshold.alertType}`);
        }
      }
    }
  } catch (error) {
    console.error('Error checking spending thresholds:', error);
  }
}

// Keywords for unsafe item detection
const UNSAFE_KEYWORDS = [
  // Alcohol
  'alcohol', 'beer', 'wine', 'vodka', 'whiskey', 'rum', 'gin', 'tequila', 'brandy', 'champagne',
  'liquor', 'spirits', 'bourbon', 'scotch', 'cocktail', 'martini', 'margarita',
  
  // Tobacco
  'cigarette', 'cigar', 'tobacco', 'nicotine', 'vape', 'e-cigarette', 'smoking',
  
  // Drugs (recreational)
  'weed', 'marijuana', 'cannabis', 'cbd', 'thc', 'edible', 'joint', 'blunt',
  
  // Unsafe items
  'knife', 'weapon', 'firearm', 'gun', 'ammunition', 'blade',
  
  // Adult content
  'adult', 'xxx', 'pornography', 'strip club', 'escort'
];

// Safe context words that should prevent false positives
const SAFE_CONTEXT_WORDS = [
  'wipes', 'sanitizer', 'cleaning', 'medical', 'rubbing', 'isopropyl',
  'cooking', 'vanilla extract', 'mouthwash', 'perfume', 'cologne'
];

// Check bill items for unsafe content using AI/LLM for intelligent detection
export async function checkBillForUnsafeItems(
  billItems: { item_name: string; price: number }[],
  relationshipId: string,
  childName: string,
  parentEmail: string,
  parentPhone: string
) {
  try {
    console.log(`🔍 [SAFETY AI] Analyzing ${billItems.length} items for potentially hazardous consumables...`);
    
    // Use AI-powered detection first (more accurate)
    const aiDetectedItems = await detectUnsafeItemsWithAI(billItems);
    
    // Fallback to keyword matching for reliability
    const keywordDetectedItems = await detectUnsafeItemsWithKeywords(billItems);
    
    // Combine both detection methods
    const allUnsafeItems = [...new Set([...aiDetectedItems, ...keywordDetectedItems])];
    
    if (allUnsafeItems.length > 0) {
      const message = `🚨 SAFETY ALERT: ${childName} has purchased potentially unsafe items: ${allUnsafeItems.join(', ')}. Please check with your child immediately.`;
      
      console.log(`🚨 [SAFETY AI] HAZARDOUS ITEMS DETECTED: ${allUnsafeItems.join(', ')}`);
      
      // Send immediate notifications
      await sendEmailNotification(
        parentEmail, 
        '🚨 URGENT: Child Safety Alert - Unsafe Purchase Detected',
        message
      );
      
      if (parentPhone) {
        await sendWhatsAppNotification(parentPhone, message);
      }
      
      // Log the safety alert in notification_logs
      await logNotification(relationshipId, 'safety_alert', 'unsafe_item', message);

      // Also store in main notifications table for the parent
      try {
        // Get parent ID from relationship
        const { connectToPostgres } = await import('./db');
        const pool = await connectToPostgres();
        const parentQuery = `SELECT parent_id FROM parent_child_relationships WHERE relationship_id = $1`;
        const parentResult = await pool.query(parentQuery, [relationshipId]);
        
        if (parentResult.rows.length > 0) {
          const parentId = parentResult.rows[0].parent_id;
          
          // Insert into notifications table
          const notificationQuery = `
            INSERT INTO notifications (id, user_id, type, message, data, created_at, is_read)
            VALUES (gen_random_uuid(), $1, $2, $3, $4, NOW(), false)
          `;
          
          await pool.query(notificationQuery, [
            parentId,
            'safety_alert',
            message,
            JSON.stringify({
              childName,
              unsafeItems: allUnsafeItems,
              relationshipId,
              alertType: 'unsafe_item',
              detectionMethod: 'AI+Keywords'
            })
          ]);
        }
      } catch (dbError) {
        console.error('Error storing notification in notifications table:', dbError);
      }
      
      console.log(`✅ [SAFETY AI] Safety alert sent for ${childName}: unsafe items detected - ${allUnsafeItems.join(', ')}`);
      
      return true; // Alert was triggered
    }
    
    console.log(`✅ [SAFETY AI] No hazardous items detected for ${childName}`);
    return false; // No unsafe items detected
  } catch (error) {
    console.error('Error checking bill for unsafe items:', error);
    return false;
  }
}

// AI-powered unsafe item detection using Gemini
async function detectUnsafeItemsWithAI(billItems: { item_name: string; price: number }[]): Promise<string[]> {
  try {
    console.log(`🤖 [SAFETY AI] Running AI analysis on ${billItems.length} items...`);
    
    // Import Gemini here to avoid circular dependencies
    const { GoogleGenerativeAI } = await import('@google/generative-ai');
    
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    const itemsList = billItems.map(item => `- ${item.item_name} ($${item.price})`).join('\n');
    
    const prompt = `
You are a child safety AI assistant. Analyze the following bill items and identify ANY potentially harmful or inappropriate purchases for minors (under 18).

BILL ITEMS:
${itemsList}

DETECTION CRITERIA - Flag items that are:
1. ALCOHOL: Any alcoholic beverages, beer, wine, spirits, liquor stores, bars, breweries
2. TOBACCO: Cigarettes, cigars, vaping products, e-cigarettes, smoking accessories  
3. DRUGS: Cannabis, marijuana, CBD products, drug paraphernalia
4. WEAPONS: Knives, firearms, ammunition, dangerous tools
5. ADULT CONTENT: Strip clubs, adult entertainment, inappropriate venues
6. DANGEROUS SUBSTANCES: Chemical products, inhalants, toxic materials
7. COMPANY NAMES: Liquor stores, tobacco shops, dispensaries, adult venues

IMPORTANT:
- Look for INDIRECT indicators (company names like "Paramount Liquor", "Smoke Shop", etc.)
- Consider CONTEXT (a "bar" might be chocolate or a drinking establishment)
- Be INTELLIGENT about false positives (vanilla extract vs alcoholic drinks)
- Focus on items that pose REAL safety risks to minors

Return ONLY a JSON array of unsafe items in this exact format:
["Item Name ($Price)", "Item Name ($Price)"]

If NO unsafe items are found, return: []

Examples:
- "PARAMOUNT LIQUOR" store → ["Liquor Store Purchase ($50.00)"]
- "Beer" → ["Beer ($15.99)"]
- "Vanilla Extract" → [] (cooking ingredient, safe)
- "Knife Set" → ["Knife Set ($29.99)"] (potentially dangerous)
`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    console.log(`🤖 [SAFETY AI] Raw AI response: ${text}`);
    
    // Parse the JSON response
    try {
      const unsafeItems = JSON.parse(text.trim());
      
      if (Array.isArray(unsafeItems)) {
        console.log(`🤖 [SAFETY AI] AI detected ${unsafeItems.length} unsafe items: ${unsafeItems.join(', ')}`);
        return unsafeItems;
      } else {
        console.log(`🤖 [SAFETY AI] AI response was not an array, falling back to keyword detection`);
        return [];
      }
    } catch (parseError) {
      console.error(`🤖 [SAFETY AI] Failed to parse AI response, falling back to keyword detection:`, parseError);
      return [];
    }
    
  } catch (error) {
    console.error('🤖 [SAFETY AI] Error in AI detection:', error);
    return []; // Fall back to keyword detection
  }
}

// Keyword-based detection (fallback method)
async function detectUnsafeItemsWithKeywords(billItems: { item_name: string; price: number }[]): Promise<string[]> {
  const unsafeItems: string[] = [];
  
  for (const item of billItems) {
    const itemName = item.item_name.toLowerCase();
    
    // Check if item contains unsafe keywords
    const hasUnsafeKeyword = UNSAFE_KEYWORDS.some(keyword => 
      itemName.includes(keyword.toLowerCase())
    );
    
    if (hasUnsafeKeyword) {
      // Check for safe context to avoid false positives
      const hasSafeContext = SAFE_CONTEXT_WORDS.some(safeWord => 
        itemName.includes(safeWord.toLowerCase())
      );
      
      if (!hasSafeContext) {
        unsafeItems.push(`${item.item_name} ($${item.price.toFixed(2)})`);
      }
    }
  }
  
  console.log(`🔑 [SAFETY KEYWORDS] Keyword detection found ${unsafeItems.length} unsafe items`);
  return unsafeItems;
}
