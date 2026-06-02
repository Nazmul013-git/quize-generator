/**
 * QuizMind AI - App Logic
 * Client-side quiz generator powered by Gemini AI
 */

// ==========================================================================
// Application State
// ==========================================================================
const state = {
  apiKey: '',
  quizConfig: {
    topic: '',
    difficulty: 'medium',
    count: 5,
    type: 'multiple'
  },
  questions: [],
  currentQuestionIndex: 0,
  selectedAnswerIndex: null,
  answers: [], // Stores user responses: { questionIndex, selectedIndex, isCorrect }
  score: 0,
  timerInterval: null,
  totalTimeSec: 0,
  loadingInterval: null,
  questionTimeLeft: 30,
  questionTimerInterval: null,
  autoAdvanceTimeout: null
};

// ==========================================================================
// DOM Elements
// ==========================================================================
const elements = {
  // Screens
  screenAuth: document.getElementById('screen-auth'),
  screenDashboard: document.getElementById('screen-dashboard'),
  screenLoading: document.getElementById('screen-loading'),
  screenQuiz: document.getElementById('screen-quiz'),
  screenResults: document.getElementById('screen-results'),
  
  // Header / Badges
  keyBadge: document.getElementById('key-badge'),
  btnDisconnect: document.getElementById('btn-disconnect'),
  
  // Auth Screen
  authForm: document.getElementById('auth-form'),
  apiKeyInput: document.getElementById('api-key-input'),
  btnToggleKey: document.getElementById('btn-toggle-key'),
  eyeIcon: document.getElementById('eye-icon'),
  authError: document.getElementById('auth-error'),
  authErrorMsg: document.getElementById('auth-error-msg'),
  btnDemo: document.getElementById('btn-demo'),
  
  // Dashboard Screen
  quizConfigForm: document.getElementById('quiz-config-form'),
  quizTopicInput: document.getElementById('quiz-topic'),
  suggestionTags: document.querySelectorAll('.suggestion-tag'),
  
  // Loading Screen
  loadingStatus: document.getElementById('loading-status'),
  loadingProgressBar: document.getElementById('loading-progress-bar'),
  
  // Quiz Gameplay Screen
  quizQuestionTracker: document.getElementById('quiz-question-tracker'),
  quizProgressFill: document.getElementById('quiz-progress-fill'),
  quizTimerText: document.getElementById('quiz-timer-text'),
  quizQuestionText: document.getElementById('quiz-question-text'),
  quizOptionsContainer: document.getElementById('quiz-options-container'),
  quizFeedbackBox: document.getElementById('quiz-feedback-box'),
  feedbackVerdict: document.getElementById('feedback-verdict'),
  feedbackExplanation: document.getElementById('feedback-explanation'),
  btnSubmitAnswer: document.getElementById('btn-submit-answer'),
  btnNextQuestion: document.getElementById('btn-next-question'),
  
  // Results Screen
  resultsTopicDisplay: document.getElementById('results-topic-display'),
  ringProgress: document.getElementById('ring-progress'),
  scorePercentage: document.getElementById('score-percentage'),
  scoreRaw: document.getElementById('score-raw'),
  resultsMessage: document.getElementById('results-message'),
  resultsSubmessage: document.getElementById('results-submessage'),
  btnRestart: document.getElementById('btn-restart'),
  btnToggleReview: document.getElementById('btn-toggle-review'),
  resultsReviewSection: document.getElementById('results-review-section'),
  reviewList: document.getElementById('review-list'),
  // Theme
  btnThemeToggle: document.getElementById('btn-theme-toggle'),
  iconMoon: document.getElementById('icon-moon'),
  iconSun: document.getElementById('icon-sun')
};

// ==========================================================================
// Initialization & Navigation
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initApp();
  setupEventListeners();
});

function initApp() {
  // Check for stored API key
  const storedKey = localStorage.getItem('gemini_api_key');
  if (storedKey) {
    state.apiKey = storedKey;
    elements.apiKeyInput.value = storedKey === 'DEMO_MOCK_KEY' ? '' : storedKey;
    showConnectedBadge(true);
    
    // Update badge text accordingly
    const badgeText = elements.keyBadge.querySelector('.badge-text');
    if (badgeText) {
      badgeText.textContent = storedKey === 'DEMO_MOCK_KEY' ? 'Demo Mode' : 'Connected';
    }
    
    showScreen('screen-dashboard');
  } else {
    showScreen('screen-auth');
  }
}

// ==========================================================================
// Theme System
// ==========================================================================
function initTheme() {
  const saved = localStorage.getItem('quiz_theme') || 'dark';
  applyTheme(saved);
}

function applyTheme(theme) {
  if (theme === 'light') {
    document.body.classList.add('light');
    if (elements.iconMoon) elements.iconMoon.classList.add('hidden');
    if (elements.iconSun)  elements.iconSun.classList.remove('hidden');
  } else {
    document.body.classList.remove('light');
    if (elements.iconMoon) elements.iconMoon.classList.remove('hidden');
    if (elements.iconSun)  elements.iconSun.classList.add('hidden');
  }
  localStorage.setItem('quiz_theme', theme);
}

