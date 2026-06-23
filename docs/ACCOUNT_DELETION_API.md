# Account Deletion API Documentation
## Apple App Store Compliance

This document outlines the account deletion feature required by Apple App Store guidelines, providing users with the ability to delete their accounts while maintaining data integrity for legal and audit purposes.

## Overview

The account deletion system implements a **hybrid approach**:
- **Soft deletion** with **data anonymization** for the user profile
- **Preservation** of essential records for legal compliance and lottery integrity
- **Complete removal** of personal and activity data

## API Endpoints

### 1. Get Account Deletion Information
**GET** `/api/users/account-deletion-info`

Preview what will happen when the account is deleted and check if deletion is currently allowed.

**Headers:**
```
Authorization: Bearer <user-jwt-token>
```

**Response:**
```json
{
  "success": true,
  "account": {
    "email": "user@example.com",
    "username": "player123",
    "balance": 45.50,
    "memberSince": "2025-01-15T10:30:00.000Z"
  },
  "deletionStatus": {
    "canDelete": false,
    "blockingFactors": {
      "pendingWithdrawals": 1,
      "recentEntries": 3
    }
  },
  "preservedData": {
    "lotteryEntries": 45,
    "lotteryWins": 3,
    "description": "These records will be anonymized but preserved for legal compliance"
  },
  "requirements": {
    "confirmationText": "DELETE MY ACCOUNT",
    "waitPeriod": "30 days from last lottery entry"
  }
}
```

### 2. Delete User Account
**DELETE** `/api/users/account`

Permanently delete the user account with confirmation.

**Headers:**
```
Authorization: Bearer <user-jwt-token>
Content-Type: application/json
```

**Body:**
```json
{
  "confirmationText": "DELETE MY ACCOUNT"
}
```

**Success Response:**
```json
{
  "success": true,
  "message": "Account successfully deleted. Your personal data has been removed while preserving essential records for legal compliance.",
  "deletionId": "DELETED_1727634567890_a1b2c3d4e",
  "preservedRecords": {
    "lotteryEntries": 45,
    "lotteryWins": 3,
    "withdrawals": 12,
    "giftCardRedemptions": 2
  }
}
```

## Deletion Rules & Restrictions

### When Deletion is **BLOCKED**:

1. **Pending Withdrawals**
   - Any withdrawals with status `PENDING` or `PROCESSING`
   - User must wait for completion or contact support

2. **Recent Lottery Entries**
   - Any lottery entries within the last **30 days**
   - Ensures lottery integrity and prevents manipulation

### What Gets **DELETED**:
- ✅ **Personal Information**: Email, username, password, avatar
- ✅ **Activity Data**: Ad views, mission progress, daily stats
- ✅ **Device Data**: FCM tokens, push notification devices
- ✅ **Game Data**: Spin history, unused tickets
- ✅ **Notifications**: All push notification history
- ✅ **Account Balance**: Cleared to $0

### What Gets **PRESERVED** (Anonymized):
- 🔒 **Lottery Entries**: For drawing integrity and audit trails
- 🔒 **Lottery Wins**: For financial and tax compliance
- 🔒 **Withdrawal Records**: For financial compliance
- 🔒 **Gift Card Redemptions**: For purchase audit trails

## Data Anonymization Process

When an account is deleted:

1. **User Profile Anonymized**:
   ```sql
   email → "DELETED_1727634567890_a1b2c3d4e@deleted.local"
   username → "DELETED_1727634567890_a1b2c3d4e"
   password → "DELETED"
   avatarUrl → NULL
   balance → 0
   isBanned → true (account disabled)
   ```

2. **Preserved Records Reference Anonymized User**:
   - Lottery entries still exist but linked to anonymized user
   - Financial records maintained for legal compliance
   - No personal data remains accessible

## Frontend Implementation Examples

### React Component for Account Deletion

