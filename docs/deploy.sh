#!/bin/bash

echo "🚀 Starting deployment of coraffle-be..."

# Stop on error
set -e

echo "📁 Switching to backend directory..."
cd /home/tixly/tixly-backend

echo "📦 Pulling latest code from GitHub..."
git pull origin main

echo "📚 Installing dependencies..."
npm install

echo "🧱 Building the project..."
npm run build

echo "🔁 Restarting PM2 process..."
pm2 restart coraffle-be || {
  echo "❌ PM2 process not found, starting it now..."
  pm2 start dist/server.js --name coraffle-be
}

echo "✅ Deployment completed successfully!"