function toggleTheme() {
  const isLight = document.body.classList.contains('light');
  applyTheme(isLight ? 'dark' : 'light');
}

function showScreen(screenId) {
  // Hide all screens
  const screens = document.querySelectorAll('.screen');
  screens.forEach(screen => {
    screen.classList.remove('active');
  });
  
  // Show target screen
  const targetScreen = document.getElementById(screenId);
  if (targetScreen) {
    targetScreen.classList.add('active');
  }
}

function showConnectedBadge(show) {
  if (show) {
    elements.keyBadge.classList.remove('hidden');
  } else {
    elements.keyBadge.classList.add('hidden');
  }
}

// ==========================================================================
// Event Listeners
// ==========================================================================
function setupEventListeners() {
  // Theme toggle
  if (elements.btnThemeToggle) {
    elements.btnThemeToggle.addEventListener('click', toggleTheme);
  }

  // Toggle API Key visibility
  elements.btnToggleKey.addEventListener('click', () => {
    const isPassword = elements.apiKeyInput.type === 'password';
    elements.apiKeyInput.type = isPassword ? 'text' : 'password';
    
    // Update SVG icon for visibility state
    if (isPassword) {
      elements.eyeIcon.innerHTML = `
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
        <line x1="1" y1="1" x2="23" y2="23"></line>
      `;
    } else {
      elements.eyeIcon.innerHTML = `
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
        <circle cx="12" cy="12" r="3"></circle>
      `;
    }
  });

  // Demo mode button click
  elements.btnDemo.addEventListener('click', () => {
    state.apiKey = 'DEMO_MOCK_KEY';
    localStorage.setItem('gemini_api_key', 'DEMO_MOCK_KEY');
    showConnectedBadge(true);
    
    const badgeText = elements.keyBadge.querySelector('.badge-text');
    if (badgeText) {
      badgeText.textContent = 'Demo Mode';
    }
    
    showScreen('screen-dashboard');
  });

  // Auth form submit
  elements.authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const enteredKey = elements.apiKeyInput.value.trim();
    
    if (!enteredKey) return;
    
    setLoadingState(elements.authForm, true);
    elements.authError.classList.add('hidden');
    
    const result = await validateApiKey(enteredKey);
    
    setLoadingState(elements.authForm, false);
    
    if (result.valid) {
      state.apiKey = enteredKey;
      localStorage.setItem('gemini_api_key', enteredKey);
      showConnectedBadge(true);
      const badgeText = elements.keyBadge.querySelector('.badge-text');
      if (badgeText) {
        badgeText.textContent = 'Connected';
      }
      showScreen('screen-dashboard');
    } else {
      const displayError = result.error 
        ? `API Error: ${result.error}`
        : 'Invalid API key or network error. Please verify the key and try again.';
      elements.authErrorMsg.textContent = displayError;
      elements.authError.classList.remove('hidden');
    }
  });

  // Disconnect API key
  elements.btnDisconnect.addEventListener('click', () => {
    if (confirm('Are you sure you want to disconnect and clear your API key?')) {
      clearInterval(state.timerInterval);
      clearInterval(state.questionTimerInterval);
      if (state.autoAdvanceTimeout) {
        clearTimeout(state.autoAdvanceTimeout);
        state.autoAdvanceTimeout = null;
      }
      localStorage.removeItem('gemini_api_key');
      state.apiKey = '';
      elements.apiKeyInput.value = '';
      
      const badgeText = elements.keyBadge.querySelector('.badge-text');
      if (badgeText) {
        badgeText.textContent = 'Connected'; // Reset default label
      }
      
      showConnectedBadge(false);
      showScreen('screen-auth');
    }
  });

  // Suggestion tags
  elements.suggestionTags.forEach(tag => {
    tag.addEventListener('click', () => {
      elements.quizTopicInput.value = tag.getAttribute('data-topic');
      elements.quizTopicInput.focus();
    });
  });

  // Quiz config submit (Generate)
  elements.quizConfigForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const topic = elements.quizTopicInput.value.trim();
    const difficulty = document.querySelector('input[name="difficulty"]:checked').value;
    const count = parseInt(document.querySelector('input[name="num-questions"]:checked').value, 10);
    const type = document.querySelector('input[name="quiz-type"]:checked').value;
    
    state.quizConfig = { topic, difficulty, count, type };
    
    generateQuiz();
  });

  // Confirm Answer submission
  elements.btnSubmitAnswer.addEventListener('click', submitAnswer);

  // Next Question navigation
  elements.btnNextQuestion.addEventListener('click', nextQuestion);

  // Restart / Play Again
  elements.btnRestart.addEventListener('click', () => {
    clearInterval(state.timerInterval);
    clearInterval(state.questionTimerInterval);
    if (state.autoAdvanceTimeout) {
      clearTimeout(state.autoAdvanceTimeout);
      state.autoAdvanceTimeout = null;
    }
    elements.resultsReviewSection.classList.add('hidden');
    elements.btnToggleReview.textContent = 'Review Answers';
    showScreen('screen-dashboard');
  });

  // Toggle review answers dropdown
  elements.btnToggleReview.addEventListener('click', () => {
    const isHidden = elements.resultsReviewSection.classList.contains('hidden');
    if (isHidden) {
      elements.resultsReviewSection.classList.remove('hidden');
      elements.btnToggleReview.textContent = 'Hide Review';
      // Scroll to review section smoothly
      setTimeout(() => {
        elements.resultsReviewSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    } else {
      elements.resultsReviewSection.classList.add('hidden');
      elements.btnToggleReview.textContent = 'Review Answers';
    }
  });
}

// Helper to toggle form loading visual state
function setLoadingState(formElement, isLoading) {
  const submitBtn = formElement.querySelector('button[type="submit"]');
  if (!submitBtn) return;
  
  if (isLoading) {
    submitBtn.disabled = true;
    submitBtn.classList.add('loading');
    const span = submitBtn.querySelector('span');
    if (span) span.dataset.originalText = span.textContent;
    if (span) span.textContent = 'Verifying...';
  } else {
    submitBtn.disabled = false;
    submitBtn.classList.remove('loading');
    const span = submitBtn.querySelector('span');
    if (span && span.dataset.originalText) {
      span.textContent = span.dataset.originalText;
    }
  }
}

// ==========================================================================
// Gemini API Operations
// ==========================================================================
async function validateApiKey(key) {
  const models = ["gemini-2.5-flash", "gemini-1.5-flash"];
  let lastErrorMsg = '';
  
  for (const model of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: "Respond with only one word: OK" }] }]
        })
      });
      
      if (response.ok) {
        const data = await response.json();
        return { valid: !!data.candidates, error: null };
      } else {
        const errData = await response.json().catch(() => ({}));
        lastErrorMsg = errData.error?.message || `HTTP error ${response.status}`;
        console.error(`Validation with ${model} failed:`, lastErrorMsg);
      }
    } catch (error) {
      lastErrorMsg = error.message || error;
      console.error(`Validation with ${model} network error:`, error);
    }
  }
  return { valid: false, error: lastErrorMsg };
}

