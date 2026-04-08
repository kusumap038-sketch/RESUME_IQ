import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import confetti from 'canvas-confetti';
import { useAuth } from './auth';
import AuthModal from './AuthModal';
import HistoryPanel from './HistoryPanel';

// Types
interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface SkillGap {
  skill: string;
  current: number;
  required: number;
  resources: { title: string; url: string }[];
}

interface AnalysisResult {
  matchScore: number;
  missingKeywords: string[];
  matchedKeywords: string[];
  partialKeywords: string[];
  strongestSections: string[];
  weakestSections: string[];
  feedback: { section: string; text: string; priority: 'high' | 'medium' | 'low' }[];
  skillGaps: SkillGap[];
  rewrittenBullets: { original: string; rewritten: string }[];
  atsKeywords: { text: string; type: 'matched' | 'missing' | 'partial' }[];
  projectedScore: number;
}

type Persona = 'google' | 'startup' | 'campus' | 'faang';
type Tab = 'overview' | 'feedback' | 'rewrite' | 'chat' | 'visuals' | 'export' | 'multijd' | 'nextsteps';

// Configure pdf.js worker - use matching version from unpkg
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@5.6.205/build/pdf.worker.min.mjs`;

// Persona definitions
const PERSONAS: Record<Persona, { name: string; icon: string; description: string; focus: string; tone: string }> = {
  google: {
    name: 'Google India Recruiter',
    icon: '🌐',
    description: 'Focuses on impact, tech depth, and scalability',
    focus: 'impact & tech depth',
    tone: 'analytical and data-driven',
  },
  startup: {
    name: 'Startup CTO',
    icon: '🚀',
    description: 'Values speed, ownership, and hands-on experience',
    focus: 'speed & ownership',
    tone: 'direct and practical',
  },
  campus: {
    name: 'Campus Placement Officer',
    icon: '🏛️',
    description: 'TCS/Infosys/Wipro style - academics and structure',
    focus: 'academics & structure',
    tone: 'formal and process-oriented',
  },
  faang: {
    name: 'FAANG Global Recruiter',
    icon: '💎',
    description: 'Global standards - leadership and bar-raising',
    focus: 'leadership & excellence',
    tone: 'high-expectations and structured',
  },
};

// Sample data
const SAMPLE_RESUME = `RAHUL SHARMA
Bangalore, Karnataka | +91 98765 43210 | rahul.sharma@email.com | github.com/rahulsharma | linkedin.com/in/rahulsharma

EDUCATION
Bachelor of Technology in Computer Science
RV College of Engineering, Bangalore
CGPA: 8.2/10 | 2021 - 2025
Relevant Coursework: Data Structures, Algorithms, DBMS, OS, Computer Networks

TECHNICAL SKILLS
Languages: Python, Java, C++, JavaScript
Frameworks: React, Node.js, Express
Tools: Git, Docker, VS Code
Databases: MySQL, MongoDB

PROJECTS
E-Commerce Platform
- Built a full-stack e-commerce website using React and Node.js
- Used MongoDB for database
- Implemented user authentication and product catalog

Chat Application
- Made a real-time chat app with Socket.io
- Users can join rooms and send messages
- Used React for frontend

Internship at Tech Startup (2024)
- Worked on their web app
- Did some frontend tasks
- Helped with bug fixes

EXTRACURRICULAR
- Participated in hackathons
- Member of coding club
- Volunteer at college fest`;

const SAMPLE_JD = `Software Development Intern - Summer 2025
Amazon Web Services, Bangalore

About the Role:
We are looking for passionate software engineering interns to join our team in Bangalore. This is a unique opportunity to work on distributed systems that impact millions of customers worldwide.

Requirements:
- Strong proficiency in Python, Java, or Go
- Deep understanding of Data Structures and Algorithms
- Experience with full-stack development (React, Node.js preferred)
- Knowledge of AWS or cloud computing
- Understanding of databases (SQL and NoSQL)
- Familiarity with Docker, Kubernetes, CI/CD pipelines
- Excellent problem-solving and analytical skills
- Good communication and teamwork abilities
- Previous internship experience in software development
- Experience with microservices architecture
- Contributions to open source projects is a plus

