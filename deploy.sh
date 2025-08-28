#!/bin/bash

# Polluted Cities Frontend Deployment Script
# This script helps prepare the frontend for deployment

echo "🚀 Preparing Polluted Cities Frontend for deployment..."

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo "❌ Error: package.json not found. Please run this script from the frontend directory."
    exit 1
fi

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Build the application
echo "🔨 Building application..."
npm run build

# Check if build was successful
if [ ! -d "build" ]; then
    echo "❌ Error: Build failed. build directory not found."
    exit 1
fi

echo "✅ Build completed successfully!"
echo "📁 Build files are in the 'build' directory"
echo ""
echo "🌐 To deploy to Render:"
echo "1. Push your code to GitHub"
echo "2. Connect your repository to Render"
echo "3. Use the render.yaml configuration"
echo ""
echo "🔗 Your app will be available at: https://polluted-cities-frontend.onrender.com"
echo "🔗 Backend API: https://polluted-cities-app.onrender.com"