// ==========================================================================
// Mock Database for Demo Mode
// ==========================================================================
const MOCK_QUESTIONS_POOL = {
  history: [
    {
      question: "Which empire was ruled by Julius Caesar and later saw the transition to Augustus as its first Emperor?",
      options: ["Roman Empire", "Ottoman Empire", "Byzantine Empire", "Mongol Empire"],
      correctAnswerIndex: 0,
      explanation: "Julius Caesar ruled Rome as dictator before the Roman Empire was formally established under Augustus in 27 BC."
    },
    {
      question: "In which year did the United States declare its independence from Great Britain?",
      options: ["1492", "1776", "1789", "1812"],
      correctAnswerIndex: 1,
      explanation: "The Declaration of Independence was adopted by the Second Continental Congress on July 4, 1776."
    },
    {
      question: "Who was the first female Prime Minister of the United Kingdom?",
      options: ["Theresa May", "Angela Merkel", "Margaret Thatcher", "Indira Gandhi"],
      correctAnswerIndex: 2,
      explanation: "Margaret Thatcher, known as the 'Iron Lady', served as UK Prime Minister from 1979 to 1990."
    },
    {
      question: "The ancient city of Petra, famous for its rock-cut architecture, is located in which modern-day country?",
      options: ["Egypt", "Jordan", "Greece", "Turkey"],
      correctAnswerIndex: 1,
      explanation: "Petra is located in southern Jordan and was the Nabataean Kingdom's capital around 300 BC."
    },
    {
      question: "What historic event began on September 1, 1939, triggering the start of World War II in Europe?",
      options: ["The bombing of Pearl Harbor", "The invasion of Poland by Germany", "The signing of the Treaty of Versailles", "The fall of the Berlin Wall"],
      correctAnswerIndex: 1,
      explanation: "Germany's invasion of Poland on September 1, 1939, prompted Great Britain and France to declare war, starting WWII."
    }
  ],
  webdev: [
    {
      question: "Which programming language is primarily used to implement interactive behavior and logic on the client side of web applications?",
      options: ["Python", "HTML", "CSS", "JavaScript"],
      correctAnswerIndex: 3,
      explanation: "JavaScript is the core language used to write interactive scripts that run inside web browsers."
    },
    {
      question: "What does CSS stand for in web design?",
      options: ["Creative Style Sheets", "Computer Style Sheets", "Cascading Style Sheets", "Custom Style System"],
      correctAnswerIndex: 2,
      explanation: "CSS stands for Cascading Style Sheets, used to specify the visual layout and styles of HTML elements."
    },
    {
      question: "Which HTML5 tag is used to embed a self-contained, independent article or post on a webpage?",
      options: ["<section>", "<div>", "<article>", "<aside>"],
      correctAnswerIndex: 2,
      explanation: "The <article> element represents a self-contained composition in a document, page, or site."
    },
    {
      question: "What is the primary benefit of the HTTP/2 protocol over HTTP/1.1?",
      options: ["It enforces encryption for all requests", "It uses multiplexing to allow multiple requests over a single TCP connection", "It runs on UDP instead of TCP", "It is only compatible with mobile browsers"],
      correctAnswerIndex: 1,
      explanation: "HTTP/2 improves loading speed by enabling header compression and multiplexing multiple requests simultaneously over one connection."
    },
    {
      question: "Which CSS layout module is designed for one-dimensional layouts, aligning elements in either a row or a column?",
      options: ["CSS Grid", "Flexbox", "Floats", "Absolute Positioning"],
      correctAnswerIndex: 1,
      explanation: "Flexbox is a one-dimensional layout model, whereas CSS Grid is designed for two-dimensional layouts."
    }
  ],
  science: [
    {
      question: "What is the approximate time it takes for light from the Sun to reach Earth?",
      options: ["8 seconds", "8 minutes", "8 hours", "8 days"],
      correctAnswerIndex: 1,
      explanation: "Light travels at about 300,000 km/s. Given Earth is 150 million km from the Sun, it takes roughly 8 minutes and 20 seconds."
    },
    {
      question: "Which chemical element has the symbol 'Fe' on the periodic table?",
      options: ["Fluorine", "Iron", "Gold", "Helium"],
      correctAnswerIndex: 1,
      explanation: "'Fe' comes from the Latin word for iron, 'ferrum'."
    },
    {
      question: "Which organelle is widely referred to as the 'powerhouse of the cell' due to its role in ATP production?",
      options: ["Nucleus", "Ribosome", "Mitochondrion", "Lysosome"],
      correctAnswerIndex: 2,
      explanation: "Mitochondria convert nutrients and oxygen into energy (adenosine triphosphate, or ATP) for cellular functions."
    },
    {
      question: "What is the escape velocity required to leave Earth's gravitational pull?",
      options: ["1.2 km/s", "11.2 km/s", "112 km/s", "1,120 km/s"],
      correctAnswerIndex: 1,
      explanation: "Escape velocity for Earth is approximately 11.2 kilometers per second (or roughly 25,000 miles per hour)."
    },
    {
      question: "Which gas is the most abundant in Earth's atmosphere?",
      options: ["Oxygen", "Carbon Dioxide", "Hydrogen", "Nitrogen"],
      correctAnswerIndex: 3,
      explanation: "Earth's atmosphere is composed of approximately 78% Nitrogen and 21% Oxygen."
    }
  ],
  general: [
    {
      question: "Which ocean is the largest and deepest on Earth?",
      options: ["Atlantic Ocean", "Indian Ocean", "Southern Ocean", "Pacific Ocean"],
      correctAnswerIndex: 3,
      explanation: "The Pacific Ocean covers more than 30% of Earth's surface and contains the Mariana Trench, the deepest point on Earth."
    },
    {
      question: "Which country is home to the landmark monument, the Taj Mahal?",
      options: ["Egypt", "India", "China", "Turkey"],
      correctAnswerIndex: 1,
      explanation: "The Taj Mahal is an ivory-white marble mausoleum located in Agra, India, commissioned by Shah Jahan in 1632."
    },
    {
      question: "What is the primary currency of Japan?",
      options: ["Yuan", "Won", "Yen", "Dollar"],
      correctAnswerIndex: 2,
      explanation: "The Yen (symbol: ¥) is the official currency of Japan, introduced in 1871."
    },
    {
      question: "Which artist painted the famous masterpiece, the Mona Lisa?",
      options: ["Michelangelo", "Vincent van Gogh", "Leonardo da Vinci", "Pablo Picasso"],
      correctAnswerIndex: 2,
      explanation: "The Mona Lisa was painted by the Italian Renaissance artist Leonardo da Vinci in the early 16th century."
    },
    {
      question: "What is the capital city of Australia?",
      options: ["Sydney", "Melbourne", "Canberra", "Brisbane"],
      correctAnswerIndex: 2,
      explanation: "Canberra was selected as Australia's capital in 1908 as a compromise between rival cities Sydney and Melbourne."
    }
  ]
};

