# 📦 Package Claim Flow - What Happens

## 🎯 Overview

When a user claims a package (e.g., "$5 Amazon Gift Card"), here's the complete flow:

---

## 📋 Step-by-Step Process

### **1. User Initiates Claim**
```
POST /api/packages/:packageId/claim
```

**Request**:
```json
{
  "deviceId": "device-fingerprint-123"
}
```

---

### **2. Validation Checks**
The system checks:
- ✅ Package exists and is active
- ✅ User has enough tickets (e.g., needs 100 tickets for $5 package)
- ✅ Gift cards are available for this package
- ✅ Gift card hasn't expired

**If any check fails**: Returns error
```json
{
  "success": false,
  "message": "Insufficient tickets. Need 100, have 50"
}
```

---

### **3. Database Transaction (All-or-Nothing)**

Inside a transaction:

#### **Step 3a: Mark Tickets as Used**
```typescript
// Find oldest N tickets (FIFO)
const ticketsToUse = await tx.ticket.findMany({
  where: { userId, usedForRedemption: false },
  take: pkg.minTickets,  // e.g., 100
  orderBy: { createdAt: 'asc' }
});

// Mark them as used
await tx.ticket.updateMany({
  where: { id: { in: ticketsToUse.map(t => t.id) } },
  data: { usedForRedemption: true }
});
```

#### **Step 3b: Mark Gift Card as Used**
```typescript
await tx.giftCard.update({
  where: { id: availableCard.id },
  data: { isUsed: true }
});
```

#### **Step 3c: Create ClaimedPackage Record**
```typescript
const claimedPackage = await tx.claimedPackage.create({
  data: {
    userId,
    packageId,
    giftCardId: availableCard.id,
    ticketsSpent: pkg.minTickets,  // e.g., 100
    claimIP: ipAddress,
    userAgent: userAgent,
    deviceId: deviceId,
    expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)  // 1 year
  }
});
```

#### **Step 3d: Create Audit Log**
```typescript
await tx.giftCardAuditLog.create({
  data: {
    giftCardId: availableCard.id,
    action: 'CLAIM',
    actorType: 'USER',
    actorId: userId,
    ipAddress,
    userAgent,
    deviceId,
    details: { packageId, packageName, ticketsSpent },
    success: true
  }
});
```

---

### **4. Decrypt Gift Card Details**
```typescript
const code = decrypt(giftCard.encryptedCode, salt, iv);
const pin = decrypt(giftCard.encryptedPin, salt, iv);
const url = decrypt(giftCard.encryptedUrl, salt, iv);
```

---

### **5. Return Success Response**
```json
{
  "success": true,
  "claimedPackageId": "claim-123",
  "package": {
    "id": "pkg-123",
    "packageName": "$5",
    "value": 5.00,
    "minTickets": 100
  },
  "giftCard": {
    "code": "AMAZON-GIFT-CODE-123",
    "pin": "1234",
    "url": "https://amazon.com/redeem"
  },
  "claimedAt": "2025-10-21T10:30:00Z",
  "expiresAt": "2026-10-21T10:30:00Z"
}
```

---

## 📊 Database Changes After Claim

### **Tickets Table**
```
BEFORE:
- User has 150 tickets (usedForRedemption: false)

AFTER:
- 100 tickets marked as usedForRedemption: true
- 50 tickets remain usedForRedemption: false
```

### **GiftCard Table**
```
BEFORE:
- isUsed: false

AFTER:
- isUsed: true
```

### **ClaimedPackage Table**
```
NEW RECORD CREATED:
- userId: user-123
- packageId: pkg-123
- giftCardId: card-456
- ticketsSpent: 100
- claimedAt: now
- expiresAt: now + 1 year
```

### **GiftCardAuditLog Table**
```
NEW RECORD CREATED:
- action: 'CLAIM'
- success: true
- timestamp: now
```

---

## 🔄 Next Steps (After Claiming)

### **User Can Now:**
1. **View claimed package**: `GET /api/gift-cards/claimed`
2. **Redeem gift card**: `POST /api/gift-cards/:giftCardId/redeem`
   - This marks it as redeemed in `RedeemedGiftCard` table
   - User can then use the code/PIN/URL to get the actual gift card

---

## ⏰ Expiration

- **Claim expires in**: 1 year
- **If not redeemed within 1 year**: User loses access to the gift card code
- **But**: The tickets are already spent (marked as used)

---

## 🔒 Security Features

1. **Encryption**: Gift card codes/PINs are AES-256 encrypted
2. **Audit Trail**: Every claim is logged with IP, device, user agent
3. **Transaction**: All-or-nothing - if any step fails, everything rolls back
4. **FIFO Tickets**: Oldest tickets are used first (fairness)
5. **One-to-One**: Each claim gets exactly one gift card

---

## ❌ Possible Errors

| Error | Cause |
|-------|-------|
| "Package not available" | Package doesn't exist or is inactive |
| "Insufficient tickets" | User doesn't have enough tickets |
| "No gift cards available" | All gift cards for this package are used/expired |
| "Already redeemed" | User already redeemed this gift card |

---

**Status**: ✅ Complete flow documented

