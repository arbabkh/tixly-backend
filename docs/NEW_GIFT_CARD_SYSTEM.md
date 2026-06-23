# NEW SIMPLIFIED GIFT CARD SYSTEM

## Overview
Complete redesign of the gift card system for simplicity and clarity. The new system uses 4 main tables instead of the previous complex structure.

---

## Database Schema

### 1. **Package** Table
Defines the gift card packages available for purchase with tickets.

```typescript
{
  id: string
  packageName: string        // "$5", "$10", "$20", "$50", "$100"
  value: float              // 5.00, 10.00, 20.00, 50.00, 100.00
  minTickets: int           // Required tickets to claim
  isActive: boolean
  description: string?
  imageUrl: string?
  createdAt: DateTime
  updatedAt: DateTime
}
```

**Current Packages:**
- $5   = 1,250 tickets
- $10  = 2,400 tickets  
- $20  = 5,600 tickets
- $50  = 10,500 tickets
- $100 = 19,500 tickets

---

### 2. **GiftCard** Table
Individual gift card codes (the actual redeemable cards).

```typescript
{
  id: string
  packageId: string          // Links to Package
  
  // ENCRYPTED FIELDS (AES-256)
  encryptedCode: string      // The gift card code
  encryptedPin: string?      // PIN (if applicable)
  encryptedUrl: string?      // Redeem URL (if applicable)
  
  // SECURITY
  codeHash: string          // SHA-256 hash (unique)
  pinHash: string?          // SHA-256 hash
  urlHash: string?          // SHA-256 hash
  salt: string              // Encryption salt
  iv: string                // Initialization vector
  keyVersion: int           // For key rotation
  
  // STATUS
  isUsed: boolean           // false = available, true = used
  
  // TIMESTAMPS
  createdAt: DateTime
  updatedAt: DateTime
  expiresAt: DateTime       // 1 year from creation
  
  // AUDIT
  createdBy: string?        // Admin who added it
  batchId: string?          // For bulk imports
}
```

---

### 3. **ClaimedPackage** Table
Records when a user claims a package (spends tickets to get a gift card).

```typescript
{
  id: string
  userId: string
  packageId: string
  giftCardId: string        // The specific gift card assigned (unique)
  
  ticketsSpent: int         // How many tickets were spent
  
  // SECURITY
  claimIP: string?
  userAgent: string?
  deviceId: string?
  
  // TIMESTAMPS
  claimedAt: DateTime
  expiresAt: DateTime       // 1 year
}
```

---

### 4. **RedeemedGiftCard** Table
Records when a user actually redeems/uses their gift card.

```typescript
{
  id: string
  userId: string
  giftCardId: string        // The gift card being redeemed (unique)
  
  // SECURITY
  redeemedIP: string?
  userAgent: string?
  deviceId: string?
  
  // TIMESTAMP
  redeemedAt: DateTime
}
```

---

### 5. **GiftCardAuditLog** Table
Comprehensive audit trail for all gift card operations.

```typescript
{
  id: string
  giftCardId: string?
  
  action: string            // "CREATE", "CLAIM", "REDEEM", "ACCESS", etc.
  actorType: string         // "USER", "ADMIN", "SYSTEM"
  actorId: string?
  
  ipAddress: string?
  userAgent: string?
  sessionId: string?
  deviceId: string?
  
  details: JSON?
  success: boolean
  errorMessage: string?
  
  timestamp: DateTime
}
```

---

## User Flow

### Step 1: Claim Package
1. User views available packages ($5, $10, $20, $50, $100)
2. User selects a package (e.g., $10)
3. System checks if user has enough tickets (2,400 for $10)
4. System finds an available gift card (isUsed = false) from that package
5. System creates `ClaimedPackage` record
6. System marks tickets as `usedForRedemption = true`
7. System marks gift card as `isUsed = true`
8. User now has the gift card assigned to them

### Step 2: View Claimed Cards
1. User goes to "My Gift Cards" page
2. System queries `ClaimedPackage` where `userId = user` and `NOT EXISTS RedeemedGiftCard`
3. System decrypts and shows: code, PIN, redeem URL
4. User can see all their unredeemed gift cards

