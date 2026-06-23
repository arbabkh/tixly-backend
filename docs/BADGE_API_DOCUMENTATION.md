# 🎯 Badge System API Documentation

## Base URL
```
http://localhost:3001/api/badges
```

## Authentication
All endpoints require authentication via Bearer token in the Authorization header:
```
Authorization: Bearer <access_token>
```

---

## Endpoints

### 1. Get Badge Gallery
Get all badges grouped by category with user progress.

**Endpoint:** `GET /api/badges/gallery`

**Response:**
```json
{
  "success": true,
  "data": {
    "AD_ENGAGEMENT": [
      {
        "id": "uuid",
        "name": "Ad Explorer",
        "description": "Watch 50 ads total",
        "category": "AD_ENGAGEMENT",
        "tier": "BRONZE",
        "requirementType": "ADS_WATCHED",
        "requirementValue": 50,
        "ticketReward": 10,
        "iconUrl": "/badges/ad-explorer.svg",
        "progress": 23,
        "isUnlocked": false,
        "rewardClaimed": false
      }
    ],
    "TICKET_COLLECTION": [...],
    "DAILY_STREAKS": [...],
    "MISSIONS_CHALLENGES": [...],
    "SOCIAL_REFERRALS": [...],
    "GIFT_CARD_MILESTONES": [...],
    "HIDDEN_SURPRISE": [...]
  }
}
```

---

### 2. Get User Badges
Get all user badges with progress and statistics.

**Endpoint:** `GET /api/badges/user`

**Response:**
```json
{
  "success": true,
  "data": {
    "badges": [
      {
        "id": "uuid",
        "name": "Ad Explorer",
        "description": "Watch 50 ads total",
        "category": "AD_ENGAGEMENT",
        "tier": "BRONZE",
        "requirementType": "ADS_WATCHED",
        "requirementValue": 50,
        "ticketReward": 10,
        "iconUrl": "/badges/ad-explorer.svg",
        "progress": 50,
        "isUnlocked": true,
        "unlockedAt": "2025-10-09T12:00:00.000Z",
        "rewardClaimed": false
      }
    ],
    "stats": {
      "total": 21,
      "unlocked": 3,
      "locked": 18,
      "claimed": 2,
      "unclaimed": 1,
      "totalTicketsEarned": 30,
      "totalTicketsPending": 10
    }
  }
}
```

---

### 3. Get Badge Statistics
Get detailed badge statistics for the user.

**Endpoint:** `GET /api/badges/stats`

**Response:**
```json
{
  "success": true,
  "data": {
    "overall": {
      "total": 21,
      "unlocked": 3,
      "locked": 18,
      "claimed": 2,
      "unclaimed": 1
    },
    "tickets": {
      "earned": 30,
      "pending": 10,
      "potential": 960
    },
    "byCategory": {
      "AD_ENGAGEMENT": {
        "total": 3,
        "unlocked": 1,
        "claimed": 1
      },
      "TICKET_COLLECTION": {...},
      "DAILY_STREAKS": {...}
    },
    "byTier": {
      "BRONZE": {
        "total": 7,
        "unlocked": 2,
        "claimed": 1
      },
      "SILVER": {...},
      "GOLD": {...}
    }
  }
}
```

---

### 4. Get Badge Details
Get specific badge details with user progress.

**Endpoint:** `GET /api/badges/:badgeId`

