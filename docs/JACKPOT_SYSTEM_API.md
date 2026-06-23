# 🎰 Jackpot System API Documentation

## Overview

The Jackpot system is a comprehensive reward mechanism integrated with the daily spin wheel. Users can win gem jackpots through various triggers, with full tracking and history management.

## Database Schema

### Jackpot Model
```prisma
model Jackpot {
  id          String   @id @default(uuid())
  userId      String
  type        String   // 'daily_spin', 'bonus_jackpot', 'special_event'
  gemAmount   Int      // Amount of gems won
  triggerType String   // 'spin_wheel', 'special_event', 'manual_trigger'
  metadata    Json?    // Additional data about the jackpot
  createdAt   DateTime @default(now())
  user        User     @relation(fields: [userId], references: [id])
  
  @@index([userId])
  @@index([type])
  @@index([createdAt])
}
```

### Updated SpinRewardType
```prisma
enum SpinRewardType {
  TICKET
  XP
  NOTHING
  GEMS  // New gem rewards for jackpots
}
```

## API Endpoints

### 1. Daily Spin Wheel (Enhanced)
**POST** `/api/games/spin-wheel`

Enhanced to support gem jackpots with automatic tracking.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "success": true,
  "reward": {
    "id": "uuid",
    "label": "💎 Gem Jackpot 100",
    "rewardType": "GEMS",
    "amount": 100,
    "weight": 1
  },
  "isJackpot": true
}
```

**Features:**
- Automatically awards gems to user balance
- Records jackpot in database with metadata
- Console logs jackpot events for monitoring

---

### 2. Manual Jackpot Trigger
**POST** `/api/games/trigger-jackpot`

Manually trigger a jackpot for a user (admin functionality).

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "type": "special_event",
  "gemAmount": 500
}
```

**Response:**
```json
{
  "success": true,
  "message": "Jackpot triggered! 500 gems awarded",
  "newBalance": 1250.50,
  "jackpotId": "uuid"
}
```

---

### 3. User Jackpot History
**GET** `/api/games/jackpot-history?page=1&limit=10`

Get authenticated user's jackpot history with pagination.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)

**Response:**
```json
{
  "success": true,
  "jackpots": [
    {
      "id": "uuid",
      "type": "daily_spin",
      "gemAmount": 100,
      "triggerType": "spin_wheel",
      "metadata": {
        "rewardLabel": "💎 Gem Jackpot 100",
        "spinDate": "2025-09-29T17:30:00.000Z"
      },
      "createdAt": "2025-09-29T17:30:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 5,
    "pages": 1
  },
  "stats": {
    "totalJackpots": 5,
    "totalGemsWon": 750
  }
}
```

---

### 4. Recent Jackpot Winners (Public)
**GET** `/api/games/recent-jackpots?limit=20`

Get recent jackpot winners for leaderboards/feeds.

**Query Parameters:**
- `limit` (optional): Number of recent jackpots (default: 20)

**Response:**
```json
{
  "success": true,
  "recentJackpots": [
    {
      "id": "uuid",
      "username": "player123",
      "avatarUrl": "https://example.com/avatar.jpg",
      "type": "daily_spin",
      "gemAmount": 250,
      "triggerType": "spin_wheel",
      "createdAt": "2025-09-29T17:30:00.000Z",
      "timeAgo": "2 minutes ago"
    }
  ]
}
```

## Jackpot Reward Configuration

### Current Gem Jackpot Rewards
```typescript
const gemRewards = [
  { label: "💎 Gem Jackpot 100", amount: 100, weight: 1.0 },    // ~1.1% chance
  { label: "💎 Mega Gem Jackpot 250", amount: 250, weight: 0.5 }, // ~0.55% chance  
  { label: "💎 SUPER Gem Jackpot 500", amount: 500, weight: 0.2 }  // ~0.22% chance
];
```