### Step 3: Redeem Gift Card
1. User clicks "Redeem" button on a gift card
2. System opens the redeem URL in new tab
3. System creates `RedeemedGiftCard` record
4. System logs the redemption in audit log
5. Card is now marked as fully redeemed

---

## API Endpoints Needed

### 1. Get Available Packages
```
GET /api/packages
Response: List of all active packages with ticket costs
```

### 2. Claim a Package
```
POST /api/packages/:packageId/claim
Body: { }
Response: { claimedPackageId, giftCard: { code, pin, url }, expiresAt }
```

### 3. Get User's Claimed Cards
```
GET /api/gift-cards/claimed
Response: [ { id, package, code, pin, url, claimedAt, expiresAt } ]
```

### 4. Redeem Gift Card
```
POST /api/gift-cards/:giftCardId/redeem
Body: { }
Response: { success: true, redeemedAt }
```

### 5. Get Redemption History
```
GET /api/gift-cards/history
Response: [ { id, package, redeemedAt } ]
```

---

## Security Features

### 1. **Triple Layer Encryption**
- AES-256 encryption for all codes/PINs/URLs
- SHA-256 hashing for verification
- Unique salt and IV for each gift card

### 2. **Audit Logging**
- Every action is logged (create, claim, redeem, access)
- IP address, user agent, device tracking
- Success/failure tracking

### 3. **Expiration**
- All gift cards expire 1 year after creation
- Claimed packages expire 1 year after claiming

### 4. **One-to-One Relationships**
- Each ClaimedPackage has exactly one GiftCard
- Each RedeemedGiftCard has exactly one GiftCard
- Prevents double-spending

---

## Migration Summary

### Removed:
- ❌ GiftCard (old product definition)
- ❌ GiftCardCode (old code storage)
- ❌ GiftCardRedemption (old redemption tracking)
- ❌ GiftCardCategory enum
- ❌ GiftCardCodeStatus enum
- ❌ RedemptionStatus enum

### Added:
- ✅ Package (product definitions)
- ✅ GiftCard (simplified individual cards)
- ✅ ClaimedPackage (user claims)
- ✅ RedeemedGiftCard (user redemptions)
- ✅ Updated GiftCardAuditLog

### Data Cleanup:
- All old gift card data was deleted during migration
- Fresh start with new structure

---

## Next Steps

1. ✅ Database migrated
2. ✅ Packages seeded (5 packages)
3. ⏳ Create new GiftCardService with:
   - claimPackage()
   - getUserClaimedCards()
   - redeemGiftCard()
   - addGiftCards() (admin)
4. ⏳ Create API endpoints
5. ⏳ Update badge tracking (Gift Card Milestones)
6. ⏳ Add admin panel for managing gift cards

---

## Economics (1 ad = 1 ticket)

| Package | Tickets | Ad Views | Value |
|---------|---------|----------|-------|
| $5      | 1,250   | ~1,250   | $5    |
| $10     | 2,400   | ~2,400   | $10   |
| $20     | 5,600   | ~5,600   | $20   |
| $50     | 10,500  | ~10,500  | $50   |
| $100    | 19,500  | ~19,500  | $100  |

**Value per ad view**: ~$0.004 - $0.005

---

## Badge Integration

Gift Card Milestone badges need to track based on Package value:
- $5 Total Redeemed → "First Steps" badge
- $25 Total Redeemed → "Growing Wealth" badge  
- $100 Total Redeemed → "Big Spender" badge

Update BadgeService.checkGiftCardBadge() to:
```typescript
const totalRedeemed = await prisma.redeemedGiftCard.findMany({
  where: { userId },
  include: { giftCard: { include: { package: true } } }
});

const totalValue = totalRedeemed.reduce((sum, r) => 
  sum + r.giftCard.package.value, 0
);
```

---

## Status

🎉 **COMPLETED**
- Database schema created
- Migration applied successfully
- Packages seeded with correct economics
- All old data cleaned up

📝 **TODO**
- Create new GiftCardService
- Create API controllers
- Update badge tracking
- Create admin management interface
