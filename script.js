/* ==========================================================================
   THE BATMAN (2022) — EDITORIAL SCROLLYTELLING ENGINE
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initSplashAndAudio();
  initVideos();
  initAdaptiveTopbar();
  initFullscreenMenu();
  initRiddlerTerminal();
  initScrollReveal();
});

/* --------------------------------------------------------------------------
   0. RELIABLE BACKGROUND VIDEO PLAYBACK
   -------------------------------------------------------------------------- */
function initVideos() {
  const videos = document.querySelectorAll('video');
  if (!videos.length) return;

  function playAll() {
    videos.forEach((v) => {
      v.muted = true;
      v.playsInline = true;
      if (v.paused) {
        v.play().catch(() => {});
      }
    });
  }

  playAll();
  document.getElementById('splash-enter-btn')?.addEventListener('click', playAll);

  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const v = entry.target;
          if (entry.isIntersecting) {
            v.muted = true;
            v.play().catch(() => {});
          }
        });
      },
      { threshold: 0.05 }
    );
    videos.forEach((v) => obs.observe(v));
  }
}

/* --------------------------------------------------------------------------
   1. SPLASH PRELOADER & ALWAYS-ON BACKGROUND AUDIO
   -------------------------------------------------------------------------- */
function initSplashAndAudio() {
  const audio = document.getElementById('bg-audio');
  const gate = document.getElementById('splash-gate');
  const counterEl = document.getElementById('splash-counter');
  const enterBtn = document.getElementById('splash-enter-btn');

  const fab = document.getElementById('audio-fab');
  const volumeSlider = document.getElementById('audio-volume');
  const navSoundBtn = document.getElementById('nav-sound-btn');
  const navSoundState = document.getElementById('nav-sound-state');

  if (!audio) return;
  audio.volume = parseFloat(volumeSlider?.value || '0.75');
  window.scrollTo(0, 0);

  // Strictly block wheel/touch/keyboard scrolling while splash gate is active
  function blockScroll(e) {
    if (!gate || gate.classList.contains('dismissed')) return;
    if (e.type === 'keydown') {
      const keys = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '];
      if (!keys.includes(e.key)) return;
    }
    e.preventDefault();
  }

  window.addEventListener('wheel', blockScroll, { passive: false });
  window.addEventListener('touchmove', blockScroll, { passive: false });
  window.addEventListener('keydown', blockScroll, { passive: false });

  function syncAudioUI() {
    const isPlaying = !audio.paused && !audio.muted && audio.volume > 0;
    fab?.classList.toggle('playing', isPlaying);
    fab?.setAttribute('aria-pressed', String(isPlaying));
    if (navSoundState) {
      navSoundState.textContent = isPlaying ? 'ON' : 'OFF';
    }
  }

  let userPaused = false;

  function startAudio() {
    userPaused = false;
    audio.muted = false;
    return audio.play().then(syncAudioUI).catch(() => syncAudioUI());
  }

  // Attempt instant unmuted playback the moment the page opens
  function attemptInstantAutoplay() {
    if (userPaused) return;
    audio.muted = false;
    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          syncAudioUI();
        })
        .catch(() => {
          // If browser blocks cold unmuted autoplay, pre-roll muted and unlock on first gesture anywhere
          audio.muted = true;
          audio.play().catch(() => {});
          const unlock = () => {
            if (userPaused) return;
            audio.muted = false;
            audio.play().then(() => {
              syncAudioUI();
              ['pointerdown', 'mousedown', 'touchstart', 'keydown', 'click'].forEach((evt) =>
                window.removeEventListener(evt, unlock, true)
              );
            }).catch(() => {});
          };
          ['pointerdown', 'mousedown', 'touchstart', 'keydown', 'click'].forEach((evt) =>
            window.addEventListener(evt, unlock, true)
          );
          syncAudioUI();
        });
    }
  }

  // Trigger immediately + when audio metadata is ready
  attemptInstantAutoplay();
  audio.addEventListener('canplay', () => {
    if (!userPaused && (audio.paused || audio.muted)) {
      attemptInstantAutoplay();
    }
  }, { once: true });

  function toggleAudio() {
    if (audio.paused || audio.muted) {
      startAudio();
    } else {
      userPaused = true;
      audio.pause();
      syncAudioUI();
    }
  }

  // Animated splash loader (0% -> 100%)
  let pct = 0;
  const stepTimer = setInterval(() => {
    pct += Math.floor(Math.random() * 16) + 12;
    if (pct >= 100) {
      pct = 100;
      clearInterval(stepTimer);
      if (enterBtn) {
        enterBtn.disabled = false;
        enterBtn.classList.add('ready');
      }
    }
    if (counterEl) counterEl.textContent = `${pct}%`;
  }, 85);

  function enterSite() {
    if (!gate || gate.classList.contains('dismissed')) return;
    gate.classList.add('dismissed');
    document.documentElement.classList.remove('gate-locked');
    document.body.classList.remove('gate-locked');
    window.removeEventListener('wheel', blockScroll);
    window.removeEventListener('touchmove', blockScroll);
    window.removeEventListener('keydown', blockScroll);
    if (!userPaused && (audio.paused || audio.muted)) {
      startAudio();
    }
  }

  enterBtn?.addEventListener('click', enterSite);

  // Allow pressing Enter once loaded
  window.addEventListener('keydown', (e) => {
    if (
      !gate?.classList.contains('dismissed') &&
      !enterBtn?.disabled &&
      e.key === 'Enter'
    ) {
      e.preventDefault();
      enterSite();
    }
  });

  // Audio controls
  fab?.addEventListener('click', toggleAudio);
  navSoundBtn?.addEventListener('click', toggleAudio);

  volumeSlider?.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    audio.volume = val;
    if (val > 0 && audio.muted) audio.muted = false;
    if (val > 0 && audio.paused) startAudio();
    syncAudioUI();
  });

  audio.addEventListener('play', syncAudioUI);
  audio.addEventListener('pause', syncAudioUI);
  syncAudioUI();
}