const MOCK_BOOLEAN_QUESTIONS = [
  {
    question: "Sound travels faster in water than in air.",
    options: ["True", "False"],
    correctAnswerIndex: 0,
    explanation: "True. Sound waves travel about 4.3 times faster in water because water is denser and less compressible than air."
  },
  {
    question: "The Great Wall of China is visible from the Moon with the naked human eye.",
    options: ["True", "False"],
    correctAnswerIndex: 1,
    explanation: "False. The Great Wall is not visible from the moon without magnification because it is too narrow and matches its surrounding soil."
  },
  {
    question: "An octopus has three hearts.",
    options: ["True", "False"],
    correctAnswerIndex: 0,
    explanation: "True. An octopus has three hearts: two pump blood to the gills, while the third pumps it to the rest of the body."
  },
  {
    question: "A yellow traffic light in Australia indicates that you must speed up and clear the intersection.",
    options: ["True", "False"],
    correctAnswerIndex: 1,
    explanation: "False. A yellow traffic light means you must stop if it is safe to do so."
  },
  {
    question: "HTML stands for High Text Markup Language.",
    options: ["True", "False"],
    correctAnswerIndex: 1,
    explanation: "False. HTML stands for HyperText Markup Language."
  },
  {
    question: "CSS Grid is a two-dimensional layout system.",
    options: ["True", "False"],
    correctAnswerIndex: 0,
    explanation: "True. Unlike Flexbox (which is one-dimensional), Grid works in columns and rows simultaneously."
  },
  {
    question: "Light travels faster in a vacuum than through a diamond.",
    options: ["True", "False"],
    correctAnswerIndex: 0,
    explanation: "True. Light slows down by about 60% when passing through a diamond due to refraction."
  },
  {
    question: "Humans share approximately 50% of their DNA with bananas.",
    options: ["True", "False"],
    correctAnswerIndex: 0,
    explanation: "True. Humans share basic housekeeping genes required for cellular reproduction and replication with plants."
  }
];

