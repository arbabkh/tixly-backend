# 🌐 Package Claim Web Service - Complete Specification

## 📋 API Endpoints

### **1. GET /api/packages**
Get all available packages

**Authentication**: ❌ Public (no auth required)

**Request**:
```
GET /api/packages
```

**Response** (200 OK):
```json
{
  "success": true,
  "packages": [
    {
      "id": "pkg-123",
      "packageName": "$5",
      "value": 5.00,
      "minTickets": 100,
      "description": "Amazon $5 Gift Card",
      "imageUrl": "/images/packages/amazon-5.png",
      "isActive": true,
      "createdAt": "2025-10-21T10:00:00Z",
      "updatedAt": "2025-10-21T10:00:00Z",
      "availableCount": 45,
      "isAvailable": true
    },
    {
      "id": "pkg-456",
      "packageName": "$10",
      "value": 10.00,
      "minTickets": 200,
      "description": "Amazon $10 Gift Card",
      "imageUrl": "/images/packages/amazon-10.png",
      "isActive": true,
      "createdAt": "2025-10-21T10:00:00Z",
      "updatedAt": "2025-10-21T10:00:00Z",
      "availableCount": 0,
      "isAvailable": false
    }
  ]
}
```

---

### **2. POST /api/packages/:packageId/claim**
Claim a package (spend tickets to get gift card)

**Authentication**: ✅ Required (JWT token)

**Request**:
```json
POST /api/packages/pkg-123/claim
Content-Type: application/json
Authorization: Bearer <access_token>

{
  "deviceId": "device-fingerprint-abc123"
}
```

**Request Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| packageId | URL param | ✅ Yes | Package ID to claim |
| deviceId | Body | ❌ No | Device fingerprint for security |

**Response** (200 OK - Success):
```json
{
  "success": true,
  "claimedPackageId": "claim-789",
  "package": {
    "id": "pkg-123",
    "packageName": "$5",
    "value": 5.00,
    "minTickets": 100,
    "description": "Amazon $5 Gift Card",
    "imageUrl": "/images/packages/amazon-5.png",
    "isActive": true
  },
  "giftCard": {
    "code": "AMAZON-GIFT-CODE-XYZ123",
    "pin": "1234",
    "url": "https://amazon.com/redeem?code=XYZ123"
  },
  "claimedAt": "2025-10-21T10:30:00Z",
  "expiresAt": "2026-10-21T10:30:00Z"
}
```

**Response** (400 Bad Request - Error):
```json
{
  "success": false,
  "message": "Insufficient tickets. Need 100, have 50"
}
```

**Possible Errors**:
| Error Message | Cause |
|---------------|-------|
| "Package not available" | Package doesn't exist or is inactive |
| "Insufficient tickets. Need X, have Y" | User doesn't have enough tickets |
| "No gift cards available" | All gift cards for this package are used/expired |
| "Failed to claim package" | Server error |

---

## 🔄 Request/Response Flow

### **Step 1: Client Gets Packages**
```
GET /api/packages
↓
Returns list of available packages with availableCount
```

### **Step 2: Client Displays Packages**
```
Show packages with:
- Package name ($5, $10, etc.)
- Required tickets
- Available count
- "Claim" button (disabled if availableCount = 0)
```

### **Step 3: User Clicks Claim**
```
POST /api/packages/:packageId/claim
{
  "deviceId": "device-fingerprint"
}
```

### **Step 4: Server Validates & Claims**
```
1. Check package exists and is active
2. Check user has enough tickets
3. Check gift cards available
4. Mark tickets as used (FIFO)
5. Mark gift card as used
6. Create ClaimedPackage record
7. Create audit log
8. Decrypt and return gift card details
```

### **Step 5: Return Gift Card Code**
```
{
  "success": true,
  "giftCard": {
    "code": "AMAZON-GIFT-CODE-XYZ123",
    "pin": "1234",
    "url": "https://amazon.com/redeem"
  },
  "expiresAt": "2026-10-21T10:30:00Z"
}
```

---

## 🔐 Security Features

### **Encryption**
- Gift card codes are **AES-256-GCM encrypted**
- Each card has unique salt and IV
- Decrypted only when claimed or viewed

### **Audit Trail**
- Every claim is logged with:
  - User ID
  - IP address
  - User agent (browser/device)
  - Device ID
  - Timestamp
  - Success/failure status

### **Transaction Safety**
- All-or-nothing: if any step fails, entire claim is rolled back
- No tickets lost if claim fails

### **FIFO Tickets**
- Oldest tickets are used first (fairness)
- Prevents gaming the system

---

## 📊 Data Captured

### **On Successful Claim**:
```
ClaimedPackage:
- userId
- packageId
- giftCardId
- ticketsSpent
- claimIP
- userAgent
- deviceId
- claimedAt
- expiresAt (1 year)

GiftCardAuditLog:
- giftCardId
- action: 'CLAIM'
- actorType: 'USER'
- actorId: userId
- ipAddress
- userAgent
- deviceId
- success: true
```

### **On Failed Claim**:
```
GiftCardAuditLog:
- action: 'CLAIM'
- success: false
- errorMessage: "Insufficient tickets..."
```

---

## ⏰ Expiration

- **Claim expires in**: 1 year from claim date
- **Gift card expires in**: 1 year from creation
- **If claim expires**: User loses access to gift card code
- **But**: Tickets are already spent (marked as used)

---

## 🔗 Related Endpoints

### **View Claimed Cards**
```
GET /api/gift-cards/claimed
Returns all claimed but not-yet-redeemed gift cards
```

### **Redeem Gift Card**
```
POST /api/gift-cards/:giftCardId/redeem
Marks gift card as redeemed
```

### **View Redemption History**
```
GET /api/gift-cards/history
Returns all redeemed gift cards
```

---

## 💡 Example Usage Flow

```
1. User opens app
   GET /api/packages
   → Shows: "$5 (100 tickets) - 45 available"

2. User clicks "Claim $5"
   POST /api/packages/pkg-123/claim
   → Returns: "AMAZON-GIFT-CODE-XYZ123"

3. User sees gift card code
   → Can copy code and redeem on Amazon

4. User clicks "Mark as Redeemed"
   POST /api/gift-cards/card-456/redeem
   → Marks as redeemed in system

5. User views history
   GET /api/gift-cards/history
   → Shows: "$5 redeemed on 2025-10-21"
```

---

**Status**: ✅ Complete specification documented

