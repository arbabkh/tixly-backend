# Token Refresh & Authentication Flow

## Overview
The Tixly backend implements a robust JWT-based authentication system with automatic token refresh capabilities to keep users logged in seamlessly.

## Token Strategy

### Access Tokens
- **Duration**: 15 minutes
- **Purpose**: API authentication
- **Storage**: Frontend memory/state (not localStorage for security)

### Refresh Tokens
- **Duration**: 30 days
- **Purpose**: Generate new access tokens
- **Storage**: Secure storage (httpOnly cookies recommended)

## Authentication Flow

### 1. Initial Login
```typescript
POST /api/auth/login
{
  "emailOrUsername": "user@example.com",
  "password": "password123"
}

Response:
{
  "accessToken": "eyJ...",
  "refreshToken": "eyJ...",
  "user": { ... }
}
```

### 2. API Requests
- Include `Authorization: Bearer <accessToken>` in headers
- If token expires, API returns `401` with `code: "TOKEN_EXPIRED"`

### 3. Automatic Token Refresh
```typescript
POST /api/auth/refresh
{
  "refreshToken": "eyJ..."
}

Response:
{
  "accessToken": "eyJ...",
  "refreshToken": "eyJ...", // New refresh token
  "user": { ... } // Updated user data
}
```

## Frontend Implementation Guide

### 1. Token Storage
```typescript
// Store tokens securely
const storeTokens = (accessToken: string, refreshToken: string) => {
  // Access token in memory/state (not localStorage)
  authStore.setAccessToken(accessToken);
  
  // Refresh token in httpOnly cookie (recommended)
  // or secure localStorage with encryption
  localStorage.setItem('refreshToken', refreshToken);
};
```

### 2. HTTP Interceptor (Axios Example)
```typescript
import axios from 'axios';

// Request interceptor
axios.interceptors.request.use((config) => {
  const accessToken = authStore.getAccessToken();
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

// Response interceptor for automatic refresh
axios.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    
    if (error.response?.status === 401 && 
        error.response?.data?.code === 'TOKEN_EXPIRED' && 
        !originalRequest._retry) {
      
      originalRequest._retry = true;
      
      try {
        const refreshToken = localStorage.getItem('refreshToken');
        const response = await axios.post('/api/auth/refresh', { refreshToken });
        
        const { accessToken, refreshToken: newRefreshToken, user } = response.data;
        
        // Update tokens
        storeTokens(accessToken, newRefreshToken);
        authStore.setUser(user);
        
        // Retry original request
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return axios(originalRequest);
        
      } catch (refreshError) {
        // Refresh failed, redirect to login
        authStore.logout();
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }
    
    return Promise.reject(error);
  }
);
```

### 3. Auth Context/Store
```typescript
class AuthStore {
  private accessToken: string | null = null;
  private user: User | null = null;

  async initializeAuth() {
    const refreshToken = localStorage.getItem('refreshToken');
    if (refreshToken) {
      try {
        const response = await axios.post('/api/auth/refresh', { refreshToken });
        const { accessToken, refreshToken: newRefreshToken, user } = response.data;
        
        this.setAccessToken(accessToken);
        this.setUser(user);
        localStorage.setItem('refreshToken', newRefreshToken);
        
        return true; // User is authenticated
      } catch (error) {
        this.logout();
        return false; // Authentication failed
      }
    }
    return false;
  }

  logout() {
    this.accessToken = null;
    this.user = null;
    localStorage.removeItem('refreshToken');
  }
}
```

### 4. App Initialization
```typescript
// In your main App component or auth provider
useEffect(() => {
  const initAuth = async () => {
    const isAuthenticated = await authStore.initializeAuth();
    setIsAuthChecked(true);
    
    if (isAuthenticated) {
      // User is logged in, proceed to main app
      setIsLoggedIn(true);
    } else {
      // Show login screen
      setIsLoggedIn(false);
    }
  };
  
  initAuth();
}, []);
```

## Security Best Practices

### 1. Token Storage
- **Access Token**: Memory/state only (never localStorage)
- **Refresh Token**: httpOnly cookie (recommended) or encrypted localStorage
- **Never** store tokens in plain text

### 2. Token Rotation
- New refresh token issued on each refresh
- Old refresh token becomes invalid
- Prevents replay attacks

### 3. Logout Handling
```typescript
POST /api/auth/logout
Authorization: Bearer <accessToken>

Response: { "message": "Logged out successfully" }
```

## Enhanced Middleware Features

### 1. Token Expiry Handling
- Returns specific error code `TOKEN_EXPIRED` for frontend handling
- Distinguishes between expired and invalid tokens

### 2. Optional Authentication
```typescript
import { optionalAuth } from '../middlewares/auth';

// Use for routes that work with or without auth
router.get('/public-data', optionalAuth, handler);
```

### 3. User Ban Protection
- Refresh endpoint checks if user is banned
- Prevents banned users from staying logged in

## API Endpoints Summary

| Endpoint | Method | Auth Required | Purpose |
|----------|--------|---------------|---------|
| `/api/auth/login` | POST | No | Initial login |
| `/api/auth/register` | POST | No | User registration |
| `/api/auth/refresh` | POST | No | Token refresh |
| `/api/auth/logout` | POST | Yes | Logout tracking |
| `/api/auth/change-password` | PUT | Yes | Change password |
| `/api/auth/forgot-password` | POST | No | Request password reset |
| `/api/auth/forgot-password/verify-otp` | POST | No | Verify & reset password |
| `/api/auth/google` | POST | No | Google OAuth |
| `/api/auth/apple` | POST | No | Apple Sign In |
| `/api/auth/verify-email-otp` | POST | No | Verify email |

## Error Handling

### Common Error Responses
```typescript
// Token expired
{
  "error": "Token expired",
  "code": "TOKEN_EXPIRED"
}

// Invalid token
{
  "error": "Invalid token"
}

// Refresh token expired/invalid
{
  "error": "Invalid refresh token"
}

// User banned
{
  "error": "Account is banned"
}
```

This implementation ensures users stay logged in seamlessly while maintaining security best practices.