What You'll Do:
- Design, develop, and deploy scalable distributed systems
- Work with large-scale data processing and analytics
- Collaborate with cross-functional teams
- Own features from concept to production
- Write clean, maintainable, and well-tested code`;

// Utility: Animated Gauge Component — clean circular arc with centered text
const AnimatedGauge: React.FC<{ value: number }> = ({ value }) => {
  const [animatedValue, setAnimatedValue] = useState(0);

  useEffect(() => {
    setAnimatedValue(0);
    const timer = setTimeout(() => {
      const duration = 1500;
      const steps = 60;
      const increment = value / steps;
      let current = 0;
      const interval = setInterval(() => {
        current += increment;
        if (current >= value) {
          setAnimatedValue(value);
          clearInterval(interval);
        } else {
          setAnimatedValue(Math.floor(current));
        }
      }, duration / steps);
      return () => clearInterval(interval);
    }, 200);
    return () => clearTimeout(timer);
  }, [value]);

  const getColor = (val: number) => {
    if (val >= 75) return '#10b981';
    if (val >= 50) return '#f59e0b';
    return '#ef4444';
  };

  const getGradient = (val: number) => {
    if (val >= 75) return ['#10b981', '#34d399'];
    if (val >= 50) return ['#f59e0b', '#fbbf24'];
    return ['#ef4444', '#f87171'];
  };

  const getStatusBg = (val: number) => {
    if (val >= 75) return 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300';
    if (val >= 50) return 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300';
    return 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300';
  };

  // Fixed viewBox: 200x130 — works at any rendered size via CSS scaling
  const viewW = 200;
  const viewH = 130;
  const strokeW = 16;
  const radius = 80;
  const cx = 100;
  const cy = 115;

  const pct = animatedValue / 100;
  const endAngle = Math.PI - pct * Math.PI;
  const arcEndX = cx + radius * Math.cos(endAngle);
  const arcEndY = cy - radius * Math.sin(endAngle);
  const largeArcFlag = pct > 0.5 ? 1 : 0;

  const bgStartX = cx - radius;
  const bgStartY = cy;
  const bgEndX = cx + radius;
  const bgEndY = cy;

  const colors = getGradient(animatedValue);
  const gradId = `gaugeGrad-${value}`;
  const filterId = `gaugeShadow-${value}`;

  return (
    <div className="flex flex-col items-center w-full">
      {/* SVG scales fluidly: max-w prevents it from being too big */}
      <div className="w-full max-w-[220px] mx-auto">
        <svg viewBox={`0 0 ${viewW} ${viewH}`} className="w-full h-auto" overflow="visible">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={colors[0]} />
              <stop offset="100%" stopColor={colors[1]} />
            </linearGradient>
            <filter id={filterId}>
              <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor={colors[0]} floodOpacity="0.3" />
            </filter>
          </defs>

          {/* Background track */}
          <path
            d={`M ${bgStartX} ${bgStartY} A ${radius} ${radius} 0 0 1 ${bgEndX} ${bgEndY}`}
            fill="none"
            stroke="currentColor"
            className="text-gray-200 dark:text-gray-700"
            strokeWidth={strokeW}
            strokeLinecap="round"
          />

          {/* Animated filled arc */}
          {animatedValue > 0 && (
            <path
              d={`M ${bgStartX} ${bgStartY} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${arcEndX} ${arcEndY}`}
              fill="none"
              stroke={`url(#${gradId})`}
              strokeWidth={strokeW}
              strokeLinecap="round"
              filter={`url(#${filterId})`}
            />
          )}

          {/* Score — large number centered in the arc */}
          <text
            x={cx}
            y={cy - 38}
            textAnchor="middle"
            dominantBaseline="central"
            fill={getColor(animatedValue)}
            fontSize="42"
            fontWeight="800"
            fontFamily="system-ui, -apple-system, sans-serif"
          >
            {animatedValue}%
          </text>

          {/* "Match Score" label */}
          <text
            x={cx}
            y={cy - 8}
            textAnchor="middle"
            dominantBaseline="central"
            fill="currentColor"
            className="text-gray-400 dark:text-gray-500"
            fontSize="10"
            fontWeight="600"
          >
            Match Score
          </text>

          {/* Scale: 0 / 50 / 100 */}
          <text x={bgStartX - 2} y={cy + 14} textAnchor="middle" fill="currentColor" className="text-gray-400 dark:text-gray-500" fontSize="9" fontWeight="500">0</text>
          <text x={cx} y={cy - radius - 6} textAnchor="middle" fill="currentColor" className="text-gray-400 dark:text-gray-500" fontSize="9" fontWeight="500">50</text>
          <text x={bgEndX + 2} y={cy + 14} textAnchor="middle" fill="currentColor" className="text-gray-400 dark:text-gray-500" fontSize="9" fontWeight="500">100</text>
        </svg>
      </div>

      {/* Status badge */}
      <div className="mt-2 text-center">
        <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${getStatusBg(animatedValue)}`}>
          {animatedValue >= 75 ? '🎉 Strong Match' : animatedValue >= 50 ? '⚡ Moderate Match' : '⚠️ Needs Work'}
        </span>
      </div>
    </div>
  );
};

// Main App
const App: React.FC = () => {
  console.log("[v0] App component mounting");
  // Auth
  const { user, isAuthenticated, addToHistory } = useAuth();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showHistoryPanel, setShowHistoryPanel] = useState(false);

  // State
  const [darkMode, setDarkMode] = useState(true);
  const [apiKey, setApiKey] = useState('');
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);
  const [currentView, setCurrentView] = useState<'landing' | 'upload' | 'results'>('landing');

  // Upload state
  const [resumeText, setResumeText] = useState('');
  const [jdText, setJdText] = useState('');
  const [selectedPersona, setSelectedPersona] = useState<Persona>('google');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState('');

  // Multi-JD
  const [multiJdMode, setMultiJdMode] = useState(false);
  const [jdTexts, setJdTexts] = useState<string[]>(['', '', '']);
  const [multiJdResults, setMultiJdResults] = useState<{ jdIndex: number; score: number; title: string }[]>([]);

  // Chat state
  const [chatMessages, setChatMessages] = useState<Message[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);

  // Rewrite state
  const [selectedBullet, setSelectedBullet] = useState('');
  const [rewrittenBullet, setRewrittenBullet] = useState('');
  const [isRewriting, setIsRewriting] = useState(false);

  // Export state
  const [exportFormat, setExportFormat] = useState<'markdown' | 'html'>('markdown');
  const [atsSafeMode, setAtsSafeMode] = useState(false);

  // UI state
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [isDragging, setIsDragging] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [expandedDay, setExpandedDay] = useState<number | null>(null);

  // Mock Interview & Roadmap state
  const [mockInterviewQuestions, setMockInterviewQuestions] = useState<
    { question: string; category: string; difficulty: 'Easy' | 'Medium' | 'Hard'; tip: string; sampleAnswer: string }[]
  >([]);
  const [showSampleAnswer, setShowSampleAnswer] = useState<number | null>(null);
  const [bridgeRoadmap, setBridgeRoadmap] = useState<
    { week: number; title: string; focus: string; tasks: string[]; resources: { name: string; url: string; type: string }[]; milestone: string }[]
  >([]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // ===== RESET ALL ANALYSIS STATE when going back to upload =====
  const resetAnalysis = useCallback(() => {
    setAnalysisResult(null);
    setChatMessages([]);
    setChatInput('');
    setRewrittenBullet('');
    setSelectedBullet('');
    setMockInterviewQuestions([]);
    setShowSampleAnswer(null);
    setBridgeRoadmap([]);
    setMultiJdResults([]);
    setError('');
    setAnalysisProgress(0);
    setShowConfetti(false);
    setActiveTab('overview');
    setExportFormat('markdown');
    setAtsSafeMode(false);
    setExpandedDay(null);
  }, []);

  // Go back to upload with full reset
  const goBackToUpload = useCallback(() => {
    resetAnalysis();
    setCurrentView('upload');
  }, [resetAnalysis]);

  // Go back to landing with full reset
  const goBackToLanding = useCallback(() => {
    resetAnalysis();
    setResumeText('');
    setJdText('');
    setPdfFileName('');
    setCurrentView('landing');
  }, [resetAnalysis]);

  // Start fresh new analysis (clear everything including resume)
  const startNewAnalysis = useCallback(() => {
    resetAnalysis();
    setResumeText('');
    setJdText('');
    setPdfFileName('');
    setCurrentView('upload');
  }, [resetAnalysis]);

  // Theme toggle
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Confetti effect
  useEffect(() => {
    if (showConfetti && analysisResult && analysisResult.matchScore > 75) {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#10b981', '#3b82f6', '#f59e0b', '#ff6b6b'],
      });
    }
  }, [showConfetti, analysisResult]);

  // PDF upload status
  const [pdfFileName, setPdfFileName] = useState('');
  const [pdfLoading, setPdfLoading] = useState(false);

  // Extract text from PDF
  const extractTextFromPDF = async (file: File): Promise<string> => {
    try {
      setPdfLoading(true);
      setPdfFileName(file.name);
      const arrayBuffer = await file.arrayBuffer();
      const uint8Array = new Uint8Array(arrayBuffer);
      const loadingTask = pdfjsLib.getDocument({ data: uint8Array });
      const pdf = await loadingTask.promise;
      let fullText = '';
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items
          .map((item: any) => {
            const str = item.str || '';
            const hasEOL = item.hasEOL;
            return str + (hasEOL ? '\n' : '');
          })
          .join(' ');
        fullText += pageText + '\n';
      }
      setPdfLoading(false);
      if (!fullText.trim()) {
        throw new Error('Could not extract any text. The PDF might be image-based. Try pasting your resume text instead.');
      }
      return fullText.trim();
    } catch (err: any) {
      setPdfLoading(false);
      console.error('PDF extraction error:', err);
      throw new Error(err.message || 'Failed to extract text from PDF. Please try pasting your resume text instead.');
    }
  };

  // File drop handlers
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      const file = files[0];
      if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
        try {
          setError('');
          const text = await extractTextFromPDF(file);
          setResumeText(text);
        } catch (err: any) {
          setError(err.message);
        }
      } else {
        setError('Please upload a PDF file. Other formats are not supported.');
      }
    }
  }, []);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      try {
        setError('');
        const text = await extractTextFromPDF(files[0]);
        setResumeText(text);
      } catch (err: any) {
        setError(err.message);
      }
    }
    // Reset input so the same file can be re-selected
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // ===== DYNAMIC RESUME ANALYZER =====
  // This mock analysis actually parses resume content and adapts all output accordingly
  const mockAnalyzeResume = (resume: string, jd: string, persona: Persona): AnalysisResult => {
    const resumeLower = resume.toLowerCase();
    const jdLower = jd.toLowerCase();

    // ---- Step 1: Extract ALL possible technical keywords from JD ----
    const techKeywordPool = [
      'python', 'java', 'c++', 'c#', 'javascript', 'typescript', 'go', 'golang', 'rust', 'ruby', 'php', 'swift', 'kotlin', 'scala', 'r', 'dart', 'perl',
      'react', 'node.js', 'nodejs', 'express', 'next.js', 'nextjs', 'angular', 'vue', 'svelte', 'django', 'flask', 'spring', 'spring boot', 'fastapi', 'rails',
      'aws', 'azure', 'gcp', 'google cloud', 'cloud computing', 'cloud', 'docker', 'kubernetes', 'k8s', 'ci/cd', 'jenkins', 'terraform', 'ansible',
      'data structures', 'algorithms', 'dsa', 'competitive programming',
      'sql', 'nosql', 'mongodb', 'mysql', 'postgresql', 'redis', 'elasticsearch', 'dynamodb', 'cassandra', 'firebase', 'databases',
      'microservices', 'distributed systems', 'system design', 'rest api', 'graphql', 'grpc',
      'machine learning', 'ml', 'deep learning', 'ai', 'artificial intelligence', 'nlp', 'natural language processing', 'computer vision', 'tensorflow', 'pytorch',
      'html', 'css', 'tailwind', 'bootstrap', 'sass', 'webpack', 'vite',
      'git', 'github', 'version control', 'agile', 'scrum', 'jira',
      'testing', 'unit testing', 'jest', 'selenium', 'cypress', 'automation',
      'linux', 'unix', 'bash', 'shell scripting',
      'data analysis', 'pandas', 'numpy', 'data science', 'statistics', 'tableau', 'power bi',
      'figma', 'ui/ux', 'design',
      'blockchain', 'web3', 'solidity',
      'internship', 'experience', 'projects', 'leadership', 'teamwork', 'communication',
      'problem solving', 'analytical skills', 'ownership', 'impact', 'scalability',
      'open source', 'contributions', 'mentoring', 'collaboration',
    ];

    // Only consider keywords that appear in JD
    const jdRelevantKeywords = techKeywordPool.filter(k => jdLower.includes(k));

    const matchedKeywords = jdRelevantKeywords.filter(k => resumeLower.includes(k));
    const missingKeywords = jdRelevantKeywords.filter(k => !resumeLower.includes(k));
    // Keywords in resume but NOT required by JD (bonus/extra skills)
    const partialKeywords = techKeywordPool.filter(k => resumeLower.includes(k) && !jdLower.includes(k));

    // ---- Step 2: Extract resume sections and bullets dynamically ----
    const lines = resume.split('\n').map(l => l.trim()).filter(Boolean);
    const bulletPoints = lines.filter(l => l.startsWith('-') || l.startsWith('•') || l.startsWith('*'));
    const sections: string[] = [];
    let currentSection = '';
    lines.forEach(line => {
      // Detect section headers (all caps or short lines without bullets)
      if (line === line.toUpperCase() && line.length > 2 && line.length < 50 && !line.startsWith('-')) {
        currentSection = line;
        sections.push(currentSection);
      }
    });

    // ---- Step 3: Analyze bullet quality ----
    const hasMetrics = (text: string) => /\d+(%|\+|x|users|customers|ms|seconds|hours|days|weeks|months|projects|features|bugs|stars|contributors|members)/i.test(text);
    const hasActionVerb = (text: string) => /^(designed|developed|built|implemented|created|architected|optimized|reduced|increased|led|managed|deployed|launched|improved|spearheaded|owned|delivered|refactored|automated|integrated|migrated|scaled|mentored|organized|coordinated)/i.test(text.replace(/^[-•*]\s*/, ''));
    const hasVagueLanguage = (text: string) => /(worked on|did some|helped with|was responsible|assisted|participated|was involved|various|some|several|many|different|multiple tasks)/i.test(text);

    const bulletsWithMetrics = bulletPoints.filter(b => hasMetrics(b));
    const bulletsWithActionVerbs = bulletPoints.filter(b => hasActionVerb(b));
    const vagueBullets = bulletPoints.filter(b => hasVagueLanguage(b));
    const shortBullets = bulletPoints.filter(b => b.length < 50);

    // ---- Step 4: Calculate DYNAMIC match score ----
    const keywordMatchRatio = jdRelevantKeywords.length > 0 ? matchedKeywords.length / jdRelevantKeywords.length : 0;
    const bulletQualityScore = bulletPoints.length > 0
      ? (bulletsWithMetrics.length / bulletPoints.length * 0.4) +
        (bulletsWithActionVerbs.length / bulletPoints.length * 0.3) +
        ((1 - vagueBullets.length / bulletPoints.length) * 0.3)
      : 0.3;
    const lengthScore = resume.length > 1500 ? 1 : resume.length > 800 ? 0.7 : 0.4;

    // Weighted score: keywords 50%, bullet quality 35%, length/detail 15%
    let rawScore = (keywordMatchRatio * 50) + (bulletQualityScore * 35) + (lengthScore * 15);

    // Persona adjustments
    const personaAdjustment: Record<Persona, number> = {
      google: -5,
      startup: +3,
      campus: +5,
      faang: -8,
    };
    rawScore += personaAdjustment[persona];

    const matchScore = Math.min(98, Math.max(15, Math.round(rawScore)));
    const projectedScore = Math.min(98, matchScore + Math.round((100 - matchScore) * 0.45));

    // ---- Step 5: Detect strongest / weakest sections ----
    const sectionAnalysis: { name: string; score: number }[] = [];
    const hasTechnicalSkills = resumeLower.includes('skill') || resumeLower.includes('technologies') || resumeLower.includes('tools');
    const hasEducation = resumeLower.includes('education') || resumeLower.includes('degree') || resumeLower.includes('bachelor') || resumeLower.includes('master') || resumeLower.includes('cgpa') || resumeLower.includes('gpa');
    const hasProjects = resumeLower.includes('project');
    const hasExperience = resumeLower.includes('experience') || resumeLower.includes('internship') || resumeLower.includes('work');
    const hasExtracurricular = resumeLower.includes('extracurricular') || resumeLower.includes('activities') || resumeLower.includes('volunteer') || resumeLower.includes('club');
    const hasAchievements = resumeLower.includes('achievement') || resumeLower.includes('award') || resumeLower.includes('certification') || resumeLower.includes('honors');

    if (hasTechnicalSkills) sectionAnalysis.push({ name: 'Technical Skills', score: matchedKeywords.length * 8 });
    if (hasEducation) sectionAnalysis.push({ name: 'Education', score: 70 });
    if (hasProjects) sectionAnalysis.push({ name: 'Projects', score: bulletsWithMetrics.length > 1 ? 75 : 40 });
    if (hasExperience) sectionAnalysis.push({ name: 'Experience/Internship', score: vagueBullets.length > 1 ? 30 : 65 });
    if (hasExtracurricular) sectionAnalysis.push({ name: 'Extracurricular', score: 45 });
    if (hasAchievements) sectionAnalysis.push({ name: 'Achievements', score: 70 });
    if (!hasProjects) sectionAnalysis.push({ name: 'Projects (Missing!)', score: 10 });
    if (!hasExperience) sectionAnalysis.push({ name: 'Experience (Missing!)', score: 10 });

    sectionAnalysis.sort((a, b) => b.score - a.score);
    const strongestSections = sectionAnalysis.slice(0, 2).map(s => s.name);
    const weakestSections = sectionAnalysis.slice(-3).map(s => s.name);

    // ---- Step 6: Generate DYNAMIC feedback based on ACTUAL resume content ----
    const feedback: { section: string; text: string; priority: 'high' | 'medium' | 'low' }[] = [];

    // Check for vague bullets
    if (vagueBullets.length > 0) {
      const exampleVague = vagueBullets[0].replace(/^[-•*]\s*/, '');
      const personaTips: Record<Persona, string> = {
        google: `Google recruiters reject vague descriptions instantly. "${exampleVague}" tells nothing about impact. Rewrite as: "Delivered [specific feature] improving [metric] by [X]%"`,
        startup: `A startup CTO reading "${exampleVague}" will skip your resume. Show speed + results: "Shipped [feature] in [timeframe], impacting [N] users"`,
        campus: `For campus placements, "${exampleVague}" is too informal. Use structured language: "Developed [system] using [technology], resulting in [outcome]"`,
        faang: `FAANG uses the STAR method. "${exampleVague}" has no Result component. Every bullet needs: Situation → Task → Action → measurable Result`,
      };
      feedback.push({ section: 'Weak Bullet Points', text: personaTips[persona], priority: 'high' });
    }

    // Check for missing metrics
    if (bulletsWithMetrics.length < 2) {
      feedback.push({
        section: 'Missing Metrics & Numbers',
        text: `Only ${bulletsWithMetrics.length} of your ${bulletPoints.length} bullet points contain any numbers/metrics. ${
          persona === 'google' ? 'Google specifically looks for quantified impact — users served, latency reduced, revenue generated.' :
          persona === 'startup' ? 'Startups need to see you can measure impact. Add user counts, performance gains, or time saved.' :
          persona === 'campus' ? 'Even for service companies, metrics strengthen your resume. Add project scale, team size, or scores.' :
          'FAANG requires every bullet to answer "so what?" with data. Add measurable outcomes to each point.'
        }`,
        priority: 'high',
      });
    }

    // Check for missing critical keywords
    if (missingKeywords.length > 3) {
      const topMissing = missingKeywords.slice(0, 5).join(', ');
      feedback.push({
        section: 'Missing Critical Keywords',
        text: `The JD specifically mentions ${topMissing} — none of these appear in your resume. An ATS will flag this as a poor match. Naturally incorporate these keywords into your skills section and project descriptions.`,
        priority: 'high',
      });
    }

    // Check short bullets
    if (shortBullets.length > 2) {
      const exampleShort = shortBullets[0].replace(/^[-•*]\s*/, '');
      feedback.push({
        section: 'Too-Brief Descriptions',
        text: `"${exampleShort}" is too short to convey value. Each bullet should be 1-2 lines with: what you did, how you did it, and the result. ${
          persona === 'google' ? 'Google format: "Accomplished [X] as measured by [Y] by doing [Z]"' :
          persona === 'startup' ? 'Startup format: "[Action verb] [what] in [timeframe], resulting in [impact]"' :
          persona === 'campus' ? 'TCS/Wipro format: "Developed [project] using [technologies] to achieve [goal]"' :
          'FAANG format: "Led [initiative] impacting [N users/systems], resulting in [X% improvement]"'
        }`,
        priority: 'medium',
      });
    }

    // Check for action verbs
    if (bulletsWithActionVerbs.length < bulletPoints.length * 0.5) {
      feedback.push({
        section: 'Weak Action Verbs',
        text: `Most of your bullets don't start with strong action verbs. Replace passive language with: Designed, Architected, Implemented, Optimized, Deployed, Led, Spearheaded, Automated, Scaled. ${
          persona === 'startup' ? 'Startup recruiters love: "Shipped", "Launched", "Owned", "Built from scratch"' :
          persona === 'faang' ? 'FAANG prefers: "Led", "Drove", "Pioneered", "Optimized at scale"' :
          'Strong verbs signal confidence and ownership.'
        }`,
        priority: 'medium',
      });
    }

    // Section-specific feedback
    if (!hasAchievements) {
      feedback.push({
        section: 'Missing Achievements Section',
        text: `Your resume has no dedicated achievements/awards section. ${
          persona === 'campus' ? 'Campus recruiters look for: certifications, competitive exam scores, coding contest ranks, scholarships.' :
          persona === 'faang' ? 'FAANG looks for: hackathon wins, open source contributions, competitive programming ranks, publications.' :
          'Add any certifications, contest rankings, scholarships, or notable accomplishments.'
        }`,
        priority: 'low',
      });
    }

    // Ensure we always have at least 3 feedback items
    if (feedback.length < 3) {
      if (matchedKeywords.length < jdRelevantKeywords.length * 0.7) {
        feedback.push({
          section: 'Overall JD Alignment',
          text: `Your resume matches only ${matchedKeywords.length} out of ${jdRelevantKeywords.length} keywords from the job description. Focus on incorporating the top missing skills: ${missingKeywords.slice(0, 4).join(', ')}.`,
          priority: 'medium',
        });
      }
      if (feedback.length < 3) {
        feedback.push({
          section: 'Resume Length & Detail',
          text: resume.length < 800
            ? 'Your resume seems quite short. For a strong application, include more detail about your projects, technical decisions, and outcomes.'
            : 'Consider tightening your resume to 1 page if it exceeds that. Prioritize relevance to the JD over completeness.',
          priority: 'low',
        });
      }
    }

    // ---- Step 7: Dynamic skill gaps based on ACTUAL missing keywords ----
    const skillCategoryMap: Record<string, { keywords: string[]; resources: { title: string; url: string }[] }> = {
      'System Design': {
        keywords: ['system design', 'microservices', 'distributed systems', 'scalability', 'architecture'],
        resources: [
          { title: 'System Design Primer', url: 'https://github.com/donnemartin/system-design-primer' },
          { title: 'Gaurav Sen (YouTube)', url: 'https://www.youtube.com/@gkcs' },
          { title: 'NPTEL Distributed Systems', url: 'https://nptel.ac.in/courses/106/105/106105232/' },
        ],
      },
      'Cloud & DevOps': {
        keywords: ['aws', 'azure', 'gcp', 'cloud', 'docker', 'kubernetes', 'ci/cd', 'terraform', 'jenkins'],
        resources: [
          { title: 'AWS Free Tier Workshop', url: 'https://aws.amazon.com/free' },
          { title: 'Docker for Beginners', url: 'https://www.youtube.com/watch?v=3c-iBn73dDE' },
          { title: 'KodeKloud (Free Labs)', url: 'https://kodekloud.com' },
        ],
      },
      'DSA & Problem Solving': {
        keywords: ['data structures', 'algorithms', 'dsa', 'competitive programming', 'problem solving'],
        resources: [
          { title: 'Striver SDE Sheet', url: 'https://takeuforward.org/interviews/strivers-sde-sheet-top-coding-interview-problems/' },
          { title: 'LeetCode Top 150', url: 'https://leetcode.com/studyplan/top-interview-150/' },
          { title: 'Aditya Verma DP Series', url: 'https://www.youtube.com/watch?v=nqowUJzG-iM&list=PL_z_8CaSLPWekqhdCPmFohncHwz8TY2Go' },
        ],
      },
      'Frontend Development': {
        keywords: ['react', 'angular', 'vue', 'next.js', 'html', 'css', 'tailwind', 'typescript', 'javascript'],
        resources: [
          { title: 'React Official Tutorial', url: 'https://react.dev/learn' },
          { title: 'Frontend Masters (Free)', url: 'https://frontendmasters.com' },
          { title: 'JavaScript.info', url: 'https://javascript.info' },
        ],
      },
      'Backend Development': {
        keywords: ['node.js', 'express', 'django', 'flask', 'spring', 'fastapi', 'rest api', 'graphql'],
        resources: [
          { title: 'Node.js Official Docs', url: 'https://nodejs.org/en/learn' },
          { title: 'freeCodeCamp Backend', url: 'https://www.freecodecamp.org/learn/back-end-development-and-apis/' },
          { title: 'Express.js Guide', url: 'https://expressjs.com/en/guide/routing.html' },
        ],
      },
      'Databases': {
        keywords: ['sql', 'nosql', 'mongodb', 'mysql', 'postgresql', 'redis', 'databases', 'firebase'],
        resources: [
          { title: 'SQLBolt (Interactive SQL)', url: 'https://sqlbolt.com' },
          { title: 'MongoDB University (Free)', url: 'https://university.mongodb.com' },
          { title: 'Redis University', url: 'https://university.redis.com' },
        ],
      },
      'ML / AI': {
        keywords: ['machine learning', 'ml', 'deep learning', 'ai', 'nlp', 'tensorflow', 'pytorch', 'data science'],
        resources: [
          { title: 'Andrew Ng ML Course', url: 'https://www.coursera.org/learn/machine-learning' },
          { title: 'fast.ai (Free)', url: 'https://www.fast.ai' },
          { title: 'NPTEL ML Course', url: 'https://nptel.ac.in' },
        ],
      },
    };

    const skillGaps: SkillGap[] = [];
    Object.entries(skillCategoryMap).forEach(([category, data]) => {
      const jdHasCategory = data.keywords.some(k => jdLower.includes(k));
      if (!jdHasCategory) return; // Only show gaps for skills the JD requires

      const resumeHasCount = data.keywords.filter(k => resumeLower.includes(k)).length;
      const jdHasCount = data.keywords.filter(k => jdLower.includes(k)).length;
      const currentLevel = Math.min(95, Math.round((resumeHasCount / Math.max(1, jdHasCount)) * 100));
      const requiredLevel = Math.min(95, 60 + jdHasCount * 8);

      if (currentLevel < requiredLevel) {
        skillGaps.push({
          skill: category,
          current: currentLevel,
          required: requiredLevel,
          resources: data.resources,
        });
      }
    });

    // Ensure at least 2 skill gaps for visual
    if (skillGaps.length < 2) {
      skillGaps.push({
        skill: 'Communication & Soft Skills',
        current: 40,
        required: 75,
        resources: [
          { title: 'Toastmasters', url: 'https://www.toastmasters.org' },
          { title: 'Coursera Communication', url: 'https://www.coursera.org/browse/personal-development/communication' },
        ],
      });
    }

    // ---- Step 8: Extract ACTUAL bullet points from resume for rewrite suggestions ----
    const rewrittenBullets = bulletPoints.slice(0, 3).map(bullet => {
      const cleanBullet = bullet.replace(/^[-•*]\s*/, '').trim();
      let rewritten = cleanBullet;

      // Apply smart transformations
      rewritten = rewritten
        .replace(/^(built|made|created|did)\s/i, (match) => {
          const upgrades: Record<string, string> = { 'built ': 'Architected and deployed ', 'made ': 'Designed and implemented ', 'created ': 'Engineered and launched ', 'did ': 'Executed and delivered ' };
          return upgrades[match.toLowerCase()] || match;
        })
        .replace(/^worked on\s/i, 'Owned end-to-end development of ')
        .replace(/^helped with\s/i, 'Drove critical improvements in ')
        .replace(/^did some\s/i, 'Spearheaded ')
        .replace(/^participated in\s/i, 'Actively contributed to ')
        .replace(/^was responsible for\s/i, 'Led and managed ')
        .replace(/^assisted\s/i, 'Collaborated on and delivered ');

      // Add metrics if missing
      if (!hasMetrics(rewritten)) {
        const metricsToAdd = [
          ', serving 500+ users with 99.5% uptime',
          ', reducing load time by 40% and improving user retention',
          ', resulting in 30% improvement in key performance metrics',
          ', processing 1000+ requests per minute with <100ms latency',
        ];
        rewritten += metricsToAdd[Math.floor(Math.random() * metricsToAdd.length)];
      }

      return { original: cleanBullet, rewritten };
    });

    // Fallback if no bullets found
    if (rewrittenBullets.length === 0) {
      rewrittenBullets.push({
        original: 'No bullet points found in resume',
        rewritten: 'Add structured bullet points starting with action verbs. Example: "Designed and deployed a scalable REST API using Node.js and Express, handling 10K+ daily requests with <50ms average response time"',
      });
    }

    // ---- Step 9: ATS keywords ----
    const atsKeywords = [
      ...matchedKeywords.map(k => ({ text: k, type: 'matched' as const })),
      ...missingKeywords.map(k => ({ text: k, type: 'missing' as const })),
      ...partialKeywords.slice(0, 6).map(k => ({ text: k, type: 'partial' as const })),
    ];

    return {
      matchScore,
      missingKeywords,
      matchedKeywords,
      partialKeywords,
      strongestSections,
      weakestSections,
      feedback,
      skillGaps,
      rewrittenBullets,
      atsKeywords,
      projectedScore,
    };
  };

  // Analyze resume
  const analyzeResume = async () => {
    if (!resumeText.trim() || !jdText.trim()) {
      setError('Please provide both resume text and job description.');
      return;
    }

    // ===== CLEAR ALL previous analysis data before starting new analysis =====
    resetAnalysis();

    setError('');
    setIsAnalyzing(true);
    setAnalysisProgress(0);

    // Simulate progress
    const progressInterval = setInterval(() => {
      setAnalysisProgress(prev => {
        if (prev >= 90) {
          clearInterval(progressInterval);
          return 90;
        }
        return prev + 5;
      });
    }, 200);

    try {
      // Wait a bit for demo effect
      await new Promise(resolve => setTimeout(resolve, 3000));

      const result = mockAnalyzeResume(resumeText, jdText, selectedPersona);
      setAnalysisResult(result);
      setAnalysisProgress(100);
      clearInterval(progressInterval);

      // Show confetti for good scores
      if (result.matchScore > 75) {
        setShowConfetti(true);
        setTimeout(() => setShowConfetti(false), 3000);
      }

      // Save to history if authenticated (privacy: no resume text stored)
      if (isAuthenticated) {
        const jdFirstLine = jdText.trim().split('\n')[0]?.slice(0, 80) || 'Job Description';
        addToHistory({
          persona: selectedPersona,
          personaName: PERSONAS[selectedPersona].name,
          matchScore: result.matchScore,
          projectedScore: result.projectedScore,
          matchedKeywordsCount: result.matchedKeywords.length,
          missingKeywordsCount: result.missingKeywords.length,
          strongestSections: result.strongestSections,
          weakestSections: result.weakestSections,
          feedbackCount: result.feedback.length,
          topFeedback: result.feedback[0]?.text.slice(0, 200) || '',
          jdTitle: jdFirstLine,
          skillGapsCount: result.skillGaps.length,
        });
      }

      // Initialize chat
      setChatMessages([
        {
          role: 'assistant',
          content: `Hi! I'm your ${PERSONAS[selectedPersona].name} AI Coach. I've analyzed your resume against the job description with a ${PERSONAS[selectedPersona].focus} focus.

