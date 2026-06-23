# 🎰 Jackpot Machine - Database Deployment Summary

## 📋 What You Need

### **Files Created**

1. **jackpot_migration.sql** - Ready-to-run SQL migration script
2. **JACKPOT_DATABASE_QUERIES.md** - Complete query reference
3. **JACKPOT_SQL_QUERIES_REFERENCE.md** - Organized queries by use case
4. **JACKPOT_PRODUCTION_DEPLOYMENT.md** - Step-by-step deployment guide

---

## 🚀 Quick Start (3 Steps)

### **Step 1: Backup**
```bash
pg_dump -U username -d tixly > backup_$(date +%Y%m%d_%H%M%S).sql
```

### **Step 2: Deploy**
```bash
psql -U username -d tixly -f jackpot_migration.sql
```

### **Step 3: Verify**
```bash
psql -U username -d tixly -c "SELECT * FROM information_schema.tables WHERE table_name IN ('SpinResult', 'SpinQuota');"
```

---

## 📊 Database Schema

### **SpinResult Table**
Stores each spin result with reward information.

```
Columns:
- id (TEXT) - Primary Key
- userId (TEXT) - Foreign Key to User
- quotaId (TEXT) - Foreign Key to SpinQuota
- column1, column2, column3 (TEXT) - Symbols (gem, ticket, play-icon)
- rewardType (TEXT) - TICKET or EXTRA_SPIN
- rewardAmount (INTEGER) - Amount of reward
- isJackpot (BOOLEAN) - Is this a jackpot?
- createdAt (TIMESTAMP) - When spin occurred

Indexes:
- SpinResult_userId_createdAt_idx
```

---

### **SpinQuota Table**
Tracks daily spin limits per user.

```
Columns:
- id (TEXT) - Primary Key
- userId (TEXT) - Foreign Key to User
- date (DATE) - Today's date
- freeSpinUsed (BOOLEAN) - Was free spin used?
- extraSpins (INTEGER) - Extra spins available (0-2)
- createdAt (TIMESTAMP) - When quota created
- updatedAt (TIMESTAMP) - When quota updated

Unique Constraint:
- userId + date (one quota per user per day)

Indexes:
- SpinQuota_userId_date_idx
```

---

## 🔄 Reward Structure

### **MEGA JACKPOT**
```
💎💎💎 → +100 Tickets
```

### **JACKPOT**
```
🎫🎫🎫 → +50 Tickets
```

### **Extra Spins**
```
🎬🎬🎬 → +2 Extra Spins
```

### **Pairs & Mixed**
```
💎💎 → +40 Tickets
🎫🎫 → +20 Tickets
🎬🎬 → +1 Extra Spin
💎🎫🎫 → +30 Tickets
💎🎫🎬 → +25 Tickets
💎🎬🎬 → +15 Tickets
🎫🎫🎬 → +15 Tickets
🎫🎬🎬 → +5 Tickets
(any other) → +2 Tickets
```

---

## 📁 Files to Deploy

### **Backend Code**
- `src/modules/games/controller.ts` - Updated controller with reward logic
- `src/modules/games/routes.ts` - Updated routes
- `prisma/schema.prisma` - Updated schema (if using Prisma)

### **Database**
- `jackpot_migration.sql` - SQL migration script

---

## ✅ Deployment Checklist

- [ ] Backup database created
- [ ] SQL migration applied
- [ ] Tables verified
- [ ] Indexes verified
- [ ] Foreign keys verified
- [ ] Backend code deployed
- [ ] Services restarted
- [ ] API endpoints tested
- [ ] Sample spin tested
- [ ] Logs checked

---

## 🧪 Test Queries

### **Verify Tables Exist**
```sql
SELECT table_name FROM information_schema.tables 
WHERE table_name IN ('SpinResult', 'SpinQuota');
```

### **Check Row Counts**
```sql
SELECT 'SpinResult' as table_name, COUNT(*) as rows FROM "SpinResult"
UNION ALL
SELECT 'SpinQuota' as table_name, COUNT(*) as rows FROM "SpinQuota";
```

### **Check Indexes**
```sql
SELECT indexname, tablename FROM pg_indexes 
WHERE tablename IN ('SpinResult', 'SpinQuota');
```

---

## 🔗 API Endpoints

### **POST /api/games/spin-result**
Submit spin result and get reward.

**Request:**
```json
{
  "column1": "gem",
  "column2": "gem",
  "column3": "gem"
}
```

**Response:**
```json
{
  "success": true,
  "reward": {
    "type": "TICKET",
    "amount": 100,
    "label": "💎💎💎 MEGA JACKPOT! +100 Tickets"
  },
  "userBalance": {
    "tickets": 100,
    "spinsRemaining": 0
  },
  "isJackpot": true
}
```

---

### **GET /api/games/spin-status**
Get user's spin status and quota.

**Response:**
```json
{
  "success": true,
  "spinsRemaining": 1,
  "freeSpinUsed": false,
  "extraSpins": 0,
  "resetTime": "2024-10-22T00:00:00Z"
}
```

---

### **GET /api/games/spin-history**
Get user's spin history.

**Response:**
```json
{
  "success": true,
  "spins": [
    {
      "id": "spin-123",
      "combination": {
        "column1": "gem",
        "column2": "gem",
        "column3": "gem"
      },
      "reward": {
        "type": "TICKET",
        "amount": 100
      },
      "isJackpot": true,
      "createdAt": "2024-10-21T10:30:00Z"
    }
  ],
  "total": 1,
  "page": 1,
  "pageSize": 20
}
```

---

## 🚨 Rollback Plan

If something goes wrong:

```bash
# Restore from backup
psql -U username -d tixly < backup_YYYYMMDD_HHMMSS.sql

# Or drop tables
psql -U username -d tixly -c "DROP TABLE IF EXISTS \"SpinResult\" CASCADE;"
psql -U username -d tixly -c "DROP TABLE IF EXISTS \"SpinQuota\" CASCADE;"
```

---

## 📞 Support

### **Common Issues**

**Issue**: Foreign key constraint error
**Solution**: Ensure User table exists and has records

**Issue**: Duplicate key error
**Solution**: Check if tables already exist, use `IF NOT EXISTS`

**Issue**: Permission denied
**Solution**: Ensure user has CREATE TABLE permissions

---

## 📚 Documentation Files

1. **JACKPOT_DATABASE_QUERIES.md** - All queries with examples
2. **JACKPOT_SQL_QUERIES_REFERENCE.md** - Organized by use case
3. **JACKPOT_PRODUCTION_DEPLOYMENT.md** - Step-by-step guide
4. **jackpot_migration.sql** - Ready-to-run script

---

## 🎯 Next Steps

1. ✅ Review database schema
2. ✅ Backup production database
3. ✅ Run migration script
4. ✅ Verify tables created
5. ✅ Deploy backend code
6. ✅ Test API endpoints
7. ✅ Monitor logs

---

**Ready for production deployment!** 🚀🎰

