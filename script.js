// ══════════════════════════════
// THEME (dark by default, light on request)
// ══════════════════════════════

(function () {
  var root = document.documentElement;
  var btn = document.getElementById('themeToggle');
  function label() {
    var dark = root.getAttribute('data-theme') !== 'light';
    btn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  }
  label();
  btn.addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
    label();
  });
})();


// ══════════════════════════════
// SHINY NAME: light follows the mouse (sweeps by itself on touch screens)
// ══════════════════════════════

(function () {
  var box = document.getElementById('silver');
  if (!box) return;
  var lines = box.querySelectorAll('.l1, .l2');
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  if (mouse) {
    var frame = null, x = 0, y = 0;
    window.addEventListener('mousemove', function (e) {
      x = e.clientX; y = e.clientY;
      if (frame) return;
      frame = requestAnimationFrame(function () {
        frame = null;
        lines.forEach(function (el) {            // position the light on each line
          var r = el.getBoundingClientRect();
          el.style.setProperty('--mx', (x - r.left) + 'px');
          el.style.setProperty('--my', (y - r.top) + 'px');
        });
      });
    }, { passive: true });
    return;
  }

  if (still) return;
  // phones and tablets: a slow shine sweeps across, only while the name is on screen
  var visible = true, running = false, t0 = performance.now();
  function sweep(now) {
    if (!visible || document.hidden) { running = false; return; }
    var p = ((now - t0) / 4000) % 1;             // one pass every 4 seconds
    var mid = -20 + p * 140;
    lines.forEach(function (el) {
      el.style.setProperty('--sweep-a', (mid - 12) + '%');
      el.style.setProperty('--sweep-b', mid + '%');
      el.style.setProperty('--sweep-c', (mid + 12) + '%');
    });
    requestAnimationFrame(sweep);
  }
  function start() { if (!running && visible && !document.hidden) { running = true; requestAnimationFrame(sweep); } }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; start(); }).observe(box);
  }
  document.addEventListener('visibilitychange', start);
  start();
})();


// ══════════════════════════════
// PROJECT FILTERS
// ══════════════════════════════

(function () {
  var buttons = document.querySelectorAll('[data-filter]');
  var tiles = document.querySelectorAll('.grid .tile');
  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      var f = b.getAttribute('data-filter');
      buttons.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      tiles.forEach(function (t) {
        var cats = t.getAttribute('data-cat').split(' ');
        t.hidden = !(f === 'all' || cats.indexOf(f) !== -1);
        t.classList.add('visible');
      });
    });
  });
})();


// ══════════════════════════════
// SCREENSHOT GALLERY
// ══════════════════════════════

var galleries = {
  'rspndr': [
    'images/rsp-inbox.jpg',
    'images/rsp-wa.jpg',
    'images/rsp-wa2.jpg',
    'images/rsp-bookings.jpg'
  ],
  'zale-assist': [
    'images/za1-login.jpg',
    'images/za2-dashboard.jpg',
    'images/za3-new-ticket.jpg',
    'images/za4-admin.jpg',
    'images/za5-api.jpg'
  ],
  'zaleclip': [
    'ss1.png',
    'ss2.png',
    'ss3.png',
    'ss4.png',
    'ss5.png',
    'ss6.png'
  ],
  'zaletimer': [
    'images/zt1-timer.jpg',
    'images/zt2-custom-theme.jpg',
    'images/zt3-lcd-theme.jpg',
    'images/zt4-display.jpg',
    'images/zt5-sounds.jpg'
  ],
  'zjapan': [
    'images/zj1-talk.jpg',
    'images/zj2-snap.jpg',
    'images/zj3-rates.jpg',
    'images/zj4-weather.jpg',
    'images/zj5-forecast.jpg',
    'images/zj6-explore.jpg',
    'images/zj7-backpack.jpg'
  ],
  'email-bot': [
    'images/sscmd.png'
  ]
};

var currentGallery = [];
var currentIndex = 0;
var lastFocus = null;