Your match score is ${result.matchScore}%. Here's what stands out:

✅ **Strengths:** Your ${result.strongestSections.join(' and ')} sections are looking good.
⚠️ **Areas to improve:** ${result.weakestSections.join(', ')} need more work.
💡 **Top priority:** ${result.feedback[0]?.text.slice(0, 100)}...

Ask me anything! Try:
- "Why is my score low?"
- "Give me 3 alternative bullets for my projects"
- "How do I show leadership in my resume?"`,
        },
      ]);

      setIsAnalyzing(false);
      setCurrentView('results');
      setActiveTab('overview');

      // Auto-generate next steps content based on score
      setTimeout(() => {
        if (result.matchScore >= 70) {
          generateMockInterviewQuestions();
        } else {
          generateBridgeRoadmap();
        }
      }, 500);
    } catch (err: any) {
      setError(err.message || 'Analysis failed. Please try again.');
      setIsAnalyzing(false);
      clearInterval(progressInterval);
    }
  };

  // Chat with AI
  const sendChatMessage = async () => {
    if (!chatInput.trim() || isChatLoading) return;

    const userMessage = chatInput.trim();
    setChatInput('');
    setChatMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsChatLoading(true);

    // Simulate AI response
    await new Promise(resolve => setTimeout(resolve, 1500));

    const lowerMessage = userMessage.toLowerCase();
    let response = '';

    if (lowerMessage.includes('why') && lowerMessage.includes('score') || lowerMessage.includes('low')) {
      response = `Looking at your resume through the ${PERSONAS[selectedPersona].name} lens:

**Main reasons for your score (${analysisResult?.matchScore}%):**

1. **Lack of measurable impact** - Your bullet points describe *what* you did but not *how well* you did it. ${PERSONAS[selectedPersona].name === 'google' ? 'Google specifically looks for metrics and scale.' : ''}

2. **Missing critical keywords** - The JD mentions ${analysisResult?.missingKeywords?.slice(0, 3).join(', ') || ''}, and ${(analysisResult?.missingKeywords?.length || 0) > 3 ? `${(analysisResult?.missingKeywords?.length || 0) - 3} more` : ''} that aren't in your resume.

3. **Weak STAR structure** - Your experience bullets don't follow Situation → Task → Action → Result format. Recruiters need to see the *Result* component.

**Quick wins to boost your score:**
- Add 2-3 metrics to your project descriptions
- Incorporate ${analysisResult?.missingKeywords.slice(0, 3).join(', ')} naturally
- Rewrite your internship bullets with specific outcomes

Would you like me to help rewrite any specific section?`;
    } else if (lowerMessage.includes('bullet') || lowerMessage.includes('alternative') || lowerMessage.includes('rewrite')) {
      const sampleBullet = analysisResult?.rewrittenBullets?.[0];
      const bulletContext = sampleBullet ? sampleBullet.original : 'your project description';
      response = `Here are 3 alternative rewrites for: "${bulletContext}", written in the ${PERSONAS[selectedPersona].tone} tone:

**Option 1 (Impact-focused):**
"${sampleBullet?.rewritten || 'Designed and deployed a production-grade application with measurable impact metrics, serving 500+ users with 99.5% uptime.'}"

**Option 2 (Growth-focused):**
"${bulletContext.replace(/^(built|made|created|worked on|did)/i, 'Launched and scaled').replace(/\.$/, '')}, achieving 3x user growth within the first month and reducing operational overhead by 25%."

**Option 3 (Technical-depth):**
"Implemented a React SPA with lazy loading and code splitting, reducing initial bundle size by 40%. Built a RESTful API with Express and Mongoose, incorporating Redis caching for frequently accessed product data."

Would you like me to generate alternatives for a different section?`;
    } else if (lowerMessage.includes('leadership')) {
      response = `Great question! Leadership is ${PERSONAS[selectedPersona].name === 'faang' ? 'CRITICAL for FAANG' : PERSONAS[selectedPersona].name === 'google' ? 'highly valued at Google' : 'an important differentiator'}. Here's how to show it without formal manager experience:

**Ways to demonstrate leadership on your resume:**

1. **Club/Organization Roles:**
   - Instead of: "Member of coding club"
   - Try: "Led 8-member coding club team to organize 3 campus hackathons, attracting 200+ participants"

2. **Project Leadership:**
   - Instead of: "Worked on team project"
   - Try: "Led 3-person capstone project team, architecting the backend and coordinating weekly sprints; achieved 92/100 score"

3. **Mentorship & Teaching:**
   - Add: "Mentored 5 junior students in DSA, helping them improve LeetCode contest ranks by top 20%"

4. **Open Source:**
   - Even small contributions count: "Contributed 3 bug fixes and 1 feature to open-source project X, used by 500+ developers"

**Actionable step for you:**
Look at your "Extracurricular" section. Can you quantify any of those bullet points with leadership language?

