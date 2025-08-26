# ClassFox - GitHub Pages Deployment

This guide will help you deploy ClassFox to GitHub Pages.

## Quick Setup Steps

### 1. Create a GitHub Repository

1. Go to [GitHub](https://github.com) and create a new repository
2. Name it `classfox` (or any name you prefer)
3. Make it public (required for free GitHub Pages)
4. Don't initialize with README since you'll push existing code

### 2. Update Configuration

1. Edit `vite.config.github.ts` and change the base path:
   ```ts
   base: '/your-repo-name/', // Replace with your actual repo name
   ```

2. Edit `package-github.json` and update the homepage:
   ```json
   "homepage": "https://yourusername.github.io/your-repo-name"
   ```

### 3. Push to GitHub

```bash
# Initialize git (if not already done)
git init

# Add all files
git add .

# Commit
git commit -m "Initial commit: ClassFox application"

# Add remote (replace with your repo URL)
git remote add origin https://github.com/yourusername/your-repo-name.git

# Push to main branch
git push -u origin main
```

### 4. Enable GitHub Pages

1. Go to your repository on GitHub
2. Click on "Settings" tab
3. Scroll down to "Pages" section
4. Under "Source", select "GitHub Actions"
5. The workflow will automatically deploy your site

### 5. Access Your Site

After the deployment completes (usually 2-3 minutes), your site will be available at:
`https://yourusername.github.io/your-repo-name`

## Features Available on GitHub Pages

✅ **Working Features:**
- Student and teacher registration with unique IDs
- Batch creation and joining with codes
- Payment status tracking (stored in browser localStorage)
- Real-time-like notifications (simulated)
- All UI components and navigation

⚠️ **Limitations:**
- No real backend server (uses localStorage instead)
- No real-time WebSocket connections (simulated with local notifications)
- Data is stored locally in each user's browser
- No cross-device data synchronization

## Local Development

To test the GitHub Pages version locally:

```bash
# Copy the GitHub-specific files
cp package-github.json package.json
cp vite.config.github.ts vite.config.ts
cp client/src/lib/queryClient-github.ts client/src/lib/queryClient.ts

# Install dependencies
npm install

# Run development server
npm run dev
```

## File Structure for GitHub Pages

- `package-github.json` - Dependencies for static deployment
- `vite.config.github.ts` - Vite config for GitHub Pages
- `client/src/lib/queryClient-github.ts` - Mock API client
- `client/src/lib/mockStorage.ts` - Browser-based data storage
- `.github/workflows/deploy.yml` - Automatic deployment workflow

## Troubleshooting

**Site not loading?**
- Check if the base path in `vite.config.github.ts` matches your repository name
- Ensure GitHub Pages is enabled in repository settings

**Features not working?**
- Clear browser cache and localStorage
- Check browser console for errors

**Deployment failing?**
- Check the "Actions" tab in your GitHub repository for build logs
- Ensure all file paths are correct