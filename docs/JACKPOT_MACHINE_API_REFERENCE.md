# 🎰 Jackpot Machine - API Reference

## 📋 Endpoints

### **1. POST /api/games/spin-result**
Submit spin result and get reward

**Authentication**: Required (JWT)

**Request**:
```json
{
  "column1": "ticket",
  "column2": "play-icon",
  "column3": "ticket"
}
```

**Response (Success)**:
```json
{
  "success": true,
  "combination": {
    "column1": "ticket",
    "column2": "play-icon",
    "column3": "ticket"
  },
  "reward": {
    "type": "TICKET",
    "amount": 15,
    "label": "🎫🎬🎫 +15 Tickets"
  },
  "userBalance": {
    "tickets": 150,
    "spinsRemaining": 1
  },
  "isJackpot": false,
  "spinResultId": "spin-123"
}
```

**Response (Error - No Spins)**:
```json
{
  "success": false,
  "error": "No spins remaining today",
  "spinsRemaining": 0
}
```

**Response (Error - Invalid Symbol)**:
```json
{
  "success": false,
  "error": "Invalid symbol"
}
```

---

### **2. GET /api/games/spin-status**
Get current spin status and availability

**Authentication**: Required (JWT)

**Response**:
```json
{
  "success": true,
  "spinsRemaining": 1,
  "freeSpinUsed": false,
  "extraSpins": 0,
  "totalSpinsUsedToday": 0,
  "resetTime": "2025-10-22T00:00:00.000Z"
}
```

---

### **3. GET /api/games/spin-history**
Get user's spin history with pagination

**Authentication**: Required (JWT)

**Query Parameters**:
- `page` (optional, default: 1)
- `limit` (optional, default: 20)

**Response**:
```json
{
  "success": true,
  "spinResults": [
    {
      "id": "spin-123",
      "combination": "ticket-play-icon-ticket",
      "reward": "TICKET: 15",
      "isJackpot": false,
      "createdAt": "2025-10-21T10:30:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 5,
    "pages": 1
  },
  "stats": {
    "totalSpins": 5,
    "totalTicketsWon": 75,
    "totalExtraSpinsWon": 2
  }
}
```

---

## 🎯 Valid Symbols

Only these symbols are valid:
- `"gem"` - 💎
- `"ticket"` - 🎫
- `"play-icon"` - 🎬

---

## 💰 Reward Table

| Combination | Reward | Type |
|-------------|--------|------|
| 💎💎💎 | +100 Tickets | MEGA JACKPOT |
| 🎫🎫🎫 | +50 Tickets | JACKPOT |
| 🎬🎬🎬 | +2 Extra Spins | EXTRA_SPIN |
| 💎💎 | +40 Tickets | TICKET |
| 🎫🎫 | +20 Tickets | TICKET |
| 🎬🎬 | +1 Extra Spin | EXTRA_SPIN |
| 💎🎫🎫 | +30 Tickets | TICKET |
| 💎🎫🎬 | +25 Tickets | TICKET |
| 💎🎬🎬 | +15 Tickets | TICKET |
| 🎫🎫🎬 | +15 Tickets | TICKET |
| 🎫🎬🎬 | +5 Tickets | TICKET |
| (any other) | +2 Tickets | TICKET |

---

## 📊 Daily Quota

- **Free Spin**: 1 per day
- **Extra Spins**: 0-2 (earned from spins)
- **Max Total**: 3 spins per day
- **Reset**: Midnight UTC (00:00 UTC)

---

## 🔐 Error Codes

| Error | Status | Meaning |
|-------|--------|---------|
| Missing column values | 400 | One or more columns missing |
| Invalid symbol | 400 | Symbol not in valid list |
| No spins remaining today | 400 | User has used all spins |
| Failed to process spin result | 500 | Server error |
| Failed to fetch spin status | 500 | Server error |
| Failed to fetch spin history | 500 | Server error |

---

## 🎮 Client Implementation Example

```typescript
// 1. Get spin status
const statusResponse = await fetch('/api/games/spin-status', {
  headers: { 'Authorization': `Bearer ${token}` }
});
const status = await statusResponse.json();
console.log(`Spins remaining: ${status.spinsRemaining}`);

// 2. User spins wheel (client-side animation)
const result = spinWheel(); // Returns { column1, column2, column3 }

// 3. Send result to server
const spinResponse = await fetch('/api/games/spin-result', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify(result)
});
const reward = await spinResponse.json();

// 4. Display reward
if (reward.success) {
  console.log(`You won: ${reward.reward.label}`);
  console.log(`Tickets: ${reward.userBalance.tickets}`);
  console.log(`Spins remaining: ${reward.userBalance.spinsRemaining}`);
}

// 5. Get history
const historyResponse = await fetch('/api/games/spin-history', {
  headers: { 'Authorization': `Bearer ${token}` }
});
const history = await historyResponse.json();
console.log(`Total spins: ${history.stats.totalSpins}`);
console.log(`Total tickets won: ${history.stats.totalTicketsWon}`);
```

---

## 🚀 Integration Steps

1. **Client**: Implement spin wheel animation
2. **Client**: Send spin result to `/api/games/spin-result`
3. **Server**: Validates and rewards user
4. **Client**: Display reward and updated balance
5. **Client**: Show spins remaining

---

## ✨ Features

✅ **1 Free Spin per day** - Resets at midnight UTC
✅ **Extra Spins** - Earn up to 2 extra spins from spins
✅ **Jackpot** - Triple tickets = +50 tickets
✅ **History** - Full spin history with stats
✅ **Validation** - Server validates all combinations
✅ **Secure** - JWT authentication required

---

**Ready to integrate!** 🎰

