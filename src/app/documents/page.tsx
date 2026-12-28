'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BookOpen,
  ExternalLink,
  Info,
  AlertTriangle,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Landmark,
  GraduationCap,
  ArrowRight,
  Star,
  MonitorPlay,
  Map,
  X,
  CheckCircle2,
  MessageCircle,
  Mail,
  Briefcase,
  Headphones,
  Megaphone,
  Utensils,
  Wrench,
  FileSpreadsheet,
} from 'lucide-react';
import {
  OpenaiIcon,
  HuggingFaceIcon,
  Langchain,
  Python,
  Postgresql,
  Figma,
  TypescriptIcon,
  NextjsIcon,
  TailwindIcon,
  VercelIcon,
  DockerIcon,
  Kubernetes,
  TerraformIcon,
  MicrosoftAzure,
  GithubActions,
  PandasIcon,
  Numpy,
  TableauIcon,
  MysqlIcon,
  GoogleAiStudioIcon,
} from '@dev.icons/react';

type IconComp = React.ComponentType<{ size?: number; className?: string; alt?: string }>;
type CareerCategory = 'All' | 'Tech' | 'Non-Tech' | 'Class 8 / 10 / 12';

interface RoadmapPhase {
  phase: string;
  duration: string;
  focus: string;
  topics: string[];
  project: string;
}

interface SkillGuide {
  id: string;
  title: string;
  category: 'Tech' | 'Non-Tech';
  beginnerFriendly?: boolean;
  education: string;
  level: string;
  duration: string;
  salary: string;
  summary: string;
  badgeColor: string;
  heroIcon?: IconComp;
  fallbackLucide?: React.ComponentType<{ className?: string }>;
  techStack?: Array<{ label: string; Icon: IconComp }>;
  skills: string[];
  jobs: string;
  linkedinJobs: string;
  video: string;
  officialDoc: { label: string; url: string };
  phases: RoadmapPhase[];
}

const govDocs = [
  {
    title: 'PAN Card',
    desc: 'Needed to get a salary, open a bank account, and pay taxes in India.',
    link: 'https://www.protean-tinpan.com/',
    time: '15–20 days',
    fee: '₹107 (approx)',
    required: ['Aadhaar Card', 'Birth Date Proof', 'Passport Photo'],
    type: 'government',
    steps: [
      'Open the official website: protean-tinpan.com',
      'Choose "New PAN – Indian Citizen (Form 49A)"',
      'Upload your photo, signature, and Aadhaar copy',
      'Pay ₹107 online using UPI or bank card',
      'Save the receipt number to check your status',
      'Your digital E-PAN usually comes by email in 2–3 days',
    ],
    tips: 'Check that your name spelling is the same on Aadhaar and your 10th marksheet.',
  },
  {
    title: 'Aadhaar Update',
    desc: 'Keep your mobile number linked to Aadhaar so you can get OTPs easily.',
    link: 'https://myaadhaar.uidai.gov.in/',
    time: '5–15 days',
    fee: '₹50 (address/name)',
    required: ['ID Proof', 'Address Proof'],
    type: 'government',
    steps: [
      'Go to myaadhaar.uidai.gov.in and log in with OTP',
      'Click "Update Address / Details" if you need changes',
      'To add or change a phone number, visit a nearby Aadhaar Centre',
      'Show your original ID and pay ₹50',
      'Keep the slip to check when it is done',
    ],
    tips: 'Mobile number updates cannot be done online alone — carry your original paper to a centre.',
  },
  {
    title: 'UAN / EPF (Savings from Job)',
    desc: 'When you join a company, money is saved safely for your future in your PF account.',
    link: 'https://unifiedportal-mem.epfindia.gov.in/memberinterface/',
    time: 'Instant online',
    fee: 'Free',
    required: ['Aadhaar', 'PAN', 'Bank Account'],
    type: 'career',
    steps: [
      'Your company gives you a UAN number after your first salary',
      'Check your SMS for the UAN number',
      'Open unifiedportal-mem.epfindia.gov.in and activate it',
      'Add your PAN and bank account under the "KYC" tab',
    ],
    tips: 'Check your PF passbook once a month to be sure your company deposits the money.',
  },
  {
    title: 'Passport',
    desc: 'Your official ID for travel and jobs outside India.',
    link: 'https://www.passportindia.gov.in/',
    time: '30–45 days',
    fee: '₹1,500 (36 pages)',
    required: ['Aadhaar', '10th Marksheet', 'Birth Certificate'],
    type: 'government',
    steps: [
      'Make an account on passportindia.gov.in',
      'Click "Fresh Passport" and fill the simple form',
      'Pay the fee and pick a date at your nearest Passport Office (PSK)',
      'Take original papers and photocopies on your appointment day',
      'Police check happens at your home after that',
    ],
    tips: 'Need it fast for a job? Choose the "Tatkal" option (gets ready faster).',
  },
  {
    title: 'Zero-Balance Bank Account',
    desc: 'Safe place to keep your salary, scholarships, and use PhonePe / GPay / UPI.',
    link: 'https://www.pmjdy.gov.in/',
    time: 'Same day / 1–2 days',
    fee: 'Free (Zero Balance)',
    required: ['Aadhaar', 'PAN', 'Mobile Number'],
    type: 'career',
    steps: [
      'Visit pmjdy.gov.in to learn about free zero-balance accounts (or open SBI / BoB / Kotak 811)',
      'Give your Aadhaar number for quick OTP check',
      'Finish a short video call or visit the branch',
      'Your account starts working in 1–2 days with UPI',
    ],
    tips: 'Always keep your full name matching your PAN card so bank checks never fail.',
  },
  {
    title: 'Income Tax Return (ITR)',
    desc: 'A simple yearly record of your income. Helpful for future loans and visas.',
    link: 'https://www.incometax.gov.in/iec/foportal/',
    time: 'Last date: July 31',
    fee: 'Free to file yourself',
    required: ['Form 16 (from office)', 'PAN', 'Bank Details'],
    type: 'career',
    steps: [
      'Ask your company HR for "Form 16" in June',
      'Log in at incometax.gov.in using your PAN',
      'Choose "ITR-1" (for most salaried jobs)',
      'Check the auto-filled numbers and confirm using Aadhaar OTP',
    ],
    tips: 'Even if your salary is small, filing ITR builds a clean money record for the future.',
  },
  {
    title: 'DigiLocker (Phone Paper Wallet)',
    desc: 'Free Government app to keep Aadhaar, PAN, and school marksheets safely on your phone.',
    link: 'https://www.digilocker.gov.in/',
    time: '2 minutes',
    fee: 'Free',
    required: ['Aadhaar-linked phone number'],
    type: 'government',
    steps: [
      'Open digilocker.gov.in or download the DigiLocker app',
      'Sign in with your Aadhaar OTP',
      'Save your 10th/12th marksheet, PAN, and license inside',
      'Show them anytime for jobs or college admissions',
    ],
    tips: 'Papers saved inside DigiLocker are accepted as real originals across India.',
  },
  {
    title: 'APAAR / ABC ID (Student ID)',
    desc: 'One Student ID for saving all your school and college certificates in one place.',
    link: 'https://www.abc.gov.in/',
    time: '2 minutes',
    fee: 'Free',
    required: ['Aadhaar', 'DigiLocker'],
    type: 'career',
    steps: [
      'Go to abc.gov.in and click Student Login',
      'Sign in using DigiLocker',
      'Pick your school or college name',
      'Save your 12-digit Student ID card',
    ],
    tips: 'Useful for 2026–2027 college admissions, scholarships, and internships.',
  },
];

