# 🚀 ResumeIQ - VS Code Quick Start Guide

This project is **ALREADY FULLY CONFIGURED** with Vite, React, TypeScript, Tailwind CSS, and all required dependencies. Just follow these simple steps to run it.

---

## 📋 Step 1: Open the Project in VS Code

1. Open **Visual Studio Code**
2. Go to **File → Open Folder** (or press `Ctrl+K` then `Ctrl+O`)
3. Select the folder containing this project (where `package.json` is located)
4. Click **Select Folder**

---

## 📦 Step 2: Install Dependencies

You need to install the dependencies **once** before running the project.

1. Open the Terminal in VS Code:
   - Press `Ctrl + ~` (Control key + Tilde key)
   - Or go to **View → Terminal** from the menu

2. In the terminal, type:
   ```bash
   npm install
   ```

3. Press **Enter** and wait for the installation to complete. This might take 1-2 minutes.

   ✅ You'll see a message like: `added 1234 packages in 60s`

---

## 🔑 Step 3: Get Your Gemini API Key (Optional but Recommended)

The app works with mock data without an API key, but for real AI analysis, you'll need a free Gemini API key.

### How to get your free API key:
1. Go to **https://aistudio.google.com/app/apikey**
2. Sign in with your Google account (any Gmail works)
3. Click **"Create API Key"**
4. Select **"Create API key in new project"**
5. Copy the generated key (it looks like: `AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXX`)

⚠️ **Note:** The free tier has limits (15 requests per minute), which is more than enough for personal use.

---

## ▶️ Step 4: Run the Application

1. In the VS Code Terminal, type:
   ```bash
   npm run dev
   ```

2. Press **Enter**

3. You'll see output like this:
   ```
     VITE v7.2.4  ready in 300 ms

     ➜  Local:   http://localhost:5173/
     ➜  Network: use --host to expose
     ➜  press h + enter to show help
   ```

4. **Open in browser:**
   - Press `o` + Enter in the terminal (this opens it automatically)
   - Or manually open: **http://localhost:5173** in Chrome, Edge, or Firefox

---

## 🎯 Step 5: Try the App!

### Option A: Try with Mock Data (No API Key Needed)
1. On the home page, click **"Try ResumeIQ - No Signup"**
2. On the next screen, click **"Load Sample Data"**
3. Click **"Analyze Resume"**
4. You'll see a complete mock analysis instantly!

### Option B: Use Real AI Analysis (With API Key)
1. On the first screen, paste your Gemini API key
2. Click **"Start Using ResumeIQ"**
3. Upload a PDF resume or paste text
4. Paste a Job Description
5. Choose an AI Recruiter Persona
6. Click **"Analyze Resume"**

---

## 🛠️ Available Scripts

| Command | What it does |
|---------|-------------|
| `npm run dev` | Starts the development server (hot reload) |
| `npm run build` | Creates an optimized production build |
| `npm run preview` | Previews the production build locally |

---

## ❓ Common Issues & Solutions

### Issue 1: `npm install` fails
**Solution:**
- Make sure you have Node.js installed (version 18 or higher)
- Download Node.js from: https://nodejs.org/
- To check your version, run: `node --version`

### Issue 2: Port 5173 is already in use
**Solution:**
- Close any other running Vite servers
- Or run: `npm run dev -- --port 3000` (uses port 3000 instead)

### Issue 3: PDF text extraction not working
**Solution:**
- This is usually a CORS issue with the pdf.js worker
- Try uploading your PDF again
- Or paste the resume text directly as a workaround

### Issue 4: Gemini API returns errors
**Solution:**
- Verify your API key is correct
- Check if you have remaining quota at: https://aistudio.google.com/
- Wait a minute and try again (free tier has rate limits)

---

## 📁 Project Structure

```
ResumeIQ/
├── src/
│   ├── App.tsx          # Main application (all features here)
│   ├── main.tsx         # React entry point
│   ├── index.css        # Global styles (Tailwind)
│   └── utils/
│       └── cn.ts        # Utility for merging class names
├── index.html           # HTML entry point
├── vite.config.ts       # Vite configuration
├── tailwind.config.js   # Tailwind CSS configuration (if using v3)
├── tsconfig.json        # TypeScript configuration
├── package.json         # Dependencies & scripts
├── SETUP_GUIDE.md       # Detailed setup guide
└── VSCODE_QUICKSTART.md # This file
```

---

## ✨ Features You Can Test

### 1. **AI Recruiter Personas**
   - Google India Recruiter
   - Startup CTO
   - Campus Placement Officer
   - FAANG Global Recruiter

### 2. **Core Analysis**
   - Match Score (0-100%) with animated gauge
   - Missing keywords identification
   - Strongest/weakest sections analysis
   - Section-by-section actionable feedback

### 3. **Interactive Tools**
   - Bullet point rewrite assistant
   - AI Resume Coach chatbot
   - Skill gap radar chart
   - 7-Day skill bridge plan with free resources

### 4. **Advanced Features**
   - Resume export (Markdown + HTML)
   - Multi-JD comparison
   - ATS keyword heatmap
   - Dark/light mode toggle

---

## 🚀 Building for Production

When you want to deploy the app:

```bash
npm run build
```

This creates an optimized `dist` folder with:
- Minified JavaScript and CSS
- All assets properly bundled
- Ready to deploy to Vercel, Netlify, or any static hosting

### To test the production build:
```bash
npm run preview
```

---

## 📚 Useful Links

- **Google AI Studio (Get API Key):** https://aistudio.google.com/
- **Vite Documentation:** https://vite.dev/
- **Tailwind CSS:** https://tailwindcss.com/
- **React Documentation:** https://react.dev/
- **Deploy to Vercel:** https://vercel.com/

---

## 🎉 That's It!

You now have a fully working AI-powered resume analyzer running locally. 

**To stop the server:** Press `Ctrl + C` in the terminal.

**To restart:** Just run `npm run dev` again.

---

Need help?
- Check the detailed `SETUP_GUIDE.md` for more information
- Or look at the comments in `src/App.tsx` to understand how features work

Enjoy using ResumeIQ! 🚀