async function generateQuiz() {
  const { topic, difficulty, count, type } = state.quizConfig;
  
  if (state.apiKey === 'DEMO_MOCK_KEY') {
    showScreen('screen-loading');
    startLoadingProgress();
    elements.loadingStatus.textContent = 'Demo Mode: Generating local questions...';
    
    setTimeout(() => {
      let pool = [];
      if (type === 'boolean') {
        pool = MOCK_BOOLEAN_QUESTIONS;
      } else {
        const top = topic.toLowerCase();
        if (top.includes('hist')) {
          pool = MOCK_QUESTIONS_POOL.history;
        } else if (top.includes('web') || top.includes('code') || top.includes('java') || top.includes('html') || top.includes('css') || top.includes('dev')) {
          pool = MOCK_QUESTIONS_POOL.webdev;
        } else if (top.includes('sci') || top.includes('phys') || top.includes('chem') || top.includes('bio') || top.includes('astro')) {
          pool = MOCK_QUESTIONS_POOL.science;
        } else {
          pool = MOCK_QUESTIONS_POOL.general;
        }
      }
      
      // Combine pools if count is greater than pool length
      if (type !== 'boolean' && pool.length < count) {
        pool = [...pool, ...MOCK_QUESTIONS_POOL.general, ...MOCK_QUESTIONS_POOL.science, ...MOCK_QUESTIONS_POOL.history];
      }
      
      // Shuffle pool
      pool = pool.sort(() => 0.5 - Math.random());
      
      const resultQuestions = [];
      for (let j = 0; j < count; j++) {
        const item = pool[j % pool.length];
        resultQuestions.push({
          question: `[Demo] ${item.question}`,
          options: [...item.options],
          correctAnswerIndex: item.correctAnswerIndex,
          explanation: item.explanation
        });
      }
      
      state.questions = resultQuestions;
      completeLoadingProgress(() => {
        startQuiz();
      });
    }, 2200);
    return;
  }

  showScreen('screen-loading');
  startLoadingProgress();
  
  const questionStylePrompt = type === 'multiple' 
    ? 'Multiple choice with exactly 4 options. Options should be distinct, challenging but fair.'
    : 'True or False with exactly 2 options: ["True", "False"].';

  const systemInstructions = `You are a creative, professional quiz writer. You construct engaging, educational quizzes tailored to specific subjects and difficulties. You always output responses in valid JSON adhering strictly to the schema provided.`;
  
  const prompt = `Generate a high-quality quiz with exactly ${count} questions about the topic: "${topic}".
Difficulty level: ${difficulty}.
Question style: ${questionStylePrompt}
Ensure questions are factual, historically and scientifically accurate, and suited to the "${difficulty}" difficulty level.
Include a brief, detailed "explanation" for each correct answer to help the player learn.`;

  const modelsToTry = ["gemini-2.5-flash", "gemini-1.5-flash", "gemini-1.5-pro"];
  let success = false;
  let lastError = null;

  for (let i = 0; i < modelsToTry.length; i++) {
    const modelName = modelsToTry[i];
    try {
      elements.loadingStatus.textContent = `Generating quiz using ${modelName}...`;
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${state.apiKey}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          systemInstruction: { parts: [{ text: systemInstructions }] },
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema: {
              type: "ARRAY",
              description: "List of quiz questions",
              items: {
                type: "OBJECT",
                properties: {
                  question: { type: "STRING" },
                  options: {
                    type: "ARRAY",
                    items: { type: "STRING" }
                  },
                  correctAnswerIndex: { type: "INTEGER" },
                  explanation: { type: "STRING" }
                },
                required: ["question", "options", "correctAnswerIndex", "explanation"]
              }
            }
          }
        })
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error?.message || `API error (${response.status})`);
      }

      const result = await response.json();
      const jsonText = result.candidates[0].content.parts[0].text;
      const generatedQuiz = JSON.parse(jsonText);

      if (!Array.isArray(generatedQuiz) || generatedQuiz.length === 0) {
        throw new Error("API did not return a valid list of questions.");
      }

      state.questions = generatedQuiz.slice(0, count);
      success = true;
      break; // Exit retry loop on successful parse
    } catch (error) {
      console.warn(`Model ${modelName} generation failed:`, error);
      lastError = error;
      
      if (i < modelsToTry.length - 1) {
        elements.loadingStatus.textContent = `Busy model, trying fallback ${modelsToTry[i+1]}...`;
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
  }

  if (success) {
    completeLoadingProgress(() => {
      startQuiz();
    });
  } else {
    stopLoadingProgress();
    showScreen('screen-dashboard');
    alert(`Failed to generate quiz: ${lastError.message}\n\nPlease try again later, verify your API key, or test a different topic.`);
  }
}