function showImage() {
  document.getElementById('gallery-img').src = currentGallery[currentIndex];
  document.getElementById('gallery-img').alt = 'Screenshot ' + (currentIndex + 1) + ' of ' + currentGallery.length;
  document.getElementById('gallery-counter').textContent = (currentIndex + 1) + ' / ' + currentGallery.length;
}

function openGallery(name) {
  currentGallery = galleries[name] || [];
  if (currentGallery.length === 0) return;
  currentIndex = 0;
  lastFocus = document.activeElement;
  showImage();
  document.getElementById('gallery').classList.add('active');
  document.querySelector('.gallery-close').focus();
}

function closeGallery() {
  document.getElementById('gallery').classList.remove('active');
  if (lastFocus) lastFocus.focus();
}

function prevImage() {
  currentIndex = (currentIndex - 1 + currentGallery.length) % currentGallery.length;
  showImage();
}

function nextImage() {
  currentIndex = (currentIndex + 1) % currentGallery.length;
  showImage();
}

document.querySelectorAll('[data-gallery]').forEach(function (b) {
  b.addEventListener('click', function (e) {
    e.preventDefault();
    openGallery(b.getAttribute('data-gallery'));
  });
});

document.getElementById('gallery').addEventListener('click', function (e) {
  if (e.target.id === 'gallery') closeGallery(); // click on the dark background
});
document.querySelector('.gallery-close').addEventListener('click', closeGallery);
document.getElementById('gallery-prev').addEventListener('click', prevImage);
document.getElementById('gallery-next').addEventListener('click', nextImage);

// ── swipe on phones and tablets ──
// left/right = next/previous, down = close
(function () {
  var gal = document.getElementById('gallery');
  var img = document.getElementById('gallery-img');
  var startX = 0, startY = 0, dx = 0, dy = 0, tracking = false, axis = null;

  gal.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1) { tracking = false; return; } // leave pinch-zoom alone
    tracking = true; axis = null; dx = dy = 0;
    startX = e.touches[0].clientX; startY = e.touches[0].clientY;
    img.classList.remove('snap');
  }, { passive: true });

  gal.addEventListener('touchmove', function (e) {
    if (!tracking || e.touches.length !== 1) return;
    dx = e.touches[0].clientX - startX;
    dy = e.touches[0].clientY - startY;
    if (!axis && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    if (axis === 'x') img.style.transform = 'translateX(' + dx + 'px)';
    if (axis === 'y' && dy > 0) {
      img.style.transform = 'translateY(' + dy + 'px)';
      img.style.opacity = String(Math.max(0.3, 1 - dy / 400));
    }
  }, { passive: true });

  gal.addEventListener('touchend', function () {
    if (!tracking) return;
    tracking = false;
    img.classList.add('snap');

    if (axis === 'x' && Math.abs(dx) > 60 && currentGallery.length > 1) {
      var dir = dx < 0 ? 1 : -1;
      img.style.transform = 'translateX(' + (-dir * window.innerWidth) + 'px)';
      img.style.opacity = '0';
      setTimeout(function () {
        img.classList.remove('snap');
        if (dir === 1) nextImage(); else prevImage();
        img.style.transform = 'translateX(' + (dir * window.innerWidth * 0.4) + 'px)';
        requestAnimationFrame(function () {
          img.classList.add('snap');
          img.style.transform = '';
          img.style.opacity = '';
        });
      }, 200);
    } else if (axis === 'y' && dy > 110) {
      closeGallery();
      img.style.transform = ''; img.style.opacity = '';
    } else {
      img.style.transform = ''; img.style.opacity = '';
    }
  });
})();

document.addEventListener('keydown', function (e) {
  if (!document.getElementById('gallery').classList.contains('active')) return;
  if (e.key === 'Escape') closeGallery();
  if (e.key === 'ArrowLeft') prevImage();
  if (e.key === 'ArrowRight') nextImage();
});


// ══════════════════════════════
// COPY EMAIL
// ══════════════════════════════

