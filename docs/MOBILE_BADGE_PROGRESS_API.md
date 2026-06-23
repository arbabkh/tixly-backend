# Mobile App Badge Progress API - Integration Guide

## Overview

New API endpoint for the mobile app to display dynamic badge progress messages on the home screen, such as:

> **"You're only 12 ads away from winning the Ad Explorer Badge!"**

This replaces hardcoded messages with real-time progress data from the backend.

**Endpoint**: `GET /missions/badge-progress`  
**Authentication**: Required (User JWT)  
**Deployment Date**: October 11, 2025  
**Status**: ✅ Deployed and Ready

---

## 🚀 Quick Start

### API Request

```typescript
const response = await fetch('https://your-api.com/missions/badge-progress', {
  method: 'GET',
  headers: {
    'Authorization': `Bearer ${userToken}`,
    'Content-Type': 'application/json'
  }
});

const badgeProgress = await response.json();
```

### Sample Response

```json
{
  "adWatchingMission": {
    "id": "mission-uuid",
    "progressId": "progress-uuid",
    "title": "Ad Explorer III",
    "description": "Watch 10 ads",
    "progress": 6,
    "target": 10,
    "remaining": 4,
    "progressPercentage": 60,
    "completed": false,
    "claimed": false,
    "rewardTickets": 10,
    "rewardGems": 0,
    "message": "You're only 4 ads away from winning the Ad Explorer III Badge!",
    "nextMission": {
      "title": "Ad Explorer IV",
      "description": "Watch 20 ads",
      "target": 20,
      "rewardTickets": 15,
      "rewardGems": 0
    }
  },
  "roomEntryMission": {
    "id": "mission-uuid",
    "progressId": "progress-uuid",
    "title": "Bronze Rookie",
    "description": "Join 2 bronze rooms",
    "progress": 1,
    "target": 2,
    "remaining": 1,
    "progressPercentage": 50,
    "completed": false,
    "claimed": false,
    "rewardTickets": 3,
    "rewardGems": 0,
    "message": "You're only 1 room away from the Bronze Rookie Badge!"
  }
}
```

---

## 📱 Mobile App Integration

### Home Screen Update

Replace this hardcoded text:
```dart
// ❌ OLD (Hardcoded)
"You're only 12 ads away from winning the Ad Explorer Badge!"
```

With this dynamic data:
```dart
// ✅ NEW (Dynamic)
badgeProgress.adWatchingMission.message
```

### Implementation Example (Flutter)

```dart
class HomeScreen extends StatefulWidget {
  @override
  _HomeScreenState createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  BadgeProgress? badgeProgress;
  bool isLoading = true;

  @override
  void initState() {
    super.initState();
    fetchBadgeProgress();
  }

  Future<void> fetchBadgeProgress() async {
    try {
      final token = await getStoredToken();
      final response = await http.get(
        Uri.parse('$API_URL/missions/badge-progress'),
        headers: {
          'Authorization': 'Bearer $token',
          'Content-Type': 'application/json',
        },
      );

      if (response.statusCode == 200) {
        setState(() {
          badgeProgress = BadgeProgress.fromJson(jsonDecode(response.body));
          isLoading = false;
        });
      }
    } catch (e) {
      print('Error fetching badge progress: $e');
      setState(() => isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Column(
        children: [
          // User header with level, tickets, etc.
          UserHeader(),
          
          // Badge Progress Card
          if (badgeProgress?.adWatchingMission != null)
            BadgeProgressCard(
              icon: '📺',
              title: badgeProgress!.adWatchingMission!.title,
              message: badgeProgress!.adWatchingMission!.message,
              progress: badgeProgress!.adWatchingMission!.progress,
              target: badgeProgress!.adWatchingMission!.target,
              progressPercentage: badgeProgress!.adWatchingMission!.progressPercentage,
              onTap: () {
                // Navigate to badges/missions screen
                Navigator.pushNamed(context, '/badges');
              },
            ),
          
          // Other home screen content
          MissionsSection(),
          JackpotSection(),
          LeaderboardSection(),
        ],
      ),
    );
  }
}
```

### Badge Progress Card Widget