// ==========================================================================
// Loading Screen Animation Controls
// ==========================================================================
function startLoadingProgress() {
  let progress = 0;
  elements.loadingProgressBar.style.width = '0%';
  
  const statuses = [
    "Connecting to Gemini API...",
    "Analyzing requested topic...",
    "Brainstorming relevant concepts...",
    "Writing custom questions...",
    "Structuring options...",
    "Formulating helpful explanations...",
    "Styling elements...",
    "Preparing the workspace..."
  ];
  
  let statusIndex = 0;
  elements.loadingStatus.textContent = statuses[0];
  
  state.loadingInterval = setInterval(() => {
    // Increment progress incrementally (slowing down towards 90%)
    if (progress < 40) {
      progress += Math.floor(Math.random() * 15) + 5;
    } else if (progress < 70) {
      progress += Math.floor(Math.random() * 8) + 3;
    } else if (progress < 90) {
      progress += Math.floor(Math.random() * 3) + 1;
    }
    
    if (progress > 90) progress = 90;
    elements.loadingProgressBar.style.width = `${progress}%`;
    
    // Cycle status strings
    statusIndex = (statusIndex + 1) % statuses.length;
    elements.loadingStatus.textContent = statuses[statusIndex];
  }, 1000);
}

function completeLoadingProgress(callback) {
  clearInterval(state.loadingInterval);
  elements.loadingStatus.textContent = "Quiz ready! Launching game arena...";
  elements.loadingProgressBar.style.width = '100%';
  
  setTimeout(() => {
    if (callback) callback();
  }, 600);
}

function stopLoadingProgress() {
  clearInterval(state.loadingInterval);
}

// ==========================================================================
// Quiz Gameplay Logic
// ==========================================================================
function startQuiz() {
  state.currentQuestionIndex = 0;
  state.answers = [];
  state.score = 0;
  state.totalTimeSec = 0;
  
  // Timer initialization (global elapsed time)
  clearInterval(state.timerInterval);
  state.timerInterval = setInterval(() => {
    state.totalTimeSec++;
  }, 1000);
  
  showScreen('screen-quiz');
  renderQuestion();
}

function startQuestionTimer() {
  clearInterval(state.questionTimerInterval);
  state.questionTimeLeft = 30;
  
  const timerBadge = document.querySelector('.quiz-timer-section');
  if (timerBadge) {
    timerBadge.classList.remove('timer-warning');
  }
  elements.quizTimerText.textContent = "30s";
  
  state.questionTimerInterval = setInterval(() => {
    state.questionTimeLeft--;
    elements.quizTimerText.textContent = `${state.questionTimeLeft}s`;
    
    if (state.questionTimeLeft <= 5) {
      if (timerBadge) {
        timerBadge.classList.add('timer-warning');
      }
    }
    
    if (state.questionTimeLeft <= 0) {
      clearInterval(state.questionTimerInterval);
      handleTimeUp();
    }
  }, 1000);
}

function handleTimeUp() {
  clearInterval(state.questionTimerInterval);
  
  const currentQuestion = state.questions[state.currentQuestionIndex];
  
  // Lock options
  const buttons = elements.quizOptionsContainer.querySelectorAll('.option-btn');
  buttons.forEach(btn => {
    btn.classList.add('disabled');
    const idx = parseInt(btn.dataset.index, 10);
    if (idx === currentQuestion.correctAnswerIndex) {
      btn.classList.remove('selected');
      btn.classList.add('correct');
    } else if (idx === state.selectedAnswerIndex) {
      btn.classList.remove('selected');
      btn.classList.add('incorrect');
    }
  });
  
  // Record response (if they selected but didn't submit, record it; otherwise incorrect)
  const selectedIdx = state.selectedAnswerIndex !== null ? state.selectedAnswerIndex : -1;
  const isCorrect = selectedIdx === currentQuestion.correctAnswerIndex;
  
  state.answers.push({
    questionIndex: state.currentQuestionIndex,
    selectedIndex: selectedIdx,
    isCorrect: isCorrect
  });
  
  if (isCorrect) {
    state.score++;
  }
  
  // Render feedback block
  elements.feedbackExplanation.textContent = currentQuestion.explanation;
  elements.feedbackVerdict.textContent = "Time's Up!";
  elements.quizFeedbackBox.className = 'feedback-box incorrect-style';
  elements.quizFeedbackBox.classList.remove('hidden');
  
  // Swap buttons
  elements.btnSubmitAnswer.classList.add('hidden');
  elements.btnNextQuestion.classList.add('hidden'); // Hide manual next during auto-advance
  
  // Move progress bar to indicate completed question
  const progressPercent = ((state.currentQuestionIndex + 1) / state.questions.length) * 100;
  elements.quizProgressFill.style.width = `${progressPercent}%`;
  
  // Auto-advance after 3.5 seconds
  state.autoAdvanceTimeout = setTimeout(() => {
    nextQuestion();
  }, 3500);
}

