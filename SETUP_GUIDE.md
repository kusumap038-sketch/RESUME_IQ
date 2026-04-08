# ResumeIQ - Complete Setup Guide for VS Code

## 🎯 Quick Overview
ResumeIQ is "The AI Recruiter in Your Pocket" - an AI-powered resume analyzer specifically designed for Indian college students.

---

## 📋 Prerequisites (Install These First)

### 1. Install Node.js
- Download from: https://nodejs.org/
- Choose **LTS version** (currently 20.x or 22.x)
- Verify installation:
  ```bash
  node --version
  npm --version
  ```

### 2. Install VS Code
- Download from: https://code.visualstudio.com/

### 3. Get Your Gemini API Key (FREE)
- Go to: https://aistudio.google.com/app/apikey
- Sign in with your Google account
- Click "Create API Key" → "Create API key in new project"
- Copy the key (looks like: `AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXX`)

---

## 🚀 Step-by-Step Setup in VS Code

### Step 1: Open VS Code Terminal
- Open VS Code
- Press `Ctrl + ~` (or `Cmd + ~` on Mac) to open the Terminal
- Or go to: **View → Terminal**

### Step 2: Create a New Project Folder
```bash
# Create and navigate to your project folder
mkdir ResumeIQ
cd ResumeIQ
```

### Step 3: Initialize a Vite + React + TypeScript Project
```bash
# Create a new Vite project
npm create vite@latest . -- --template react-ts
```
- When asked "Ok to proceed?", type `y` and press Enter

### Step 4: Install Required Dependencies
```bash
# Install core dependencies
npm install react react-dom pdfjs-dist recharts canvas-confetti lucide-react

# Install TypeScript types
npm install -D @types/node @types/pdfjs-dist @types/canvas-confetti

# Install Tailwind CSS
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

### Step 5: Configure Tailwind CSS
Replace the content of `tailwind.config.js` with:
```javascript
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eff6ff',
          500: '#3b82f6',
          700: '#1d4ed8',
          900: '#1e3a8a',
        }
      }
    },
  },
  plugins: [],
}
```

### Step 6: Update CSS
Replace `src/index.css` with:
```css
@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  font-family: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

.animate-fadeIn {
  animation: fadeIn 0.5s ease-out;
}

.glow {
  box-shadow: 0 0 20px rgba(59, 130, 246, 0.3);
}

.glow-text {
  text-shadow: 0 0 20px rgba(59, 130, 246, 0.5);
}
```

### Step 7: Create the Main App Component
Create a new file `src/App.tsx` and paste the complete ResumeIQ code from the `src/App.tsx` file in this project.

### Step 8: Update index.html
Update the title in `index.html`:
```html
<title>ResumeIQ - AI Resume Analyzer</title>
```

### Step 9: Configure pdf.js
In your App.tsx, make sure you add this at the top (after imports):
```typescript
// Configure pdf.js worker
import * as pdfjsLib from 'pdfjs-dist';
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/4.0.379/pdf.worker.min.js`;
```

---

## ▶️ Running the Application

### 1. Start the Development Server
```bash
npm run dev
```

### 2. Open in Browser
- You'll see a message like: `Local: http://localhost:5173/`
- Press `o` + Enter in the terminal to open automatically
- Or manually open: http://localhost:5173 in your browser

### 3. Use the App
1. On first load, you'll see an API key input screen
2. Paste your Gemini API key (from Google AI Studio)
3. Start using ResumeIQ!

---

## 📁 Project Structure

```
ResumeIQ/
├── src/
│   ├── App.tsx          # Main application code
│   ├── index.tsx        # Entry point
│   └── index.css        # Global styles + Tailwind
├── index.html           # HTML entry
├── tailwind.config.js   # Tailwind configuration
├── tsconfig.json        # TypeScript configuration
├── vite.config.ts       # Vite configuration
└── package.json         # Dependencies
```

---

## 🎯 Quick Test (Without API Key)

You can test the UI first by using the **"Try Demo"** feature on the landing page:
1. Run `npm run dev`
2. On the home page, click **"Try ResumeIQ - No Signup"**
3. Click **"Load Sample Data"** to see how the analysis looks
4. This uses mock data and doesn't require an API key

---

## 🔧 Troubleshooting Common Issues

### Issue 1: `npm install` fails
**Solution:**
- Make sure you have Node.js 18+ installed
- Try deleting `node_modules` and `package-lock.json`:
  ```bash
  rm -rf node_modules package-lock.json
  npm install
  ```

### Issue 2: PDF extraction not working
**Solution:**
- Make sure you're using pdf.js version 4.0.379
- Check that the worker URL is correct in App.tsx

### Issue 3: Gemini API returns errors
**Solution:**
- Verify your API key is correct
- Check if you have remaining quota in Google AI Studio
- Make sure you're not using special characters in your resume/JD

### Issue 4: Tailwind CSS not working
**Solution:**
- Verify the `content` paths in `tailwind.config.js`
- Make sure `index.css` has `@tailwind base; @tailwind components; @tailwind utilities;`

---

## 🚀 Building for Production

```bash
# Create optimized production build
npm run build
```

This creates a `dist` folder with:
- Optimized JavaScript and CSS
- Ready to deploy to Vercel, Netlify, or any static hosting

### Test Production Build
```bash
npm run preview
```

---

## 📝 Environment Variables (Optional)

Create a `.env` file in your project root:
```env
VITE_GEMINI_API_KEY=your_api_key_here
```

You can access it in code as:
```typescript
const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
```

⚠️ **Never commit `.env` to Git!** Add it to `.gitignore`.

---

## 🎉 You're Ready!

You now have a fully working ResumeIQ application. Features you can test:

1. ✅ Upload PDF resumes (client-side extraction)
2. ✅ Paste Job Descriptions
3. ✅ Choose AI Recruiter Personas
4. ✅ Get Match Score & Detailed Analysis
5. ✅ Interactive Bullet Rewrite Assistant
6. ✅ AI Resume Coach Chatbot
7. ✅ Skill Gap Radar Chart
8. ✅ 7-Day Skill Bridge Plan
9. ✅ Resume Export
10. ✅ Multi-JD Comparison
11. ✅ ATS Keyword Heatmap
12. ✅ Dark/Light Mode

---

## 📚 Additional Resources

- **Google AI Studio:** https://aistudio.google.com/
- **pdf.js Documentation:** https://mozilla.github.io/pdf.js/
- **Recharts Documentation:** https://recharts.org/
- **Tailwind CSS:** https://tailwindcss.com/
- **Vercel Deployment:** https://vercel.com/

---

Need help? Create an issue or check the project documentation!