```dart
class BadgeProgressCard extends StatelessWidget {
  final String icon;
  final String title;
  final String message;
  final int progress;
  final int target;
  final int progressPercentage;
  final VoidCallback onTap;

  const BadgeProgressCard({
    required this.icon,
    required this.title,
    required this.message,
    required this.progress,
    required this.target,
    required this.progressPercentage,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        margin: EdgeInsets.all(16),
        padding: EdgeInsets.all(20),
        decoration: BoxDecoration(
          gradient: LinearGradient(
            colors: [Color(0xFF6B46C1), Color(0xFF9333EA)],
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
          ),
          borderRadius: BorderRadius.circular(16),
          boxShadow: [
            BoxShadow(
              color: Color(0xFF6B46C1).withOpacity(0.3),
              blurRadius: 20,
              offset: Offset(0, 10),
            ),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Container(
                  width: 60,
                  height: 60,
                  decoration: BoxDecoration(
                    color: Colors.white.withOpacity(0.2),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Center(
                    child: Text(
                      icon,
                      style: TextStyle(fontSize: 32),
                    ),
                  ),
                ),
                SizedBox(width: 16),
                Expanded(
                  child: Text(
                    message,
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 16,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
              ],
            ),
            SizedBox(height: 16),
            // Progress bar
            Stack(
              children: [
                Container(
                  height: 8,
                  decoration: BoxDecoration(
                    color: Colors.white.withOpacity(0.2),
                    borderRadius: BorderRadius.circular(4),
                  ),
                ),
                FractionallySizedBox(
                  widthFactor: progressPercentage / 100,
                  child: Container(
                    height: 8,
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(4),
                    ),
                  ),
                ),
              ],
            ),
            SizedBox(height: 8),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  '$progress / $target',
                  style: TextStyle(
                    color: Colors.white.withOpacity(0.9),
                    fontSize: 14,
                  ),
                ),
                Text(
                  'View Badges →',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 14,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
```

### Data Models

```dart
class BadgeProgress {
  final AdWatchingMission? adWatchingMission;
  final RoomEntryMission? roomEntryMission;

  BadgeProgress({
    this.adWatchingMission,
    this.roomEntryMission,
  });

  factory BadgeProgress.fromJson(Map<String, dynamic> json) {
    return BadgeProgress(
      adWatchingMission: json['adWatchingMission'] != null
          ? AdWatchingMission.fromJson(json['adWatchingMission'])
          : null,
      roomEntryMission: json['roomEntryMission'] != null
          ? RoomEntryMission.fromJson(json['roomEntryMission'])
          : null,
    );
  }
}

class AdWatchingMission {
  final String id;
  final String progressId;
  final String title;
  final String description;
  final int progress;
  final int target;
  final int remaining;
  final int progressPercentage;
  final bool completed;
  final bool claimed;
  final int rewardTickets;
  final int rewardGems;
  final String message;
  final NextMission? nextMission;

  AdWatchingMission({
    required this.id,
    required this.progressId,
    required this.title,
    required this.description,
    required this.progress,
    required this.target,
    required this.remaining,
    required this.progressPercentage,
    required this.completed,
    required this.claimed,
    required this.rewardTickets,
    required this.rewardGems,
    required this.message,
    this.nextMission,
  });

  factory AdWatchingMission.fromJson(Map<String, dynamic> json) {
    return AdWatchingMission(
      id: json['id'],
      progressId: json['progressId'],
      title: json['title'],
      description: json['description'],
      progress: json['progress'],
      target: json['target'],
      remaining: json['remaining'],
      progressPercentage: json['progressPercentage'],
      completed: json['completed'],
      claimed: json['claimed'],
      rewardTickets: json['rewardTickets'],
      rewardGems: json['rewardGems'],
      message: json['message'],
      nextMission: json['nextMission'] != null
          ? NextMission.fromJson(json['nextMission'])
          : null,
    );
  }
}

class RoomEntryMission {
  // Same structure as AdWatchingMission
  // ... (copy the same properties)
}

class NextMission {
  final String title;
  final String description;
  final int target;
  final int rewardTickets;
  final int rewardGems;

  NextMission({
    required this.title,
    required this.description,
    required this.target,
    required this.rewardTickets,
    required this.rewardGems,
  });

  factory NextMission.fromJson(Map<String, dynamic> json) {
    return NextMission(
      title: json['title'],
      description: json['description'],
      target: json['target'],
      rewardTickets: json['rewardTickets'],
      rewardGems: json['rewardGems'],
    );
  }
}
```

---

## 🎨 UI/UX Recommendations

### 1. **Show Both Missions**

Display both ad-watching and room-entry progress if available:

```dart
if (badgeProgress.adWatchingMission != null)
  BadgeProgressCard(mission: badgeProgress.adWatchingMission),

if (badgeProgress.roomEntryMission != null)
  BadgeProgressCard(mission: badgeProgress.roomEntryMission),
```

### 2. **Refresh Triggers**

Fetch badge progress when:
- App launches / user logs in
- User returns to home screen
- User watches an ad
- User joins a room
- User pulls to refresh

```dart
// After watching ad
await watchAd();
await fetchBadgeProgress(); // Refresh progress

// After joining room
await joinRoom();
await fetchBadgeProgress(); // Refresh progress
```

### 3. **Animations**

Add smooth animations when progress updates:

```dart
AnimatedContainer(
  duration: Duration(milliseconds: 500),
  curve: Curves.easeInOut,
  width: MediaQuery.of(context).size.width * (progressPercentage / 100),
  // ... progress bar styling
)
```

### 4. **Celebration on Complete**

Show confetti or celebration when user completes a mission:

```dart
if (badgeProgress.adWatchingMission.completed && 
    !badgeProgress.adWatchingMission.claimed) {
  showCelebrationAnimation();
  showClaimBadgeDialog();
}
```

### 5. **Empty State**

Handle cases where user has no active missions:

```dart
if (badgeProgress.adWatchingMission == null) {
  return EmptyMissionCard(
    message: "Start watching ads to unlock badges!",
  );
}
```

---

## 📊 Message Variations

The API automatically generates contextual messages:

### In Progress
- "You're only **1 ad** away from winning the Ad Explorer I Badge!"
- "You're only **4 ads** away from winning the Ad Explorer III Badge!"
- "You're only **12 ads** away from winning the Ad Explorer IV Badge!"
- "You're only **1 room** away from the Bronze Rookie Badge!"
- "You're only **5 rooms** away from the Room Master Badge!"

### Completed, Unclaimed
- "Ad Explorer III Badge ready to claim! 🎁"
- "Bronze Rookie Badge ready to claim! 🎁"

### Completed, Claimed
- "Ad Explorer III Badge earned! 🎉"
- "Bronze Rookie Badge earned! 🎉"

---

## 🔄 Real-Time Updates

### Option 1: Polling (Simple)

```dart
Timer.periodic(Duration(seconds: 30), (timer) {
  fetchBadgeProgress();
});
```

### Option 2: WebSocket (Advanced)

```dart
socket.on('mission_progress_updated', (data) {
  setState(() {
    badgeProgress = BadgeProgress.fromJson(data);
  });
});
```

### Option 3: Event-Driven (Recommended)

```dart
// After ad watched event
eventBus.on<AdWatchedEvent>().listen((event) {
  fetchBadgeProgress();
});

// After room joined event
eventBus.on<RoomJoinedEvent>().listen((event) {
  fetchBadgeProgress();
});
```

---

## 🎯 Use Cases

### Home Screen Badge Card

```dart
Container(
  padding: EdgeInsets.all(16),
  decoration: BoxDecoration(
    gradient: purpleGradient,
    borderRadius: BorderRadius.circular(16),
  ),
  child: Column(
    children: [
      Row(
        children: [
          Icon(Icons.emoji_events, size: 40),
          SizedBox(width: 12),
          Expanded(
            child: Text(
              badgeProgress.adWatchingMission.message,
              style: TextStyle(
                color: Colors.white,
                fontSize: 16,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
        ],
      ),
      SizedBox(height: 12),
      LinearProgressIndicator(
        value: badgeProgress.adWatchingMission.progressPercentage / 100,
        backgroundColor: Colors.white.withOpacity(0.3),
        valueColor: AlwaysStoppedAnimation(Colors.white),
      ),
      SizedBox(height: 8),
      TextButton(
        onPressed: () => Navigator.pushNamed(context, '/badges'),
        child: Text('View Badges →', style: TextStyle(color: Colors.white)),
      ),
    ],
  ),
)
```

### Notification Trigger

```dart
// When user is 1 ad away
if (badgeProgress.adWatchingMission.remaining == 1) {
  showLocalNotification(
    title: "Almost there!",
    body: badgeProgress.adWatchingMission.message,
  );
}
```

### Push Notification

```dart
// When badge ready to claim
if (badgeProgress.adWatchingMission.completed && 
    !badgeProgress.adWatchingMission.claimed) {
  sendPushNotification(
    userId: currentUser.id,
    title: "Badge Ready! 🎁",
    body: badgeProgress.adWatchingMission.message,
  );
}
```

---

## 🔐 Security & Performance