(function () {
  var btn = document.getElementById('copyEmail');
  if (!btn) return;
  var email = btn.getAttribute('data-email');

  function done(text) {
    btn.textContent = text;
    setTimeout(function () { btn.textContent = 'Copy email'; }, 2000);
  }

  btn.addEventListener('click', function () {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(email).then(function () { done('Copied!'); }, function () { fallback(); });
    } else {
      fallback();
    }
  });

  // older browsers / opening the file without a server
  function fallback() {
    var t = document.createElement('textarea');
    t.value = email;
    t.setAttribute('readonly', '');
    t.style.position = 'fixed';
    t.style.opacity = '0';
    document.body.appendChild(t);
    t.select();
    try { document.execCommand('copy'); done('Copied!'); } catch (e) { done(email); }
    document.body.removeChild(t);
  }
})();


// ══════════════════════════════
// REVEAL ON SCROLL · CLOCK · YEAR
// ══════════════════════════════

(function () {
  var items = document.querySelectorAll('.tile, .split, .footer-cols');
  items.forEach(function (el) { el.classList.add('reveal'); });
  if (!('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('visible'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); }
      });
    }, { threshold: 0.1 });
    items.forEach(function (el) { io.observe(el); });
  }

  var clock = document.getElementById('clock');
  function tick() {
    try {
      clock.textContent = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Bahrain' }) + ' AST';
    } catch (e) {
      clock.textContent = new Date().toLocaleTimeString();
    }
  }
  tick();
  setInterval(tick, 1000);

  document.getElementById('year').textContent = new Date().getFullYear();
})();


// ══════════════════════════════
// ZALE: punch → text cracks → chat opens
// ══════════════════════════════

var chatOpen = false;
var punching = false;
var zaleFig = document.getElementById('zaleFig');
var zaleBtn = document.getElementById('zaleBtn');

function openChat() {
  chatOpen = true;
  document.getElementById('chat-window').classList.add('open');
  if (document.getElementById('messages').children.length === 0) {
    setTimeout(function () {
      addMsg("Hey there! I'm Zale, Zach's portfolio assistant. Ask me about his projects, skills, or how to get in touch!", 'bot');
    }, 300);
  }
  setTimeout(function () { document.getElementById('user-input').focus(); }, 350);
}

function closeChat() {
  chatOpen = false;
  document.getElementById('chat-window').classList.remove('open');
  zaleBtn.classList.remove('cracked');
}

function punchAndOpen() {
  if (chatOpen) { document.getElementById('user-input').focus(); return; }
  if (punching) return;
  punching = true;
  zaleFig.classList.add('punching');
  setTimeout(function () { zaleBtn.classList.add('cracked'); }, 160);
  setTimeout(function () { zaleFig.classList.remove('punching'); punching = false; }, 420);
  setTimeout(openChat, 650);
}

zaleBtn.addEventListener('click', punchAndOpen);
document.getElementById('chatClose').addEventListener('click', closeChat);
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape' && chatOpen && !document.getElementById('gallery').classList.contains('active')) closeChat();
});

// the Zale project tile scrolls up to him and opens the chat
document.querySelectorAll('[data-open-zale]').forEach(function (t) {
  t.addEventListener('click', function (e) {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(punchAndOpen, 500);
  });
});

document.getElementById('sendBtn').addEventListener('click', function () { sendMsg(); });
document.getElementById('user-input').addEventListener('keydown', function (e) { if (e.key === 'Enter') sendMsg(); });
document.querySelectorAll('#suggestions .chip').forEach(function (c) {
  c.addEventListener('click', function () { sendChip(c.textContent); });
});

function getGreeting(txt) {
  var t = txt.toLowerCase().trim();
  if (/good\s*morning/.test(t)) return "Good morning! Hope your day is off to a great start. How can I help you?";
  if (/good\s*afternoon/.test(t)) return "Good afternoon! Hope you are having a great day. How can I help you?";
  if (/good\s*evening/.test(t)) return "Good evening! How can I help you tonight?";
  if (/good\s*night/.test(t)) return "Good night! Feel free to come back anytime. Have a great rest!";
  if (/^(hi|hey|hello|howdy|sup|hiya|heya|yo)[\s!?.]*$/.test(t))
    return "Hey! Welcome to Zach's portfolio. What can I help you with?";
  return null;
}

