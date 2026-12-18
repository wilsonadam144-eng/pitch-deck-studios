# WoMM Pitch Deck Studio — Free Deployment Guide (No Docker Required)

## Option 1: Render.com Free Node.js Web Service (No Docker!)
1. Unzip this package and upload the folder to a free GitHub repository.
2. Go to **https://dashboard.render.com/** -> **New -> Web Service** -> select your GitHub repo.
3. Settings:
   - **Runtime:** `Node` (NOT Docker)
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `node server/index.js`
   - **Instance Type:** `Free`
4. Add your 3 Environment Variables:
   - `SERPER_API_KEY`
   - `PSI_API_KEY`
   - `GEMINI_API_KEY`
5. Click **Deploy Web Service**. (When Chrome isn't installed on a plain Node.js host, the app automatically uses the free Microlink screenshot API for desktop/mobile mockups!)

## Option 2: Koyeb Free Web Service (Node.js Buildpack — No Docker!)
1. Go to **https://app.koyeb.com/** -> **Create Web Service** -> **GitHub**.
2. Choose **Buildpack (Node.js)**, Build: `npm install && npm run build`, Run: `node server/index.js`.
3. Add `SERPER_API_KEY`, `PSI_API_KEY`, `GEMINI_API_KEY` and deploy on the **Free** tier.

## Option 3: Hugging Face Spaces (16 GB RAM Free)
1. Go to **https://huggingface.co/new-space**, select **Docker -> Blank -> CPU basic (16 GB · FREE)** (Docker *inside* Hugging Face Spaces is free on CPU basic; you do not need Docker installed on your PC).
2. Upload the unzipped files and add your 3 keys under **Settings -> Variables and secrets**.

## Option 4: Run Locally on Windows / Mac
```bash
npm install
npm run build
npm start
```
Open `http://localhost:3001`.