const skillGuides: SkillGuide[] = [
  // ---- NON-TECH & CLASS 8 / 10 / 12 FRIENDLY FIRST ----
  {
    id: 'office-excel',
    title: 'Office Admin, Excel & Data Entry',
    category: 'Non-Tech',
    beginnerFriendly: true,
    education: 'Class 8 / 10 / 12 Pass',
    level: 'Easy First Job',
    duration: '1–2 months',
    salary: '₹1.8L – ₹5L / yr',
    summary: 'Learn basic computer typing, MS Excel, Google Sheets, and email writing for office jobs everywhere.',
    badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    fallbackLucide: FileSpreadsheet,
    skills: ['MS Excel', 'Google Sheets', 'Fast Typing', 'Email Writing'],
    jobs: 'https://www.naukri.com/data-entry-jobs',
    linkedinJobs: 'https://www.linkedin.com/jobs/search/?keywords=Back%20Office%20Executive&location=India',
    video: 'https://www.youtube.com/results?search_query=ms+excel+full+course+hindi',
    officialDoc: { label: 'Free Typing Practice', url: 'https://www.typingclub.com/' },
    phases: [
      { phase: 'Step 1: Typing & Computer Basics', duration: 'Week 1–2', focus: 'Learn fast, clean typing', topics: ['Practice 30+ words per minute', 'Basic files & folders', 'Safe internet & Gmail'], project: 'Send a clean practice email with attachment' },
      { phase: 'Step 2: Excel & Google Sheets', duration: 'Week 3–4', focus: 'Daily office tables', topics: ['Simple sums & totals (SUM, AVERAGE)', 'Sorting & filtering lists', 'Making neat bills & attendance sheets'], project: 'Create a monthly shop budget sheet' },
      { phase: 'Step 3: Word & Resume', duration: 'Week 5–6', focus: 'Letters & job papers', topics: ['Simple letters & formatting', 'PDF saving', 'Build your resume on DreamSync'], project: 'Make a 1-page clean PDF resume' },
      { phase: 'Step 4: Apply for Jobs', duration: 'Week 7–8', focus: 'Start earning', topics: ['Look for Back Office, Billing & Data Entry', 'Practice simple interview answers', 'Apply to 5 jobs daily'], project: 'Get your first interview call' },
    ],
  },
  {
    id: 'digital-marketing',
    title: 'Digital Marketing & Social Media',
    category: 'Non-Tech',
    beginnerFriendly: true,
    education: '10th / 12th / Any Stream',
    level: 'High Demand · Non-Tech',
    duration: '2–3 months',
    salary: '₹2.4L – ₹10L / yr',
    summary: 'Help shops and companies grow on Instagram, YouTube, WhatsApp Business, and Google Ads.',
    badgeColor: 'bg-pink-50 text-pink-700 border-pink-100',
    fallbackLucide: Megaphone,
    skills: ['Instagram Reels', 'Canva Design', 'Google Ads', 'WhatsApp Business'],
    jobs: 'https://www.naukri.com/digital-marketing-jobs',
    linkedinJobs: 'https://www.linkedin.com/jobs/search/?keywords=Social%20Media%20Executive&location=India',
    video: 'https://www.youtube.com/results?search_query=digital+marketing+full+course+hindi',
    officialDoc: { label: 'Google Skillshop (Free)', url: 'https://skillshop.withgoogle.com/' },
    phases: [
      { phase: 'Step 1: Canva & Content', duration: 'Weeks 1–3', focus: 'Make clean posters & reels', topics: ['Basic Canva templates', 'Short video editing on phone', 'Simple catchy captions'], project: 'Design 5 sample Instagram posts' },
      { phase: 'Step 2: Social Media Growth', duration: 'Weeks 4–6', focus: 'Grow a page step by step', topics: ['Instagram & YouTube basics', 'Best posting times', 'Replying nicely to customers'], project: 'Create a 14-day content plan' },
      { phase: 'Step 3: Google & Meta Ads', duration: 'Weeks 7–9', focus: 'Simple paid ads', topics: ['How local business ads work', 'Budget & audience basics', 'Reading likes, clicks & leads'], project: 'Complete 1 free Google certificate' },
      { phase: 'Step 4: Freelance or Job', duration: 'Weeks 10–12', focus: 'Get clients or full-time role', topics: ['Put your designs on a DreamSync portfolio', 'Offer help to 2 local shops', 'Apply for junior marketing jobs'], project: 'Share portfolio link with employers' },
    ],
  },
  {
    id: 'customer-support',
    title: 'Customer Support & Calling Jobs',
    category: 'Non-Tech',
    beginnerFriendly: true,
    education: 'Class 10 / 12 Pass',
    level: 'Fast Hiring · No Coding',
    duration: '1 month',
    salary: '₹2L – ₹6L / yr',
    summary: 'Help customers over phone, chat, or email in Hindi, English, or your local language.',
    badgeColor: 'bg-sky-50 text-sky-700 border-sky-100',
    fallbackLucide: Headphones,
    skills: ['Clear Speaking', 'Patience', 'Basic Computer', 'Problem Solving'],
    jobs: 'https://www.naukri.com/customer-support-jobs',
    linkedinJobs: 'https://www.linkedin.com/jobs/search/?keywords=Customer%20Support%20Executive&location=India',
    video: 'https://www.youtube.com/results?search_query=customer+support+interview+preparation+hindi',
    officialDoc: { label: 'NSDC Free Courses', url: 'https://www.skillindiadigital.gov.in/' },
    phases: [
      { phase: 'Step 1: Speaking & Listening', duration: 'Week 1', focus: 'Speak clearly and politely', topics: ['Greeting customers warmly', 'Speaking slowly & clearly', 'Listening carefully without interrupting'], project: 'Practice a 2-minute mock call' },
      { phase: 'Step 2: Chat & Email Basics', duration: 'Week 2', focus: 'Fast polite replies', topics: ['Writing short polite replies', 'Using Google Docs/Sheets', 'Taking customer notes'], project: 'Write 5 sample apology & help messages' },
      { phase: 'Step 3: Interview Practice', duration: 'Week 3', focus: 'Be confident', topics: ['"Tell me about yourself"', 'Handling an angry caller calmly', 'Night/day shift questions'], project: 'Record and listen to your self-intro' },
      { phase: 'Step 4: Apply Everywhere', duration: 'Week 4', focus: 'Quick job start', topics: ['Apply on Naukri, Apna & WorkIndia', 'Beware of fake jobs asking for money', 'Attend walk-in drives'], project: 'Attend 2+ interviews' },
    ],
  },
  {
    id: 'sales-retail',
    title: 'Sales & Retail Store Jobs',
    category: 'Non-Tech',
    beginnerFriendly: true,
    education: 'Class 8 / 10 / 12 Pass',
    level: 'Always Hiring',
    duration: '1 month',
    salary: '₹2L – ₹7L / yr (+ incentives)',
    summary: 'Work in showrooms, malls, delivery hubs, or sales teams helping customers choose products.',
    badgeColor: 'bg-amber-50 text-amber-700 border-amber-100',
    fallbackLucide: Briefcase,
    skills: ['Friendly Talking', 'Honesty', 'Billing Basics', 'Teamwork'],
    jobs: 'https://www.naukri.com/retail-sales-jobs',
    linkedinJobs: 'https://www.linkedin.com/jobs/search/?keywords=Retail%20Sales%20Executive&location=India',
    video: 'https://www.youtube.com/results?search_query=sales+skills+for+beginners+hindi',
    officialDoc: { label: 'Skill India Portal', url: 'https://www.skillindiadigital.gov.in/' },
    phases: [
      { phase: 'Step 1: Confidence & Dress', duration: 'Week 1', focus: 'Great first impression', topics: ['Polite greeting & smile', 'Neat clean clothes', 'Honest product explanation'], project: 'Practice introducing 1 product in 1 min' },
      { phase: 'Step 2: Customer Care', duration: 'Week 2', focus: 'Understand what buyers want', topics: ['Asking simple questions', 'Handling price questions politely', 'Basic UPI & bill receipt'], project: 'Role-play a store sale with a friend' },
      { phase: 'Step 3: Growth Path', duration: 'Week 3', focus: 'Move from helper to manager', topics: ['Learning stock & store math', 'Keeping daily sales record', 'English basic phrases'], project: 'Update resume with any part-time work' },
      { phase: 'Step 4: Apply Safely', duration: 'Week 4', focus: 'Direct store & online jobs', topics: ['Visit big brand stores directly', 'Check Naukri & LinkedIn', 'Never pay registration fees'], project: 'Apply to 10 local & online openings' },
    ],
  },
  {
    id: 'hospitality',
    title: 'Hotel, Cafe & Travel Jobs',
    category: 'Non-Tech',
    beginnerFriendly: true,
    education: 'Class 8 / 10 / 12 Pass',
    level: 'Food, Travel & Stay',
    duration: '2–3 months',
    salary: '₹1.8L – ₹6L / yr',
    summary: 'Build a career in cafes, restaurants, hotels, airports, and tourism with fast growth.',
    badgeColor: 'bg-orange-50 text-orange-700 border-orange-100',
    fallbackLucide: Utensils,
    skills: ['Guest Care', 'Hygiene & Safety', 'Teamwork', 'Basic English'],
    jobs: 'https://www.naukri.com/hotel-jobs',
    linkedinJobs: 'https://www.linkedin.com/jobs/search/?keywords=Hospitality%20Staff&location=India',
    video: 'https://www.youtube.com/results?search_query=hotel+management+basics+hindi',
    officialDoc: { label: 'Skill India Hospitality', url: 'https://www.skillindiadigital.gov.in/' },
    phases: [
      { phase: 'Step 1: Hygiene & Basics', duration: 'Weeks 1–3', focus: 'Cleanliness & guest smile', topics: ['Food & table hygiene', 'Welcoming guests warmly', 'Uniform & time discipline'], project: 'Learn 20 polite hotel English phrases' },
      { phase: 'Step 2: Pick Your Area', duration: 'Weeks 4–6', focus: 'Choose what you enjoy', topics: ['Front desk & reception', 'Cafe / barista / kitchen', 'Housekeeping & guest rooms'], project: 'Finish 1 free Skill India module' },
      { phase: 'Step 3: Safe Workplace', duration: 'Weeks 7–9', focus: 'Know your rights', topics: ['Salary slips & PF rules', 'Shift hours & safety', 'Saving part of monthly income'], project: 'Keep PAN, Aadhaar & Bank ready' },
      { phase: 'Step 4: Join a Good Brand', duration: 'Weeks 10–12', focus: 'Apply to hotels & cafes', topics: ['Walk-ins at known cafes/hotels', 'Hospitality training certificates', 'Grow to supervisor in 1–2 yrs'], project: 'Apply to 5 verified employers' },
    ],
  },
  {
    id: 'skilled-trades',
    title: 'Electrician, AC Repair & ITI Trades',
    category: 'Non-Tech',
    beginnerFriendly: true,
    education: 'Class 8 / 10 Pass (ITI)',
    level: 'Hands-On · Earn Well',
    duration: '3–6 months',
    salary: '₹2L – ₹8L+ / yr',
    summary: 'Practical skills like AC repair, wiring, plumbing, solar install, or mobile repair — jobs or own shop!',
    badgeColor: 'bg-teal-50 text-teal-700 border-teal-100',
    fallbackLucide: Wrench,
    skills: ['AC / Solar Repair', 'Safety Rules', 'Tool Handling', 'Own Business Ready'],
    jobs: 'https://www.naukri.com/technician-jobs',
    linkedinJobs: 'https://www.linkedin.com/jobs/search/?keywords=Field%20Technician&location=India',
    video: 'https://www.youtube.com/results?search_query=ac+repair+full+course+hindi',
    officialDoc: { label: 'Free Govt ITI / NSDC', url: 'https://www.skillindiadigital.gov.in/' },
    phases: [
      { phase: 'Step 1: Free Govt Training', duration: 'Month 1', focus: 'Pick a hands-on trade', topics: ['Register on Skill India Digital', 'Check nearby free PMKVY / ITI centre', 'Learn safety gloves & tools'], project: 'Enroll in a certified local batch' },
      { phase: 'Step 2: Real Practice', duration: 'Months 2–3', focus: 'Learn by doing', topics: ['Basic wiring or AC servicing', 'Finding faults safely', 'Neat work habits'], project: 'Practice under a senior technician' },
      { phase: 'Step 3: Certificate', duration: 'Month 4', focus: 'Get official proof', topics: ['Pass the practical test', 'Save your certificate in DigiLocker', 'Open your UPI business QR'], project: 'Download your Skill India certificate' },
      { phase: 'Step 4: Job or Own Work', duration: 'Months 5–6', focus: 'Earn steadily', topics: ['Join Urban Company / service firms', 'Or serve local homes honestly', 'Keep polite customer reviews'], project: 'Complete first 5 paid jobs' },
    ],
  },

  // ---- TECH CAREERS (WITH REAL @dev.icons/react BRAND LOGOS) ----
  {
    id: 'genai',
    title: 'Generative AI',
    category: 'Tech',
    education: '12th / Graduate (Tech)',
    level: '2026–2027 Core Demand',
    duration: '2–3 months',
    salary: '₹8L – ₹25L (FY)',
    summary: 'Learn how to build smart chatbots, AI helpers, and tools using OpenAI, Gemini, and Python.',
    badgeColor: 'bg-blue-50 text-blue-700 border-blue-100',
    heroIcon: OpenaiIcon,
    techStack: [
      { label: 'OpenAI', Icon: OpenaiIcon },
      { label: 'Gemini', Icon: GoogleAiStudioIcon },
      { label: 'Hugging Face', Icon: HuggingFaceIcon },
      { label: 'Python', Icon: Python },
    ],
    skills: ['Prompt Engineering', 'Fine-tuning LLMs', 'RAG Systems', 'Vector DBs'],
    jobs: 'https://www.naukri.com/generative-ai-jobs',
    linkedinJobs: 'https://www.linkedin.com/jobs/search/?keywords=Generative%20AI&location=India',
    video: 'https://www.youtube.com/results?search_query=generative+ai+full+course',
    officialDoc: { label: 'OpenAI API Docs', url: 'https://platform.openai.com/docs' },
    phases: [
      { phase: 'Step 1: AI Basics', duration: 'Weeks 1–2', focus: 'Write clear prompts & call AI APIs', topics: ['How ChatGPT / Gemini respond', 'Structured JSON prompts', 'Basic Python scripts'], project: 'Build a study-note helper' },
      { phase: 'Step 2: Chat with PDFs (RAG)', duration: 'Weeks 3–6', focus: 'Give AI real documents', topics: ['Splitting text & embeddings', 'Vector databases', 'Reducing wrong answers'], project: 'PDF Q&A Career Assistant' },
      { phase: 'Step 3: Safety & Tuning', duration: 'Weeks 7–10', focus: 'Keep AI fast & safe', topics: ['Speed & cost control', 'Testing answers', 'Blocking prompt tricks'], project: 'Deploy a live AI web app' },
      { phase: 'Step 4: Get Hired', duration: 'Weeks 11–12', focus: 'Show your projects', topics: ['Clean GitHub README', 'ATS resume check', 'Mock interviews'], project: 'Share 2 live links on LinkedIn' },
    ],
  },
  {
    id: 'agentic',
    title: 'Agentic AI Developer',
    category: 'Tech',
    education: 'Graduate / Coding Basics',
    level: 'Cutting Edge',
    duration: '3–4 months',
    salary: '₹12L – ₹35L+',
    summary: 'Build AI agents that can plan, search the web, call tools, and complete real multi-step work.',
    badgeColor: 'bg-violet-50 text-violet-700 border-violet-100',
    heroIcon: Langchain,
    techStack: [
      { label: 'LangChain', Icon: Langchain },
      { label: 'Python', Icon: Python },
      { label: 'OpenAI', Icon: OpenaiIcon },
      { label: 'PostgreSQL', Icon: Postgresql },
    ],
    skills: ['LangGraph', 'Multi-Agent Systems', 'Stateful Agents', 'AI Orchestration'],
    jobs: 'https://www.naukri.com/ai-agent-jobs',
    linkedinJobs: 'https://www.linkedin.com/jobs/search/?keywords=AI%20Agent%20Developer&location=India',
    video: 'https://www.youtube.com/results?search_query=ai+agents+langchain+course',
    officialDoc: { label: 'LangChain Docs', url: 'https://python.langchain.com/docs/introduction/' },
    phases: [
      { phase: 'Step 1: Tool Calling', duration: 'Weeks 1–3', focus: 'Let AI call functions safely', topics: ['Validated inputs (Zod/Pydantic)', 'Error handling & retries'], project: 'Web-search research agent' },
      { phase: 'Step 2: Memory & Flows', duration: 'Weeks 4–7', focus: 'LangGraph step flows', topics: ['Conditional routing', 'Saving memory', 'Human approval steps'], project: 'Job coach agent' },
      { phase: 'Step 3: Guardrails', duration: 'Weeks 8–12', focus: 'Safe real-world apps', topics: ['Permissions & limits', 'Tracking usage & cost'], project: 'Live multi-agent prototype' },
      { phase: 'Step 4: Interviews', duration: 'Weeks 13–16', focus: 'Demo your work', topics: ['Short demo video', 'Startup outreach'], project: 'Portfolio + blog writeup' },
    ],
  },
  {
    id: 'uiux',
    title: 'Product Design (UI/UX)',
    category: 'Tech',
    beginnerFriendly: true,
    education: '12th / Any Stream (No Coding!)',
    level: 'Creative Focus',
    duration: '3–4 months',
    salary: '₹4L – ₹20L',
    summary: 'Design easy-to-use mobile apps and websites using Figma — no heavy coding needed.',
    badgeColor: 'bg-pink-50 text-pink-700 border-pink-100',
    heroIcon: Figma,
    techStack: [
      { label: 'Figma', Icon: Figma },
      { label: 'Tailwind', Icon: TailwindIcon },
    ],
    skills: ['Figma Mastery', 'User Research', 'Design Systems', 'Prototyping'],
    jobs: 'https://www.naukri.com/ux-designer-jobs',
    linkedinJobs: 'https://www.linkedin.com/jobs/search/?keywords=UI%20UX%20Designer&location=India',
    video: 'https://www.youtube.com/results?search_query=ui+ux+design+full+course',
    officialDoc: { label: 'Figma Learn', url: 'https://help.figma.com/hc/en-us' },
    phases: [
      { phase: 'Step 1: Think Like a User', duration: 'Weeks 1–3', focus: 'Spot what confuses people', topics: ['Talking to users', 'Simple page sketches'], project: 'Redesign 1 mobile screen' },
      { phase: 'Step 2: Learn Figma', duration: 'Weeks 4–7', focus: 'Build neat designs', topics: ['Auto-layout & colors', 'Readable fonts & spacing'], project: 'Mini 20-component kit' },
      { phase: 'Step 3: Clickable Prototype', duration: 'Weeks 8–12', focus: 'Test with 5 people', topics: ['Interactive flows', 'Fix confusing buttons'], project: 'Full app case study' },
      { phase: 'Step 4: Portfolio', duration: 'Weeks 13–16', focus: 'Show before & after', topics: ['Write simple stories', 'Share on LinkedIn & Behance'], project: '3 clean UX case studies' },
    ],
  },
  {
    id: 'fullstack',
    title: 'Full-Stack Web (Next.js)',
    category: 'Tech',
    education: '12th / Graduate',
    level: 'High Employment',
    duration: '4–6 months',
    salary: '₹3L – ₹15L',
    summary: 'Build fast websites and web apps from start to finish with TypeScript, Next.js 16, and SQL.',
    badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    heroIcon: NextjsIcon,
    techStack: [
      { label: 'Next.js', Icon: NextjsIcon },
      { label: 'TypeScript', Icon: TypescriptIcon },
      { label: 'Tailwind', Icon: TailwindIcon },
      { label: 'Vercel', Icon: VercelIcon },
      { label: 'PostgreSQL', Icon: Postgresql },
    ],
    skills: ['TypeScript', 'Next.js 16', 'Server Components', 'Tailwind CSS'],
    jobs: 'https://www.naukri.com/frontend-developer-jobs',
    linkedinJobs: 'https://www.linkedin.com/jobs/search/?keywords=Next.js%20Developer&location=India',
    video: 'https://www.youtube.com/results?search_query=nextjs+full+tutorial',
    officialDoc: { label: 'Next.js Docs', url: 'https://nextjs.org/docs' },
    phases: [
      { phase: 'Step 1: HTML, CSS & TS', duration: 'Months 1–2', focus: 'Mobile-friendly pages', topics: ['Layouts & Tailwind', 'TypeScript basics'], project: 'Personal portfolio site' },
      { phase: 'Step 2: Next.js 16', duration: 'Months 3–4', focus: 'Pages, APIs & login', topics: ['App Router & API routes', 'Safe forms & auth'], project: 'Job tracker web app' },
      { phase: 'Step 3: Database & Live', duration: 'Month 5', focus: 'Go live on Vercel', topics: ['Supabase/Postgres tables', 'Speed & SEO checks'], project: 'Live deployed SaaS MVP' },
      { phase: 'Step 4: Apply Daily', duration: 'Month 6', focus: 'Interviews & GitHub', topics: ['React & API interview Qs', 'Clean READMEs'], project: '3 live URLs + ATS resume' },
    ],
  },
  {
    id: 'cloud',
    title: 'Cloud & DevSecOps',
    category: 'Tech',
    education: 'Graduate / IT Basics',
    level: 'Systems Infrastructure',
    duration: '6–8 months',
    salary: '₹6L – ₹22L',
    summary: 'Keep apps fast, online, and safe using Linux, Docker, Kubernetes, Terraform, and Cloud.',
    badgeColor: 'bg-rose-50 text-rose-700 border-rose-100',
    heroIcon: DockerIcon,
    techStack: [
      { label: 'Docker', Icon: DockerIcon },
      { label: 'Kubernetes', Icon: Kubernetes },
      { label: 'Terraform', Icon: TerraformIcon },
      { label: 'Azure', Icon: MicrosoftAzure },
      { label: 'GitHub Actions', Icon: GithubActions },
    ],
    skills: ['AWS / Azure', 'Docker & K8s', 'CI/CD Pipelines', 'Terraform'],
    jobs: 'https://www.naukri.com/devops-jobs',
    linkedinJobs: 'https://www.linkedin.com/jobs/search/?keywords=DevOps%20Engineer&location=India',
    video: 'https://www.youtube.com/results?search_query=devops+roadmap+full+course',
    officialDoc: { label: 'Kubernetes Docs', url: 'https://kubernetes.io/docs/home/' },
    phases: [
      { phase: 'Step 1: Linux & Git', duration: 'Months 1–2', focus: 'Commands & basics', topics: ['Files, users & DNS', 'Git workflows'], project: 'Auto-backup script' },
      { phase: 'Step 2: Docker & CI/CD', duration: 'Months 3–4', focus: 'Auto build & deploy', topics: ['Dockerfiles', 'GitHub Actions & security checks'], project: 'Auto-deployed API' },
      { phase: 'Step 3: K8s & Terraform', duration: 'Months 5–6', focus: 'Scale apps safely', topics: ['Pods & Services', 'Terraform basics'], project: 'Cloud cluster setup' },
      { phase: 'Step 4: Certs & Jobs', duration: 'Months 7–8', focus: 'Monitoring & interviews', topics: ['Logs & alerts', 'Cloud Associate prep'], project: 'Public DevOps repo' },
    ],
  },
  {
    id: 'data',
    title: 'Data Intelligence',
    category: 'Tech',
    education: '12th / Graduate',
    level: 'Enterprise Strategy',
    duration: '5–7 months',
    salary: '₹5L – ₹18L',
    summary: 'Read numbers, clean data, and build clear charts that help companies make smart choices.',
    badgeColor: 'bg-amber-50 text-amber-700 border-amber-100',
    heroIcon: Python,
    techStack: [
      { label: 'Python', Icon: Python },
      { label: 'Pandas', Icon: PandasIcon },
      { label: 'NumPy', Icon: Numpy },
      { label: 'MySQL', Icon: MysqlIcon },
      { label: 'Tableau', Icon: TableauIcon },
    ],
    skills: ['Python', 'Pandas', 'SQL', 'PowerBI / Tableau'],
    jobs: 'https://www.naukri.com/data-science-jobs',
    linkedinJobs: 'https://www.linkedin.com/jobs/search/?keywords=Data%20Analyst%20India&location=India',
    video: 'https://www.youtube.com/results?search_query=data+science+full+course+python',
    officialDoc: { label: 'Pandas Docs', url: 'https://pandas.pydata.org/docs/' },
    phases: [
      { phase: 'Step 1: Excel & SQL', duration: 'Months 1–2', focus: 'Sort & understand tables', topics: ['SQL joins & filters', 'Excel charts & pivots'], project: 'Sales report sheet' },
      { phase: 'Step 2: Python & Pandas', duration: 'Months 3–4', focus: 'Clean messy data', topics: ['DataFrames & NumPy', 'Finding patterns'], project: 'EDA notebook on GitHub' },
      { phase: 'Step 3: Dashboards', duration: 'Months 5–6', focus: 'Tell stories with charts', topics: ['Tableau / Power BI', 'Simple summaries'], project: 'Live salary dashboard' },
      { phase: 'Step 4: Apply', duration: 'Month 7', focus: 'SQL practice & portfolio', topics: ['Live SQL drills', 'Publish 3 case studies'], project: 'Apply for Data Analyst roles' },
    ],
  },
];

