# 🚀 Invite Feature - Deployment Checklist

## Pre-Deployment

- [ ] All code committed to git
- [ ] Build passes locally: `npm run build`
- [ ] No TypeScript errors
- [ ] All tests pass
- [ ] Code reviewed

---

## Production Deployment

### Step 1: SSH to Server
```bash
ssh root@srv777326
cd /home/tixly/tixly-backend
```

### Step 2: Pull Latest Code
```bash
git pull origin main
```

### Step 3: Install Dependencies
```bash
npm install
```

### Step 4: Apply Database Migration
```bash
npx prisma migrate deploy
```

**Verify:**
```bash
psql -U your_username -d tixly -c "SELECT table_name FROM information_schema.tables WHERE table_name IN ('InviteCode', 'Referral');"
```

Expected output: Both tables should exist

### Step 5: Regenerate Prisma Client
```bash
npx prisma generate
```

### Step 6: Build
```bash
npm run build
```

**Verify:** No errors in output

### Step 7: Restart Service
```bash
pm2 restart tixly-be
```

### Step 8: Verify Service Running
```bash
pm2 status
pm2 logs tixly-be
```

Expected: Service should be online

---

## Post-Deployment Verification

### 1. Check Service Health
```bash
curl http://localhost:3001/api/health
```

### 2. Test Generate Code Endpoint
```bash
# Get a valid JWT token first
TOKEN="your_jwt_token"

curl -X POST http://localhost:3001/api/invites/generate-code \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json"
```

Expected: Returns code, link, and metadata

### 3. Test Get Code Endpoint
```bash
curl -X GET http://localhost:3001/api/invites/my-code \
  -H "Authorization: Bearer $TOKEN"
```

Expected: Returns same code as generated

### 4. Test Validate Code Endpoint
```bash
curl -X GET http://localhost:3001/api/invites/validate/AC242F
```

Expected: Returns valid status

### 5. Check Database
```bash
psql -U your_username -d tixly

# Check InviteCode table
SELECT COUNT(*) FROM "InviteCode";

# Check Referral table
SELECT COUNT(*) FROM "Referral";

# Exit
\q
```

### 6. Monitor Logs
```bash
pm2 logs tixly-be --lines 100
```

Look for:
- No error messages
- Service started successfully
- Routes registered

---

## Rollback Plan (If Needed)

### If Migration Fails
```bash
# Revert migration
npx prisma migrate resolve --rolled-back 20251021_add_invite_system

# Or manually delete tables
psql -U your_username -d tixly -c "DROP TABLE IF EXISTS \"Referral\"; DROP TABLE IF EXISTS \"InviteCode\";"
```

### If Build Fails
```bash
# Revert code
git revert HEAD

# Rebuild
npm run build

# Restart
pm2 restart tixly-be
```

### If Service Won't Start
```bash
# Check logs
pm2 logs tixly-be

# Restart
pm2 restart tixly-be

# If still failing, revert
git revert HEAD
npm run build
pm2 restart tixly-be
```

---

## Monitoring After Deployment

### Daily Checks (First Week)
- [ ] Service running: `pm2 status`
- [ ] No errors in logs: `pm2 logs tixly-be`
- [ ] Endpoints responding: Test generate-code
- [ ] Database healthy: Check table counts

### Weekly Checks
- [ ] Referral count growing
- [ ] No failed referrals
- [ ] Tickets being awarded
- [ ] Missions updating
- [ ] Badges updating

### Metrics to Track
- Total invite codes generated
- Total referrals completed
- Average tickets per referral
- Mission completion rate
- Badge unlock rate

---

## Troubleshooting

### Issue: Migration fails with "relation already exists"
**Solution:**
```bash
npx prisma migrate resolve --applied 20251021_add_invite_system
```

### Issue: Prisma client not updated
**Solution:**
```bash
npx prisma generate
npm run build
```

### Issue: Service won't start
**Solution:**
```bash
pm2 logs tixly-be  # Check logs
pm2 restart tixly-be  # Restart
```

### Issue: Endpoints returning 404
**Solution:**
```bash
# Verify routes registered
grep -r "invites" src/server.ts

# Rebuild
npm run build

# Restart
pm2 restart tixly-be
```

### Issue: Referrals not being created
**Solution:**
```bash
# Check logs for errors
pm2 logs tixly-be

# Verify database tables exist
psql -U your_username -d tixly -c "SELECT * FROM \"InviteCode\" LIMIT 1;"

# Check if code is valid
psql -U your_username -d tixly -c "SELECT * FROM \"InviteCode\" WHERE \"isActive\" = true;"
```

---

## Success Criteria

✅ Service running without errors
✅ All endpoints responding
✅ Database tables created
✅ Invite codes can be generated
✅ Referrals can be created
✅ Tickets being awarded
✅ Missions updating
✅ Badges updating
✅ No errors in logs

---

## Deployment Complete! 🎉

Once all checks pass:
1. Document deployment date/time
2. Notify team of new feature
3. Monitor for issues
4. Gather user feedback

---

**Deployment Date:** _______________
**Deployed By:** _______________
**Status:** ✅ COMPLETE / ❌ FAILED

**Notes:**
_________________________________
_________________________________
_________________________________

