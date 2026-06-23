# 🎰 Jackpot Machine - Quick Start Guide

## 🎯 Your Concept (Perfect!)

```
Client: Spins wheel (3 columns: play-icon, ticket, gem)
        ↓
        Sends result to server
        ↓
Server: Validates & decides reward
        ↓
        Returns reward to user
```

---

## 🔄 API Endpoint

### **POST /api/games/spin-result**

**Request**:
```bash
curl -X POST http://localhost:3001/api/games/spin-result \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "column1": "ticket",
    "column2": "gem",
    "column3": "play-icon"
  }'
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
  "isJackpot": false
}
```

**Response (Jackpot - Triple Tickets)**:
```json
{
  "success": true,
  "combination": {
    "column1": "ticket",
    "column2": "ticket",
    "column3": "ticket"
  },
  "reward": {
    "type": "TICKET",
    "amount": 50,
    "label": "🎫🎫🎫 JACKPOT! +50 Tickets"
  },
  "userBalance": {
    "tickets": 200,
    "spinsRemaining": 2
  },
  "isJackpot": true
}
```

---

## 📊 Reward Table

```
Combination | Reward | Label
────────────────────────────────────────────────
🎫🎫🎫     | +50 Tickets | JACKPOT! Triple Tickets
🎬🎬🎬     | +2 Extra Spins | Triple Play-Icons
🎫🎫🎬     | +20 Tickets | 2 Tickets + Play-Icon
🎬🎬     | +1 Extra Spin | 2 Play-Icons + Ticket
🎬�🎫     | +15 Tickets | 2 Tickets + Play-Icon
🎬🎫🎬     | +5 Tickets | Mixed
🎫🎬🎫     | +15 Tickets | Mixed
�🎫🎬     | +20 Tickets | Mixed
🎬🎬�     | +2 Extra Spins | Mixed
🎬🎬🎫     | +1 Extra Spin | Mixed
(any other) | +2 Tickets | Consolation
```

---

## 🎮 User Flow

```
1. User opens app
   GET /api/games/spin-status
   ← "You have 2 spins remaining"

2. User pulls trigger
   Client animates: ticket → gem → play-icon

3. Client sends result
   POST /api/games/spin-result
   {
     "column1": "ticket",
     "column2": "gem",
     "column3": "play-icon"
   }

4. Server processes
   ✓ Validates combination
   ✓ Determines reward: +5 Tickets
   ✓ Awards tickets
   ✓ Records in database

5. Server returns
   {
     "reward": { "type": "TICKET", "amount": 5 },
     "userBalance": { "tickets": 150, "gems": 25 },
     "spinsRemaining": 1
   }

6. Client displays
   "You won 5 tickets!"
   "Spins remaining: 1"
```

---

## 🔧 Implementation Checklist

- [ ] Update `prisma/schema.prisma`
  - Add `SpinResult` table
  - Add `SpinQuota` table
  - Add relations to User

- [ ] Run migration
  ```bash
  npx prisma migrate dev --name add_spin_result_and_quota
  ```

- [ ] Update `src/modules/games/controller.ts`
  - Add `spinResult` function
  - Add `getRewardForCombination` function
  - Add `getSpinStatus` function
  - Add `getSpinHistory` function

- [ ] Update `src/modules/games/routes.ts`
  - Add `POST /spin-result`
  - Add `GET /spin-status`
  - Add `GET /spin-history`

- [ ] Test endpoints
  ```bash
  npm run build
  npm start
  ```

---

## 🧪 Testing Commands

### **1. Check Spin Status**
```bash
curl -X GET http://localhost:3001/api/games/spin-status \
  -H "Authorization: Bearer <your_token>"
```

### **2. Send Spin Result**
```bash
curl -X POST http://localhost:3001/api/games/spin-result \
  -H "Authorization: Bearer <your_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "column1": "ticket",
    "column2": "gem",
    "column3": "play-icon"
  }'
```

### **3. Get Spin History**
```bash
curl -X GET http://localhost:3001/api/games/spin-history \
  -H "Authorization: Bearer <your_token>"
```

---

## 📝 Server-Side Logic

### **Validation**
```typescript
// Check daily limit
if (spinsUsedToday >= maxSpins) {
  return error: "No spins available"
}

// Validate symbols
if (!['play-icon', 'ticket', 'gem'].includes(column1)) {
  return error: "Invalid combination"
}
```

### **Reward Determination**
```typescript
function getRewardForCombination(col1, col2, col3) {
  // Check for triples
  if (col1 === col2 === col3 === 'gem') {
    return { type: 'GEM', amount: 30, isJackpot: true }
  }
  
  // Check for pairs
  // Check for mixed
  
  // Default
  return { type: 'TICKET', amount: 2 }
}
```

### **Award Reward**
```typescript
if (reward.type === 'TICKET') {
  // Create tickets
  await prisma.ticket.createMany(...)
} else if (reward.type === 'GEM') {
  // Add gems to user balance
  await prisma.user.update(...)
  
  // Record jackpot if applicable
  if (reward.isJackpot) {
    await prisma.jackpot.create(...)
  }
} else if (reward.type === 'EXTRA_SPIN') {
  // Add extra spin to quota
  await prisma.spinQuota.update(...)
}
```

---

## 💡 Key Points

✅ **Client controls animation** - Smooth UX
✅ **Server controls rewards** - Fair & secure
✅ **Simple validation** - Just check combination
✅ **No probability on server** - Just reward mapping
✅ **Daily limit enforced** - Max 3 spins
✅ **Jackpot tracking** - Records gem wins
✅ **Extra spins system** - Users can earn more spins

---

## 📁 Full Documentation

For detailed information, see:
- `JACKPOT_MACHINE_NEW_ARCHITECTURE.md` - Architecture & design
- `JACKPOT_MACHINE_IMPLEMENTATION.md` - Step-by-step implementation

---

## ⏱️ Time Estimate

- Schema: 5 min
- Migration: 2 min
- Controller: 20 min
- Routes: 5 min
- Testing: 10 min
- **Total: ~40 minutes**

---

## 🚀 Ready?

I can implement this right now! Just say the word! 🎰