function DocCard({ doc, i }: { doc: (typeof govDocs)[0]; i: number }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: i * 0.03 }}
      className="bg-white rounded-[2rem] border border-stone-100 shadow-sm hover:shadow-md flex flex-col group overflow-hidden transition-shadow"
    >
      <div className="p-6 sm:p-7 space-y-4 flex-1">
        <div className="flex justify-between items-start gap-3">
          <h3 className="text-lg sm:text-xl font-extrabold text-stone-900 tracking-tight group-hover:text-blue-600 transition-colors">
            {doc.title}
          </h3>
          <span
            className={`px-3 py-1 rounded-full text-[9px] font-bold uppercase tracking-widest shrink-0 ${
              doc.type === 'government' ? 'bg-blue-50 text-blue-600' : 'bg-emerald-50 text-emerald-600'
            }`}
          >
            {doc.type === 'government' ? 'Govt ID' : 'Job / Study'}
          </span>
        </div>
        <p className="text-sm text-stone-600 leading-relaxed">{doc.desc}</p>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="p-3 bg-stone-50 rounded-xl">
            <p className="text-[9px] font-bold text-stone-400 uppercase tracking-widest mb-0.5">Time Needed</p>
            <p className="text-xs font-bold text-stone-800">{doc.time}</p>
          </div>
          <div className="p-3 bg-stone-50 rounded-xl">
            <p className="text-[9px] font-bold text-stone-400 uppercase tracking-widest mb-0.5">Cost / Fee</p>
            <p className="text-xs font-bold text-stone-800">{doc.fee}</p>
          </div>
        </div>

        <div className="space-y-1.5">
          <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Keep Ready:</p>
          <div className="flex flex-wrap gap-1.5">
            {doc.required.map((req) => (
              <span key={req} className="px-2.5 py-1 bg-stone-50 border border-stone-100 rounded-lg text-[11px] font-bold text-stone-600">
                {req}
              </span>
            ))}
          </div>
        </div>

        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="pt-4 space-y-4 border-t border-stone-100 mt-3">
                <p className="text-[10px] font-bold text-blue-600 uppercase tracking-widest flex items-center gap-1.5">
                  <ChevronRight className="w-3.5 h-3.5" /> Easy Step-by-Step Guide
                </p>
                <div className="space-y-2">
                  {doc.steps.map((step, idx) => (
                    <div key={idx} className="flex gap-2.5 items-start">
                      <div className="w-5 h-5 rounded-lg bg-blue-50 text-blue-600 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </div>
                      <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">{step}</p>
                    </div>
                  ))}
                </div>
                <div className="p-3.5 bg-amber-50 rounded-xl border border-amber-100 flex gap-2.5">
                  <Info className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <p className="text-xs font-semibold text-amber-900 leading-relaxed">{doc.tips}</p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="border-t border-stone-100 grid grid-cols-2 p-3 gap-2 bg-stone-50/50">
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          className={`py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all ${
            expanded ? 'bg-stone-900 text-white' : 'bg-white text-stone-600 border border-stone-200 hover:text-stone-900'
          }`}
        >
          {expanded ? <><ChevronUp className="w-4 h-4" /> Hide Steps</> : <><ChevronDown className="w-4 h-4" /> See Steps</>}
        </button>
        <a
          href={doc.link}
          target="_blank"
          rel="noopener noreferrer"
          className="py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all"
        >
          Open Official Site <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </motion.div>
  );
}

