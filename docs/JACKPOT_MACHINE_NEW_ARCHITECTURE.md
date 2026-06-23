# 🎰 Jackpot Machine - New Architecture

## 🎯 Your Concept

**Client-Side Spinning** → **Server-Side Validation & Reward**

```
User pulls trigger
    ↓
Client spins wheel (3 columns: play-icon, ticket, gem)
    ↓
Client sends result to server
    ↓
Server validates & decides reward
    ↓
Server returns reward to user
```

---

## 🏗️ Architecture Overview

### **Client Side** (Your App)
```
1. User pulls trigger
2. Spin animation starts (3 columns)
3. Each column randomly lands on: play-icon, ticket, or gem
4. Animation completes
5. Send result to server:
   {
     "column1": "ticket",
     "column2": "gem",
     "column3": "play-icon"
   }
```

### **Server Side** (Backend)
```
1. Receive spin result from client
2. Check daily spin count (max 3)
3. Validate result (optional - prevent cheating)
4. Determine reward based on combination
5. Award reward to user
6. Return result to client
```

---

## 📊 Reward Logic (Server-Side)

### **Possible Combinations** (3 columns)

```
Combination | Reward | Notes
────────────────────────────────────────
🎬🎬🎬     | +2 Extra Spins | Play-icon triple
🎫🎫🎫     | +50 Tickets | Ticket triple (JACKPOT!)
🎬🎬🎫     | +1 Extra Spin | 2 play-icons
🎬🎬🎬     | +2 Extra Spins | 2 play-icons (duplicate)
🎫🎫🎬     | +20 Tickets | 2 tickets
🎫🎫🎬     | +20 Tickets | 2 tickets (duplicate)
🎬🎫🎫     | +15 Tickets | 2 tickets
�🎬�🎫     | +1 Extra Spin | 2 play-icons (duplicate)
🎬🎬🎬     | +2 Extra Spins | 2 play-icons (duplicate)
🎬🎫🎫     | +15 Tickets | Mixed
🎬🎫🎬     | +5 Tickets | Mixed
🎫🎬🎫     | +15 Tickets | Mixed
🎫🎫🎬     | +20 Tickets | Mixed
🎬🎫🎬     | +5 Tickets | Mixed
🎬🎬🎫     | +1 Extra Spin | Mixed
(any other) | +2 Tickets | Consolation
```

---

## 🔄 API Endpoint

### **POST /api/games/spin-result**

**Request**:
```json
{
  "column1": "ticket",
  "column2": "gem",
  "column3": "play-icon"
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

**Response (Error)**:
```json
{
  "success": false,
  "error": "No spins available today"
}
```

---

## 🛡️ Server-Side Validation

### **What to Check**
1. ✅ User has spins available (max 3/day)
2. ✅ Combination is valid (only play-icon, ticket, gem)
3. ✅ User hasn't already spun today (prevent double-spin)
4. ✅ Reward matches combination (prevent cheating)

### **Optional: Anti-Cheat**
```typescript
// Validate combination is possible
const validSymbols = ['play-icon', 'ticket', 'gem'];
if (!validSymbols.includes(column1) || 
    !validSymbols.includes(column2) || 
    !validSymbols.includes(column3)) {
  return res.status(400).json({ error: 'Invalid combination' });
}
```

---

## 💾 Database Changes

### **New Table: SpinResult**
```prisma
model SpinResult {
  id          String   @id @default(uuid())
  userId      String
  column1     String   // 'play-icon', 'ticket', 'gem'
  column2     String
  column3     String
  rewardType  String   // 'TICKET', 'GEM', 'EXTRA_SPIN'
  rewardAmount Int
  isJackpot   Boolean  @default(false)
  createdAt   DateTime @default(now())
  user        User     @relation(fields: [userId], references: [id])
  
  @@index([userId, createdAt])
}
```

### **Update SpinQuota**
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
  spinResults     SpinResult[]  // NEW!
  
  @@unique([userId, date])
}
```

---

## 🎮 User Flow

### **Step 1: Check Spin Status**
```
GET /api/games/spin-status
← "You have 2 spins remaining"
```

### **Step 2: User Pulls Trigger**
```
Client spins wheel animation
Result: ticket, gem, play-icon
```

### **Step 3: Send Result to Server**
```
POST /api/games/spin-result
{
  "column1": "ticket",
  "column2": "gem",
  "column3": "play-icon"
}
```

### **Step 4: Server Processes**
```
1. Check spins available ✓
2. Validate combination ✓
3. Determine reward: +5 Tickets
4. Award tickets
5. Return result
```

### **Step 5: Client Shows Result**
```
Display: "You won 5 tickets!"
Update balance
Show spins remaining
```

---

## 🔧 Implementation Steps

### **1. Update Schema**
- Add SpinResult table
- Update SpinQuota with spinResults relation
- Add User relation

### **2. Create Reward Logic**
```typescript
function getRewardForCombination(col1, col2, col3) {
  // Check for triples first
  if (col1 === col2 && col2 === col3) {
    if (col1 === 'play-icon') return { type: 'EXTRA_SPIN', amount: 2 };
    if (col1 === 'ticket') return { type: 'TICKET', amount: 20 };
    if (col1 === 'gem') return { type: 'GEM', amount: 30, isJackpot: true };
  }
  
  // Check for pairs
  // ... more logic ...
  
  // Default consolation
  return { type: 'TICKET', amount: 2 };
}
```

### **3. Create Endpoint**
```typescript
export const spinResult = async (req, res) => {
  const userId = req.user.userId;
  const { column1, column2, column3 } = req.body;
  
  // Validate input
  // Check spins available
  // Get reward
  // Award reward
  // Return result
}
```

### **4. Update Routes**
```typescript
router.post('/spin-result', authenticateUser, spinResult);
```

---

## ✅ Advantages of This Architecture

1. **Client Controls Animation** - Smooth UX
2. **Server Controls Rewards** - Fair & secure
3. **Simple Validation** - Just check combination
4. **Flexible Rewards** - Easy to adjust
5. **Audit Trail** - All spins recorded
6. **Anti-Cheat** - Server validates result

---

## 📝 Probability Handling

**Client Side**:
- Random selection for each column
- Smooth animation
- Visual feedback

**Server Side**:
- Validates combination is valid
- Determines reward based on rules
- Awards reward
- Records in database

**No probability calculation on server** - just reward mapping!

---

**Status**: ✅ Architecture ready for implementation