**Parameters:**
- `badgeId` (path, required): Badge ID

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "Ad Explorer",
    "description": "Watch 50 ads total",
    "category": "AD_ENGAGEMENT",
    "tier": "BRONZE",
    "requirementType": "ADS_WATCHED",
    "requirementValue": 50,
    "ticketReward": 10,
    "iconUrl": "/badges/ad-explorer.svg",
    "progress": 50,
    "isUnlocked": true,
    "unlockedAt": "2025-10-09T12:00:00.000Z",
    "rewardClaimed": false
  }
}
```

**Error Responses:**
- `404`: Badge not found

---

### 5. Claim Badge Reward
Claim tickets from an unlocked badge.

**Endpoint:** `POST /api/badges/:badgeId/claim`

**Parameters:**
- `badgeId` (path, required): Badge ID

**Response:**
```json
{
  "success": true,
  "message": "Claimed 10 tickets from Ad Explorer!",
  "data": {
    "success": true,
    "ticketsAwarded": 10,
    "badge": {
      "id": "uuid",
      "name": "Ad Explorer",
      "tier": "BRONZE",
      "ticketReward": 10
    }
  }
}
```

**Error Responses:**
- `400`: Badge not unlocked yet
- `400`: Reward already claimed
- `404`: Badge not found

---

### 6. Check Badge Progress
Manually trigger badge progress check (updates all badge progress).

**Endpoint:** `POST /api/badges/check-progress`

**Response:**
```json
{
  "success": true,
  "message": "Unlocked 2 badge(s)!",
  "data": {
    "unlockedBadges": [
      "Ad Explorer",
      "Ticket Collector"
    ]
  }
}
```

---

## Badge Categories

### AD_ENGAGEMENT
- **Ad Explorer** (Bronze): 50 ads → +10 tickets
- **Ad Master** (Silver): 250 ads → +30 tickets
- **Ad Legend** (Gold): 1000 ads → +100 tickets

### TICKET_COLLECTION
- **Ticket Collector** (Bronze): 500 tickets → +15 tickets
- **Ticket Tycoon** (Silver): 5000 tickets → +50 tickets
- **Ticket Mogul** (Gold): 20,000 tickets → +200 tickets

### DAILY_STREAKS
- **Consistency Rookie** (Bronze): 3-day streak → +10 tickets
- **Determined Player** (Silver): 7-day streak → +25 tickets
- **Unstoppable** (Gold): 30-day streak → +100 tickets

### MISSIONS_CHALLENGES
- **Quick Starter** (Bronze): 5 missions → +10 tickets
- **Mission Veteran** (Silver): 25 missions → +40 tickets
- **Mission Machine** (Gold): 100 missions → +120 tickets

### SOCIAL_REFERRALS
- **Friendly Player** (Bronze): 1 friend → +20 tickets
- **Influencer** (Silver): 5 friends → +100 tickets
- **Community Hero** (Gold): 10 friends → +250 tickets

### GIFT_CARD_MILESTONES
- **First Redeemer** (Bronze): Redeem $5 → +25 tickets
- **Reward Hunter** (Silver): Redeem $25 → +75 tickets
- **Vinty VIP** (Gold): Redeem $100 → +200 tickets

### HIDDEN_SURPRISE
- **Early Bird** (Secret): Before 9 AM (3 days) → +15 tickets
- **Night Owl** (Secret): After 10 PM (3 days) → +15 tickets
- **Loyal Since Beta** (Cosmetic): Joined before 2025 → Special Frame

---

## Badge Tiers

- **BRONZE** 🥉: Entry-level achievements
- **SILVER** 🥈: Mid-level achievements
- **GOLD** 🥇: High-level achievements
- **SECRET** 🔥: Hidden achievements
- **COSMETIC** 💎: No tickets, special rewards

---

## Requirement Types

- `ADS_WATCHED`: Total ads watched
- `TICKETS_EARNED`: Total tickets earned
- `STREAK_DAYS`: Login streak days
- `MISSIONS_COMPLETED`: Total missions completed
- `REFERRALS`: Total friends invited
- `GIFT_CARD_REDEEMED`: Gift card value redeemed
- `JOINED_BEFORE_YEAR`: Account creation year
- `LOGIN_BEFORE_HOUR_DAYS`: Login before specific hour (X days)
- `LOGIN_AFTER_HOUR_DAYS`: Login after specific hour (X days)

---

## Integration Points

### Automatic Badge Progress Tracking

Badge progress is automatically updated when:

1. **Ad Watch** → Updates `totalAdsWatched`
   - Triggers check for Ad Engagement badges

2. **Ticket Earned** → Updates `totalTicketsEarned`
   - Triggers check for Ticket Collection badges

3. **Mission Complete** → Updates `totalMissionsCompleted`
   - Triggers check for Mission badges

4. **Login** → Updates streak counters
   - Triggers check for Streak badges
   - Triggers check for time-based badges (Early Bird, Night Owl)

5. **Gift Card Redemption** → Checks gift card value
   - Triggers check for Gift Card Milestone badges

6. **Referral** → Updates `totalReferrals`
   - Triggers check for Social badges

---

## Testing Examples

### Using curl:

```bash
# Get badge gallery
curl -X GET http://localhost:3001/api/badges/gallery \
  -H "Authorization: Bearer <token>"

# Get user badges
curl -X GET http://localhost:3001/api/badges/user \
  -H "Authorization: Bearer <token>"

# Claim badge reward
curl -X POST http://localhost:3001/api/badges/<badgeId>/claim \
  -H "Authorization: Bearer <token>"

# Check badge progress
curl -X POST http://localhost:3001/api/badges/check-progress \
  -H "Authorization: Bearer <token>"
```

### Using Postman:

1. Import the Tixly API collection
2. Set Authorization to Bearer Token
3. Use the saved token from login
4. Test all badge endpoints

---

## Notes

- Hidden badges are not shown in gallery until unlocked
- Badge progress is updated automatically on relevant actions
- Users must claim rewards to receive tickets
- Notifications are sent when badges are unlocked
- Some badges (time-based) require manual tracking over multiple days

---

**Last Updated:** October 9, 2025
**API Version:** 1.0