function getThanks(txt) {
  var t = txt.toLowerCase().trim();
  if (/thank(s| you)|thx|ty\b/.test(t))
    return "You're welcome! Let me know if there's anything else I can help with.";
  if (/^(ok|okay|got it|sounds good|cool|great|nice|perfect|alright|awesome)[\s!.]*$/.test(t))
    return "Great! Feel free to ask if you have any other questions.";
  if (/^(bye|goodbye|see you|cya|later)[\s!.]*$/.test(t))
    return "Goodbye! Feel free to come back anytime. See ya!";
  return null;
}

var PROJECTS = [
  {
    kw: ["rspndr", "responder", "receptionist", "whatsapp", "front desk", "salon", "booking", "appointment"],
    ans: "RSPNDR\n\nA WhatsApp AI receptionist for small businesses in Bahrain. Customers message the business on WhatsApp, and RSPNDR answers questions about prices, hours and location, checks real availability, and books, reschedules or cancels appointments. When someone asks for a person, it hands the chat to the owner with a written summary.\n\nOwners get a dashboard with an inbox, bookings, AI stats, a take-over-chat button, staff logins and an activity log. It also sends a Google review request the day after a visit.\n\nBuilt with: Python, FastAPI, SQLAlchemy, PostgreSQL, Claude API with tool use, Meta WhatsApp Cloud API, JWT + bcrypt, and 50 pytest tests."
  },
  {
    kw: ["zale assist", "zaleassist", "ticket", "support system", "help desk", "helpdesk", "fastapi", "full-stack", "full stack", "backend", "database"],
    ans: "Zale Assist\n\nA full-stack support ticket system. Customers submit tickets with a priority and track them from Open to In Progress to Resolved. Agents reply in threaded conversations, a notification bell flags new activity, and admins get a live overview dashboard with ticket and user stats.\n\nThe backend is a FastAPI REST API with a SQLite database (via SQLAlchemy), JWT login with bcrypt hashing, role-based permissions for customers, agents and admins, IDOR protection, and rate limiting. The frontend is a vanilla JS single-page app.\n\nClick Screenshots on its card to see it in action.\n\nBuilt with: Python, FastAPI, SQLAlchemy, SQLite, JWT, JavaScript"
  },
  {
    kw: ["zaletimer", "zale timer", "ios timer", "iphone timer", "swiftui timer", "live activity"],
    ans: "ZaleTimer\n\nA native iPhone and iPad boxing round timer Zach designed and built in SwiftUI. Glowing seven-segment displays show the round in red, rest in green and the round count in white, with a progress outline and glossy START and STOP buttons (hold STOP to reset). It works in portrait and landscape and shows a Live Activity on the lock screen.\n\nSettings include Dark, Light, LCD and Custom themes with colour presets, digit size and brightness, three button styles, a get-ready countdown, warning sounds, a finish bell, vibration and dimming during rest.\n\nBuilt with: Swift, SwiftUI, ActivityKit, AVFoundation, Xcode"
  },
  {
    kw: ["zjapan", "japan", "travel", "translate", "translation", "trip"],
    ans: "ZJapan\n\nA six-tab iPhone app Zach designed and built for his own 10-day trip to Japan, then used every day there.\n- Talk: English-Japanese voice and text translation, read aloud\n- Snap: photo of a sign or menu to text\n- Rates: converts yen to other currencies\n- Time & Weather: world clocks plus hourly and 7-day forecasts\n- Explore: live map with nearby food, konbini, supermarkets and cafes, and Take me home\n- Backpack: emergency numbers, scanned documents, a phrasebook with audio, and a trip wallet\n\nTranslation runs on the device to save mobile data.\n\nBuilt with: Swift, SwiftUI, MapKit, Vision, VisionKit, Apple Translation, Claude API"
  },
  {
    kw: ["rs11v", "glove", "product page", "sparring", "e-commerce", "ecommerce", "boxing glove", "rs11", "shop", "product"],
    ans: "RS11V Product Page\n\nAn interactive e-commerce concept for a sparring glove. Clickable hotspots zoom into each feature across different photo angles, with a thumbnail gallery, six live colourway previews, scroll-driven animation, and a mock checkout with phone and country validation.\n\nBuilt with: HTML, CSS, vanilla JavaScript\nDeployed on: Vercel"
  },
  {
    kw: ["boxing timer", "timer"],
    ans: "Boxing Timer\n\nA dual-mode countdown and stopwatch built for boxing workouts. Features round timing, rest periods, lap tracking and audio cues, with no third-party libraries.\n\nBuilt with: HTML, CSS, vanilla JavaScript, Web Audio API\nDeployed on: Vercel"
  },
  {
    kw: ["calculator", "calc"],
    ans: "Calculator\n\nA fully functional calculator with smart bracket handling and full keyboard support, in a terminal-inspired orange-on-black theme.\n\nBuilt with: HTML, CSS, vanilla JavaScript\nHosted on: GitHub Pages"
  },
  {
    kw: ["expenses tracker", "expense tracker", "expenses", "expense", "tracker", "spending"],
    ans: "Expenses Tracker\n\nA personal finance tracker for logging expenses, setting budgets, and viewing spending breakdowns with charts. Supports custom categories, budget alerts and print-to-PDF, in BHD with a dark theme.\n\nBuilt with: HTML, CSS, vanilla JavaScript, Chart.js\nStorage: localStorage\nDeployed on: Vercel"
  },
  {
    kw: ["gmail", "email bot", "automation bot", "gmail bot", "automation", "email automation", "email responder"],
    ans: "AI Email Responder\n\nA Python bot that answers Zach's Gmail inbox for him. It signs in with OAuth 2.0, fetches unread messages with the Gmail API, and uses the Claude API to sort each email and write a reply that fits, then sends it automatically. Notifications and newsletters are skipped, and API keys are kept in a .env file outside of GitHub.\n\nBuilt with: Python, Gmail API, Google Cloud, OAuth 2.0, Claude API"
  },
  {
    kw: ["clipper", "zaleclip", "zale clip", "ai clipper", "clip", "shorts", "tiktok", "reels", "video editor"],
    ans: "ZaleClip\n\nA self-hosted web app that turns long videos into ready-to-post vertical clips. Paste a YouTube or TikTok link and the pipeline transcribes the footage with Whisper, uses Claude to find the most engaging moments, and renders 9:16 clips with word-by-word captions, GPU-accelerated via NVENC. It also has a multi-source cut editor, a ranking video maker, AI voiceovers and script-to-video generation.\n\nBuilt with: Python, FastAPI, FFmpeg, Whisper, Claude API"
  }
];

