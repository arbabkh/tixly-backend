# Notification Preferences API Documentation

## Overview
User notification preferences allow users to individually control email and push notifications. Users can enable/disable these settings independently.

## Database Schema
```sql
-- Added to User model
emailNotificationsEnabled BOOLEAN DEFAULT true
pushNotificationsEnabled  BOOLEAN DEFAULT true
```

## API Endpoints

### 1. Get Notification Preferences
**GET** `/api/users/notification-preferences`

**Headers:**
```
Authorization: Bearer <user-jwt-token>
```

**Response:**
```json
{
  "success": true,
  "preferences": {
    "emailNotifications": true,
    "pushNotifications": true
  }
}
```

### 2. Update Both Notification Preferences
**PATCH** `/api/users/notification-preferences`

**Headers:**
```
Authorization: Bearer <user-jwt-token>
Content-Type: application/json
```

**Body:**
```json
{
  "emailNotifications": true,
  "pushNotifications": false
}
```

**Response:**
```json
{
  "success": true,
  "message": "Notification preferences updated successfully",
  "preferences": {
    "emailNotifications": true,
    "pushNotifications": false
  }
}
```

### 3. Update Email Notifications Only
**PATCH** `/api/users/notifications/email`

**Headers:**
```
Authorization: Bearer <user-jwt-token>
Content-Type: application/json
```

**Body:**
```json
{
  "enabled": false
}
```

**Response:**
```json
{
  "success": true,
  "message": "Email notifications disabled successfully",
  "preferences": {
    "emailNotifications": false,
    "pushNotifications": true
  }
}
```

### 4. Update Push Notifications Only
**PATCH** `/api/users/notifications/push`

**Headers:**
```
Authorization: Bearer <user-jwt-token>
Content-Type: application/json
```

**Body:**
```json
{
  "enabled": false
}
```

**Response:**
```json
{
  "success": true,
  "message": "Push notifications disabled successfully",
  "preferences": {
    "emailNotifications": true,
    "pushNotifications": false
  }
}
```

**Note:** When push notifications are disabled, all user devices are automatically deactivated.

## Integration with FCM Service

The FCM service now checks user preferences before sending push notifications:

```typescript
// Before sending notifications
const user = await prisma.user.findUnique({
  where: { id: userId },
  select: { pushNotificationsEnabled: true }
});

if (!user || !user.pushNotificationsEnabled) {
  console.log(`⚠️  Push notifications disabled for user ${userId}`);
  return [];
}
```

## Usage Examples

### Frontend JavaScript Example
```javascript
// Get current preferences
const getNotificationPreferences = async () => {
  const response = await fetch('/api/users/notification-preferences', {
    headers: {
      'Authorization': `Bearer ${userToken}`
    }
  });
  const data = await response.json();
  return data.preferences;
};

// Toggle email notifications
const toggleEmailNotifications = async (enabled) => {
  const response = await fetch('/api/users/notifications/email', {
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${userToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ enabled })
  });
  return response.json();
};

// Toggle push notifications
const togglePushNotifications = async (enabled) => {
  const response = await fetch('/api/users/notifications/push', {
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${userToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ enabled })
  });
  return response.json();
};
```

### React Component Example
```jsx
import React, { useState, useEffect } from 'react';

const NotificationSettings = () => {
  const [preferences, setPreferences] = useState({
    emailNotifications: true,
    pushNotifications: true
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadPreferences();
  }, []);

  const loadPreferences = async () => {
    try {
      const prefs = await getNotificationPreferences();
      setPreferences(prefs);
    } catch (error) {
      console.error('Error loading preferences:', error);
    }
  };

  const handleEmailToggle = async (enabled) => {
    setLoading(true);
    try {
      const result = await toggleEmailNotifications(enabled);
      setPreferences(result.preferences);
    } catch (error) {
      console.error('Error updating email notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePushToggle = async (enabled) => {
    setLoading(true);
    try {
      const result = await togglePushNotifications(enabled);
      setPreferences(result.preferences);
    } catch (error) {
      console.error('Error updating push notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="notification-settings">
      <h3>Notification Preferences</h3>
      
      <div className="setting-item">
        <label>
          <input
            type="checkbox"
            checked={preferences.emailNotifications}
            onChange={(e) => handleEmailToggle(e.target.checked)}
            disabled={loading}
          />
          Email Notifications
        </label>
        <p>Receive notifications via email</p>
      </div>

      <div className="setting-item">
        <label>
          <input
            type="checkbox"
            checked={preferences.pushNotifications}
            onChange={(e) => handlePushToggle(e.target.checked)}
            disabled={loading}
          />
          Push Notifications
        </label>
        <p>Receive push notifications on your device</p>
      </div>
    </div>
  );
};

export default NotificationSettings;
```

## Error Handling

All endpoints return appropriate HTTP status codes:

- **200**: Success
- **400**: Bad Request (invalid input)
- **401**: Unauthorized (invalid/missing token)
- **404**: User not found
- **500**: Internal server error

## Security Features

1. **Authentication Required**: All endpoints require valid JWT token
2. **User Isolation**: Users can only modify their own preferences
3. **Device Management**: Disabling push notifications deactivates devices
4. **Automatic Checks**: FCM service respects user preferences
5. **Default Values**: New users have notifications enabled by default

## Database Migration

The notification preferences were added with a migration:
```sql
ALTER TABLE "User" ADD COLUMN "emailNotificationsEnabled" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "User" ADD COLUMN "pushNotificationsEnabled" BOOLEAN NOT NULL DEFAULT true;
```

## Testing

You can test the endpoints using curl:

```bash
# Get preferences
curl -X GET http://localhost:3001/api/users/notification-preferences \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# Disable email notifications
curl -X PATCH http://localhost:3001/api/users/notifications/email \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"enabled": false}'

# Disable push notifications
curl -X PATCH http://localhost:3001/api/users/notifications/push \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"enabled": false}'
```