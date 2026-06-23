# 🚀 Package Claim Web Service - Quick Reference

## 📌 Two Main Endpoints

### **1️⃣ GET /api/packages** (Public)
```bash
curl -X GET http://localhost:3001/api/packages
```

**Returns**:
```json
{
  "success": true,
  "packages": [
    {
      "id": "pkg-123",
      "packageName": "$5",
      "value": 5.00,
      "minTickets": 100,
      "availableCount": 45,
      "isAvailable": true
    }
  ]
}
```

---

### **2️⃣ POST /api/packages/:packageId/claim** (Protected)
```bash
curl -X POST http://localhost:3001/api/packages/pkg-123/claim \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"deviceId": "device-123"}'
```

**Returns**:
```json
{
  "success": true,
  "claimedPackageId": "claim-789",
  "package": { "id": "pkg-123", "packageName": "$5", "value": 5.00 },
  "giftCard": {
    "code": "AMAZON-GIFT-CODE-XYZ123",
    "pin": "1234",
    "url": "https://amazon.com/redeem"
  },
  "claimedAt": "2025-10-21T10:30:00Z",
  "expiresAt": "2026-10-21T10:30:00Z"
}
```

---

## 🔍 What Gets Sent

### **GET /api/packages**
| Item | Sent? |
|------|-------|
| Authentication | ❌ No |
| Body | ❌ No |
| Query params | ❌ No |

### **POST /api/packages/:packageId/claim**
| Item | Sent? | Example |
|------|-------|---------|
| Authentication | ✅ Yes | `Authorization: Bearer token` |
| packageId | ✅ Yes | In URL: `/packages/pkg-123/claim` |
| deviceId | ❌ Optional | `{"deviceId": "device-123"}` |
| IP Address | ✅ Auto | Captured from request |
| User Agent | ✅ Auto | Captured from headers |

---

## 📤 What Gets Returned

### **Success (200 OK)**
```json
{
  "success": true,
  "claimedPackageId": "claim-789",
  "package": { ... },
  "giftCard": {
    "code": "ACTUAL-GIFT-CODE",
    "pin": "1234",
    "url": "https://redeem-url"
  },
  "claimedAt": "2025-10-21T10:30:00Z",
  "expiresAt": "2026-10-21T10:30:00Z"
}
```

### **Error (400 Bad Request)**
```json
{
  "success": false,
  "message": "Insufficient tickets. Need 100, have 50"
}
```

---

## 🎯 Common Scenarios

### **Scenario 1: User Has Enough Tickets**
```
1. GET /api/packages → Shows "$5 (100 tickets needed)"
2. User has 150 tickets
3. POST /api/packages/pkg-123/claim
4. ✅ Success! Returns gift card code
5. 100 tickets marked as used
6. 50 tickets remain available
```

### **Scenario 2: User Doesn't Have Enough Tickets**
```
1. GET /api/packages → Shows "$5 (100 tickets needed)"
2. User has 50 tickets
3. POST /api/packages/pkg-123/claim
4. ❌ Error: "Insufficient tickets. Need 100, have 50"
5. No tickets used
6. No gift card claimed
```

### **Scenario 3: No Gift Cards Available**
```
1. GET /api/packages → Shows "$5 (0 available)"
2. User has 100 tickets
3. POST /api/packages/pkg-123/claim
4. ❌ Error: "No gift cards available"
5. No tickets used
6. No gift card claimed
```

---

## 🔐 Security Captured

Every claim is logged with:
- ✅ User ID
- ✅ IP Address
- ✅ User Agent (browser/device)
- ✅ Device ID
- ✅ Timestamp
- ✅ Success/Failure status

---

## 💾 Database Changes

### **After Successful Claim**:

**Ticket Table**:
```
BEFORE: 100 tickets with usedForRedemption = false
AFTER:  100 tickets with usedForRedemption = true
        (oldest 100 tickets marked as used)
```

**GiftCard Table**:
```
BEFORE: isUsed = false
AFTER:  isUsed = true
```

**ClaimedPackage Table**:
```
NEW RECORD:
- userId: user-123
- packageId: pkg-123
- giftCardId: card-456
- ticketsSpent: 100
- claimedAt: now
- expiresAt: now + 1 year
```

**GiftCardAuditLog Table**:
```
NEW RECORD:
- action: 'CLAIM'
- success: true
- ipAddress: 192.168.1.1
- userAgent: Mozilla/5.0...
- deviceId: device-123
```

---

## ⏰ Expiration

- **Claim expires**: 1 year from claim date
- **If expired**: User can't access gift card code
- **But**: Tickets are already spent (can't get them back)

---

## 🔗 Related Endpoints

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/packages` | GET | List all packages |
| `/api/packages/:id/claim` | POST | Claim a package |
| `/api/gift-cards/claimed` | GET | View claimed cards |
| `/api/gift-cards/:id/redeem` | POST | Mark as redeemed |
| `/api/gift-cards/history` | GET | View redemption history |

---

## ✅ Checklist for Integration

- [ ] User can view packages with `GET /api/packages`
- [ ] User can claim package with `POST /api/packages/:id/claim`
- [ ] Gift card code is displayed to user
- [ ] User can copy code and redeem on Amazon
- [ ] Tickets are deducted from user's balance
- [ ] Claimed package expires in 1 year
- [ ] Error messages are user-friendly
- [ ] All claims are logged for audit trail

---

**Status**: ✅ Quick reference complete