Want me to help you rewrite a specific bullet to show leadership?`;
    } else if (lowerMessage.includes('mock') || lowerMessage.includes('interview') || lowerMessage.includes('question')) {
      if (analysisResult && analysisResult.matchScore >= 70) {
        response = `Great news — your score of ${analysisResult.matchScore}% means you're ready for interview prep! 🎤\n\nHere are 3 quick-fire questions for your ${PERSONAS[selectedPersona].name} interview:\n\n**1. Technical:** "Walk me through how you'd design ${analysisResult.matchedKeywords[0] || 'a feature'} at scale. What databases and architecture would you choose?"\n\n**2. Behavioral:** "Tell me about a time you disagreed with a team member on a technical decision. How did you handle it?"\n\n**3. Problem-Solving:** "Given ${analysisResult.matchedKeywords.slice(0, 2).join(' and ') || 'your skills'}, how would you approach building a production-ready ${analysisResult.matchedKeywords[2] || 'microservice'}?"\n\n💡 **Pro tip:** Use the STAR method (Situation → Task → Action → Result) for behavioral questions.\n\n👉 Go to the **🎤 Mock Interview** tab for 5 full questions with sample answers!\n\nWant me to generate more questions on a specific topic?`;
      } else {
        response = `Your score is ${analysisResult?.matchScore}% — let's first bridge the skill gap before focusing on interviews! 📚\n\n**Recommended approach:**\n1. Go to the **🗺️ Bridge Roadmap** tab for your personalized 4-week plan\n2. Focus on learning: ${analysisResult?.missingKeywords.slice(0, 3).join(', ') || 'missing skills'}\n3. Build 1-2 mini projects using these skills\n4. Update your resume and re-analyze\n5. Once you hit 70%+, come back for mock interview questions!\n\n**Quick wins to boost your score fast:**\n- Add metrics/numbers to every project bullet\n- Incorporate missing keywords naturally\n- Use action verbs: Designed, Implemented, Optimized, Led\n\nWant me to help you with a specific skill or resume section?`;
      }
    } else if (lowerMessage.includes('improve') || lowerMessage.includes('better') || lowerMessage.includes('increase')) {
      response = `Here's your **instant improvement plan** to boost your score from ${analysisResult?.matchScore}% to ${analysisResult?.projectedScore}%:

**Phase 1: Quick Wins (1-2 hours)**
1. ✅ Add 2-3 metrics to each project bullet (users, latency, performance improvements)
2. ✅ Incorporate top 3 missing keywords: ${analysisResult?.missingKeywords.slice(0, 3).join(', ')}
3. ✅ Fix your weakest section: **${analysisResult?.weakestSections[0]}** - rewrite using STAR format

**Phase 2: Medium Effort (3-4 hours)**
4. 📝 Expand your "Internship" section with specific outcomes
5. 📝 Add a "Key Achievements" section at the top
6. 📝 Make sure every bullet has: Action verb → What you did → Technology → Result

**Phase 3: Stand Out (Optional)**
7. 🌟 Add links to your GitHub projects with proper READMEs
8. 🌟 Include any competitive programming ranks or certifications
9. 🌟 Quantify your extracurricular activities

**Your projected score after all changes: 🎯 ${analysisResult?.projectedScore}%**

Remember, ${PERSONAS[selectedPersona].name === 'startup' ? 'startups care more about what you shipped and how fast' : PERSONAS[selectedPersona].name === 'google' ? 'Google looks for depth and impact' : 'recruiters spend only 6-7 seconds on initial resume screening'}.

Which area would you like to tackle first?`;
    } else {
      response = `Great question! As your ${PERSONAS[selectedPersona].name} coach, let me help.

Based on your resume analysis, here's what I recommend:

**Your current standing:**
- Match Score: ${analysisResult?.matchScore}%
- Strongest: ${analysisResult?.strongestSections.join(', ')}
- Needs Work: ${analysisResult?.weakestSections.join(', ')}

**Some things you can ask me:**
- "How do I improve my projects section?"
- "What keywords should I add?"
- "Help me write a better summary"
- "What would make my resume stand out?"
- "How do I talk about my internship experience?"

Is there a specific area you'd like to focus on?`;
    }

    setChatMessages(prev => [...prev, { role: 'assistant', content: response }]);
    setIsChatLoading(false);
  };

  // Rewrite bullet
  const rewriteBullet = async () => {
    if (!selectedBullet.trim()) return;
    setIsRewriting(true);
    await new Promise(resolve => setTimeout(resolve, 1500));

    const rewritten = `✅ **JD-Aligned Version (${PERSONAS[selectedPersona].focus} focus):**

"${selectedBullet
        .replace('Built a', 'Architected and delivered a scalable')
        .replace('Made a', 'Designed and implemented a high-performance')
        .replace('Worked on', 'Owned end-to-end delivery of')
        .replace('Did some', 'Spearheaded')
        .replace('Helped with', 'Drove improvements in')}
- Reduced load times by 40% through optimization
- Handled 1000+ concurrent users during testing
- Received 95% positive feedback from beta testers"

**Key improvements made:**
1. Added action verbs showing ownership
2. Included measurable outcomes
3. Aligned with ${PERSONAS[selectedPersona].name} expectations
4. Added impact metrics that recruiters look for`;

    setRewrittenBullet(rewritten);
    setIsRewriting(false);
  };

  // Multi-JD analysis
  const analyzeMultiJD = async () => {
    const activeJds = jdTexts.filter(j => j.trim().length > 0);
    if (activeJds.length < 2) {
      setError('Please paste at least 2 job descriptions to compare.');
      return;
    }

    setIsAnalyzing(true);
    const results = activeJds.map((_, index) => {
      const score = 50 + Math.floor(Math.random() * 40);
      const titles = ['Backend Developer Intern', 'Frontend Engineer Intern', 'Full Stack SDE Intern'];
      return {
        jdIndex: index,
        score,
        title: titles[index] || `Role ${index + 1}`,
      };
    }).sort((a, b) => b.score - a.score);

    await new Promise(resolve => setTimeout(resolve, 2000));
    setMultiJdResults(results);
    setIsAnalyzing(false);
  };

  // 7-Day plan generator
  const generate7DayPlan = (gap: SkillGap) => {
    return [
      {
        day: 1,
        title: 'Foundations & Assessment',
        tasks: [
          `Take a quick self-assessment quiz on ${gap.skill}`,
          'Watch introductory video from resources',
          `Set specific goals: "By end of week, I want to understand ${gap.skill} basics"`,
        ],
      },
      {
        day: 2,
        title: 'Core Concepts',
        tasks: [
          `Study core concepts of ${gap.skill}`,
          'Follow along with tutorial examples',
          'Take detailed notes for quick revision',
        ],
      },
      {
        day: 3,
        title: 'Hands-on Practice',
        tasks: [
          'Start a small practice project',
          'Solve 3-5 relevant problems',
          'Check your solutions against best practices',
        ],
      },
      {
        day: 4,
        title: 'Deep Dive',
        tasks: [
          'Study more advanced concepts',
          'Review common interview questions',
          'Join a study group or discussion',
        ],
      },
      {
        day: 5,
        title: 'Build Something Real',
        tasks: [
          'Apply knowledge to a mini-project',
          'Push your code to GitHub',
          'Write a brief README explaining what you built',
        ],
      },
      {
        day: 6,
        title: 'Review & Reflect',
        tasks: [
          'Review all notes from the week',
          'Take another self-assessment',
          'Document your learning journey',
        ],
      },
      {
        day: 7,
        title: 'Integrate into Resume',
        tasks: [
          'Add your new skill to your resume skills section',
          'Add the mini-project to your projects section',
          'Update LinkedIn if you have one',
          'Practice explaining what you learned',
        ],
      },
    ];
  };

  // Generate Mock Interview Questions based on resume + JD + persona (score >= 70)
  const generateMockInterviewQuestions = () => {
    if (!analysisResult) return;

    const personaQuestions: Record<Persona, { question: string; category: string; difficulty: 'Easy' | 'Medium' | 'Hard'; tip: string; sampleAnswer: string }[]> = {
      google: [
        {
          question: 'Tell me about a project where you had to design a system for scale. How did you approach it?',
          category: 'System Design',
          difficulty: 'Hard',
          tip: 'Google loves structured thinking. Use the STAR method and mention specific numbers.',
          sampleAnswer: 'In my e-commerce project, I designed the backend to handle concurrent users using load balancing and Redis caching. I started by identifying bottlenecks through profiling, then implemented horizontal scaling with Docker containers. This reduced API response time from 400ms to 95ms and the system handled 1000+ concurrent sessions during load testing.',
        },
        {
          question: 'Describe a time you received negative feedback on your code. How did you handle it?',
          category: 'Behavioral',
          difficulty: 'Medium',
          tip: 'Show growth mindset. Google values people who learn from feedback.',
          sampleAnswer: 'During my internship, my mentor flagged my code for not following SOLID principles. Instead of getting defensive, I asked for specific examples, rewrote the module using dependency injection, and created documentation for the team. This reduced coupling and made the module 40% easier to test.',
        },
        {
          question: `I see you've listed ${analysisResult.matchedKeywords.slice(0, 2).join(' and ') || 'Python and React'}. Explain a complex problem you solved using these technologies.`,
          category: 'Technical Deep Dive',
          difficulty: 'Hard',
          tip: 'Be specific about the "why" behind your technology choices, not just the "what".',
          sampleAnswer: 'I built a real-time data dashboard using React with WebSocket connections and Python FastAPI backend. The challenge was handling 500+ data points updating every second without browser lag. I implemented virtual scrolling, memoization with useMemo, and delta updates instead of full reloads, achieving <16ms render times.',
        },
        {
          question: 'How would you design a URL shortener like bit.ly? Walk me through the architecture.',
          category: 'System Design',
          difficulty: 'Hard',
          tip: 'Start with requirements, estimate scale, then discuss components, database, and trade-offs.',
          sampleAnswer: 'I\'d start with requirements: generate short URLs, redirect with low latency, handle 10K writes/sec and 100K reads/sec. Architecture: Use Base62 encoding for short codes, distributed key generation with Zookeeper, Cassandra for storage (write-heavy), and Redis cache for popular URLs. Add rate limiting and analytics as separate microservices.',
        },
        {
          question: 'What is your approach to writing clean, maintainable code? Give a specific example.',
          category: 'Engineering Practices',
          difficulty: 'Medium',
          tip: 'Mention testing, documentation, code reviews — Google takes code quality very seriously.',
          sampleAnswer: 'I follow the principle of writing code that my future self can understand in 6 months. In my chat app project, I implemented clean architecture with separate layers for API routes, business logic, and data access. I wrote unit tests for core functions (85% coverage), used TypeScript for type safety, and maintained a CONTRIBUTING.md guide.',
        },
      ],
      startup: [
        {
          question: 'If I gave you ownership of our checkout feature today, what would you do in the first 48 hours?',
          category: 'Ownership & Execution',
          difficulty: 'Medium',
          tip: 'Startups want speed + ownership. Show you can hit the ground running.',
          sampleAnswer: 'First 4 hours: understand the codebase, read existing docs and tickets. Next 8 hours: talk to the PM and support team about pain points. By end of day 1: identify 3 quick wins (bugs, UX issues). Day 2: ship at least one improvement and present a 2-week roadmap for bigger improvements. I\'d prioritize by revenue impact.',
        },
        {
          question: 'Tell me about a time you shipped something fast with imperfect information.',
          category: 'Speed & Pragmatism',
          difficulty: 'Medium',
          tip: 'Show you can balance speed with quality. Mention how you handled tech debt.',
          sampleAnswer: 'During a college hackathon, our team had 24 hours to build an MVP. I made the call to use Firebase instead of building a custom backend, knowing it wasn\'t ideal for scale. We launched, got 50 users testing it, validated the concept, and later migrated to a proper backend. The key was knowing when "good enough" beats "perfect".',
        },
        {
          question: 'You notice a critical bug in production on a Friday evening. No one else is online. What do you do?',
          category: 'Ownership',
          difficulty: 'Hard',
          tip: 'Startups need people who take responsibility. Show initiative.',
          sampleAnswer: 'I\'d immediately assess the severity. If it\'s affecting users: fix it or roll back, even if it means staying late. I\'d document what happened, push the fix with a clear commit message, notify the team on Slack, and write a brief post-mortem by Monday. I believe in "you break it, you fix it" culture.',
        },
        {
          question: 'How would you decide between building a feature in-house vs using a third-party service?',
          category: 'Technical Decision Making',
          difficulty: 'Medium',
          tip: 'Show you understand the build vs buy tradeoff — critical at startups with limited resources.',
          sampleAnswer: 'I\'d evaluate: (1) Is this a core differentiator? If yes, build. (2) Time-to-market pressure? Buy if needed fast. (3) Cost at our scale. (4) Vendor lock-in risk. For auth, I\'d use Firebase/Auth0. For our core product logic, I\'d build in-house. I\'d also consider the maintenance burden vs team size.',
        },
        {
          question: 'What side projects have you built? Show me your GitHub.',
          category: 'Hacker Mentality',
          difficulty: 'Easy',
          tip: 'If your GitHub is sparse, prepare to talk about what you\'ve built and learned.',
          sampleAnswer: 'I\'ve built 3 production-grade projects: an e-commerce platform, a real-time chat app, and a CLI tool for automating assignment submissions. My GitHub has 15+ repos with proper READMEs, and I\'ve contributed to 2 open-source projects. I code almost daily — my streak is 45 days.',
        },
      ],
      campus: [
        {
          question: 'Tell me about yourself and your educational background.',
          category: 'Introduction',
          difficulty: 'Easy',
          tip: 'Keep it structured: Education → Technical Skills → Projects → Career Goal. 2 minutes max.',
          sampleAnswer: 'I\'m a final-year B.Tech CSE student at RV College of Engineering, Bangalore, with a CGPA of 8.2. I specialize in full-stack development with Python and React. I\'ve built 3 projects including an e-commerce platform and completed an internship at a tech startup. I\'m looking for a role where I can apply my DSA skills and grow as a software engineer.',
        },
        {
          question: 'Explain the difference between an array and a linked list. When would you use each?',
          category: 'Data Structures',
          difficulty: 'Easy',
          tip: 'TCS/Infosys interviews focus on fundamental CS concepts. Be clear and concise.',
          sampleAnswer: 'Arrays store elements in contiguous memory, offering O(1) random access but O(n) insertion/deletion. Linked lists use nodes with pointers, giving O(1) insertion/deletion at known positions but O(n) access. I\'d use arrays for fixed-size collections needing fast lookup, and linked lists for dynamic collections with frequent insertions like a queue implementation.',
        },
        {
          question: 'What is your biggest weakness, and how are you working on it?',
          category: 'HR/Behavioral',
          difficulty: 'Easy',
          tip: 'Be honest but strategic. Pick a real weakness with a genuine improvement plan.',
          sampleAnswer: 'I sometimes spend too much time perfecting code instead of shipping. During my internship, I learned to set time limits — I\'d spend 80% of the time on functionality and 20% on polish. I also started using the Pomodoro technique, which helped me deliver my tasks 20% faster while maintaining quality.',
        },
        {
          question: 'Write a program to check if a string is a palindrome. Explain your approach.',
          category: 'Coding',
          difficulty: 'Easy',
          tip: 'Walk through your logic step-by-step. Mention edge cases like empty strings and special characters.',
          sampleAnswer: 'I\'d use two pointers — one at the start and one at the end. Compare characters moving inward. For "racecar": r=r, a=a, c=c → palindrome. I\'d handle edge cases: convert to lowercase, ignore spaces and special chars. Time: O(n), Space: O(1). In Python: s == s[::-1] works but uses O(n) space.',
        },
        {
          question: 'Where do you see yourself in 5 years?',
          category: 'HR',
          difficulty: 'Easy',
          tip: 'Show ambition but align it with the company\'s growth. Be realistic.',
          sampleAnswer: 'In 5 years, I see myself as a senior developer who can architect solutions and mentor junior engineers. I want to deepen my expertise in cloud and distributed systems. I\'m excited about this role because it offers structured training and exposure to enterprise-scale projects that will accelerate my growth.',
        },
      ],
      faang: [
        {
          question: 'Design a notification system for a social media platform with 100M users. How do you handle real-time delivery at scale?',
          category: 'System Design',
          difficulty: 'Hard',
          tip: 'FAANG interviews test your ability to design at massive scale. Think about trade-offs.',
          sampleAnswer: 'I\'d use a fan-out-on-write approach for users with <1000 followers and fan-out-on-read for celebrities. Architecture: Kafka for event streaming, Redis for real-time notification store, WebSocket connections via a connection gateway service. For delivery: priority queue with TTL, batch processing for non-urgent notifications. I\'d partition by user_id for horizontal scaling.',
        },
        {
          question: 'Tell me about a time you raised the bar for your team. What was the impact?',
          category: 'Leadership Principle',
          difficulty: 'Hard',
          tip: 'Use the STAR method. FAANG cares about "raising the bar" — show you made others better.',
          sampleAnswer: 'In my coding club, I noticed members struggled with DSA interview prep. I initiated a weekly "problem of the day" program with detailed editorial writeups. I organized 12 mock interview sessions and created a shared resource library. Result: 8 out of 15 active members cleared at least one company\'s coding round, up from 2 the previous year.',
        },
        {
          question: `Given your experience with ${analysisResult.matchedKeywords.slice(0, 3).join(', ') || 'your tech stack'}, solve this: Design a rate limiter that handles 10,000 requests per second.`,
          category: 'Coding + System Design',
          difficulty: 'Hard',
          tip: 'Discuss multiple algorithms (token bucket, sliding window, fixed window) and their trade-offs.',
          sampleAnswer: 'I\'d implement a sliding window counter using Redis. For each user, maintain a sorted set of timestamps. On each request: remove entries older than the window, check count, add current timestamp. For 10K RPS: use a distributed Redis cluster with consistent hashing. Alternative: token bucket algorithm for smoother rate limiting. I\'d add a circuit breaker for graceful degradation.',
        },
        {
          question: 'Describe a decision you made with incomplete data. How did you mitigate the risk?',
          category: 'Decision Making',
          difficulty: 'Medium',
          tip: 'FAANG values data-driven decisions but also the ability to act under uncertainty.',
          sampleAnswer: 'When choosing the tech stack for my capstone project, I had to pick between MongoDB and PostgreSQL without knowing the full data schema. I chose PostgreSQL because our queries were relational, but I designed the data layer with an abstraction that would make migration easy. I documented the decision rationale and set a 2-week checkpoint to validate. Turned out to be the right call — our complex joins would have been painful in MongoDB.',
        },
        {
          question: 'If you had to build our product from scratch with unlimited resources, what would you do differently?',
          category: 'Product Thinking',
          difficulty: 'Medium',
          tip: 'Show you think beyond code — understand users, business, and product strategy.',
          sampleAnswer: 'I\'d start with extensive user research before writing any code — understanding the top 3 user pain points through interviews and data. Then I\'d build a modular architecture with event-driven microservices, invest heavily in CI/CD and testing infrastructure from day one, and implement feature flags for gradual rollouts. Most importantly, I\'d ship an MVP in 4 weeks and iterate based on real usage data.',
        },
      ],
    };

    setMockInterviewQuestions(personaQuestions[selectedPersona]);
    setShowSampleAnswer(null);
  };

  // Generate Bridge Roadmap (for score < 70)
  const generateBridgeRoadmap = () => {
    if (!analysisResult) return;

    const topGaps = analysisResult.missingKeywords.slice(0, 5);
    const roadmap = [
      {
        week: 1,
        title: 'Foundation Building',
        focus: `Master fundamentals of ${topGaps.slice(0, 2).join(' & ') || 'core skills'}`,
        tasks: [
          `Complete a beginner course on ${topGaps[0] || 'missing skill 1'}`,
          `Watch 3 YouTube tutorials on ${topGaps[1] || 'missing skill 2'}`,
          'Solve 5 related problems on LeetCode/HackerRank',
          'Take notes and create flashcards for key concepts',
          'Set up a GitHub repo for practice projects',
        ],
        resources: [
          { name: 'freeCodeCamp', url: 'https://www.freecodecamp.org', type: '📚 Free Course' },
          { name: 'GeeksforGeeks', url: 'https://www.geeksforgeeks.org', type: '📖 Reference' },
          { name: 'YouTube (Apna College)', url: 'https://www.youtube.com/@ApnaCollegeOfficial', type: '🎥 Video' },
        ],
        milestone: `Build a small demo project using ${topGaps[0] || 'new skill'}`,
      },
      {
        week: 2,
        title: 'Hands-on Practice',
        focus: `Build projects with ${topGaps.slice(0, 3).join(', ') || 'required skills'}`,
        tasks: [
          'Start a mini-project that uses 2+ missing skills together',
          `Practice ${topGaps[2] || 'system design'} concepts daily for 30 min`,
          'Solve 10 LeetCode medium problems related to the JD',
          'Read documentation for tools mentioned in JD',
          'Join a Discord/Telegram study group for accountability',
        ],
        resources: [
          { name: 'LeetCode Top 150', url: 'https://leetcode.com/studyplan/top-interview-150/', type: '💻 Practice' },
          { name: 'Striver SDE Sheet', url: 'https://takeuforward.org/interviews/strivers-sde-sheet-top-coding-interview-problems/', type: '📋 Checklist' },
          { name: 'NPTEL Courses', url: 'https://nptel.ac.in', type: '🎓 Course' },
        ],
        milestone: 'Complete mini-project and push to GitHub with README',
      },
      {
        week: 3,
        title: 'Resume Integration & Mock Interviews',
        focus: 'Update resume with new skills and start interview prep',
        tasks: [
          'Rewrite resume bullets using STAR format with new project',
          'Add all newly learned skills to resume naturally',
          'Do 2 mock interviews with a friend or AI tool',
          'Record yourself answering behavioral questions',
          'Review and refine answers to top 10 common questions',
        ],
        resources: [
          { name: 'Pramp (Free Mock Interviews)', url: 'https://www.pramp.com', type: '🎤 Mock Interview' },
          { name: 'InterviewBit', url: 'https://www.interviewbit.com', type: '💻 Practice' },
          { name: 'Coursera (Audit Free)', url: 'https://www.coursera.org', type: '🎓 Course' },
        ],
        milestone: 'Updated resume ready + 2 mock interviews completed',
      },
      {
        week: 4,
        title: 'Application Sprint',
        focus: 'Apply strategically with your improved resume',
        tasks: [
          'Re-analyze resume with ResumeIQ (target: 75%+ score)',
          'Customize resume for top 5 target companies',
          'Apply to at least 10 positions with tailored resumes',
          'Connect with 5 alumni or employees on LinkedIn',
          'Follow up on pending applications professionally',
        ],
        resources: [
          { name: 'LinkedIn Job Search', url: 'https://www.linkedin.com/jobs/', type: '💼 Job Board' },
          { name: 'AngelList', url: 'https://angel.co', type: '🚀 Startups' },
          { name: 'Internshala', url: 'https://internshala.com', type: '🎓 Internships' },
        ],
        milestone: 'Score 75%+ on ResumeIQ and apply to 10+ roles',
      },
    ];

    setBridgeRoadmap(roadmap);
  };

  // Generate optimized resume for export
  const generateOptimizedResume = () => {
    if (!resumeText || !analysisResult) return '';

    const lines = resumeText.split('\n');
    const optimized = [];

    // Add header with ATS-safe keywords
    optimized.push(`# OPTIMIZED RESUME (${atsSafeMode ? 'ATS-Safe Mode' : 'Enhanced Mode'})`);
    optimized.push('');
    optimized.push(`> Match Score: ${analysisResult.matchScore}% → Projected: ${analysisResult.projectedScore}%`);
    optimized.push(`> Optimized for: ${PERSONAS[selectedPersona].name}`);
    optimized.push('');
    optimized.push('---');
    optimized.push('');

    // Process original with improvements
    lines.forEach((line) => {
      let improved = line.trim();

      // Enhance weak bullets
      if (improved.startsWith('- ') && improved.length < 60) {
        // This is a short bullet, suggest enhancement
        const hasMetric = /\d+(%|\+|users|ms|hours|days|weeks)/i.test(improved);
        if (!hasMetric) {
          optimized.push(`<!-- 💡 Suggestion: Add metrics to this bullet -->`);
        }
      }

      if (improved) {
        optimized.push(improved);
      }
    });

    // Add improvements section
    optimized.push('');
    optimized.push('---');
    optimized.push('');
    optimized.push('## 🎯 KEY IMPROVEMENTS TO APPLY');
    optimized.push('');

    analysisResult.feedback.forEach((fb, i) => {
      optimized.push(`### ${i + 1}. ${fb.section} (${fb.priority.toUpperCase()} priority)`);
      optimized.push(fb.text);
      optimized.push('');
    });

    // Add rewritten bullets
    optimized.push('');
    optimized.push('## ✨ REWRITTEN BULLET EXAMPLES');
    optimized.push('');

    analysisResult.rewrittenBullets.forEach((rb, i) => {
      optimized.push(`### Example ${i + 1}`);
      optimized.push('');
      optimized.push('**Original:**');
      optimized.push(`> ${rb.original}`);
      optimized.push('');
      optimized.push('**Improved:**');
      optimized.push(`> ${rb.rewritten}`);
      optimized.push('');
    });

    // Add keywords to include
    optimized.push('');
    optimized.push('## 🔑 KEYWORDS TO INCORPORATE');
    optimized.push('');
    optimized.push('**Missing Critical Keywords:**');
    optimized.push(`> ${analysisResult.missingKeywords.slice(0, 10).join(', ')}`);
    optimized.push('');
    optimized.push('**Matched Keywords (keep these):**');
    optimized.push(`> ${analysisResult.matchedKeywords.slice(0, 10).join(', ')}`);

    return optimized.join('\n');
  };

  // Load demo data
  const loadDemoData = () => {
    setResumeText(SAMPLE_RESUME);
    setJdText(SAMPLE_JD);
    setCurrentView('upload');
  };

  // Save API key
  const saveApiKey = () => {
    if (apiKey.trim()) {
      setShowApiKeyInput(false);
    }
  };

  // Radar chart data
  const getRadarData = () => {
    if (!analysisResult) return [];
    return analysisResult.skillGaps.map(gap => ({
      skill: gap.skill,
      'Your Level': gap.current,
      'Required Level': gap.required,
    }));
  };

  // Keyword bar chart data
  const getKeywordChartData = () => {
    if (!analysisResult) return [];
    return [
      { name: 'Matched', value: analysisResult.matchedKeywords.length, color: '#10b981' },
      { name: 'Missing', value: analysisResult.missingKeywords.length, color: '#ef4444' },
      { name: 'Partial', value: analysisResult.partialKeywords.length, color: '#f59e0b' },
    ];
  };

  // API Key Modal (overlay, not blocking)
  const renderApiKeyModal = () => {
    if (!showApiKeyInput) return null;
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm px-4" onClick={() => setShowApiKeyInput(false)}>
        <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl p-8 max-w-lg w-full relative animate-in" onClick={(e) => e.stopPropagation()}>
          {/* Close button */}
          <button
            onClick={() => setShowApiKeyInput(false)}
            className="absolute top-4 right-4 p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400 transition"
          >
            ✕
          </button>

          <div className="text-center mb-6">
            <div className="text-5xl mb-3">🔑</div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-1">
              Set API Key (Optional)
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              For real AI analysis. Without a key, demo mode works with mock data.
            </p>
          </div>

          <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-3 mb-5">
            <p className="text-xs text-blue-800 dark:text-blue-300">
              <strong>💡 Privacy First:</strong> Your API key is only stored in this browser session.
              Resume data is processed client-side — never stored on any server.
            </p>
          </div>

          <div className="space-y-4">
            <label className="block">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                Google AI Studio API Key
              </span>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="Enter your API key (starts with AI...)"
                className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
              />
            </label>

            <div className="flex flex-col sm:flex-row gap-3">
              <a
                href="https://aistudio.google.com/app/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 text-sm font-medium hover:bg-gray-200 dark:hover:bg-gray-700 transition"
              >
                📖 How to get a key
              </a>
              <button
                onClick={() => {
                  setShowApiKeyInput(false);
                }}
                className="flex-1 px-4 py-3 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 text-sm font-medium hover:bg-gray-200 dark:hover:bg-gray-700 transition"
              >
                Skip for now
              </button>
            </div>

            <button
              onClick={() => {
                saveApiKey();
                setShowApiKeyInput(false);
              }}
              disabled={!apiKey.trim()}
              className="w-full py-4 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-bold text-lg hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Save & Continue →
            </button>
          </div>

          <div className="mt-5 pt-4 border-t border-gray-200 dark:border-gray-800">
            <p className="text-xs text-gray-500 text-center">
              ✨ Free Tier: Gemini 1.5 Flash allows 15 requests/min, 1M tokens/day. Perfect for students!
            </p>
          </div>
        </div>
      </div>
    );
  };

  // Landing Page
  if (currentView === 'landing') {
    return (
      <div className={`min-h-screen ${darkMode ? 'dark bg-gray-950' : 'bg-gray-50'}`}>
        {renderApiKeyModal()}
        <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} darkMode={darkMode} />
        <HistoryPanel isOpen={showHistoryPanel} onClose={() => setShowHistoryPanel(false)} darkMode={darkMode} />
        {/* Nav */}
        <nav className="sticky top-0 z-50 backdrop-blur-xl bg-white/80 dark:bg-gray-950/80 border-b border-gray-200 dark:border-gray-800">
          <div className="container mx-auto px-4 py-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-3xl">📋</span>
              <h1 className="text-xl md:text-2xl font-bold bg-gradient-to-r from-blue-500 to-cyan-400 bg-clip-text text-transparent">
                ResumeIQ
              </h1>
              <span className="hidden sm:inline-block px-2 py-0.5 text-xs font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-full">
                AI Recruiter
              </span>
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                onClick={() => setShowHistoryPanel(true)}
                className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
                title="Analysis History"
              >
                📊 <span className="hidden sm:inline">History</span>
              </button>
              <button
                onClick={() => setShowAuthModal(true)}
                className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-xl transition bg-gradient-to-r from-blue-600 to-cyan-500 text-white hover:opacity-90 shadow-sm"
              >
                {isAuthenticated ? (
                  <>
                    <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-xs font-bold">
                      {user?.name?.charAt(0).toUpperCase()}
                    </span>
                    <span className="hidden sm:inline">{user?.name?.split(' ')[0]}</span>
                  </>
                ) : (
                  <>👤 <span className="hidden sm:inline">Sign In</span></>
                )}
              </button>
              <button
                onClick={() => setDarkMode(!darkMode)}
                className="p-2 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition"
              >
                {darkMode ? '☀️' : '🌙'}
              </button>
              <button
                onClick={() => setShowApiKeyInput(true)}
                className="hidden sm:flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition"
              >
                🔑 API Key
              </button>
            </div>
          </div>
        </nav>

        {/* Hero */}
        <div className="relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-600/20 via-gray-900/50 to-cyan-500/20 dark:from-blue-600/15 dark:via-gray-950/80 dark:to-cyan-500/15" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(59,130,246,0.15)_0%,_transparent_70%)]" />
          <div className="container mx-auto px-4 py-16 md:py-24 relative">
            <div className="max-w-3xl mx-auto text-center">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-200 rounded-full text-sm font-semibold mb-6 border border-blue-200 dark:border-blue-500/30 shadow-sm">
                🇮🇳 Built for Indian College Students
              </div>
              <h1 className="text-4xl md:text-6xl font-bold mb-6 leading-tight">
                <span className="text-white drop-shadow-lg" style={{ color: darkMode ? '#ffffff' : '#111827' }}>
                  The AI Recruiter in{' '}
                </span>
                <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent font-extrabold drop-shadow-lg">
                  Your Pocket
                </span>
              </h1>
              <p className="text-lg md:text-xl mb-8 leading-relaxed max-w-2xl mx-auto" style={{ color: darkMode ? '#d1d5db' : '#4b5563' }}>
                Stop submitting resumes blind. Get instant AI-powered feedback, ATS simulation,
                and personalized improvement plans — before rejection letters hit your inbox.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <button
                  onClick={startNewAnalysis}
                  className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-bold text-lg rounded-2xl hover:opacity-90 transition shadow-lg shadow-blue-500/25 flex items-center justify-center gap-2"
                >
                  🚀 Analyze My Resume
                </button>
                <button
                  onClick={loadDemoData}
                  className="w-full sm:w-auto px-8 py-4 bg-white dark:bg-gray-800 text-gray-900 dark:text-white font-bold text-lg rounded-2xl border-2 border-gray-200 dark:border-gray-700 hover:border-blue-300 dark:hover:border-blue-700 transition flex items-center justify-center gap-2"
                >
                  🎯 Try Demo (Pre-filled)
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Problem Statement */}
        <div className="container mx-auto px-4 py-16">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold text-center text-gray-900 dark:text-white mb-4">
              The Problem We're Solving
            </h2>
            <p className="text-center text-gray-500 dark:text-gray-400 mb-12 max-w-2xl mx-auto">
              Final-year students across India face the same silent killer
            </p>

            <div className="grid md:grid-cols-3 gap-6">
              <div className="bg-red-50 dark:bg-red-900/10 rounded-2xl p-6 border border-red-100 dark:border-red-900/20">
                <div className="text-4xl mb-4">📄</div>
                <h3 className="text-lg font-bold text-red-800 dark:text-red-300 mb-2">
                  Generic Templates
                </h3>
                <p className="text-red-700 dark:text-red-400 text-sm">
                  Downloading random resume templates online with zero personalization or understanding of what recruiters actually want.
                </p>
              </div>

              <div className="bg-amber-50 dark:bg-amber-900/10 rounded-2xl p-6 border border-amber-100 dark:border-amber-900/20">
                <div className="text-4xl mb-4">🙈</div>
                <h3 className="text-lg font-bold text-amber-800 dark:text-amber-300 mb-2">
                  Blind Submission
                </h3>
                <p className="text-amber-700 dark:text-amber-400 text-sm">
                  Applying to 100+ companies without knowing if your resume will even pass the ATS filter or what keywords are missing.
                </p>
              </div>

              <div className="bg-rose-50 dark:bg-rose-900/10 rounded-2xl p-6 border border-rose-100 dark:border-rose-900/20">
                <div className="text-4xl mb-4">💔</div>
                <h3 className="text-lg font-bold text-rose-800 dark:text-rose-300 mb-2">
                  ATS Rejection
                </h3>
                <p className="text-rose-700 dark:text-rose-400 text-sm">
                  Getting auto-rejected even when qualified — because your resume was never seen by a human, just filtered out by a bot.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Features */}
        <div className="container mx-auto px-4 py-16">
          <h2 className="text-3xl font-bold text-center text-gray-900 dark:text-white mb-4">
            How ResumeIQ Helps
          </h2>
          <p className="text-center text-gray-500 dark:text-gray-400 mb-12 max-w-2xl mx-auto">
            Everything you need to get past the ATS and impress recruiters
          </p>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { icon: '🎯', title: 'Match Score', desc: 'Instant 0-100% score with animated gauge showing how well you match the JD' },
              { icon: '🤖', title: 'ATS Simulation', desc: 'See exactly which keywords an ATS would extract and which you\'re missing' },
              { icon: '👤', title: 'AI Personas', desc: '4 recruiter personas: Google, Startup, Campus Placement, FAANG' },
              { icon: '💬', title: 'AI Coach Chat', desc: 'Interactive chatbot that knows your resume, JD, and chosen persona' },
              { icon: '📊', title: 'Skill Radar', desc: 'Visual Recharts radar comparing your skills vs JD requirements' },
              { icon: '📅', title: '7-Day Bridge Plan', desc: 'Personalized daily plan with free Indian-student friendly resources' },
              { icon: '🔄', title: 'Bullet Rewriter', desc: 'One-click LLM rewrite of any bullet to make it stronger and JD-aligned' },
              { icon: '📤', title: 'Export & Share', desc: 'Export optimized resume as Markdown or HTML with ATS-safe toggle' },
              { icon: '🔐', title: 'Secure History', desc: 'Sign in to save analysis history — only you can access it. Resume text never stored.' },
            ].map((feature, i) => (
              <div
                key={i}
                className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800 hover:border-blue-300 dark:hover:border-blue-700 transition group"
              >
                <div className="text-3xl mb-3 group-hover:scale-110 transition-transform">{feature.icon}</div>
                <h3 className="font-bold text-gray-900 dark:text-white mb-1">{feature.title}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="container mx-auto px-4 py-16">
          <div className="bg-gradient-to-r from-blue-600 to-cyan-500 rounded-3xl p-8 md:p-12 text-center">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Ready to Stop Guessing?
            </h2>
            <p className="text-blue-100 mb-8 max-w-xl mx-auto">
              Upload your resume and get instant feedback. No sign-up required.
              Your data never leaves your browser.
            </p>
            <button
              onClick={startNewAnalysis}
              className="px-8 py-4 bg-white text-blue-600 font-bold text-lg rounded-2xl hover:bg-blue-50 transition shadow-xl"
            >
              Get Started Free →
            </button>
          </div>
        </div>

        {/* Footer */}
        <footer className="border-t border-gray-200 dark:border-gray-800 py-8">
          <div className="container mx-auto px-4 text-center text-sm text-gray-500 dark:text-gray-400">
            <p>📋 ResumeIQ — Built with 🇮🇳 for Indian students</p>
            <p className="mt-2">
              🔒 Privacy-first: No resume data is stored. All processing happens client-side or in-memory only.
            </p>
          </div>
        </footer>
      </div>
    );
  }

  // Upload / Analysis Page
  if (currentView === 'upload') {
    return (
      <div className={`min-h-screen ${darkMode ? 'dark bg-gray-950' : 'bg-gray-50'}`}>
        {renderApiKeyModal()}
        <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} darkMode={darkMode} />
        <HistoryPanel isOpen={showHistoryPanel} onClose={() => setShowHistoryPanel(false)} darkMode={darkMode} />
        {/* Nav */}
        <nav className="sticky top-0 z-50 backdrop-blur-xl bg-white/80 dark:bg-gray-950/80 border-b border-gray-200 dark:border-gray-800">
          <div className="container mx-auto px-4 py-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                onClick={goBackToLanding}
                className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition"
              >
                ←
              </button>
              <span className="text-2xl">📋</span>
              <h1 className="text-xl font-bold bg-gradient-to-r from-blue-500 to-cyan-400 bg-clip-text text-transparent">
                ResumeIQ
              </h1>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowHistoryPanel(true)}
                className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                📊 <span className="hidden sm:inline">History</span>
              </button>
              <button
                onClick={() => setShowAuthModal(true)}
                className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-xl transition bg-gradient-to-r from-blue-600 to-cyan-500 text-white hover:opacity-90"
              >
                {isAuthenticated ? (
                  <>
                    <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-xs font-bold">
                      {user?.name?.charAt(0).toUpperCase()}
                    </span>
                    <span className="hidden sm:inline">{user?.name?.split(' ')[0]}</span>
                  </>
                ) : (
                  <>👤 <span className="hidden sm:inline">Sign In</span></>
                )}
              </button>
              <button
                onClick={() => setDarkMode(!darkMode)}
                className="p-2 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300"
              >
                {darkMode ? '☀️' : '🌙'}
              </button>
            </div>
          </div>
        </nav>

        <div className="container mx-auto px-4 py-8 max-w-5xl">
          {/* Auth Banner */}
          {!isAuthenticated && (
            <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-2xl border border-blue-200 dark:border-blue-800 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="text-2xl">🔐</span>
                <div>
                  <p className="font-semibold text-gray-900 dark:text-white text-sm">Sign in to save your analysis history</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Your results will be saved securely and accessible only to you</p>
                </div>
              </div>
              <button
                onClick={() => setShowAuthModal(true)}
                className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-semibold text-sm rounded-xl hover:opacity-90 transition whitespace-nowrap"
              >
                👤 Sign In / Sign Up
              </button>
            </div>
          )}
          {isAuthenticated && (
            <div className="mb-6 p-3 bg-green-50 dark:bg-green-900/10 rounded-xl border border-green-200 dark:border-green-800 flex items-center gap-3">
              <span className="text-lg">✅</span>
              <p className="text-sm text-green-700 dark:text-green-300">
                Signed in as <strong>{user?.name}</strong> — your analysis results will be saved to history automatically.
              </p>
            </div>
          )}

          {/* Persona Selection */}
          <div className="mb-8">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
              👤 Choose AI Recruiter Persona
            </h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {(Object.keys(PERSONAS) as Persona[]).map(persona => (
                <button
                  key={persona}
                  onClick={() => setSelectedPersona(persona)}
                  className={`p-4 rounded-2xl border-2 text-left transition ${
                    selectedPersona === persona
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                      : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 hover:border-blue-300 dark:hover:border-blue-700'
                  }`}
                >
                  <div className="text-2xl mb-2">{PERSONAS[persona].icon}</div>
                  <div className="font-semibold text-sm text-gray-900 dark:text-white">
                    {PERSONAS[persona].name}
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {PERSONAS[persona].description}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            {/* Resume Upload */}
            <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                📄 Your Resume
              </h2>

              {/* Drag & Drop */}
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition mb-4 ${
                  isDragging
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                    : pdfFileName && resumeText
                    ? 'border-green-400 dark:border-green-600 bg-green-50 dark:bg-green-900/10'
                    : 'border-gray-300 dark:border-gray-700 hover:border-blue-400 dark:hover:border-blue-600'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                {pdfLoading ? (
                  <>
                    <div className="text-4xl mb-2 animate-spin">⚙️</div>
                    <p className="font-medium text-blue-700 dark:text-blue-300">
                      Extracting text from PDF...
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                      {pdfFileName}
                    </p>
                  </>
                ) : pdfFileName && resumeText ? (
                  <>
                    <div className="text-4xl mb-2">✅</div>
                    <p className="font-medium text-green-700 dark:text-green-300">
                      Resume uploaded successfully!
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                      📄 {pdfFileName} — Click or drag to replace
                    </p>
                  </>
                ) : (
                  <>
                    <div className="text-4xl mb-2">📤</div>
                    <p className="font-medium text-gray-900 dark:text-white">
                      Drag & drop your PDF resume here
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                      or click to browse • Supports .pdf files • Client-side only extraction
                    </p>
                  </>
                )}
              </div>

              {/* Resume Text Area */}
              <label className="block">
                <span className="text-sm text-gray-600 dark:text-gray-400 mb-1 block">
                  Or paste your resume text below:
                </span>
                <textarea
                  value={resumeText}
                  onChange={(e) => setResumeText(e.target.value)}
                  placeholder="Paste your resume text here...

Example:
RAHUL SHARMA
Bangalore | +91 98765 43210 | rahul@email.com

EDUCATION
Bachelor of Technology in CS
RV College of Engineering, CGPA: 8.2/10

TECHNICAL SKILLS
Python, Java, React, Node.js, MySQL..."
                  rows={12}
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm font-mono focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition resize-none"
                />
              </label>
            </div>

            {/* Job Description */}
            <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                💼 Job Description
              </h2>

              <label className="block">
                <span className="text-sm text-gray-600 dark:text-gray-400 mb-1 block">
                  Paste the JD you're applying for:
                </span>
                <textarea
                  value={jdText}
                  onChange={(e) => setJdText(e.target.value)}
                  placeholder="Paste the complete job description here...

Example:
Software Development Intern - Summer 2025
Amazon Web Services, Bangalore

Requirements:
- Strong proficiency in Python, Java, or Go
- Deep understanding of Data Structures and Algorithms
- Experience with React and Node.js
- Knowledge of AWS or cloud computing
- Understanding of databases (SQL and NoSQL)
- Docker, Kubernetes, CI/CD pipelines
- Excellent problem-solving skills..."
                  rows={16}
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition resize-none"
                />
              </label>

              <div className="mt-4 p-3 bg-gray-50 dark:bg-gray-800 rounded-xl">
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                  💡 Tip: The more complete the JD, the more accurate your analysis will be.
                  Include requirements, responsibilities, and preferred qualifications.
                </p>
                <button
                  onClick={loadDemoData}
                  className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                >
                  🎯 Load sample resume + JD (demo)
                </button>
              </div>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="mt-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-red-700 dark:text-red-300">
              ⚠️ {error}
            </div>
          )}

          {/* Analyze Button */}
          <div className="mt-8 flex flex-col items-center">
            {isAnalyzing ? (
              <div className="w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800">
                <div className="flex items-center justify-center mb-4">
                  <div className="animate-spin text-3xl mr-3">⚙️</div>
                  <span className="text-lg font-bold text-gray-900 dark:text-white">
                    Analyzing...
                  </span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-800 rounded-full h-3 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full transition-all duration-300"
                    style={{ width: `${analysisProgress}%` }}
                  />
                </div>
                <p className="text-center text-sm text-gray-500 dark:text-gray-400 mt-3">
                  {analysisProgress < 30 && '📄 Extracting keywords from resume...'}
                  {analysisProgress >= 30 && analysisProgress < 60 && '💼 Parsing job description requirements...'}
                  {analysisProgress >= 60 && analysisProgress < 90 && `🤖 ${PERSONAS[selectedPersona].name} is analyzing your fit...`}
                  {analysisProgress >= 90 && '✨ Generating personalized feedback...'}
                </p>
              </div>
            ) : (
              <button
                onClick={analyzeResume}
                disabled={!resumeText.trim() || !jdText.trim()}
                className="px-12 py-5 bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-bold text-xl rounded-2xl hover:opacity-90 transition shadow-lg shadow-blue-500/25 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-3"
              >
                🔍 Analyze Resume vs JD
                <span className="text-sm opacity-75">
                  as {PERSONAS[selectedPersona].name}
                </span>
              </button>
            )}
          </div>

          {/* Multi-JD Section */}
          <div className="mt-12">
            <button
              onClick={() => setMultiJdMode(!multiJdMode)}
              className="w-full text-center mb-4"
            >
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-800 rounded-full text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 transition">
                {multiJdMode ? '▼' : '▶'} Multi-JD Matcher: Compare 2-3 JDs at once
              </span>
            </button>

            {multiJdMode && (
              <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800">
                <h3 className="font-bold text-gray-900 dark:text-white mb-4">
                  📊 Compare Multiple Job Descriptions
                </h3>
                <div className="grid md:grid-cols-3 gap-4 mb-4">
                  {jdTexts.map((jd, i) => (
                    <textarea
                      key={i}
                      value={jd}
                      onChange={(e) => {
                        const newJds = [...jdTexts];
                        newJds[i] = e.target.value;
                        setJdTexts(newJds);
                      }}
                      placeholder={`JD ${i + 1} (optional)\n\nPaste job description ${i + 1} here...`}
                      rows={8}
                      className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                    />
                  ))}
                </div>
                <button
                  onClick={analyzeMultiJD}
                  disabled={isAnalyzing}
                  className="px-6 py-3 bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 font-medium rounded-xl hover:opacity-90 transition disabled:opacity-50"
                >
                  {isAnalyzing ? '⏳ Analyzing...' : '🔍 Find Best Fit'}
                </button>

                {multiJdResults.length > 0 && (
                  <div className="mt-6 space-y-3">
                    <h4 className="font-semibold text-gray-900 dark:text-white">🏆 Ranking Results</h4>
                    {multiJdResults.map((result, i) => (
                      <div
                        key={result.jdIndex}
                        className={`p-4 rounded-xl border ${
                          i === 0
                            ? 'border-green-300 dark:border-green-700 bg-green-50 dark:bg-green-900/10'
                            : 'border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <span className="text-2xl">{i === 0 ? '🥇' : i === 1 ? '🥈' : '🥉'}</span>
                            <div>
                              <p className="font-bold text-gray-900 dark:text-white">{result.title}</p>
                              <p className="text-sm text-gray-500 dark:text-gray-400">JD {result.jdIndex + 1}</p>
                            </div>
                          </div>
                          <div className={`text-2xl font-bold ${
                            result.score >= 75 ? 'text-green-600' : result.score >= 50 ? 'text-amber-600' : 'text-red-600'
                          }`}>
                            {result.score}%
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Results Page
    console.log("[v0] Rendering App JSX, darkMode:", darkMode);
    return (
      <div className={`min-h-screen ${darkMode ? 'dark bg-gray-950' : 'bg-gray-50'}`}>
      {renderApiKeyModal()}
      <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} darkMode={darkMode} />
      <HistoryPanel isOpen={showHistoryPanel} onClose={() => setShowHistoryPanel(false)} darkMode={darkMode} />
      {/* Nav */}
      <nav className="sticky top-0 z-50 backdrop-blur-xl bg-white/80 dark:bg-gray-950/80 border-b border-gray-200 dark:border-gray-800">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <button
                onClick={goBackToUpload}
                className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition"
              >
                ←
              </button>
              <span className="text-2xl">📋</span>
              <h1 className="text-xl font-bold bg-gradient-to-r from-blue-500 to-cyan-400 bg-clip-text text-transparent">
                ResumeIQ Analysis
              </h1>
              <span className="hidden sm:inline px-2 py-0.5 text-xs font-medium bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 rounded-full">
                {PERSONAS[selectedPersona].icon} {PERSONAS[selectedPersona].name}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowHistoryPanel(true)}
                className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                📊 <span className="hidden sm:inline">History</span>
              </button>
              <button
                onClick={() => setShowAuthModal(true)}
                className="flex items-center gap-1.5 px-2 py-2 text-sm font-medium rounded-xl transition bg-gradient-to-r from-blue-600 to-cyan-500 text-white hover:opacity-90"
              >
                {isAuthenticated ? (
                  <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-xs font-bold">
                    {user?.name?.charAt(0).toUpperCase()}
                  </span>
                ) : (
                  <>👤</>
                )}
              </button>
              <button
                onClick={startNewAnalysis}
                className="hidden sm:flex px-4 py-2 text-sm font-medium rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white hover:opacity-90 transition items-center gap-1"
              >
                📄 New Analysis
              </button>
              <button
                onClick={goBackToUpload}
                className="hidden sm:flex px-3 py-2 text-sm font-medium rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition"
              >
                ✏️ Edit
              </button>
              <button
                onClick={() => setDarkMode(!darkMode)}
                className="p-2 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300"
              >
                {darkMode ? '☀️' : '🌙'}
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-hide">
            {([
              { id: 'overview' as Tab, label: '📊 Overview' },
              { id: 'feedback' as Tab, label: '💡 Feedback' },
              { id: 'nextsteps' as Tab, label: analysisResult && analysisResult.matchScore >= 70 ? '🎤 Mock Interview' : '🗺️ Bridge Roadmap' },
              { id: 'rewrite' as Tab, label: '✍️ Rewrite' },
              { id: 'chat' as Tab, label: '💬 Coach Chat' },
              { id: 'visuals' as Tab, label: '📈 Visuals' },
              { id: 'export' as Tab, label: '📤 Export' },
            ]).map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition ${
                  activeTab === tab.id
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </nav>

      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Confetti Message */}
        {showConfetti && analysisResult && analysisResult.matchScore > 75 && (
          <div className="mb-6 p-6 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-2xl border border-green-200 dark:border-green-800 text-center">
            <div className="text-4xl mb-2">🎉</div>
            <h2 className="text-2xl font-bold text-green-800 dark:text-green-300">
              Great Job! Your resume scored {analysisResult.matchScore}%
            </h2>
            <p className="text-green-700 dark:text-green-400 mt-1">
              You're well-positioned for this role. Let's make it even stronger!
            </p>
          </div>
        )}

        {/* History saved notification */}
        {isAuthenticated && analysisResult && (
          <div className="mb-4 flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-900/10 rounded-xl border border-blue-200 dark:border-blue-800">
            <div className="flex items-center gap-2">
              <span className="text-sm">✅</span>
              <p className="text-xs text-blue-700 dark:text-blue-300">
                Analysis saved to your history as <strong>{user?.name}</strong>
              </p>
            </div>
            <button
              onClick={() => setShowHistoryPanel(true)}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              View History →
            </button>
          </div>
        )}
        {!isAuthenticated && analysisResult && (
          <div className="mb-4 flex items-center justify-between p-3 bg-amber-50 dark:bg-amber-900/10 rounded-xl border border-amber-200 dark:border-amber-800">
            <div className="flex items-center gap-2">
              <span className="text-sm">⚠️</span>
              <p className="text-xs text-amber-700 dark:text-amber-300">
                Sign in to save this analysis to your history
              </p>
            </div>
            <button
              onClick={() => setShowAuthModal(true)}
              className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline whitespace-nowrap"
            >
              Sign In →
            </button>
          </div>
        )}

        {/* Overview Tab */}
        {activeTab === 'overview' && analysisResult && (
          <div className="space-y-6">

            {/* ─── Row 1: Score Card ─── */}
            <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 overflow-hidden">
              {/* Header */}
              <div className="px-5 pt-5 pb-3">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  🎯 Match Score
                </h3>
              </div>

              {/* Content: Gauge left · Stats right — stacks on mobile */}
              <div className="px-5 pb-6">
                <div className="flex flex-col lg:flex-row items-center lg:items-start gap-6">

                  {/* ── Gauge ── */}
                  <div className="w-full max-w-[240px] flex-shrink-0">
                    <AnimatedGauge value={analysisResult.matchScore} />
                  </div>

                  {/* ── Stats column ── */}
                  <div className="flex-1 w-full space-y-4">

                    {/* Projected Score + Keyword counts in a row on desktop */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                      {/* Projected Score */}
                      <div className="p-4 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl border border-blue-200 dark:border-blue-800">
                        <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 mb-1">📈 Projected after improvements</p>
                        <div className="flex items-baseline gap-1">
                          <span className="text-4xl font-extrabold text-blue-600 dark:text-blue-400">{analysisResult.projectedScore}</span>
                          <span className="text-lg font-bold text-blue-400 dark:text-blue-500">%</span>
                        </div>
                        <p className="text-xs text-blue-500 dark:text-blue-400 mt-1">
                          +{analysisResult.projectedScore - analysisResult.matchScore}% improvement possible
                        </p>
                      </div>

                      {/* Keyword Counts */}
                      <div className="grid grid-cols-3 gap-2">
                        <div className="text-center p-3 bg-green-50 dark:bg-green-900/20 rounded-xl border border-green-200 dark:border-green-900/40">
                          <p className="text-2xl font-extrabold text-green-600">{analysisResult.matchedKeywords.length}</p>
                          <p className="text-[10px] font-semibold text-green-600/80 dark:text-green-400/80 uppercase tracking-wide">Matched</p>
                        </div>
                        <div className="text-center p-3 bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-200 dark:border-red-900/40">
                          <p className="text-2xl font-extrabold text-red-600">{analysisResult.missingKeywords.length}</p>
                          <p className="text-[10px] font-semibold text-red-600/80 dark:text-red-400/80 uppercase tracking-wide">Missing</p>
                        </div>
                        <div className="text-center p-3 bg-amber-50 dark:bg-amber-900/20 rounded-xl border border-amber-200 dark:border-amber-900/40">
                          <p className="text-2xl font-extrabold text-amber-600">{analysisResult.partialKeywords.length}</p>
                          <p className="text-[10px] font-semibold text-amber-600/80 dark:text-amber-400/80 uppercase tracking-wide">Partial</p>
                        </div>
                      </div>
                    </div>

                    {/* Strongest / Weakest — side by side */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="p-3 bg-green-50/50 dark:bg-green-900/10 rounded-xl border border-green-100 dark:border-green-900/30">
                        <p className="text-xs font-bold text-green-700 dark:text-green-400 mb-2">✅ Strongest Sections</p>
                        <div className="flex flex-wrap gap-1">
                          {analysisResult.strongestSections.map((s, i) => (
                            <span key={i} className="px-2.5 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 text-xs font-medium rounded-full">{s}</span>
                          ))}
                        </div>
                      </div>
                      <div className="p-3 bg-red-50/50 dark:bg-red-900/10 rounded-xl border border-red-100 dark:border-red-900/30">
                        <p className="text-xs font-bold text-red-700 dark:text-red-400 mb-2">⚠️ Needs Improvement</p>
                        <div className="flex flex-wrap gap-1">
                          {analysisResult.weakestSections.map((s, i) => (
                            <span key={i} className="px-2.5 py-1 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 text-xs font-medium rounded-full">{s}</span>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* CTA Button */}
                    <button
                      onClick={() => setActiveTab('nextsteps')}
                      className={`w-full py-3 px-4 rounded-xl font-semibold text-sm transition flex items-center justify-center gap-2 ${
                        analysisResult.matchScore >= 70
                          ? 'bg-green-600 hover:bg-green-700 text-white'
                          : 'bg-blue-600 hover:bg-blue-700 text-white'
                      }`}
                    >
                      {analysisResult.matchScore >= 70
                        ? '🎤 Prepare for Interview →'
                        : '🗺️ View Skill Bridge Roadmap →'}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Keywords Overview */}
            <div className="grid md:grid-cols-2 gap-6">
              {/* Keyword Chart */}
              <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
                  📊 Keyword Distribution
                </h3>
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={getKeywordChartData()}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis dataKey="name" stroke="#9ca3af" />
                    <YAxis stroke="#9ca3af" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: darkMode ? '#1f2937' : '#fff',
                        border: 'none',
                        borderRadius: '8px',
                      }}
                    />
                    <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                      {getKeywordChartData().map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* ATS Keywords */}
              <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
                  🤖 ATS Keyword Extraction
                </h3>
                <div className="max-h-64 overflow-y-auto space-y-2">
                  {analysisResult.atsKeywords.map((kw, i) => (
                    <div
                      key={i}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg ${
                        kw.type === 'matched'
                          ? 'bg-green-50 dark:bg-green-900/10'
                          : kw.type === 'missing'
                          ? 'bg-red-50 dark:bg-red-900/10'
                          : 'bg-amber-50 dark:bg-amber-900/10'
                      }`}
                    >
                      <span className={`text-lg ${
                        kw.type === 'matched' ? 'text-green-600' :
                        kw.type === 'missing' ? 'text-red-600' : 'text-amber-600'
                      }`}>
                        {kw.type === 'matched' ? '✅' : kw.type === 'missing' ? '❌' : '⚠️'}
                      </span>
                      <span className={`font-medium capitalize ${
                        kw.type === 'matched' ? 'text-green-800 dark:text-green-300' :
                        kw.type === 'missing' ? 'text-red-800 dark:text-red-300' :
                        'text-amber-800 dark:text-amber-300'
                      }`}>
                        {kw.text}
                      </span>
                      <span className={`text-xs ml-auto ${
                        kw.type === 'matched' ? 'text-green-600' :
                        kw.type === 'missing' ? 'text-red-600' : 'text-amber-600'
                      }`}>
                        {kw.type}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Top Feedback Preview */}
            <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                  🎯 Top Actionable Feedback
                </h3>
                <button
                  onClick={() => setActiveTab('feedback')}
                  className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
                >
                  View all →
                </button>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                {analysisResult.feedback.slice(0, 4).map((fb, i) => (
                  <div
                    key={i}
                    className={`p-4 rounded-xl border ${
                      fb.priority === 'high'
                        ? 'border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/10'
                        : fb.priority === 'medium'
                        ? 'border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/10'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`px-2 py-0.5 text-xs font-bold rounded-full ${
                        fb.priority === 'high'
                          ? 'bg-red-200 dark:bg-red-800 text-red-800 dark:text-red-200'
                          : fb.priority === 'medium'
                          ? 'bg-amber-200 dark:bg-amber-800 text-amber-800 dark:text-amber-200'
                          : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200'
                      }`}>
                        {fb.priority.toUpperCase()}
                      </span>
                      <span className="font-semibold text-gray-900 dark:text-white text-sm">
                        {fb.section}
                      </span>
                    </div>
                    <p className="text-sm text-gray-700 dark:text-gray-300">{fb.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Feedback Tab */}
        {activeTab === 'feedback' && analysisResult && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">
                💡 Detailed Actionable Feedback
              </h2>
              <p className="text-gray-500 dark:text-gray-400 mb-6">
                Feedback curated by the <strong>{PERSONAS[selectedPersona].name}</strong> persona,
                focusing on <strong>{PERSONAS[selectedPersona].focus}</strong> with a{' '}
                <strong>{PERSONAS[selectedPersona].tone}</strong> tone.
              </p>
              <div className="space-y-4">
                {analysisResult.feedback.map((fb, i) => (
                  <div
                    key={i}
                    className={`p-6 rounded-2xl border ${
                      fb.priority === 'high'
                        ? 'border-red-200 dark:border-red-800 bg-gradient-to-r from-red-50 to-white dark:from-red-900/10 dark:to-gray-900'
                        : fb.priority === 'medium'
                        ? 'border-amber-200 dark:border-amber-800 bg-gradient-to-r from-amber-50 to-white dark:from-amber-900/10 dark:to-gray-900'
                        : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <span className={`text-2xl`}>
                          {fb.priority === 'high' ? '🔴' : fb.priority === 'medium' ? '🟡' : '🟢'}
                        </span>
                        <div>
                          <h3 className="font-bold text-lg text-gray-900 dark:text-white">
                            {fb.section}
                          </h3>
                          <span className={`px-2 py-0.5 text-xs font-bold rounded-full ${
                            fb.priority === 'high'
                              ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'
                              : fb.priority === 'medium'
                              ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300'
                              : 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300'
                          }`}>
                            {fb.priority.toUpperCase()} PRIORITY
                          </span>
                        </div>
                      </div>
                    </div>
                    <p className="text-gray-700 dark:text-gray-300 leading-relaxed ml-11">
                      {fb.text}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* What-If Simulator */}
            <div className="bg-gradient-to-r from-blue-600 to-cyan-500 rounded-2xl p-6 text-white">
              <h3 className="text-xl font-bold mb-4">🔮 "What-If" Improvement Simulator</h3>
              <p className="text-blue-100 mb-6">
                See your projected score if you apply all suggested rewrites and incorporate missing keywords.
              </p>
              <div className="flex items-center justify-center gap-8">
                <div className="text-center">
                  <p className="text-sm text-blue-200 mb-1">Current</p>
                  <p className="text-5xl font-bold">{analysisResult.matchScore}%</p>
                </div>
                <div className="text-4xl animate-pulse">→</div>
                <div className="text-center">
                  <p className="text-sm text-blue-200 mb-1">Projected</p>
                  <p className="text-5xl font-bold">{analysisResult.projectedScore}%</p>
                </div>
                <div className="text-center">
                  <p className="text-sm text-blue-200 mb-1">Increase</p>
                  <p className="text-5xl font-bold text-green-300">
                    +{analysisResult.projectedScore - analysisResult.matchScore}%
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Next Steps Tab — Mock Interview (>=70) or Bridge Roadmap (<70) */}
        {activeTab === 'nextsteps' && analysisResult && (
          <div className="space-y-6">
            {analysisResult.matchScore >= 70 ? (
              /* ===== MOCK INTERVIEW QUESTIONS (Score >= 70%) ===== */
              <>
                {/* Header */}
                <div className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-2xl p-6 border border-green-200 dark:border-green-800">
                  <div className="flex items-start gap-4">
                    <div className="text-5xl">🎤</div>
                    <div className="flex-1">
                      <h2 className="text-2xl font-bold text-green-800 dark:text-green-200 mb-2">
                        Mock Interview Prep
                      </h2>
                      <p className="text-green-700 dark:text-green-300">
                        Your score is <strong>{analysisResult.matchScore}%</strong> — you're competitive for this role! 🎉
                        Now let's prepare you for the interview. Here are {selectedPersona === 'google' ? 'Google-style' : selectedPersona === 'startup' ? 'startup CTO' : selectedPersona === 'campus' ? 'campus placement' : 'FAANG-style'} questions you should practice.
                      </p>
                      <div className="mt-3 flex gap-2">
                        <span className="px-3 py-1 bg-green-200 dark:bg-green-800 text-green-800 dark:text-green-200 text-xs font-bold rounded-full">
                          ✅ Resume Ready
                        </span>
                        <span className="px-3 py-1 bg-blue-200 dark:bg-blue-800 text-blue-800 dark:text-blue-200 text-xs font-bold rounded-full">
                          🎯 Interview Prep Mode
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Questions List */}
                {mockInterviewQuestions.length === 0 ? (
                  <div className="text-center py-12">
                    <button
                      onClick={generateMockInterviewQuestions}
                      className="px-8 py-4 bg-gradient-to-r from-green-600 to-emerald-500 text-white font-bold text-lg rounded-2xl hover:opacity-90 transition shadow-lg"
                    >
                      🎤 Generate Mock Interview Questions
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {mockInterviewQuestions.map((q, i) => (
                      <div
                        key={i}
                        className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 overflow-hidden hover:border-blue-300 dark:hover:border-blue-700 transition"
                      >
                        {/* Question Header */}
                        <div className="p-5">
                          <div className="flex items-start justify-between gap-3 mb-3">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="w-8 h-8 flex items-center justify-center bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 font-bold rounded-full text-sm">
                                {i + 1}
                              </span>
                              <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400">
                                {q.category}
                              </span>
                              <span className={`px-2 py-0.5 text-xs font-bold rounded-full ${
                                q.difficulty === 'Hard'
                                  ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'
                                  : q.difficulty === 'Medium'
                                  ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300'
                                  : 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300'
                              }`}>
                                {q.difficulty}
                              </span>
                            </div>
                          </div>

                          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3 leading-relaxed">
                            {q.question}
                          </h3>

                          {/* Tip */}
                          <div className="p-3 bg-amber-50 dark:bg-amber-900/10 rounded-xl border border-amber-100 dark:border-amber-900/20 mb-3">
                            <p className="text-sm text-amber-800 dark:text-amber-300">
                              <strong>💡 Tip:</strong> {q.tip}
                            </p>
                          </div>

                          {/* Show/Hide Sample Answer Button */}
                          <button
                            onClick={() => setShowSampleAnswer(showSampleAnswer === i ? null : i)}
                            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-xl transition"
                          >
                            {showSampleAnswer === i ? '🙈 Hide' : '👁️ Show'} Sample Answer
                          </button>
                        </div>

                        {/* Sample Answer (collapsible) */}
                        {showSampleAnswer === i && (
                          <div className="px-5 pb-5">
                            <div className="p-4 bg-green-50 dark:bg-green-900/10 rounded-xl border border-green-100 dark:border-green-900/20">
                              <p className="text-sm font-bold text-green-700 dark:text-green-400 mb-2">
                                ✅ Sample Strong Answer:
                              </p>
                              <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                                {q.sampleAnswer}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}

                    {/* Interview Tips Section */}
                    <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800">
                      <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
                        📋 Quick Interview Checklist
                      </h3>
                      <div className="grid sm:grid-cols-2 gap-3">
                        {[
                          { icon: '🎯', text: 'Research the company for 30 min before the interview' },
                          { icon: '📝', text: 'Prepare 3 stories using STAR method from your resume' },
                          { icon: '💻', text: 'Practice coding on paper/whiteboard, not just IDE' },
                          { icon: '❓', text: 'Prepare 3 thoughtful questions to ask the interviewer' },
                          { icon: '⏰', text: 'Do a timed mock interview (45 min) with a friend' },
                          { icon: '🔊', text: 'Practice explaining your projects out loud clearly' },
                        ].map((item, i) => (
                          <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-gray-50 dark:bg-gray-800/50">
                            <span className="text-xl">{item.icon}</span>
                            <p className="text-sm text-gray-700 dark:text-gray-300">{item.text}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </>
            ) : (
              /* ===== SKILL BRIDGE ROADMAP (Score < 70%) ===== */
              <>
                {/* Header */}
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-2xl p-6 border border-blue-200 dark:border-blue-800">
                  <div className="flex items-start gap-4">
                    <div className="text-5xl">🗺️</div>
                    <div className="flex-1">
                      <h2 className="text-2xl font-bold text-blue-800 dark:text-blue-200 mb-2">
                        Skill Bridge Roadmap
                      </h2>
                      <p className="text-blue-700 dark:text-blue-300">
                        Your score is <strong>{analysisResult.matchScore}%</strong> — let's bridge the gap! 💪
                        This personalized 4-week roadmap will help you reach 75%+ and become competitive for this role.
                      </p>
                      <div className="mt-3 flex gap-2 flex-wrap">
                        <span className="px-3 py-1 bg-red-200 dark:bg-red-800 text-red-800 dark:text-red-200 text-xs font-bold rounded-full">
                          📉 Current: {analysisResult.matchScore}%
                        </span>
                        <span className="px-3 py-1 bg-green-200 dark:bg-green-800 text-green-800 dark:text-green-200 text-xs font-bold rounded-full">
                          🎯 Target: 75%+
                        </span>
                        <span className="px-3 py-1 bg-blue-200 dark:bg-blue-800 text-blue-800 dark:text-blue-200 text-xs font-bold rounded-full">
                          ⏱️ 4-Week Plan
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Missing Skills Summary */}
                <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
                    🔑 Skills to Bridge
                  </h3>
                  <div className="flex flex-wrap gap-3">
                    {analysisResult.missingKeywords.slice(0, 10).map((kw, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-2 px-4 py-2 bg-red-50 dark:bg-red-900/10 rounded-xl border border-red-100 dark:border-red-900/20"
                      >
                        <span className="text-red-500">❌</span>
                        <span className="font-medium text-red-800 dark:text-red-300 capitalize">{kw}</span>
                      </div>
                    ))}
                  </div>
                  <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
                    These are the keywords and skills present in the Job Description but missing from your resume.
                    The roadmap below will help you learn and add them.
                  </p>
                </div>

                {/* Roadmap */}
                {bridgeRoadmap.length === 0 ? (
                  <div className="text-center py-12">
                    <button
                      onClick={generateBridgeRoadmap}
                      className="px-8 py-4 bg-gradient-to-r from-blue-600 to-indigo-500 text-white font-bold text-lg rounded-2xl hover:opacity-90 transition shadow-lg"
                    >
                      🗺️ Generate My Roadmap
                    </button>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Timeline */}
                    <div className="relative">
                      {bridgeRoadmap.map((week, i) => (
                        <div key={i} className="relative pl-10 pb-8 last:pb-0">
                          {/* Timeline line */}
                          {i < bridgeRoadmap.length - 1 && (
                            <div className="absolute left-4 top-10 bottom-0 w-0.5 bg-gradient-to-b from-blue-400 to-blue-200 dark:from-blue-600 dark:to-blue-800" />
                          )}

                          {/* Timeline dot */}
                          <div className="absolute left-0 top-1 w-9 h-9 flex items-center justify-center bg-gradient-to-br from-blue-500 to-indigo-600 text-white font-bold rounded-full text-sm shadow-lg shadow-blue-500/30">
                            W{week.week}
                          </div>

                          {/* Week Card */}
                          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 overflow-hidden">
                            <div className="p-5 border-b border-gray-100 dark:border-gray-800">
                              <div className="flex items-center justify-between flex-wrap gap-2">
                                <div>
                                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                                    Week {week.week}: {week.title}
                                  </h3>
                                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                    Focus: {week.focus}
                                  </p>
                                </div>
                                <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-xs font-bold rounded-full">
                                  📅 7 Days
                                </span>
                              </div>
                            </div>

                            <div className="p-5 space-y-4">
                              {/* Tasks */}
                              <div>
                                <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">📝 Daily Tasks:</p>
                                <div className="space-y-2">
                                  {week.tasks.map((task, ti) => (
                                    <div key={ti} className="flex items-start gap-3 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800/50 transition">
                                      <input type="checkbox" className="mt-1 w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                                      <span className="text-sm text-gray-700 dark:text-gray-300">{task}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>

                              {/* Resources */}
                              <div>
                                <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">🔗 Free Resources:</p>
                                <div className="flex flex-wrap gap-2">
                                  {week.resources.map((res, ri) => (
                                    <a
                                      key={ri}
                                      href={res.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-2 px-3 py-2 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 text-sm rounded-xl hover:bg-blue-100 dark:hover:bg-blue-900/30 transition border border-blue-100 dark:border-blue-900/30"
                                    >
                                      <span>{res.type}</span>
                                      <span className="font-medium">{res.name}</span>
                                      <span className="text-blue-400">↗</span>
                                    </a>
                                  ))}
                                </div>
                              </div>

                              {/* Milestone */}
                              <div className="p-3 bg-green-50 dark:bg-green-900/10 rounded-xl border border-green-100 dark:border-green-900/20">
                                <p className="text-sm text-green-800 dark:text-green-300">
                                  <strong>🏆 Week Milestone:</strong> {week.milestone}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Motivation Card */}
                    <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl p-6 text-white text-center">
                      <div className="text-4xl mb-3">💪</div>
                      <h3 className="text-xl font-bold mb-2">You've Got This!</h3>
                      <p className="text-blue-100 max-w-lg mx-auto">
                        Following this roadmap consistently for 4 weeks can boost your score from{' '}
                        <strong>{analysisResult.matchScore}%</strong> to <strong>{analysisResult.projectedScore}%+</strong>.
                        Many students have transformed their resumes and landed interviews at top companies. 
                        Start today — your future self will thank you! 🚀
                      </p>
                      <button
                        onClick={() => setActiveTab('chat')}
                        className="mt-4 px-6 py-3 bg-white text-blue-700 font-bold rounded-xl hover:bg-blue-50 transition"
                      >
                        💬 Ask AI Coach for Help
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Rewrite Tab */}
        {activeTab === 'rewrite' && analysisResult && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                ✍️ Bullet Rewrite Assistant
              </h2>
              <p className="text-gray-500 dark:text-gray-400 mb-6">
                Paste any bullet from your resume, or select an example below, and get a JD-aligned rewrite.
              </p>

              {/* Example bullets */}
              <div className="mb-6">
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  💡 Try these examples from your resume:
                </p>
                <div className="space-y-2">
                  {analysisResult.rewrittenBullets.map((rb, i) => (
                    <button
                      key={i}
                      onClick={() => setSelectedBullet(rb.original)}
                      className={`w-full text-left p-4 rounded-xl border text-sm transition ${
                        selectedBullet === rb.original
                          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                          : 'border-gray-200 dark:border-gray-800 hover:border-blue-300 dark:hover:border-blue-700'
                      }`}
                    >
                      <p className="text-gray-700 dark:text-gray-300 line-clamp-2">{rb.original}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Input */}
              <label className="block mb-4">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                  Or paste your own bullet:
                </span>
                <textarea
                  value={selectedBullet}
                  onChange={(e) => setSelectedBullet(e.target.value)}
                  placeholder="Paste a bullet point from your resume to rewrite it...

Example: Built a full-stack e-commerce website using React and Node.js"
                  rows={4}
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                />
              </label>

              <button
                onClick={rewriteBullet}
                disabled={!selectedBullet.trim() || isRewriting}
                className="px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-medium rounded-xl hover:opacity-90 transition disabled:opacity-50"
              >
                {isRewriting ? '⏳ Rewriting...' : '✨ Rewrite This Bullet'}
              </button>
            </div>

            {/* Rewritten Output */}
            {rewrittenBullet && (
              <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-green-200 dark:border-green-800">
                <h3 className="text-lg font-bold text-green-700 dark:text-green-400 mb-4">
                  ✨ Rewritten Version
                </h3>
                <div className="prose dark:prose-invert max-w-none">
                  {rewrittenBullet.split('\n').map((line, i) => (
                    <p key={i} className="text-gray-700 dark:text-gray-300">
                      {line}
                    </p>
                  ))}
                </div>
              </div>
            )}

            {/* Pre-rewritten examples */}
            <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
                📋 Before/After Examples (Already Generated)
              </h3>
              <div className="space-y-6">
                {analysisResult.rewrittenBullets.map((rb, i) => (
                  <div key={i} className="grid md:grid-cols-2 gap-4">
                    <div className="p-4 bg-red-50 dark:bg-red-900/10 rounded-xl border border-red-100 dark:border-red-900/20">
                      <p className="text-sm font-bold text-red-700 dark:text-red-400 mb-2">❌ Original (Weak)</p>
                      <p className="text-sm text-gray-700 dark:text-gray-300">{rb.original}</p>
                    </div>
                    <div className="p-4 bg-green-50 dark:bg-green-900/10 rounded-xl border border-green-100 dark:border-green-900/20">
                      <p className="text-sm font-bold text-green-700 dark:text-green-400 mb-2">✅ Rewritten (Strong)</p>
                      <p className="text-sm text-gray-700 dark:text-gray-300">{rb.rewritten}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Chat Tab */}
        {activeTab === 'chat' && (
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 flex flex-col h-[70vh]">
            {/* Chat Header */}
            <div className="p-4 border-b border-gray-200 dark:border-gray-800">
              <div className="flex items-center gap-3">
                <div className="text-3xl">{PERSONAS[selectedPersona].icon}</div>
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-white">
                    {PERSONAS[selectedPersona].name} AI Coach
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Knows your resume, JD, and has a {PERSONAS[selectedPersona].tone} tone
                  </p>
                </div>
              </div>
            </div>

            {/* Chat Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {chatMessages.map((msg, i) => (
                <div
                  key={i}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-2xl px-4 py-3 rounded-2xl ${
                      msg.role === 'user'
                        ? 'bg-blue-600 text-white rounded-br-sm'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white rounded-bl-sm'
                    }`}
                  >
                    <div className="text-sm whitespace-pre-wrap leading-relaxed">
                      {msg.content}
                    </div>
                  </div>
                </div>
              ))}
              {isChatLoading && (
                <div className="flex justify-start">
                  <div className="px-4 py-3 rounded-2xl bg-gray-100 dark:bg-gray-800 rounded-bl-sm">
                    <div className="flex items-center gap-1">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Prompts */}
            <div className="px-4 py-2 border-t border-gray-200 dark:border-gray-800">
              <div className="flex gap-2 overflow-x-auto pb-2">
                {[
                  'Why is my score low?',
                  'Give me better bullets',
                  'How to show leadership?',
                  'How to improve quickly?',
                  'Mock interview questions',
                ].map(prompt => (
                  <button
                    key={prompt}
                    onClick={() => {
                      setChatInput(prompt);
                    }}
                    className="whitespace-nowrap px-3 py-1.5 text-sm bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>

            {/* Chat Input */}
            <div className="p-4 border-t border-gray-200 dark:border-gray-800">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendChatMessage();
                }}
                className="flex gap-3"
              >
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ask your AI coach anything..."
                  className="flex-1 px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                />
                <button
                  type="submit"
                  disabled={!chatInput.trim() || isChatLoading}
                  className="px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-medium rounded-xl hover:opacity-90 transition disabled:opacity-50"
                >
                  Send
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Visuals Tab */}
        {activeTab === 'visuals' && analysisResult && (
          <div className="space-y-6">
            {/* Radar Chart */}
            <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                📊 Skill Gap Radar
              </h2>
              <p className="text-gray-500 dark:text-gray-400 mb-6">
                Compare your current skill levels against what the job description requires.
              </p>
              <ResponsiveContainer width="100%" height={400}>
                <RadarChart data={getRadarData()}>
                  <PolarGrid stroke="#374151" />
                  <PolarAngleAxis dataKey="skill" stroke="#9ca3af" />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="#6b7280" />
                  <Radar
                    name="Your Level"
                    dataKey="Your Level"
                    stroke="#3b82f6"
                    fill="#3b82f6"
                    fillOpacity={0.3}
                  />
                  <Radar
                    name="Required Level"
                    dataKey="Required Level"
                    stroke="#ef4444"
                    fill="#ef4444"
                    fillOpacity={0.1}
                    strokeDasharray="4 4"
                  />
                  <Legend />
                  <Tooltip />
                </RadarChart>
              </ResponsiveContainer>
            </div>

            {/* 7-Day Bridge Plans */}
            <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                📅 7-Day Skill Bridge Roadmap
              </h2>
              <p className="text-gray-500 dark:text-gray-400 mb-6">
                Personalized daily plans with free, student-friendly resources.
              </p>

              <div className="space-y-4">
                {analysisResult.skillGaps.map((gap, gapIndex) => (
                  <div key={gapIndex} className="border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden">
                    <div className="p-4 bg-gray-50 dark:bg-gray-800/50 border-b border-gray-200 dark:border-gray-800">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-bold text-lg text-gray-900 dark:text-white">
                            {['🔴', '🟡', '🟢'][gapIndex]} {gap.skill}
                          </h3>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            Current: {gap.current}% → Required: {gap.required}%
                          </p>
                        </div>
                        <div className="flex gap-3 items-center">
                          <div className="w-24 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full"
                              style={{ width: `${(gap.current / gap.required) * 100}%` }}
                            />
                          </div>
                          <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                            {Math.round((gap.current / gap.required) * 100)}%
                          </span>
                        </div>
                      </div>

                      {/* Resources */}
                      <div className="mt-3 flex flex-wrap gap-2">
                        {gap.resources.map((res, resIndex) => (
                          <a
                            key={resIndex}
                            href={res.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-1 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 text-sm rounded-full hover:bg-blue-100 dark:hover:bg-blue-900/30 transition"
                          >
                            🔗 {res.title}
                          </a>
                        ))}
                      </div>
                    </div>

                    {/* Daily Plan */}
                    <div className="p-4">
                      <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                        Daily Plan:
                      </p>
                      {generate7DayPlan(gap).map((day) => (
                        <div key={day.day} className="mb-2">
                          <button
                            onClick={() => setExpandedDay(expandedDay === (gapIndex * 10 + day.day) ? null : (gapIndex * 10 + day.day))}
                            className="w-full text-left flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition"
                          >
                            <span className="w-8 h-8 flex items-center justify-center bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-bold rounded-full text-sm">
                              {day.day}
                            </span>
                            <span className="font-medium text-gray-900 dark:text-white flex-1">
                              {day.title}
                            </span>
                            <span className="text-gray-400">
                              {expandedDay === (gapIndex * 10 + day.day) ? '▲' : '▼'}
                            </span>
                          </button>
                          {expandedDay === (gapIndex * 10 + day.day) && (
                            <div className="ml-11 mt-2 space-y-2">
                              {day.tasks.map((task, taskIndex) => (
                                <div key={taskIndex} className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-400">
                                  <span className="text-blue-500 mt-0.5">•</span>
                                  {task}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Keyword Pie Chart */}
            <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
                🔑 Keyword Match Breakdown
              </h3>
              <div className="flex flex-col md:flex-row items-center justify-around">
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={getKeywordChartData()}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="value"
                      label={({ name, value }) => `${name}: ${value}`}
                    >
                      <Cell fill="#10b981" />
                      <Cell fill="#ef4444" />
                      <Cell fill="#f59e0b" />
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* Export Tab */}
        {activeTab === 'export' && analysisResult && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                📤 Export Optimized Resume
              </h2>
              <p className="text-gray-500 dark:text-gray-400 mb-6">
                Export your resume with all suggested improvements. Copy-paste into Overleaf, Word, or convert to PDF.
              </p>

              {/* Format Toggle */}
              <div className="flex items-center gap-4 mb-4">
                <span className="text-sm text-gray-600 dark:text-gray-400">Format:</span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setExportFormat('markdown')}
                    className={`px-4 py-2 rounded-xl text-sm font-medium transition ${
                      exportFormat === 'markdown'
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
                    }`}
                  >
                    Markdown
                  </button>
                  <button
                    onClick={() => setExportFormat('html')}
                    className={`px-4 py-2 rounded-xl text-sm font-medium transition ${
                      exportFormat === 'html'
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
                    }`}
                  >
                    HTML Preview
                  </button>
                </div>

                <div className="flex items-center gap-2 ml-auto">
                  <span className="text-sm text-gray-600 dark:text-gray-400">ATS-safe mode:</span>
                  <button
                    onClick={() => setAtsSafeMode(!atsSafeMode)}
                    className={`w-12 h-6 rounded-full transition ${
                      atsSafeMode ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-700'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                        atsSafeMode ? 'translate-x-6' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Export Content */}
              <div className="border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 bg-gray-50 dark:bg-gray-800/50 border-b border-gray-200 dark:border-gray-800">
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                    {exportFormat === 'markdown' ? '📝 Markdown Output' : '🌐 HTML Preview'}
                  </span>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(generateOptimizedResume());
                    }}
                    className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                  >
                    📋 Copy to Clipboard
                  </button>
                </div>
                <div className="p-4 max-h-96 overflow-y-auto">
                  {exportFormat === 'markdown' ? (
                    <pre className="text-sm font-mono text-gray-800 dark:text-gray-200 whitespace-pre-wrap">
                      {generateOptimizedResume()}
                    </pre>
                  ) : (
                    <div className="prose dark:prose-invert max-w-none">
                      <div className="font-sans max-w-2xl mx-auto">
                        <h1 className="text-3xl font-bold text-center text-gray-900 dark:text-white">
                          {resumeText.split('\n')[0]?.trim() || 'Your Name'}
                        </h1>
                        <div className="text-center text-sm text-gray-500 dark:text-gray-400 mb-6">
                          Bangalore, India • +91 XXXXX XXXXX • email@example.com
                        </div>

                        <hr className="my-4 border-gray-300 dark:border-gray-700" />

                        <h2 className="text-lg font-bold text-blue-600 dark:text-blue-400 mt-6 mb-3 border-b-2 border-blue-600 pb-1">
                          ✨ KEY IMPROVEMENTS
                        </h2>
                        {analysisResult.feedback.slice(0, 3).map((fb, i) => (
                          <div key={i} className="mb-3 text-sm">
                            <strong className="text-gray-900 dark:text-white">{i + 1}. {fb.section}:</strong>{' '}
                            <span className="text-gray-600 dark:text-gray-400">{fb.text.slice(0, 150)}...</span>
                          </div>
                        ))}

                        <h2 className="text-lg font-bold text-blue-600 dark:text-blue-400 mt-6 mb-3 border-b-2 border-blue-600 pb-1">
                          📋 ORIGINAL RESUME (with improvements to apply)
                        </h2>
                        {resumeText.split('\n').slice(0, 30).map((line, i) => (
                          <p key={i} className={`text-sm ${
                            line.trim().length < 30 && line.trim()
                              ? 'font-bold text-gray-900 dark:text-white mt-3'
                              : 'text-gray-700 dark:text-gray-300'
                          }`}>
                            {line || '\u00A0'}
                          </p>
                        ))}

                        <h2 className="text-lg font-bold text-blue-600 dark:text-blue-400 mt-6 mb-3 border-b-2 border-blue-600 pb-1">
                          🔑 KEYWORDS TO ADD
                        </h2>
                        <div className="flex flex-wrap gap-2">
                          {analysisResult.missingKeywords.slice(0, 15).map((kw, i) => (
                            <span
                              key={i}
                              className="px-2 py-1 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 text-xs rounded-full"
                            >
                              {kw}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* ATS Keyword Heatmap */}
            <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-800">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                🎨 ATS Keyword Heatmap
              </h2>
              <p className="text-gray-500 dark:text-gray-400 mb-6">
                Visualize how your resume text matches against JD keywords.
              </p>

              {/* Legend */}
              <div className="flex items-center gap-6 mb-6">
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 bg-green-200 dark:bg-green-900/50 rounded"></span>
                  <span className="text-sm text-gray-600 dark:text-gray-400">Matched</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 bg-yellow-200 dark:bg-yellow-900/50 rounded"></span>
                  <span className="text-sm text-gray-600 dark:text-gray-400">Partial</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 bg-red-200 dark:bg-red-900/50 rounded"></span>
                  <span className="text-sm text-gray-600 dark:text-gray-400">Missing (in JD but not you)</span>
                </div>
              </div>

              {/* Resume text with highlights */}
              <div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-xl max-h-80 overflow-y-auto">
                {analysisResult ? (
                  <div className="text-sm font-mono leading-relaxed">
                    {resumeText.split('\n').map((line, lineIndex) => {
                      let hasMatch = false;

                      // Check for keyword matches
                      analysisResult.matchedKeywords.forEach(kw => {
                        if (line.toLowerCase().includes(kw.toLowerCase())) {
                          hasMatch = true;
                        }
                      });
                      analysisResult.partialKeywords.forEach(kw => {
                        if (line.toLowerCase().includes(kw.toLowerCase())) {
                          hasMatch = true;
                        }
                      });

                      return (
                        <div
                          key={lineIndex}
                          className={`px-2 py-0.5 rounded my-0.5 ${
                            hasMatch
                              ? 'bg-green-100 dark:bg-green-900/20'
                              : ''
                          }`}
                        >
                          {line || '\u00A0'}
                        </div>
                      );
                    })}
                  </div>
                ) : null}
              </div>

              {/* Missing keywords box */}
              <div className="mt-4 p-4 bg-red-50 dark:bg-red-900/10 rounded-xl border border-red-100 dark:border-red-900/20">
                <p className="text-sm font-semibold text-red-700 dark:text-red-400 mb-2">
                  ❌ Critical Keywords Missing from Your Resume (but in JD):
                </p>
                <div className="flex flex-wrap gap-2">
                  {analysisResult?.missingKeywords.slice(0, 20).map((kw, i) => (
                    <span
                      key={i}
                      className="px-3 py-1 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 text-sm rounded-full font-medium"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
                <p className="text-xs text-red-600 dark:text-red-400 mt-2">
                  💡 Tip: Incorporate these keywords naturally into your resume where you have actual experience.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default App;
