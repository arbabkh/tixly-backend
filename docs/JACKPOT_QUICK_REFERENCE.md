# 🎰 Jackpot Machine - Quick Reference

## 🚀 Quick Start

### **1. Check Spins Available**
```bash
GET /api/games/spin-status
Authorization: Bearer <token>
```

**Response**:
```json
{
  "spinsRemaining": 1,
  "freeSpinUsed": false,
  "extraSpins": 0,
  "resetTime": "2025-10-22T00:00:00.000Z"
}
```

---

### **2. Submit Spin Result**
```bash
POST /api/games/spin-result
Authorization: Bearer <token>
Content-Type: application/json

{
  "column1": "ticket",
  "column2": "play-icon",
  "column3": "ticket"
}
```

**Response**:
```json
{
  "success": true,
  "reward": {
    "type": "TICKET",
    "amount": 15,
    "label": "🎫🎬🎫 +15 Tickets"
  },
  "userBalance": {
    "tickets": 150,
    "spinsRemaining": 0
  },
  "isJackpot": false
}
```

---

### **3. Get Spin History**
```bash
GET /api/games/spin-history?page=1&limit=20
Authorization: Bearer <token>
```

**Response**:
```json
{
  "success": true,
  "spinResults": [...],
  "stats": {
    "totalSpins": 5,
    "totalTicketsWon": 75,
    "totalExtraSpinsWon": 2
  }
}
```

---

## 💰 Rewards

| Combination | Reward |
|-------------|--------|
| 💎💎💎 | +100 Tickets (MEGA JACKPOT! 🏆) |
| 🎫🎫🎫 | +50 Tickets (JACKPOT!) |
| 🎬🎬🎬 | +2 Extra Spins |
| 💎💎 | +40 Tickets |
| 🎫🎫 | +20 Tickets |
| 🎬🎬 | +1 Extra Spin |
| 💎🎫🎫 | +30 Tickets |
| 💎🎫🎬 | +25 Tickets |
| 💎🎬🎬 | +15 Tickets |
| 🎫🎫🎬 | +15 Tickets |
| 🎫🎬🎬 | +5 Tickets |
| (any other) | +2 Tickets |

---

## 📊 Daily Quota

- **Free Spin**: 1 per day
- **Extra Spins**: 0-2 (earned from spins)
- **Max Total**: 3 spins per day
- **Reset**: Midnight UTC

---

## ✅ Valid Symbols

- `"gem"` - 💎
- `"ticket"` - 🎫
- `"play-icon"` - 🎬

---

## ❌ Error Responses

**No Spins Remaining**:
```json
{
  "success": false,
  "error": "No spins remaining today",
  "spinsRemaining": 0
}
```

**Invalid Symbol**:
```json
{
  "success": false,
  "error": "Invalid symbol"
}
```

**Missing Columns**:
```json
{
  "success": false,
  "error": "Missing column values"
}
```

---

## 🎮 Client Code Example

```typescript
// 1. Check spins
const status = await fetch('/api/games/spin-status', {
  headers: { 'Authorization': `Bearer ${token}` }
}).then(r => r.json());

if (status.spinsRemaining === 0) {
  alert('No spins remaining today!');
  return;
}

// 2. Spin wheel (client-side animation)
const result = spinWheelAnimation(); // { column1, column2, column3 }

// 3. Send result
const reward = await fetch('/api/games/spin-result', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify(result)
}).then(r => r.json());

// 4. Display reward
if (reward.success) {
  alert(`You won: ${reward.reward.label}`);
  updateBalance(reward.userBalance.tickets);
  updateSpinsRemaining(reward.userBalance.spinsRemaining);
}
```

---

## 📁 Files

- **Controller**: `src/modules/games/controller.ts`
- **Routes**: `src/modules/games/routes.ts`
- **Schema**: `prisma/schema.prisma`

---

## 🔗 Related Endpoints

- `POST /api/games/spin-wheel` - Old spin wheel (still available)
- `POST /api/games/trigger-jackpot` - Manual jackpot trigger
- `GET /api/games/jackpot-history` - Jackpot history
- `GET /api/games/recent-jackpots` - Recent winners

---

## 📚 Full Documentation

- `JACKPOT_MACHINE_API_REFERENCE.md` - Complete API reference
- `JACKPOT_MACHINE_TEST_GUIDE.md` - Testing guide
- `IMPLEMENTATION_SUMMARY.md` - Full implementation details

---

**Ready to integrate!** 🎰

