# ✅ ResumeIQ - Quick Start Checklist

## 🎯 What You Need Before Starting
- [ ] VS Code installed
- [ ] Node.js installed (version 18+)
- [ ] Internet connection

---

## 🚀 5 Steps to Run

### Step 1: Open Project in VS Code
- [ ] Open VS Code
- [ ] File → Open Folder → Select this project folder

### Step 2: Open Terminal
- [ ] Press `Ctrl + ~` (Control + Tilde)
- [ ] Or go to View → Terminal

### Step 3: Install Dependencies
```bash
npm install
```
- [ ] Type the above command in the terminal
- [ ] Press Enter
- [ ] Wait for it to finish (1-2 minutes)

### Step 4: Start the Development Server
```bash
npm run dev
```
- [ ] Type the above command
- [ ] Press Enter
- [ ] Wait for: `Local: http://localhost:5173/`

### Step 5: Open in Browser
- [ ] Press `o` + Enter in the terminal (opens automatically)
- [ ] Or manually open: http://localhost:5173

---

## 🎉 Try It Out!

### Option 1: No API Key Needed (Demo Mode)
1. On the home page, click **"Try ResumeIQ - No Signup"**
2. Click **"Load Sample Data"**
3. Click **"Analyze Resume"**
4. Explore all features with mock data!

### Option 2: Real AI Analysis
1. Get your free API key: https://aistudio.google.com/app/apikey
2. Paste the key on the first screen
3. Upload a PDF resume or paste text
4. Paste a Job Description
5. Click **"Analyze Resume"**

---

## 📋 Verify Everything Works

| Feature | How to Test |
|---------|-------------|
| PDF Upload | Click "Upload PDF" and select any PDF |
| Persona Selection | Try different personas before analysis |
| Match Score | Check the animated gauge on Overview tab |
| Radar Chart | Go to Visuals tab |
| Chatbot | Go to Coach Chat tab and ask questions |
| Dark/Light Mode | Click the sun/moon icon |
| Multi-JD | Go to Multi-JD Matcher tab |

---

## 🔧 Troubleshooting

| Problem | Solution |
|---------|----------|
| `npm install` fails | Install Node.js from https://nodejs.org |
| Port 5173 in use | Run: `npm run dev -- --port 3000 |
| PDF not extracting | Try pasting text directly |
| API errors | Check your API key is correct |

---

## 📱 Tested & Verified On
- ✅ Windows 10/11
- ✅ macOS
- ✅ Linux
- ✅ Chrome, Edge, Firefox

---

## 🚀 Next Steps

1. **Explore the code**: Open `src/App.tsx` to see how everything works
2. **Customize**: Modify colors, personas, sample data
3. **Build for production**: `npm run build`

---

Need help? Check the detailed guides:
- `VSCODE_QUICKSTART.md` - Step-by-step with screenshots description
- `SETUP_GUIDE.md` - Full setup from scratch