var FAQS = [
  {
    kw: ["who are you", "tell me about yourself", "what are you", "introduce yourself", "what is zale", "who is zale"],
    ans: "I'm Zale, Zach's portfolio assistant. Zach is a Computer Science graduate and developer based in Bahrain. He builds web apps, AI tools, iOS apps and automations. Ask me anything about his work!"
  },
  {
    kw: ["project", "built", "portfolio", "what have you made", "show me your work", "apps", "build", "all projects"],
    ans: "Zach has built:\n- RSPNDR - WhatsApp AI receptionist for small businesses (FastAPI, PostgreSQL, Claude API)\n- Zale Assist - full-stack support ticket system (FastAPI, JWT, SQL)\n- ZaleClip - turns long videos into vertical clips with AI\n- ZaleTimer - native iOS boxing timer in SwiftUI\n- ZJapan - native iOS travel companion for Japan\n- AI Email Responder - Gmail automation with the Claude API\n- RS11V - interactive e-commerce concept\n- Boxing Timer, Expenses Tracker and Calculator web apps\n- This portfolio, built from scratch\n\nAsk me about any of them for more details!"
  },
  {
    kw: ["contact", "email", "reach", "message", "get in touch", "how do i find", "where can i find"],
    ans: "You can reach Zach by email at zlee337.zl@gmail.com, or through GitHub (zlee30) and LinkedIn (wzlee337). He is actively looking for developer roles."
  },
  {
    kw: ["certif", "certificate", "course", "mendix", "coursera", "aws", "cloud"],
    ans: "Zach's certifications:\n- Mendix Rapid Developer (Mendix Academy)\n- Google AI Essentials (Coursera)\n- Claude Certification (Anthropic), in progress\n- AWS Certified Cloud Practitioner, in progress"
  },
  {
    kw: ["skill", "technology", "tech stack", "language", "what do you know", "what can you do", "framework"],
    ans: "Zach works with:\n- Languages: Python, JavaScript, Swift, SQL, HTML/CSS\n- Backend: FastAPI, SQLAlchemy, PostgreSQL, SQLite\n- AI & automation: Claude API (tool use), Whisper, WhatsApp Cloud API, Gmail API\n- Frontend & iOS: React, SwiftUI, Chart.js, Mendix\n- Tools: Git, pytest, Playwright, Render, Vercel, Xcode"
  },
  {
    kw: ["hire", "available", "job", "open to work", "position", "looking for work", "opportunity", "freelance"],
    ans: "Yes! Zach is actively looking for developer roles and is open to relocating to Europe, the US or Canada. Reach out at zlee337.zl@gmail.com"
  },
  {
    kw: ["boxing", "basketball", "video game", "gaming", "art", "design", "hobby", "hobbies", "interest", "outside of coding", "free time", "personal"],
    ans: "Outside of coding, Zach is into:\n- Boxing\n- Basketball\n- Video games\n- Art and design (he drew me!)"
  },
  {
    kw: ["cv", "resume", "experience", "background", "education", "degree", "qualification"],
    ans: "Zach holds a Computer Science degree and has hands-on experience building real-world apps. You can download his CV from the button at the top of the page."
  },
  {
    kw: ["github", "vercel", "deployed", "live site", "link", "url", "where are your projects"],
    ans: "Zach's code is on GitHub at github.com/zlee30, and his web projects are deployed on Vercel and GitHub Pages. The Live buttons on each card open them."
  }
];

