# 🎰 Jackpot Machine - Tickets Only (Updated)

## ✅ Updated Architecture

**No Gems!** All rewards are now **TICKETS ONLY**

```
User pulls trigger
    ↓
Client spins wheel (3 columns: play-icon, ticket, play-icon)
    ↓
Client sends result to server
    ↓
Server validates & decides TICKET reward
    ↓
Server returns reward to user
```

---

## 🎯 Reward Structure (Tickets Only)

### **Triples**
```
🎫🎫🎫 → +50 Tickets (JACKPOT!)
🎬🎬🎬 → +2 Extra Spins
```

### **Pairs**
```
🎫🎫🎬 → +20 Tickets
🎬🎬🎫 → +1 Extra Spin
```

### **Mixed (2 Tickets)**
```
🎬🎫🎫 → +15 Tickets
🎫🎬🎫 → +15 Tickets
```

### **Mixed (1 Ticket)**
```
🎬🎫🎬 → +5 Tickets
🎫🎬🎬 → +5 Tickets
```

### **Consolation**
```
(any other) → +2 Tickets
```

---

## 🔄 API Endpoint

### **POST /api/games/spin-result**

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
  "isJackpot": false
}
```

**Response (Jackpot)**:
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

## 💾 Database Changes

### **SpinResult Table**
```prisma
model SpinResult {
  id          String   @id @default(uuid())
  userId      String
  column1     String   // 'play-icon', 'ticket'
  column2     String
  column3     String
  rewardType  String   // Always 'TICKET' or 'EXTRA_SPIN'
  rewardAmount Int
  isJackpot   Boolean  @default(false)
  createdAt   DateTime @default(now())
  user        User     @relation(fields: [userId], references: [id])
  
  @@index([userId, createdAt])
}
```

### **SpinQuota Table**
```prisma
model SpinQuota {
  id              String   @id @default(uuid())
  userId          String
  date            DateTime
  freeSpinUsed    Boolean  @default(false)
  extraSpins      Int      @default(0)
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  user            User     @relation(fields: [userId], references: [id])
  spinResults     SpinResult[]
  
  @@unique([userId, date])
}
```

---

## 🎮 User Flow

```
1. GET /api/games/spin-status
   ← "You have 2 spins remaining"

2. User pulls trigger
   Client spins: ticket → play-icon → ticket

3. POST /api/games/spin-result
   {
     "column1": "ticket",
     "column2": "play-icon",
     "column3": "ticket"
   }

4. Server processes
   ✓ Validates combination
   ✓ Determines reward: +15 Tickets
   ✓ Creates 15 tickets for user
   ✓ Records in database

5. Server returns
   {
     "reward": { "type": "TICKET", "amount": 15 },
     "userBalance": { "tickets": 150 },
     "spinsRemaining": 1
   }

6. Client displays
   "You won 15 tickets!"
   "Spins remaining: 1"
```

---

## 🔧 Reward Logic (Simplified)

```typescript
function getRewardForCombination(col1, col2, col3) {
  // Check for triples
  if (col1 === col2 === col3 === 'ticket') {
    return { type: 'TICKET', amount: 50, isJackpot: true };
  }
  if (col1 === col2 === col3 === 'play-icon') {
    return { type: 'EXTRA_SPIN', amount: 2, isJackpot: false };
  }

  // Check for pairs
  const ticketCount = [col1, col2, col3].filter(c => c === 'ticket').length;
  const playIconCount = [col1, col2, col3].filter(c => c === 'play-icon').length;

  if (playIconCount === 2) {
    return { type: 'EXTRA_SPIN', amount: 1, isJackpot: false };
  }
  
  if (ticketCount === 2) {
    return { type: 'TICKET', amount: 20, isJackpot: false };
  }

  // Mixed combinations
  if (ticketCount === 2 && playIconCount === 1) {
    return { type: 'TICKET', amount: 15, isJackpot: false };
  }

  if (ticketCount === 1 && playIconCount === 2) {
    return { type: 'TICKET', amount: 5, isJackpot: false };
  }

  // Default
  return { type: 'TICKET', amount: 2, isJackpot: false };
}
```

---

## ✨ Key Changes

✅ **No Gems** - All rewards are tickets
✅ **Simpler Logic** - Only 2 symbols (play-icon, ticket)
✅ **Cleaner Code** - No gem handling
✅ **Consistent** - All rewards use same currency
✅ **Jackpot** - Triple tickets = +50 tickets

---

## 📁 Updated Documents

All documents have been updated to remove gems:
- `JACKPOT_MACHINE_NEW_ARCHITECTURE.md`
- `JACKPOT_MACHINE_IMPLEMENTATION.md`
- `JACKPOT_MACHINE_SUMMARY.md`
- `JACKPOT_MACHINE_QUICK_START.md`

---

## 🚀 Ready to Implement?

All documentation is updated and ready! Let me know when you want to start! 🎰

