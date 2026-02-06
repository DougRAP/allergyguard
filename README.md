# AllergyGuard — Food Allergy Detection & Meal Tracker

AI-powered food scanner that detects allergens and tracks your nutritional intake.

## What It Does
- **Scan food** with your camera → AI identifies ingredients and flags allergens
- **Personalized alerts** based on your allergen profile (9 major allergens + celiac)
- **Track meals** with calories, protein, carbs, and fat
- **Works on any device** — mobile-first PWA design

## Project Structure
```
allergyguard/
├── netlify.toml              # Netlify build config
├── netlify/functions/
│   └── analyze.js            # Serverless API proxy (keeps key safe)
└── src/
    └── index.html            # Complete app (single file, no build step)
```

## Deploy to Netlify (5 minutes)

### 1. Get an Anthropic API Key
- Go to https://console.anthropic.com
- Create an API key
- You'll need this in step 4

### 2. Push to GitHub
```bash
cd allergyguard
git init
git add .
git commit -m "AllergyGuard initial deploy"
git remote add origin https://github.com/YOUR_USERNAME/allergyguard.git
git push -u origin main
```

### 3. Connect to Netlify
- Go to https://app.netlify.com
- Click **"Add new site"** → **"Import an existing project"**
- Select your GitHub repo
- Build settings will auto-detect from `netlify.toml`:
  - **Publish directory:** `src`
  - **Functions directory:** `netlify/functions`
- Click **Deploy**

### 4. Add Your API Key
- In Netlify dashboard → **Site settings** → **Environment variables**
- Add: `ANTHROPIC_API_KEY` = your key from step 1
- Redeploy (Deploys tab → Trigger deploy)

### 5. Done!
Your site is live at `https://your-site-name.netlify.app`

## How It Works

```
[Phone Camera] → [Upload Image]
                       ↓
              [Netlify Function]  ← ANTHROPIC_API_KEY (server-side, secret)
                       ↓
              [Anthropic Claude API]  ← Analyzes image with vision
                       ↓
              [JSON Response]  → allergens, nutrition, alerts
                       ↓
              [Display Results]  → log meal to localStorage
```

The serverless function (`netlify/functions/analyze.js`) is the key piece — it:
- Receives the image from the browser
- Calls Claude's API with your secret key
- Returns the analysis to the frontend

Your API key never touches the browser.

## Cost Estimate
- **Netlify:** Free tier covers ~125K function invocations/month
- **Anthropic API:** ~$0.01-0.03 per scan (Sonnet model with image input)
- Typical user scanning 5 meals/day ≈ $4.50/month

## Local Development
```bash
# Install Netlify CLI
npm install -g netlify-cli

# Set your API key
export ANTHROPIC_API_KEY=your_key_here

# Run locally (serves site + functions)
netlify dev
```
Opens at http://localhost:8888

## Customization
- **Add allergens:** Edit the `ALLERGENS` array in `index.html`
- **Change AI model:** Edit `model` in `analyze.js` (e.g., use `claude-haiku-4-5-20251001` for cheaper scans)
- **Adjust prompts:** Edit `systemPrompt` in `analyze.js` to change what the AI looks for