### Total Weight Distribution
- Regular rewards: ~94.3%
- Gem jackpots: ~1.8% total
  - 100 gems: ~1.1%
  - 250 gems: ~0.55%
  - 500 gems: ~0.22%

## Implementation Details

### Jackpot Types
- `daily_spin`: From daily spin wheel
- `special_event`: Event-based jackpots
- `bonus_jackpot`: Bonus/promotional jackpots
- `manual_trigger`: Admin-triggered jackpots

### Trigger Types
- `spin_wheel`: Daily spin wheel result
- `special_event`: Special events/promotions
- `manual_trigger`: Admin manual award
- `achievement`: Achievement unlocks

### Metadata Examples
```json
// Daily Spin Jackpot
{
  "rewardLabel": "💎 Mega Gem Jackpot 250",
  "spinDate": "2025-09-29T17:30:00.000Z"
}

// Manual Jackpot
{
  "triggeredBy": "admin",
  "reason": "compensation",
  "timestamp": "2025-09-29T17:30:00.000Z"
}

// Event Jackpot
{
  "eventName": "Christmas Special",
  "eventId": "christmas-2025",
  "timestamp": "2025-12-25T12:00:00.000Z"
}
```

## Security & Monitoring

### Logging
- All jackpots are logged to console with user ID and amount
- Database records maintain complete audit trail
- Metadata provides context for each jackpot

### Rate Limiting
- Daily spin wheel: 1 per day per user
- Manual triggers: Admin authentication required
- History endpoints: Standard API rate limits

### Data Integrity
- Foreign key constraints ensure data consistency
- Indexed fields optimize query performance
- Transaction safety for balance updates

## Integration Examples

### Frontend Display
```javascript
// Check if spin result is jackpot
if (spinResult.isJackpot) {
  showJackpotAnimation();
  playJackpotSound();
  updateBalanceDisplay();
}

// Display recent winners
const winners = await fetchRecentJackpots();
updateWinnersFeed(winners);
```

### Analytics Queries
```sql
-- Daily jackpot statistics
SELECT 
  DATE(created_at) as date,
  COUNT(*) as total_jackpots,
  SUM(gem_amount) as total_gems,
  AVG(gem_amount) as avg_gems
FROM "Jackpot" 
WHERE created_at >= NOW() - INTERVAL '30 days'
GROUP BY DATE(created_at)
ORDER BY date DESC;

-- Top jackpot winners
SELECT 
  u.username,
  COUNT(j.id) as jackpot_count,
  SUM(j.gem_amount) as total_gems_won
FROM "Jackpot" j
JOIN "User" u ON j.user_id = u.id
GROUP BY u.id, u.username
ORDER BY total_gems_won DESC
LIMIT 10;
```

## Testing

### Test Scenarios
1. **Daily Spin Jackpot**: User wins gem reward from spin
2. **Manual Jackpot**: Admin awards jackpot to user
3. **History Pagination**: Fetch user's jackpot history
4. **Recent Winners**: Display public jackpot feed
5. **Edge Cases**: Invalid amounts, unauthorized access

### Sample Test Data
```bash
# Seed new gem rewards
npx ts-node prisma/seed_spin.ts

# Test manual jackpot trigger
curl -X POST http://localhost:5000/api/games/trigger-jackpot \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"type": "test", "gemAmount": 100}'
```

## Future Enhancements

### Possible Extensions
1. **Progressive Jackpots**: Accumulating jackpot pools
2. **Multiplayer Jackpots**: Shared jackpot events
3. **Streak Bonuses**: Increased jackpot chances for streaks
4. **Themed Jackpots**: Special event-based jackpots
5. **Jackpot Notifications**: Push notifications for wins

### Analytics Dashboard
- Real-time jackpot monitoring
- Payout distribution analysis
- User engagement metrics
- Revenue impact tracking

---

**Note**: All endpoints require proper authentication except the public recent jackpots feed. The system is designed for scalability and can handle high-volume usage with proper database indexing and caching strategies.