function renderQuestion() {
  const currentQuestion = state.questions[state.currentQuestionIndex];
  state.selectedAnswerIndex = null;
  
  // Reset elements
  elements.btnSubmitAnswer.classList.remove('hidden');
  elements.btnSubmitAnswer.disabled = true;
  elements.btnNextQuestion.classList.add('hidden');
  elements.quizFeedbackBox.classList.add('hidden');
  elements.quizFeedbackBox.className = 'feedback-box hidden'; // Remove class styling overrides
  
  // Update texts
  elements.quizQuestionTracker.textContent = `Question ${state.currentQuestionIndex + 1} of ${state.questions.length}`;
  const progressPercent = ((state.currentQuestionIndex) / state.questions.length) * 100;
  elements.quizProgressFill.style.width = `${progressPercent}%`;
  
  elements.quizQuestionText.textContent = currentQuestion.question;
  
  // Render options grid
  elements.quizOptionsContainer.innerHTML = '';
  currentQuestion.options.forEach((option, idx) => {
    const letter = String.fromCharCode(65 + idx);
    const optionBtn = document.createElement('button');
    optionBtn.className = 'option-btn';
    optionBtn.dataset.index = idx;
    
    optionBtn.innerHTML = `
      <span class="option-badge">${letter}</span>
      <span class="option-text">${escapeHtml(option)}</span>
    `;
    
    optionBtn.addEventListener('click', () => selectOption(idx));
    elements.quizOptionsContainer.appendChild(optionBtn);
  });
  
  // Start the countdown timer for this question
  startQuestionTimer();
}

function selectOption(index) {
  // If already submitted, prevent changes
  if (!elements.btnNextQuestion.classList.contains('hidden') || state.questionTimeLeft <= 0) return;
  
  state.selectedAnswerIndex = index;
  
  // Toggle styles in grid
  const buttons = elements.quizOptionsContainer.querySelectorAll('.option-btn');
  buttons.forEach(btn => {
    if (parseInt(btn.dataset.index, 10) === index) {
      btn.classList.add('selected');
    } else {
      btn.classList.remove('selected');
    }
  });
  
  elements.btnSubmitAnswer.disabled = false;
  elements.btnSubmitAnswer.classList.remove('hidden');
}

function submitAnswer() {
  if (state.selectedAnswerIndex === null) return;
  
  // Stop the question countdown timer!
  clearInterval(state.questionTimerInterval);
  
  const currentQuestion = state.questions[state.currentQuestionIndex];
  const isCorrect = state.selectedAnswerIndex === currentQuestion.correctAnswerIndex;
  
  // Store response details
  state.answers.push({
    questionIndex: state.currentQuestionIndex,
    selectedIndex: state.selectedAnswerIndex,
    isCorrect: isCorrect
  });
  
  if (isCorrect) {
    state.score++;
  }
  
  // Highlight correct/incorrect options
  const buttons = elements.quizOptionsContainer.querySelectorAll('.option-btn');
  buttons.forEach(btn => {
    const idx = parseInt(btn.dataset.index, 10);
    btn.classList.add('disabled'); // Lock interaction
    
    if (idx === currentQuestion.correctAnswerIndex) {
      btn.classList.remove('selected');
      btn.classList.add('correct');
    } else if (idx === state.selectedAnswerIndex) {
      btn.classList.remove('selected');
      btn.classList.add('incorrect');
    }
  });
  
  // Render feedback block
  elements.feedbackExplanation.textContent = currentQuestion.explanation;
  if (isCorrect) {
    elements.feedbackVerdict.textContent = "Correct!";
    elements.quizFeedbackBox.classList.add('correct-style');
  } else {
    elements.feedbackVerdict.textContent = "Incorrect";
    elements.quizFeedbackBox.classList.add('incorrect-style');
  }
  elements.quizFeedbackBox.classList.remove('hidden');
  
  // Swap buttons
  elements.btnSubmitAnswer.classList.add('hidden');
  elements.btnNextQuestion.classList.remove('hidden');
  
  // Check if final question
  if (state.currentQuestionIndex === state.questions.length - 1) {
    elements.btnNextQuestion.querySelector('span').textContent = "Finish Quiz & View Score";
  } else {
    elements.btnNextQuestion.querySelector('span').textContent = "Next Question";
  }
  
  // Move progress bar to indicate answering completed for this card
  const progressPercent = ((state.currentQuestionIndex + 1) / state.questions.length) * 100;
  elements.quizProgressFill.style.width = `${progressPercent}%`;
}

