# 📚 Invite Code API Reference

## Base URL
```
https://be.coraffle.com/api
```

---

## 🎯 Apply Invite Code (NEW)

### Endpoint
```
POST /invites/apply-code
```

### Authentication
**Required** - Bearer token in Authorization header

### Request

**Headers:**
```
Authorization: Bearer {accessToken}
Content-Type: application/json
```

**Body:**
```json
{
  "inviteCode": "AC242F"
}
```

**Parameters:**
| Name | Type | Required | Description |
|------|------|----------|-------------|
| inviteCode | string | Yes | 6-character alphanumeric code (e.g., "AC242F") |

### Response

**Success (200):**
```json
{
  "success": true,
  "message": "Invite code applied successfully",
  "ticketsAwarded": 25
}
```

**Error - Invalid Code (400):**
```json
{
  "success": false,
  "error": "Failed to apply invite code",
  "message": "Invite code not found"
}
```

**Error - Already Has Referral (400):**
```json
{
  "success": false,
  "error": "Failed to apply invite code",
  "message": "User already has a referral"
}
```

**Error - Code Expired (400):**
```json
{
  "success": false,
  "error": "Failed to apply invite code",
  "message": "Invite code has expired"
}
```

**Error - Unauthorized (401):**
```json
{
  "error": "Unauthorized"
}
```

**Error - Server Error (500):**
```json
{
  "success": false,
  "error": "Failed to apply invite code",
  "message": "Unknown error"
}
```

### Example Request

```bash
curl -X POST https://be.coraffle.com/api/invites/apply-code \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "inviteCode": "AC242F"
  }'
```

### Example Response

```json
{
  "success": true,
  "message": "Invite code applied successfully",
  "ticketsAwarded": 25
}
```

---

## 📋 Related Endpoints

### Generate Invite Code

```
POST /invites/generate-code
```

**Authentication:** Required

**Response:**
```json
{
  "success": true,
  "code": "AC242F",
  "createdAt": "2025-11-03T10:00:00Z",
  "expiresAt": "2026-11-03T10:00:00Z",
  "usageCount": 0
}
```

---

### Get My Invite Code

```
GET /invites/my-code
```

**Authentication:** Required

**Response:**
```json
{
  "success": true,
  "code": "AC242F",
  "createdAt": "2025-11-03T10:00:00Z",
  "expiresAt": "2026-11-03T10:00:00Z",
  "usageCount": 5
}
```

---

### Get Referral Statistics

```
GET /invites/stats
```

**Authentication:** Required

**Response:**
```json
{
  "success": true,
  "totalReferrals": 5,
  "totalTicketsEarned": 125,
  "code": "AC242F",
  "codeUsageCount": 5
}
```

---

### Get Referral List

```
GET /invites/referrals
```

**Authentication:** Required

**Response:**
```json
{
  "success": true,
  "referrals": [
    {
      "id": "referral_id_1",
      "refereeId": "user_id_1",
      "refereeName": "John Doe",
      "refereeEmail": "john@example.com",
      "status": "COMPLETED",
      "completedAt": "2025-11-03T10:00:00Z"
    },
    {
      "id": "referral_id_2",
      "refereeId": "user_id_2",
      "refereeName": "Jane Smith",
      "refereeEmail": "jane@example.com",
      "status": "COMPLETED",
      "completedAt": "2025-11-02T15:30:00Z"
    }
  ],
  "count": 2
}
```

---

### Validate Invite Code (Public)

```
GET /invites/validate/:code
```

**Authentication:** Not required

**Parameters:**
| Name | Type | Required | Description |
|------|------|----------|-------------|
| code | string | Yes | Invite code to validate (path parameter) |

**Response - Valid:**
```json
{
  "success": true,
  "valid": true,
  "code": "AC242F"
}
```

**Response - Invalid:**
```json
{
  "success": false,
  "valid": false,
  "message": "Invite code not found or expired"
}
```

**Example:**
```bash
curl https://be.coraffle.com/api/invites/validate/AC242F
```

---

## 🔐 Authentication

All authenticated endpoints require a Bearer token in the Authorization header:

```
Authorization: Bearer {accessToken}
```

Get the access token from signup/login response:

```bash
curl -X POST https://be.coraffle.com/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "password123"
  }'
```

Response includes `accessToken`:
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "...",
  "user": { ... }
}
```

---

## ⚠️ Error Codes

| Code | Status | Meaning |
|------|--------|---------|
| 200 | OK | Request successful |
| 400 | Bad Request | Invalid input or validation error |
| 401 | Unauthorized | Missing or invalid authentication |
| 500 | Server Error | Internal server error |

---

## 📊 Validation Rules

**Invite Code Format:**
- Length: Exactly 6 characters
- Characters: Alphanumeric (A-Z, 0-9)
- Case: Insensitive (converted to uppercase)
- Example: `AC242F`, `XY1234`

**Code Status:**
- Must be active (`isActive: true`)
- Must not be expired (expiration date > now)
- Must exist in database

**User Status:**
- Must be authenticated
- Must not already have a referral
- Can apply code anytime after signup

---

## 🎁 Rewards

When invite code is successfully applied:

**Referrer (Code Creator):**
- +25 tickets
- Source: `REFERRAL`
- Referral count incremented

**Referee (User Applying Code):**
- +25 tickets
- Source: `REFERRAL_SIGNUP`
- Total: 2 (signup) + 25 (referral) = 27 tickets

---

## 📝 Rate Limiting

Currently no rate limiting on invite code endpoints. Consider implementing:
- Max 1 code application per user
- Max 10 code validations per minute per IP
- Max 5 code generations per user per day

---

## 🔄 Flow Diagram

```
User Signs Up
    ↓
Gets 2 tickets (SIGNUP_BONUS)
    ↓
[Optional] Apply Invite Code
    ↓
Validate Code
    ├─ Valid → Create Referral
    │          Award 25 tickets to both
    │          Return success
    └─ Invalid → Return error
```

---

## 💡 Implementation Tips

1. **Always validate code format client-side**
   ```javascript
   const isValid = /^[A-Z0-9]{6}$/.test(code);
   ```

2. **Convert to uppercase before sending**
   ```javascript
   const normalizedCode = code.toUpperCase();
   ```

3. **Handle all error responses**
   ```javascript
   if (!response.ok) {
     const error = await response.json();
     console.error(error.message);
   }
   ```

4. **Show loading state during request**
   ```javascript
   setLoading(true);
   // ... make request
   setLoading(false);
   ```

5. **Refresh user data after success**
   ```javascript
   // Fetch updated user data to show new ticket count
   const updatedUser = await fetchUserData();
   ```

---

## 📞 Support

For implementation help, see:
- `INVITE_CODE_CLIENT_GUIDE.md` - Client implementation examples
- `INVITE_CODE_SEPARATE_ENDPOINT.md` - Complete documentation
- `INVITE_CODE_IMPLEMENTATION_SUMMARY.md` - Overview of changes