function SkillCard({
  guide,
  i,
  onOpenRoadmap,
}: {
  guide: SkillGuide;
  i: number;
  onOpenRoadmap: (g: SkillGuide) => void;
}) {
  const HeroIcon = guide.heroIcon;
  const Fallback = guide.fallbackLucide;
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: i * 0.03 }}
      className="bg-white rounded-[2rem] border border-stone-100 shadow-sm hover:shadow-md hover:border-blue-200 p-6 space-y-4 flex flex-col transition-all"
    >
      <div className="flex items-start gap-3.5">
        <div className="w-12 h-12 rounded-2xl bg-stone-50 border border-stone-100 flex items-center justify-center shrink-0 p-2">
          {HeroIcon ? (
            <HeroIcon size={28} alt={guide.title} />
          ) : Fallback ? (
            <Fallback className="w-6 h-6 text-blue-600" />
          ) : null}
        </div>
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap gap-1">
            <span className={`inline-block rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${guide.badgeColor}`}>
              {guide.category}
            </span>
            <span className="inline-block rounded-full bg-stone-100 px-2 py-0.5 text-[9px] font-bold text-stone-600">
              {guide.education}
            </span>
          </div>
          <h3 className="text-lg font-extrabold text-stone-900 tracking-tight leading-tight">
            {guide.title}
          </h3>
        </div>
      </div>

      <p className="text-xs text-stone-600 leading-relaxed">{guide.summary}</p>

      {guide.techStack && guide.techStack.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {guide.techStack.map(({ label, Icon }) => (
            <span
              key={label}
              title={label}
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-50 border border-stone-100 px-2.5 py-1 text-[10px] font-bold text-stone-700"
            >
              <Icon size={14} alt={`${label} logo`} />
              {label}
            </span>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        <div className="p-2.5 bg-stone-50 rounded-xl">
          <p className="text-[9px] font-bold text-stone-400 uppercase tracking-widest mb-0.5">Time Needed</p>
          <p className="text-xs font-extrabold text-stone-800">{guide.duration}</p>
        </div>
        <div className="p-2.5 bg-emerald-50 rounded-xl">
          <p className="text-[9px] font-bold text-emerald-600 uppercase tracking-widest mb-0.5">India Pay</p>
          <p className="text-xs font-extrabold text-emerald-700">{guide.salary}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {guide.skills.map((s) => (
          <span key={s} className="px-2 py-0.5 bg-white border border-stone-200 rounded-lg text-[10px] font-bold text-stone-500">
            {s}
          </span>
        ))}
      </div>

      <div className="mt-auto pt-3 border-t border-stone-100 space-y-2">
        <button
          type="button"
          onClick={() => onOpenRoadmap(guide)}
          className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition"
        >
          <Map className="w-4 h-4" /> See Full 4-Step Plan
        </button>
        <div className="grid grid-cols-2 gap-2">
          <a
            href={guide.jobs}
            target="_blank"
            rel="noopener noreferrer"
            className="py-2 bg-stone-900 text-white rounded-xl text-[11px] font-bold text-center hover:bg-stone-800 transition flex items-center justify-center gap-1"
          >
            Find Jobs <ArrowRight className="w-3.5 h-3.5" />
          </a>
          <a
            href={guide.video}
            target="_blank"
            rel="noopener noreferrer"
            className="py-2 bg-white border border-stone-200 text-stone-800 rounded-xl text-[11px] font-bold text-center hover:bg-stone-50 transition flex items-center justify-center gap-1"
          >
            Free Video <MonitorPlay className="w-3.5 h-3.5 text-rose-500" />
          </a>
        </div>
      </div>
    </motion.div>
  );
}

export default function Documents() {
  const [tab, setTab] = useState<'skills' | 'docs'>('skills');
  const [category, setCategory] = useState<CareerCategory>('All');
  const [activeRoadmap, setActiveRoadmap] = useState<SkillGuide | null>(null);

  const visibleGuides = skillGuides.filter((g) => {
    if (category === 'Tech') return g.category === 'Tech';
    if (category === 'Non-Tech') return g.category === 'Non-Tech';
    if (category === 'Class 8 / 10 / 12') return Boolean(g.beginnerFriendly);
    return true;
  });

  return (
    <div className="min-h-screen bg-stone-50/50 pt-24 sm:pt-32 pb-24 px-3 sm:px-6">
      <div className="max-w-7xl mx-auto space-y-10">
        {/* Simple, Clear Header */}
        <header className="space-y-4 max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 border border-blue-100 px-4 py-1.5">
            <BookOpen className="w-4 h-4 text-blue-600" />
            <span className="text-xs font-bold text-blue-700">Free Help &amp; Career Guides</span>
          </div>
          <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold text-stone-900 tracking-tight leading-tight">
            Simple Career Plans &amp; <span className="text-blue-600">Govt Papers</span>
          </h1>
          <p className="text-base sm:text-lg text-stone-600 leading-relaxed">
            Easy step-by-step guides for <strong>Tech, Non-Tech, and Class 8/10/12</strong> job seekers — plus how to get important papers like PAN, Aadhaar, and Bank Account free.
          </p>
        </header>

        {/* Main Tab Switch */}
        <div className="flex flex-wrap bg-white p-1.5 border border-stone-200 rounded-2xl shadow-xs w-fit gap-1">
          <button
            type="button"
            onClick={() => setTab('skills')}
            className={`px-5 py-3 rounded-xl font-bold text-xs transition-all flex items-center gap-2 ${
              tab === 'skills' ? 'bg-blue-600 text-white shadow-sm' : 'text-stone-600 hover:bg-stone-50'
            }`}
          >
            <GraduationCap className="w-4 h-4" /> Career Plans (12)
          </button>
          <button
            type="button"
            onClick={() => setTab('docs')}
            className={`px-5 py-3 rounded-xl font-bold text-xs transition-all flex items-center gap-2 ${
              tab === 'docs' ? 'bg-blue-600 text-white shadow-sm' : 'text-stone-600 hover:bg-stone-50'
            }`}
          >
            <Landmark className="w-4 h-4" /> Govt Papers (8)
          </button>
        </div>

        <AnimatePresence mode="wait">
          {tab === 'skills' ? (
            <motion.div key="skills" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="space-y-6">
              <div className="bg-blue-50 border border-blue-100 p-5 sm:p-6 rounded-3xl flex flex-col md:flex-row items-start md:items-center gap-4">
                <div className="p-3.5 bg-white rounded-2xl text-blue-600 shadow-xs shrink-0">
                  <Star className="w-6 h-6 fill-current" />
                </div>
                <div className="space-y-1 flex-1">
                  <h2 className="text-lg sm:text-xl font-extrabold text-stone-900">Pick Any Job Path — Start From Zero</h2>
                  <p className="text-xs sm:text-sm text-stone-600">
                    Every guide shows simple steps, how long it takes, typical India salary, free YouTube videos, and real job links.
                  </p>
                </div>
                <Link href="/roadmap" className="btn-primary !px-5 !py-2.5 text-xs shrink-0">
                  Make My Own Plan <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              {/* Simple Category Filter */}
              <div className="flex flex-wrap gap-2">
                {(['All', 'Class 8 / 10 / 12', 'Non-Tech', 'Tech'] as CareerCategory[]).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                      category === cat
                        ? 'bg-stone-900 text-white shadow-sm'
                        : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-50'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {visibleGuides.map((guide, i) => (
                  <SkillCard key={guide.id} guide={guide} i={i} onOpenRoadmap={setActiveRoadmap} />
                ))}
              </div>
            </motion.div>
          ) : (
            <motion.div key="docs" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="space-y-6">
              <div className="bg-amber-50 border border-amber-100 p-5 sm:p-6 rounded-3xl flex flex-col md:flex-row items-start md:items-center gap-4">
                <div className="p-3.5 bg-white rounded-2xl text-amber-500 shadow-xs shrink-0">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-lg sm:text-xl font-extrabold text-stone-900">Important Tip Before You Apply</h2>
                  <p className="text-xs sm:text-sm text-stone-600">
                    Make sure your <strong>Name, Date of Birth, and Parent Name</strong> match{' '}
                    <strong className="text-stone-900 underline decoration-amber-300 decoration-2">exactly</strong> on Aadhaar, PAN, Bank Account, and School Marksheet.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {govDocs.map((doc, i) => (
                  <DocCard key={doc.title} doc={doc} i={i} />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Contact Us Help Banner */}
        <section className="rounded-3xl bg-stone-900 text-white p-6 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <p className="text-xs font-bold uppercase tracking-widest text-blue-300">Need Free Help?</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">Confused about a form or which job to pick?</h2>
            <p className="text-sm text-stone-300">
              Send us a message anytime. Our team will explain everything clearly in simple English or Hindi — 100% free.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link href="/contact" className="inline-flex items-center gap-2 rounded-full bg-white text-stone-900 px-6 py-3 text-xs font-bold hover:bg-blue-50 transition">
              <Mail className="w-4 h-4" /> Contact Us
            </Link>
            <a
              href="https://whatsapp.com/channel/0029VaFRiHbKrWR0L22onC0f"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-emerald-600 text-white px-6 py-3 text-xs font-bold hover:bg-emerald-700 transition"
            >
              <MessageCircle className="w-4 h-4" /> WhatsApp Channel
            </a>
          </div>
        </section>
      </div>

      {/* Full Interactive 4-Step Plan Modal */}
      <AnimatePresence>
        {activeRoadmap && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveRoadmap(null)}
            className="fixed inset-0 z-[10050] bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white border border-stone-200 shadow-2xl p-5 sm:p-8 space-y-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-2xl bg-stone-50 border border-stone-100 flex items-center justify-center p-2">
                    {activeRoadmap.heroIcon ? (
                      <activeRoadmap.heroIcon size={28} alt={activeRoadmap.title} />
                    ) : activeRoadmap.fallbackLucide ? (
                      <activeRoadmap.fallbackLucide className="w-6 h-6 text-blue-600" />
                    ) : null}
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-blue-600">{activeRoadmap.education} · {activeRoadmap.duration}</p>
                    <h3 className="text-xl sm:text-2xl font-extrabold text-stone-900">{activeRoadmap.title}</h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveRoadmap(null)}
                  aria-label="Close guide"
                  className="p-2 rounded-xl text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-3">
                {activeRoadmap.phases.map((p, idx) => (
                  <div key={p.phase} className="rounded-2xl border border-stone-200 bg-stone-50/50 p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-extrabold text-stone-900 flex items-center gap-2">
                        <span className="h-6 w-6 rounded-lg bg-blue-600 text-white text-xs flex items-center justify-center">{idx + 1}</span>
                        {p.phase}
                      </p>
                      <span className="rounded-full bg-blue-50 text-blue-700 px-2.5 py-0.5 text-[10px] font-bold">{p.duration}</span>
                    </div>
                    <p className="text-xs font-semibold text-stone-600">{p.focus}</p>
                    <ul className="space-y-1">
                      {p.topics.map((t) => (
                        <li key={t} className="text-xs text-stone-600 flex items-start gap-2">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{t}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="text-[11px] font-bold text-blue-700 pt-1">Practice: {p.project}</p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-stone-100">
                <a href={activeRoadmap.officialDoc.url} target="_blank" rel="noopener noreferrer" className="btn-outline !px-4 !py-2 text-xs">
                  {activeRoadmap.officialDoc.label} <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <a href={activeRoadmap.linkedinJobs} target="_blank" rel="noopener noreferrer" className="btn-outline !px-4 !py-2 text-xs">
                  LinkedIn Jobs <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <a href={activeRoadmap.jobs} target="_blank" rel="noopener noreferrer" className="btn-primary !px-4 !py-2 text-xs">
                  Naukri Jobs <ArrowRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
