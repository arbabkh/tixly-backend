# 📮 Vinty API - Postman Collection Documentation

## Overview

This comprehensive Postman collection provides complete API testing for **Vinty**, a daily spin wheel lottery platform with jackpot system, gift cards, and user management. The collection includes 70+ endpoints organized into logical folders with automated token management and environment variables.

## 🚀 Quick Setup

### 1. Import Collection & Environment

1. **Import Collection**: Import `Vinty_API.postman_collection.json`
2. **Import Environment**: Import `Vinty_API.postman_environment.json`
3. **Select Environment**: Choose "Vinty API Environment" in Postman

### 2. Update Environment Variables

Before testing, update these key variables in your environment:

```json
{
  "base_url": "http://localhost:3001",  // Your server URL
  "admin_email": "admin@vinty.com",     // Your admin email
  "admin_password": "admin123",         // Your admin password
  "test_email": "testuser@vinty.com",   // Test user email
  "test_password": "testpass123"        // Test user password
}
```

### 3. Create Test Admin User

Run this script to create an admin user:

```bash
cd /home/tixly/tixly-backend
npx ts-node scripts/create-admin.ts
```

## 📁 Collection Structure

### 🔐 Authentication (9 endpoints)
Complete user authentication system with OAuth support:

- **Register User** - Create new user account
- **Login User** - Standard email/password login (auto-saves tokens)
- **Refresh Token** - Renew access token
- **Google Sign In** - OAuth with Google
- **Apple Sign In** - OAuth with Apple
- **Forgot Password** - Send reset OTP
- **Verify Password Reset OTP** - Complete password reset
- **Change Password** - Update password for authenticated user
- **Logout** - Invalidate tokens

### 👤 User Management (10 endpoints)
User profile and account management:

- **Get User Profile** - Basic user information
- **Get Detailed Profile** - Full profile with statistics
- **Daily Reward Check** - Claim daily login streaks
- **Update Username** - Change username
- **Update Password** - Change password
- **Upload Avatar** - Profile image upload
- **Get User History** - Complete activity history
- **Get Ad History** - Ad viewing records
- **Create Ad View & Reward** - Record ad watch
- **Gain XP** - Add experience points

### 🔔 Notifications & Preferences (8 endpoints)
Comprehensive notification system:

- **Get Notification Preferences** - Current settings
- **Update Notification Preferences** - Bulk preference update
- **Update Email Notifications** - Email-only toggle
- **Update Push Notifications** - Push-only toggle
- **Register Device for Push** - FCM device registration
- **Unregister Device** - Remove device from notifications
- **Get Notification History** - User's notification feed
- **Mark Notification as Read** - Update read status

### 🗑️ Account Deletion (2 endpoints)
Apple App Store compliance features:

- **Get Account Deletion Info** - Preview deletion impact
- **Delete User Account** - Permanent account removal

### 🎰 Games & Jackpots (4 endpoints)
Core gaming mechanics with jackpot system:

- **Daily Spin Wheel** - Daily reward spin (includes gem jackpots)
- **Trigger Manual Jackpot** - Admin jackpot award
- **Get Jackpot History** - User's jackpot wins with stats
- **Get Recent Jackpots (Public)** - Platform-wide jackpot feed

### 🎫 Tickets & Ads (3 endpoints)
Ticket economy and ad system:

- **Get User Tickets** - Available ticket count
- **Watch Ad for Tickets** - Ad viewing rewards
- **Get Ad Missions** - Available ad challenges

### 🏆 Lotteries (4 endpoints)
Multi-tier lottery system:

- **Get Available Lotteries** - Active lottery instances
- **Enter Lottery** - Join with tickets (Bronze/Silver/Gold/Platinum)
- **Get Recent Winners** - Lottery winner feed
- **Get Lottery Participants** - Entry list for specific lottery

### 🎯 Missions (4 endpoints)
Achievement and mission system:

- **Get All Missions** - Daily/Weekly/Continuous missions
- **Claim Mission Reward** - Collect completed mission rewards
- **Update Mission Progress** - Track activity progress
- **Get Daily Stats** - User mission statistics

### 🏅 Leaderboard (3 endpoints)
Competitive ranking system:

- **Get Main Leaderboard** - User rankings by period
- **Get Leaderboard Stats** - Platform statistics
- **Get Top Performers** - Category-specific leaders

### 💳 Gift Cards (3 endpoints)
Ultra-secure real money gift card system:

- **Get Available Gift Cards** - Country-specific gift cards
- **Redeem Gift Card** - Exchange gems for gift cards
- **Get My Redemptions** - User's redemption history

### 💰 Withdrawals (2 endpoints)
Gem-to-money conversion system:

- **Request Withdrawal** - Convert gems to PayPal/bank
- **Get My Withdrawals** - Withdrawal request history

### 👑 Admin Panel (9 endpoints)
Complete administrative control:

- **Admin Login** - Admin authentication (auto-saves admin token)
- **Get Dashboard Stats** - Platform overview
- **Get All Users** - User management
- **Ban/Unban User** - User moderation
- **Update User Balance** - Modify gem balances
- **Get All Withdrawals** - Review withdrawal requests
- **Approve Withdrawal** - Process withdrawals
- **Get All Lotteries** - Lottery management
- **Complete Lottery Draw** - Manual draw execution

### 🎁 Admin - Gift Cards (5 endpoints)
Administrative gift card management:

- **Create Gift Card** - Add new gift card types
- **Add Gift Card Codes** - Bulk code upload
- **Generate Gift Card Codes** - Auto-generate codes
- **Get Gift Card Stats** - System analytics
- **Deliver Gift Card Code** - Manual code delivery

### 🔔 Admin - Notifications (4 endpoints)
Administrative notification tools:

- **Send Notification to User** - Custom user notifications
- **Send Templated Notification** - Pre-defined message templates
- **Get All Notification Stats** - Platform notification analytics
- **Test Notification** - Verify notification setup

## 🔧 Automated Features

### Token Management
- **Auto-Save Tokens**: Login endpoints automatically save access/refresh tokens
- **Token Validation**: Pre-request script checks token expiry
- **Environment Variables**: Tokens stored securely in environment

### Request Headers
- **Authorization**: Automatically adds `Bearer {{access_token}}` where needed
- **Content-Type**: Pre-configured for JSON requests
- **Admin Routes**: Uses separate `{{admin_token}}` for admin endpoints

### Response Processing
- **Token Extraction**: Automatically extracts and saves tokens from login responses
- **Error Handling**: Consistent error response format across all endpoints
- **Status Codes**: Proper HTTP status codes for all scenarios

## 🧪 Testing Workflow

### 1. User Flow Testing
```
1. Register User → Login User → Get Profile
2. Daily Reward Check → Spin Wheel → Check Balance
3. Watch Ad → Update Mission Progress → Claim Mission
4. Enter Lottery → Check Recent Winners
5. Redeem Gift Card → Request Withdrawal
```

### 2. Admin Flow Testing
```
1. Admin Login → Get Dashboard Stats
2. Create Gift Card → Add Codes → View Stats
3. Review Withdrawals → Approve Withdrawal
4. Send Notifications → View Notification Stats
5. Manage Users → Update Balances → Ban Users
```

### 3. Jackpot System Testing
```
1. Spin Wheel (chance for gem jackpot)
2. Trigger Manual Jackpot (admin)
3. Get Jackpot History (user stats)
4. Get Recent Jackpots (public feed)
```

## 🌍 Environment Configurations

### Local Development
```json
{
  "base_url": "http://localhost:3001",
  "environment": "development"
}
```

### Staging
```json
{
  "base_url": "https://staging-api.vinty.com",
  "environment": "staging"
}
```

### Production
```json
{
  "base_url": "https://api.vinty.com",
  "environment": "production"
}
```

## 📊 Request Examples

### User Registration
```json
POST /api/auth/register
{
  "email": "player@example.com",
  "password": "securepass123",
  "username": "coolplayer"
}
```