### Caching

Cache badge progress locally to reduce API calls:

```dart
class BadgeProgressService {
  static BadgeProgress? _cachedProgress;
  static DateTime? _lastFetch;

  static Future<BadgeProgress> getBadgeProgress({
    bool forceRefresh = false,
  }) async {
    final now = DateTime.now();
    
    // Use cache if less than 30 seconds old
    if (!forceRefresh && 
        _cachedProgress != null && 
        _lastFetch != null &&
        now.difference(_lastFetch!) < Duration(seconds: 30)) {
      return _cachedProgress!;
    }

    // Fetch fresh data
    final progress = await fetchBadgeProgressFromAPI();
    _cachedProgress = progress;
    _lastFetch = now;
    return progress;
  }
}
```

### Error Handling

```dart
try {
  final badgeProgress = await fetchBadgeProgress();
  setState(() => this.badgeProgress = badgeProgress);
} catch (e) {
  // Show fallback UI instead of error
  setState(() {
    badgeProgress = BadgeProgress(
      adWatchingMission: AdWatchingMission(
        message: "Watch ads to earn badges!",
        progress: 0,
        target: 1,
        remaining: 1,
        progressPercentage: 0,
        // ... other required fields
      ),
    );
  });
}
```

### Loading States

```dart
if (isLoading) {
  return ShimmerCard(); // Skeleton loader
}

if (badgeProgress == null) {
  return EmptyBadgeCard();
}

return BadgeProgressCard(mission: badgeProgress.adWatchingMission);
```

---

## 📝 API Reference

### Endpoint

```
GET /missions/badge-progress
```

### Headers

```
Authorization: Bearer <user_jwt_token>
Content-Type: application/json
```

### Response 200 (Success)

```json
{
  "adWatchingMission": {
    "id": "string",
    "progressId": "string",
    "title": "string",
    "description": "string",
    "progress": number,
    "target": number,
    "remaining": number,
    "progressPercentage": number,
    "completed": boolean,
    "claimed": boolean,
    "rewardTickets": number,
    "rewardGems": number,
    "message": "string",
    "nextMission": {
      "title": "string",
      "description": "string",
      "target": number,
      "rewardTickets": number,
      "rewardGems": number
    } | null
  } | null,
  "roomEntryMission": {
    // Same structure as adWatchingMission
  } | null
}
```

### Response 401 (Unauthorized)

```json
{
  "error": "Unauthorized"
}
```

### Response 500 (Server Error)

```json
{
  "error": "Failed to fetch badge progress"
}
```

---

## 🚀 Deployment Checklist

- [x] Backend endpoint created
- [x] Route added to missions routes
- [x] Backend built successfully
- [x] Backend deployed
- [x] API tested with Postman
- [ ] Mobile app integration (your task)
- [ ] UI components created
- [ ] Data models defined
- [ ] Error handling implemented
- [ ] Caching implemented
- [ ] Testing on Android
- [ ] Testing on iOS
- [ ] Production release

---

## 🧪 Testing

### Postman Test

```bash
GET https://your-api.com/missions/badge-progress
Authorization: Bearer <user_token>
```

### Expected Response

User with 6/10 ads watched:
```json
{
  "adWatchingMission": {
    "title": "Ad Explorer III",
    "progress": 6,
    "target": 10,
    "remaining": 4,
    "progressPercentage": 60,
    "message": "You're only 4 ads away from winning the Ad Explorer III Badge!"
  }
}
```

### Test Scenarios

1. **New User**: Should show first mission (Ad Explorer I, 0/3)
2. **Mid-Progress**: Should show current progress (e.g., 5/10)
3. **Completed Unclaimed**: Should show "ready to claim" message
4. **Completed Claimed**: Should show "earned" message
5. **No Active Mission**: Should return null for that mission type

---

## 📚 Summary

✅ **Endpoint**: `GET /missions/badge-progress`  
✅ **Authentication**: User JWT required  
✅ **Response**: Both ad-watching and room-entry missions  
✅ **Message**: Dynamic, contextual, matches mobile app UX  
✅ **Performance**: Optimized with single query  
✅ **Status**: Production deployed  

**Next Steps**:
1. Integrate into mobile app home screen
2. Replace hardcoded messages with API data
3. Add refresh triggers after user actions
4. Implement caching for performance
5. Add celebration animations on completion

---

*Document Version: 1.0*  
*Last Updated: October 11, 2025*  
*API Status: ✅ Live in Production*
