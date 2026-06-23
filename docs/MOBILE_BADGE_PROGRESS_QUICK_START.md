# Badge Progress API - Quick Test Guide

## Endpoint

```
GET /missions/badge-progress
```

## Postman Test

### Request

```
Method: GET
URL: http://localhost:5000/missions/badge-progress
Headers:
  Authorization: Bearer <your_user_jwt_token>
  Content-Type: application/json
```

### cURL Command

```bash
curl -X GET "http://localhost:5000/missions/badge-progress" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json"
```

### Expected Response

```json
{
  "adWatchingMission": {
    "id": "cm2q1r2s3t4u5v6w7x8y9z0a",
    "progressId": "cm2q1r2s3t4u5v6w7x8y9z0b",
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
    "id": "cm2q1r2s3t4u5v6w7x8y9z0c",
    "progressId": "cm2q1r2s3t4u5v6w7x8y9z0d",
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
    "message": "You're only 1 room away from the Bronze Rookie Badge!",
    "nextMission": null
  }
}
```

## Integration Steps for Mobile App

### 1. **Fetch on Home Screen Load**

```dart
@override
void initState() {
  super.initState();
  fetchBadgeProgress();
}

Future<void> fetchBadgeProgress() async {
  final token = await getToken();
  final response = await http.get(
    Uri.parse('$API_URL/missions/badge-progress'),
    headers: {
      'Authorization': 'Bearer $token',
      'Content-Type': 'application/json',
    },
  );
  
  if (response.statusCode == 200) {
    final data = jsonDecode(response.body);
    setState(() {
      badgeProgress = BadgeProgress.fromJson(data);
    });
  }
}
```

### 2. **Display on Home Screen**

Replace your hardcoded message:
```dart
// ❌ OLD
Text("You're only 12 ads away from winning the Ad Explorer Badge!")

// ✅ NEW
Text(badgeProgress?.adWatchingMission?.message ?? "Watch ads to earn badges!")
```

### 3. **Refresh After Actions**

```dart
// After watching ad
await watchAd();
await fetchBadgeProgress(); // Update progress

// After joining room
await joinRoom();
await fetchBadgeProgress(); // Update progress
```

### 4. **Show Progress Bar**

```dart
LinearProgressIndicator(
  value: (badgeProgress?.adWatchingMission?.progressPercentage ?? 0) / 100,
  backgroundColor: Colors.white.withOpacity(0.3),
  valueColor: AlwaysStoppedAnimation(Colors.white),
)
```

### 5. **Handle States**

```dart
if (badgeProgress?.adWatchingMission?.completed == true) {
  if (badgeProgress?.adWatchingMission?.claimed == true) {
    // Show "Badge Earned! 🎉"
  } else {
    // Show "Ready to Claim! 🎁" with button
  }
} else {
  // Show "X ads away" message
}
```

## Message Examples

### In Progress States

| Progress | Message |
|----------|---------|
| 0/3 | You're only 3 ads away from winning the Ad Explorer I Badge! |
| 1/3 | You're only 2 ads away from winning the Ad Explorer I Badge! |
| 2/3 | You're only 1 ad away from winning the Ad Explorer I Badge! |
| 5/10 | You're only 5 ads away from winning the Ad Explorer III Badge! |
| 9/10 | You're only 1 ad away from winning the Ad Explorer III Badge! |

### Completion States

| State | Message |
|-------|---------|
| Completed, Not Claimed | Ad Explorer III Badge ready to claim! 🎁 |
| Completed, Claimed | Ad Explorer III Badge earned! 🎉 |

## Testing Checklist

- [ ] API returns 200 with valid token
- [ ] API returns 401 with invalid token
- [ ] Message format is correct
- [ ] Progress percentage calculates correctly
- [ ] Remaining count is accurate
- [ ] Next mission appears when current completed
- [ ] Both missions show if user has both active
- [ ] UI displays message correctly
- [ ] Progress bar animates smoothly
- [ ] Refresh triggers work after actions

## Common Issues

### Issue: API returns empty missions

**Solution**: User hasn't initialized missions. Call:
```
POST /missions/initialize
```

### Issue: Progress not updating

**Solution**: Check if AdView records are being created after watching ads. Verify mission hooks are triggered.

### Issue: Wrong mission showing

**Solution**: Check user's mission progress in database. Verify sequenceOrder is correct.

## Support

If you encounter issues:
1. Check API logs for errors
2. Verify user token is valid
3. Check mission progress in database
4. Confirm missions are seeded
5. Verify mission hooks are triggering

---

**Status**: ✅ API Live  
**Version**: 1.0  
**Last Updated**: October 11, 2025
