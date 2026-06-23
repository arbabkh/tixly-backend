# Email Setup Guide for Google Workspace (vinty.win)

## 🔐 Setting Up App Password for vinty@vinty.win

Since `vinty.win` is hosted on Google's mail servers (Google Workspace), you need to create an **App Password** instead of using your regular email password.

### Step 1: Enable 2-Step Verification (if not already enabled)

1. Go to your Google Account: https://myaccount.google.com/
2. Navigate to **Security** → **2-Step Verification**
3. Follow the prompts to enable it

### Step 2: Create an App Password

1. Go to: https://myaccount.google.com/apppasswords
2. Select app: **Mail**
3. Select device: **Other (Custom name)**
4. Name it: **Tixly Backend**
5. Click **Generate**
6. **Copy the 16-character password** (it will look like: `abcd efgh ijkl mnop`)

### Step 3: Update .env File

Replace the `EMAIL_PASSWORD` in your `.env` file with the App Password (remove spaces):

```env
EMAIL_USER=vinty@vinty.win
EMAIL_PASSWORD=abcdefghijklmnop  # ← Use the generated App Password (no spaces)
EMAIL_FROM=Vinty <vinty@vinty.win>  # Optional: Display name
```

### Step 4: Restart PM2

```bash
cd /home/tixly/tixly-backend
pm2 restart coraffle-be
```

### Step 5: Test Email Sending

Test registration with email verification:

```bash
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123",
    "sendEmailVerification": true
  }'
```

Check logs for success:
```bash
pm2 logs coraffle-be --lines 20
```

## 🔍 Troubleshooting

### Issue: "Username and Password not accepted"
**Solution**: You're using the regular password instead of App Password. Follow Step 2 above.

### Issue: "Less secure app access"
**Solution**: Google Workspace doesn't support "less secure apps". You MUST use App Password with 2-Step Verification.

### Issue: Still not working
**Checklist**:
- ✅ 2-Step Verification is enabled
- ✅ App Password is generated (not regular password)
- ✅ App Password has no spaces
- ✅ EMAIL_USER matches the Google Workspace account
- ✅ PM2 restarted after .env changes

## 📧 Current SMTP Configuration

The backend is now configured to use:
- **SMTP Host**: `smtp.gmail.com`
- **SMTP Port**: `587` (STARTTLS)
- **Security**: TLS enabled
- **Auth**: App Password required

This works for both:
- Regular Gmail accounts (`@gmail.com`)
- Google Workspace custom domains (`@vinty.win`)

## ✅ Verification

After setup, test by:
1. Register with `sendEmailVerification: true`
2. Check response: `"emailVerificationSent": true`
3. Check email inbox for OTP
4. Check PM2 logs for confirmation (no EAUTH errors)

---

**Need Help?**
- Google Workspace Admin Console: https://admin.google.com/
- App Passwords: https://myaccount.google.com/apppasswords
- Google SMTP Settings: https://support.google.com/a/answer/176600