function nextQuestion() {
  if (state.autoAdvanceTimeout) {
    clearTimeout(state.autoAdvanceTimeout);
    state.autoAdvanceTimeout = null;
  }
  
  state.currentQuestionIndex++;
  
  if (state.currentQuestionIndex < state.questions.length) {
    renderQuestion();
  } else {
    endQuiz();
  }
}

function endQuiz() {
  clearInterval(state.timerInterval);
  clearInterval(state.questionTimerInterval);
  if (state.autoAdvanceTimeout) {
    clearTimeout(state.autoAdvanceTimeout);
    state.autoAdvanceTimeout = null;
  }
  showScreen('screen-results');
  
  const totalQuestions = state.questions.length;
  const accuracy = Math.round((state.score / totalQuestions) * 100);
  
  // Animate Percentage Gauge
  elements.scorePercentage.textContent = '0%';
  elements.scoreRaw.textContent = `0/${totalQuestions}`;
  
  // Circular dash-offset animations (circumference is 2 * pi * r = 2 * 3.14159 * 54 = 339.292)
  const circumference = 339.292;
  elements.ringProgress.style.strokeDasharray = circumference;
  elements.ringProgress.style.strokeDashoffset = circumference;
  
  // Update text content with brief delays
  setTimeout(() => {
    // Animate numbers
    let currentPercent = 0;
    const counterInterval = setInterval(() => {
      if (currentPercent >= accuracy) {
        clearInterval(counterInterval);
      } else {
        currentPercent++;
        elements.scorePercentage.textContent = `${currentPercent}%`;
      }
    }, 12);
    
    // Fill gauge
    const offset = circumference - (circumference * accuracy) / 100;
    elements.ringProgress.style.strokeDashoffset = offset;
    elements.scoreRaw.textContent = `${state.score}/${totalQuestions}`;
  }, 200);
  
  // Set messages based on achievements
  elements.resultsTopicDisplay.textContent = `Topic: ${state.quizConfig.topic}`;
  
  if (accuracy === 100) {
    elements.resultsMessage.textContent = "Perfect Match!";
    elements.resultsSubmessage.textContent = `Brilliant! You answered all ${totalQuestions} questions perfectly in ${formatDuration(state.totalTimeSec)}.`;
  } else if (accuracy >= 80) {
    elements.resultsMessage.textContent = "Outstanding Performance!";
    elements.resultsSubmessage.textContent = `Excellent job! You got ${state.score} out of ${totalQuestions} questions correct in ${formatDuration(state.totalTimeSec)}.`;
  } else if (accuracy >= 50) {
    elements.resultsMessage.textContent = "Good Job!";
    elements.resultsSubmessage.textContent = `You passed! You got ${state.score} out of ${totalQuestions} questions correct in ${formatDuration(state.totalTimeSec)}.`;
  } else {
    elements.resultsMessage.textContent = "Keep Learning!";
    elements.resultsSubmessage.textContent = `You got ${state.score} out of ${totalQuestions} correct. Read the reviews below to build your knowledge!`;
  }
  
  // Build Detailed review list
  buildReviewList();
}

function buildReviewList() {
  elements.reviewList.innerHTML = '';
  
  state.questions.forEach((questionObj, idx) => {
    const userAnsObj = state.answers.find(ans => ans.questionIndex === idx);
    const userSelectedIndex = userAnsObj ? userAnsObj.selectedIndex : -1;
    const isUserCorrect = userAnsObj ? userAnsObj.isCorrect : false;
    
    const reviewCard = document.createElement('div');
    reviewCard.className = `review-item ${isUserCorrect ? 'correct-item' : 'incorrect-item'}`;
    
    const userSelectedText = userSelectedIndex !== -1 
      ? questionObj.options[userSelectedIndex]
      : 'No answer selected';
      
    const correctSelectedText = questionObj.options[questionObj.correctAnswerIndex];
    
    reviewCard.innerHTML = `
      <div class="review-question">Question ${idx + 1}: ${questionObj.question}</div>
      <div class="review-details">
        <div class="review-detail-row">
          <span class="review-label">Your Answer:</span>
          <span class="review-val user-ans">${escapeHtml(userSelectedText)}</span>
        </div>
        ${!isUserCorrect ? `
        <div class="review-detail-row">
          <span class="review-label">Correct Answer:</span>
          <span class="review-val correct-ans">${escapeHtml(correctSelectedText)}</span>
        </div>
        ` : ''}
      </div>
      <div class="review-explanation">
        <strong>AI Explanation:</strong> ${questionObj.explanation}
      </div>
    `;
    
    elements.reviewList.appendChild(reviewCard);
  });
}

// ==========================================================================
// Helper Utility Functions
// ==========================================================================
function formatDuration(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  
  if (mins === 0) {
    return `${secs}s`;
  }
  return `${mins}m ${secs}s`;
}

function escapeHtml(unsafe) {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
