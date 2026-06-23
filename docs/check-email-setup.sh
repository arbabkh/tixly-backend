#!/bin/bash

# Quick Email Service Fix Script for vinty@vinty.win

echo "🔍 Checking Google Workspace Email Configuration..."
echo ""

# Test current configuration
echo "📧 Current Email: vinty@vinty.win"
echo "🔐 Testing with regular password..."
echo ""

# Test SMTP port 587
echo "Test 1: SMTP Port 587 (STARTTLS)"
timeout 5 bash -c 'cat < /dev/null > /dev/tcp/smtp.gmail.com/587' && echo "✅ Port 587 is reachable" || echo "❌ Port 587 is blocked"

# Test SMTP port 465
echo "Test 2: SMTP Port 465 (SSL)"
timeout 5 bash -c 'cat < /dev/null > /dev/tcp/smtp.gmail.com/465' && echo "✅ Port 465 is reachable" || echo "❌ Port 465 is blocked"

echo ""
echo "🎯 Recommended Actions:"
echo ""
echo "Option 1: Contact Google Workspace Admin"
echo "   → Ask them to enable 'App Passwords' or 'Less secure apps'"
echo "   → Admin Console: https://admin.google.com/"
echo ""
echo "Option 2: Switch to SendGrid (5 minutes setup)"
echo "   → Sign up: https://sendgrid.com/"
echo "   → Free: 100 emails/day forever"
echo "   → Just add SENDGRID_API_KEY to .env"
echo ""
echo "Option 3: Use Resend (Modern & Easy)"
echo "   → Sign up: https://resend.com/"
echo "   → Free: 3,000 emails/month"
echo "   → Add RESEND_API_KEY to .env"
echo ""
echo "Test your current setup:"
echo "   cd /home/tixly/tixly-backend"
echo "   npx ts-node test-email.ts"
echo ""