/* --------------------------------------------------------------------------
   2. ADAPTIVE TOPBAR CONTRAST (dark vs crimson bands)
   -------------------------------------------------------------------------- */
function initAdaptiveTopbar() {
  const topbar = document.getElementById('topbar');
  if (!topbar) return;

  window.addEventListener('scroll', () => {
    topbar.classList.toggle('scrolled', window.scrollY > 40);
  });

  const sections = document.querySelectorAll('[data-nav-theme]');
  if (!('IntersectionObserver' in window) || !sections.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          topbar.dataset.theme = entry.target.dataset.navTheme || 'dark';
        }
      });
    },
    { rootMargin: '-10% 0px -80% 0px' }
  );

  sections.forEach((sec) => observer.observe(sec));
}

/* --------------------------------------------------------------------------
   3. FULL-SCREEN CRIMSON MENU OVERLAY
   -------------------------------------------------------------------------- */
function initFullscreenMenu() {
  const openBtn = document.getElementById('menu-open-btn');
  const closeBtn = document.getElementById('menu-close-btn');
  const overlay = document.getElementById('menu-overlay');

  if (!overlay) return;

  function setMenu(open) {
    overlay.classList.toggle('open', open);
    overlay.setAttribute('aria-hidden', String(!open));
    openBtn?.setAttribute('aria-expanded', String(open));
    document.documentElement.classList.toggle('menu-open', open);
    document.body.classList.toggle('menu-open', open);
  }

  openBtn?.addEventListener('click', () => setMenu(true));
  closeBtn?.addEventListener('click', () => setMenu(false));

  overlay.querySelectorAll('[data-menu-link]').forEach((link) => {
    link.addEventListener('click', () => setMenu(false));
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && overlay.classList.contains('open')) {
      setMenu(false);
    }
  });
}

/* --------------------------------------------------------------------------
   4. INTERACTIVE RIDDLER CIPHER TERMINAL
   -------------------------------------------------------------------------- */
function initRiddlerTerminal() {
  const riddles = [
    {
      question: "CIPHER 01 // \"What does a liar do when he's dead?\"",
      answers: ['he lies still', 'lies still', 'lie still'],
      hint: 'Two-word pun about resting motionless and telling falsehoods.',
    },
    {
      question: "CIPHER 02 // \"It can be cruel, poetic, or blind. But when it's denied, it's violence you may find.\"",
      answers: ['justice'],
      hint: 'One word. Often depicted wearing a blindfold.',
    },
    {
      question: "CIPHER 03 // \"If you are justice, please do not lie. What is the price for your blind eye?\"",
      answers: ['bribe', 'a bribe', 'bribes'],
      hint: 'One word. What corrupt officials accept in secret.',
    },
  ];

  const output = document.getElementById('terminal-output');
  const promptEl = document.getElementById('riddle-prompt');
  const progressEl = document.getElementById('riddle-progress');
  const form = document.getElementById('riddle-form');
  const input = document.getElementById('riddle-input');
  const hintBtn = document.getElementById('riddle-hint-btn');
  const unlockedBox = document.getElementById('riddle-unlocked');
  const resetBtn = document.getElementById('riddle-reset-btn');

  if (!output || !promptEl || !form || !input) return;

  let index = 0;

  function addLine(text, cls) {
    const p = document.createElement('p');
    p.className = cls;
    p.textContent = text;
    output.insertBefore(p, promptEl);
  }

  function render() {
    progressEl.textContent = `${index} / ${riddles.length} DECODED`;
    if (index < riddles.length) {
      promptEl.textContent = riddles[index].question;
      promptEl.classList.remove('hidden');
      form.classList.remove('hidden');
      unlockedBox?.classList.add('hidden');
    } else {
      promptEl.classList.add('hidden');
      form.classList.add('hidden');
      unlockedBox?.classList.remove('hidden');
    }
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const raw = input.value.trim();
    if (!raw || index >= riddles.length) return;

    const clean = raw.toLowerCase().replace(/[^a-z\s]/g, '').trim();
    const matched = riddles[index].answers.some((a) => clean === a || clean.includes(a));
    addLine(`<?> ${raw}`, 't-muted');

    if (matched) {
      addLine(`>> [DECODED] CIPHER 0${index + 1} SOLVED.`, 't-ok');
      index += 1;
      render();
    } else {
      addLine('>> [INCORRECT] NO MORE LIES. TRY AGAIN.', 't-reply');
    }

    input.value = '';
    input.focus();
  });

  hintBtn?.addEventListener('click', () => {
    if (index >= riddles.length) return;
    addLine(`>> [HINT] ${riddles[index].hint}`, 't-reply');
    input.focus();
  });

  resetBtn?.addEventListener('click', () => {
    index = 0;
    output.querySelectorAll('.t-reply, .t-ok').forEach((n) => n.remove());
    Array.from(output.querySelectorAll('.t-muted')).slice(1).forEach((n) => n.remove());
    render();
    input.focus();
  });

  render();
}

/* --------------------------------------------------------------------------
   5. SCROLL REVEAL OBSERVER
   -------------------------------------------------------------------------- */
function initScrollReveal() {
  const nodes = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    nodes.forEach((n) => n.classList.add('visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1 }
  );

  nodes.forEach((n) => observer.observe(n));
}