```jsx
import React, { useState, useEffect } from 'react';

const AccountDeletionPage = () => {
  const [deletionInfo, setDeletionInfo] = useState(null);
  const [confirmationText, setConfirmationText] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadDeletionInfo();
  }, []);

  const loadDeletionInfo = async () => {
    try {
      const response = await fetch('/api/users/account-deletion-info', {
        headers: { 'Authorization': `Bearer ${userToken}` }
      });
      const data = await response.json();
      setDeletionInfo(data);
    } catch (error) {
      console.error('Error loading deletion info:', error);
    }
  };

  const handleDeleteAccount = async () => {
    if (confirmationText !== 'DELETE MY ACCOUNT') {
      alert('Please type "DELETE MY ACCOUNT" to confirm');
      return;
    }

    if (!window.confirm('This action cannot be undone. Are you sure?')) {
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/users/account', {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${userToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ confirmationText })
      });

      const result = await response.json();
      
      if (result.success) {
        alert('Account deleted successfully');
        // Redirect to logout or homepage
        window.location.href = '/logout';
      } else {
        alert(result.error || 'Failed to delete account');
      }
    } catch (error) {
      alert('Error deleting account');
    } finally {
      setLoading(false);
    }
  };

  if (!deletionInfo) return <div>Loading...</div>;

  return (
    <div className="account-deletion">
      <h2>Delete Account</h2>
      
      <div className="warning-box">
        <h3>⚠️ This action cannot be undone</h3>
        <p>Your account and personal data will be permanently deleted.</p>
      </div>

      <div className="account-summary">
        <h4>Your Account:</h4>
        <ul>
          <li>Email: {deletionInfo.account.email}</li>
          <li>Username: {deletionInfo.account.username}</li>
          <li>Balance: ${deletionInfo.account.balance}</li>
          <li>Member since: {new Date(deletionInfo.account.memberSince).toLocaleDateString()}</li>
        </ul>
      </div>

      {!deletionInfo.deletionStatus.canDelete && (
        <div className="blocking-factors">
          <h4>❌ Cannot delete account yet:</h4>
          {deletionInfo.deletionStatus.blockingFactors.pendingWithdrawals > 0 && (
            <p>• You have {deletionInfo.deletionStatus.blockingFactors.pendingWithdrawals} pending withdrawal(s)</p>
          )}
          {deletionInfo.deletionStatus.blockingFactors.recentEntries > 0 && (
            <p>• You have recent lottery entries. Wait 30 days from your last entry.</p>
          )}
        </div>
      )}

      <div className="preserved-data">
        <h4>Data Preservation (Required for Legal Compliance):</h4>
        <p>The following records will be anonymized but preserved:</p>
        <ul>
          <li>Lottery Entries: {deletionInfo.preservedData.lotteryEntries}</li>
          <li>Lottery Wins: {deletionInfo.preservedData.lotteryWins}</li>
        </ul>
        <p><small>These records contain no personal information after deletion.</small></p>
      </div>

      {deletionInfo.deletionStatus.canDelete && (
        <div className="deletion-form">
          <h4>Confirm Account Deletion:</h4>
          <p>Type "<strong>DELETE MY ACCOUNT</strong>" to confirm:</p>
          <input
            type="text"
            value={confirmationText}
            onChange={(e) => setConfirmationText(e.target.value)}
            placeholder="Type: DELETE MY ACCOUNT"
            disabled={loading}
          />
          
          <button
            onClick={handleDeleteAccount}
            disabled={loading || confirmationText !== 'DELETE MY ACCOUNT'}
            className="delete-button"
          >
            {loading ? 'Deleting...' : 'Delete My Account'}
          </button>
        </div>
      )}
    </div>
  );
};

export default AccountDeletionPage;
```

### Simple Deletion Button

```jsx
const DeleteAccountButton = () => {
  const [canDelete, setCanDelete] = useState(false);

  useEffect(() => {
    checkDeletionStatus();
  }, []);

  const checkDeletionStatus = async () => {
    const response = await fetch('/api/users/account-deletion-info');
    const data = await response.json();
    setCanDelete(data.deletionStatus.canDelete);
  };

  const handleDelete = async () => {
    const confirmation = prompt('Type "DELETE MY ACCOUNT" to confirm:');
    
    if (confirmation === 'DELETE MY ACCOUNT') {
      const response = await fetch('/api/users/account', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmationText: confirmation })
      });
      
      if (response.ok) {
        alert('Account deleted successfully');
        window.location.href = '/logout';
      }
    }
  };

  return (
    <button
      onClick={handleDelete}
      disabled={!canDelete}
      className="delete-account-btn"
    >
      Delete Account
    </button>
  );
};
```

## Security Features

1. **Explicit Confirmation Required**: Users must type "DELETE MY ACCOUNT"
2. **Blocking Conditions**: Prevents deletion during critical periods
3. **Transaction Safety**: All operations wrapped in database transaction
4. **Audit Trail**: Deletion timestamp and ID logged
5. **Irreversible Process**: No recovery mechanism (by design)

## Legal Compliance

### Data Retention Policy:
- **Personal Data**: Completely removed
- **Financial Records**: Anonymized but preserved for tax/audit requirements
- **Lottery Records**: Anonymized but preserved for gaming integrity
- **Withdrawal History**: Anonymized but preserved for financial compliance

### Privacy Compliance:
- Meets GDPR "Right to be Forgotten" requirements
- Complies with CCPA data deletion rights
- Satisfies Apple App Store data deletion guidelines
- Maintains necessary records for legal obligations

## Testing

### Test the endpoints using curl:

```bash
# Check deletion status
curl -X GET http://localhost:3001/api/users/account-deletion-info \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# Delete account (with confirmation)
curl -X DELETE http://localhost:3001/api/users/account \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"confirmationText": "DELETE MY ACCOUNT"}'
```

## Error Responses

### Common Error Cases:

**400 - Missing Confirmation:**
```json
{
  "error": "Please confirm account deletion by typing 'DELETE MY ACCOUNT'"
}
```

**400 - Pending Withdrawals:**
```json
{
  "error": "Cannot delete account with pending withdrawals. Please wait for them to complete or contact support."
}
```

**400 - Recent Entries:**
```json
{
  "error": "Cannot delete account with recent lottery entries. Please wait 30 days after your last entry or contact support."
}
```

**404 - User Not Found:**
```json
{
  "error": "User not found"
}
```

**500 - Server Error:**
```json
{
  "error": "Failed to delete account"
}
```

## Apple App Store Compliance ✅

This implementation meets all Apple App Store requirements:

✅ **Account Deletion Available**: Users can delete their accounts  
✅ **Easy to Find**: Clear endpoint and UI implementation  
✅ **Complete Data Removal**: Personal data is fully removed  
✅ **Legal Compliance**: Essential records preserved as required  
✅ **User Control**: Users initiate and confirm the process  
✅ **Clear Communication**: Users know what data is removed/preserved  

The account deletion feature is now ready for production and App Store submission!