function getReply(txt) {
  var g = getGreeting(txt); if (g) return g;
  var t = getThanks(txt); if (t) return t;
  var lo = txt.toLowerCase();
  for (var i = 0; i < PROJECTS.length; i++) {
    if (PROJECTS[i].kw.some(function (k) { return lo.includes(k); })) return PROJECTS[i].ans;
  }
  for (var j = 0; j < FAQS.length; j++) {
    if (FAQS[j].kw.some(function (k) { return lo.includes(k); })) return FAQS[j].ans;
  }
  return "I'm not sure, Zach hasn't taught me that yet.";
}

function addMsg(txt, role) {
  var wrap = document.getElementById('messages');
  var d = document.createElement('div');
  d.className = 'msg ' + role;
  d.textContent = txt;
  wrap.appendChild(d);
  wrap.scrollTop = wrap.scrollHeight;
}

function addTyping() {
  var wrap = document.getElementById('messages');
  var d = document.createElement('div');
  d.className = 'msg bot';
  d.id = 'typing-ind';
  d.innerHTML = '<div class="typing"><span></span><span></span><span></span></div>';
  wrap.appendChild(d);
  wrap.scrollTop = wrap.scrollHeight;
}

function removeTyping() {
  var t = document.getElementById('typing-ind');
  if (t) t.remove();
}

function sendMsg() {
  var inp = document.getElementById('user-input');
  var txt = inp.value.trim();
  if (!txt) return;
  inp.value = '';
  document.getElementById('suggestions').style.display = 'none';
  addMsg(txt, 'user');
  addTyping();
  setTimeout(function () { removeTyping(); addMsg(getReply(txt), 'bot'); }, 700);
}

function sendChip(txt) {
  document.getElementById('suggestions').style.display = 'none';
  addMsg(txt, 'user');
  addTyping();
  setTimeout(function () { removeTyping(); addMsg(getReply(txt), 'bot'); }, 700);
}

// nav links scroll smoothly without adding #work / #stack / #contact to the address,
// so opening or refreshing the page later always starts at the top
document.querySelectorAll('a[href^="#"]:not([data-gallery]):not([data-open-zale])').forEach(function (a) {
  a.addEventListener('click', function (e) {
    var id = a.getAttribute('href').slice(1);
    var target = id === 'top' || id === '' ? document.body : document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (target === document.body) window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  });
});
window.addEventListener('pageshow', function (e) { if (!e.persisted) window.scrollTo(0, 0); });
