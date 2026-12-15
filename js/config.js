// Constants, DOM references and global game state shared by every other file.
'use strict';

const COLS = 10;
const ROWS = 20;
const BLOCK = 30;

const PIECES = [
  null,
  [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]], // I
  [[2,2],[2,2]],                               // O
  [[0,3,0],[3,3,3],[0,0,0]],                  // T
  [[0,4,4],[4,4,0],[0,0,0]],                  // S
  [[5,5,0],[0,5,5],[0,0,0]],                  // Z
  [[6,0,0],[6,6,6],[0,0,0]],                  // J
  [[0,0,7],[7,7,7],[0,0,0]],                  // L
  [[8,8,8],[8,0,8],[8,8,8]],                  // Nut (challenge, not in random draw)
  [[9]],                                       // Bomb
  [[10]],                                      // Lightning
  [[11]],                                      // Tint
  [[12]],                                      // Gravity
  [[13]],                                      // Freeze
];

const NUT_TYPE = 8;
const NUT_CHANCE = 0.08;    // probability (0-1) that a new piece is a nut
const NUT_BONUS = 50;       // points * level when a nut is locked

const POWER_TYPES = [9, 10, 11, 12, 13]; // power-ups: single 1x1 block, consumed on landing
const POWER_NAMES = { 9: 'BOMBA', 10: 'RAYO', 11: 'TINTE', 12: 'GRAVEDAD', 13: 'CONGELAR' };
const POWER_ICONS = { 9: '💣', 10: '⚡', 11: '🎨', 12: '⬇️', 13: '❄️' };
const POWER_EVERY = 5;        // a power-up is offered every N lines
const POWER_BLOCK_SCORE = 10; // points * level per block destroyed by a power-up
const FREEZE_MS = 5000;       // duration of the freeze power-up

const ENERGY_MAX = 100;
const ENERGY_PER_LINES = [0, 10, 25, 40, 60]; // energy gained by clearing 1, 2, 3 or 4 lines at once
const QUEUE_SIZE = 5;       // pieces kept in the queue (NEXT + 4 more)
const PREVIEW_PIECES = 5;   // how many spawns the "see next 5" ability lasts
const SLOW_MS = 10000;      // duration of the slow-time ability
const SLOW_FACTOR = 2;      // drop interval multiplier while slowed
const QUIZ_MS = 10000;            // time limit for the quiz ability's question
const QUIZ_BONUS_PER_LEVEL = 500; // quiz hit score = this * level
const QUIZ_RESULT_MS = 1200;      // how long the quiz answer stays on screen before resuming

const LINE_SCORES = [0, 100, 300, 500, 800];

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('next-canvas');
const nextCtx = nextCanvas.getContext('2d');
const scoreEl = document.getElementById('score');
const linesEl = document.getElementById('lines');
const levelEl = document.getElementById('level');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayScore = document.getElementById('overlay-score');
const restartBtn = document.getElementById('restart-btn');
const resumeBtn = document.getElementById('resume-btn');
const themeBtn = document.getElementById('theme-btn');
const challengeBadge = document.getElementById('challenge-badge');
const freezeBadge = document.getElementById('freeze-badge');
const slowBadge = document.getElementById('slow-badge');
const queueCanvas = document.getElementById('queue-canvas');
const queueCtx = queueCanvas.getContext('2d');
const queueSection = document.getElementById('queue-section');
const holdCanvas = document.getElementById('hold-canvas');
const holdCtx = holdCanvas.getContext('2d');
const energyBar = document.getElementById('energy-bar');
const energyFill = document.getElementById('energy-fill');
const energyHint = document.getElementById('energy-hint');
const overlayBox = document.getElementById('overlay-box');
const abilityMenu = document.getElementById('ability-menu');
const abilityCancel = document.getElementById('ability-cancel');
const quizMenu = document.getElementById('quiz-menu');
const quizQuestionEl = document.getElementById('quiz-question');
const quizTimerEl = document.getElementById('quiz-timer');
const quizResultEl = document.getElementById('quiz-result');
const quizOptions = document.querySelectorAll('.quiz-option');
const scoresBtn = document.getElementById('scores-btn');
const scoresOpenBtn = document.getElementById('scores-open');
const scoresMenu = document.getElementById('scores-menu');
const scoresList = document.getElementById('scores-list');
const scoresStats = document.getElementById('scores-stats');
const scoresClose = document.getElementById('scores-close');
const comboEl = document.getElementById('combo');
const nameForm = document.getElementById('name-form');
const nameInput = document.getElementById('player-name');
const nameMsg = document.getElementById('name-msg');
const recordsBox = document.getElementById('records-box');
const recordsList = document.getElementById('records-list');
const recordsStats = document.getElementById('records-stats');
const resetBtns = document.querySelectorAll('.records-reset');
const abilityButtons = document.querySelectorAll('.ability-btn');
const controlsOpenBtn = document.getElementById('controls-open');
const controlsMenu = document.getElementById('controls-menu');
const controlsClose = document.getElementById('controls-close');
const startLevelSelect = document.getElementById('start-level');
const skinSelect = document.getElementById('skin-select');

const THEME_KEY = 'tetris-theme';
const SKIN_KEY = 'tetris-skin';
const OLD_SCORES_KEY = 'tetris-scores'; // legacy anonymous top 10, migrated once
const RECORDS_KEY = 'tetris-records';
const NAME_KEY = 'tetris-player-name';
const MAX_RECORDS = 5;
const MAX_NAME_LEN = 12;
const DEFAULT_NAME = 'Jugador';
const MAX_START_LEVEL = 10;
const RESUME_LOCK_MS = 250;
let board, current, queue, score, lines, level, paused, gameOver, lastTime, dropAccum, dropInterval, animId, pendingPower, freezeLeft;
let scoresOpen = false;
let combo = 0, maxCombo = 0;     // consecutive locks that cleared lines (current / best of this game)
let pendingEntry = null;         // qualifying record waiting for the player's name
let lastSavedDate = null;        // date key of the record to highlight
let newBestCombo = false, newMaxLines = false;
let resetTimer = null;
let controlsOpen = false;
let startLevel = 1;              // level used by the next init(); changed from the pause menu
let inputLockUntil = 0;          // game keys ignored until this timestamp (after resuming)
let energy, previewLeft, slowLeft, lastSnapshot, hold, menuOpen;
let quizOpen = false;            // a quiz is in progress (menuOpen is also true)
let quizLeft = 0;                // ms left to answer
let quizQuestion = null;         // current entry of QUIZ_QUESTIONS
let quizAnimId = 0;              // own rAF for the countdown (the game's rAF is cancelled)
let quizResultLeft = -1;         // ms left showing the result; -1 while still waiting for an answer
let quizLast = 0;                // timestamp of the previous quiz frame