### Daily Spin (Potential Jackpot)
```json
POST /api/games/spin-wheel
Authorization: Bearer {{access_token}}

Response:
{
  "success": true,
  "reward": {
    "label": "💎 Mega Gem Jackpot 250",
    "rewardType": "GEMS",
    "amount": 250
  },
  "isJackpot": true
}
```

### Gift Card Redemption
```json
POST /api/gift-cards/redeem
Authorization: Bearer {{access_token}}
{
  "giftCardId": "amazon-10-usd-uuid"
}
```

### Admin Jackpot Trigger
```json
POST /api/games/trigger-jackpot
Authorization: Bearer {{admin_token}}
{
  "type": "special_event",
  "gemAmount": 1000
}
```

## 🔒 Security Features

### Authentication
- **JWT Tokens**: Secure access and refresh token system
- **Token Expiry**: Automatic token validation and refresh
- **Role-Based Access**: Separate admin and user permissions

### Data Protection
- **Encrypted Requests**: HTTPS in production
- **Sensitive Data**: Admin passwords and tokens marked as secret
- **Input Validation**: Request body validation on all endpoints

### Rate Limiting
- **API Limits**: Built-in rate limiting (implemented server-side)
- **Spam Protection**: Daily limits on actions like spin wheel
- **Admin Overrides**: Admin endpoints with elevated permissions

## 🚨 Error Handling

### Common Error Responses
```json
// Authentication Error
{
  "error": "Unauthorized",
  "message": "Invalid or expired token"
}

// Validation Error
{
  "error": "Validation failed",
  "details": {
    "email": "Invalid email format"
  }
}

// Rate Limit Error
{
  "error": "Rate limit exceeded",
  "message": "Already spun today",
  "nextAllowedAt": "2025-09-30T00:00:00Z"
}
```

### HTTP Status Codes
- `200` - Success
- `201` - Created (registration, new records)
- `400` - Bad Request (validation errors)
- `401` - Unauthorized (authentication required)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found (resource doesn't exist)
- `429` - Too Many Requests (rate limiting)
- `500` - Internal Server Error

## 📈 Analytics & Monitoring

### Key Metrics to Track
- **User Registration Rate**: New signups per day
- **Daily Active Users**: Login frequency
- **Spin Conversion**: Daily spin participation
- **Jackpot Frequency**: Gem jackpot win rate
- **Withdrawal Volume**: Gem-to-money conversions
- **Gift Card Redemptions**: Real money equivalent

### Testing Scenarios
1. **Load Testing**: Concurrent user logins and spins
2. **Security Testing**: Token manipulation attempts
3. **Edge Cases**: Boundary value testing for amounts
4. **Integration Testing**: Full user journey workflows
5. **Performance Testing**: Response time monitoring

## 💡 Tips & Best Practices

### Collection Usage
1. **Use Folders**: Test endpoints in logical order
2. **Check Environment**: Verify correct environment selection
3. **Monitor Console**: Watch for token refresh messages
4. **Save Requests**: Create test variations for different scenarios

### API Development
1. **Follow RESTful Patterns**: Consistent endpoint naming
2. **Use Proper HTTP Methods**: GET/POST/PUT/DELETE/PATCH
3. **Implement Pagination**: For large data sets
4. **Version Your APIs**: Future-proof with versioning

### Testing Strategy
1. **Positive Testing**: Happy path scenarios
2. **Negative Testing**: Error conditions and edge cases
3. **Security Testing**: Authentication and authorization
4. **Performance Testing**: Response times and throughput

---

## 📞 Support

For questions about the API or collection:

- **API Documentation**: `/JACKPOT_SYSTEM_API.md`, `/GIFT_CARDS_INTEGRATION.md`
- **Database Schema**: `/prisma/schema.prisma`
- **Server Logs**: Check PM2 logs for real-time debugging
- **Collection Issues**: Verify environment variables and token validity

**Happy Testing! 🚀**