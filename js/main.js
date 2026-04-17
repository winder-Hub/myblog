/* ============================================================
   王正 · 月之华章 — Core Scripts
   Particle cosmos + scroll reveals + card interactions
   ============================================================ */

// ---- Particle Cosmos ----
class CosmosEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.mouse = { x: -9999, y: -9999 };
    this.frame = 0;
    this.resize();
    this.spawn();
    this.bindEvents();
    this.tick();
  }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  spawn() {
    this.particles = [];
    const density = (this.canvas.width * this.canvas.height) / 9000;
    const count = Math.min(Math.floor(density), 220);

    for (let i = 0; i < count; i++) {
      const isGold = Math.random() < 0.18;
      const isBright = isGold && Math.random() < 0.25;
      this.particles.push({
        x: Math.random() * this.canvas.width,
        y: Math.random() * this.canvas.height,
        vx: (Math.random() - 0.5) * 0.25,
        vy: (Math.random() - 0.5) * 0.25,
        size: isBright ? Math.random() * 2 + 1
              : isGold ? Math.random() * 1.2 + 0.4
              : Math.random() * 0.9 + 0.2,
        opacity: Math.random() * 0.6 + 0.15,
        twinkleSpeed: Math.random() * 0.02 + 0.005,
        twinkleOffset: Math.random() * Math.PI * 2,
        isGold,
        isBright,
        pulse: 0,
      });
    }
  }

  bindEvents() {
    window.addEventListener('resize', () => {
      this.resize();
      this.spawn();
    });

    document.addEventListener('mousemove', e => {
      this.mouse.x = e.clientX;
      this.mouse.y = e.clientY;
    });

    document.addEventListener('mouseleave', () => {
      this.mouse.x = -9999;
      this.mouse.y = -9999;
    });
  }

  drawConnections() {
    const maxDist = 110;
    const len = this.particles.length;
    for (let i = 0; i < len; i++) {
      for (let j = i + 1; j < len; j++) {
        const a = this.particles[i];
        const b = this.particles[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < maxDist) {
          const t = 1 - dist / maxDist;
          if (a.isGold || b.isGold) {
            this.ctx.strokeStyle = `rgba(200,164,74,${0.1 * t})`;
          } else {
            this.ctx.strokeStyle = `rgba(140,140,180,${0.04 * t})`;
          }
          this.ctx.lineWidth = 0.5;
          this.ctx.beginPath();
          this.ctx.moveTo(a.x, a.y);
          this.ctx.lineTo(b.x, b.y);
          this.ctx.stroke();
        }
      }
    }
  }

  drawMouseField() {
    const mx = this.mouse.x, my = this.mouse.y;
    this.particles.forEach(p => {
      const dx = p.x - mx, dy = p.y - my;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 160) {
        const t = 1 - dist / 160;
        this.ctx.strokeStyle = `rgba(200,164,74,${0.15 * t})`;
        this.ctx.lineWidth = 0.4;
        this.ctx.beginPath();
        this.ctx.moveTo(p.x, p.y);
        this.ctx.lineTo(mx, my);
        this.ctx.stroke();
        // Push particle away gently
        p.vx += (dx / dist) * 0.015 * t;
        p.vy += (dy / dist) * 0.015 * t;
      }
    });
  }

  tick() {
    this.frame++;
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // Draw connections first (below particles)
    if (this.frame % 2 === 0) this.drawConnections(); // every other frame for perf
    this.drawMouseField();

    this.particles.forEach(p => {
      // Twinkle
      const tw = Math.sin(this.frame * p.twinkleSpeed + p.twinkleOffset);
      const currentOpacity = p.opacity + tw * 0.2;

      // Move
      p.x += p.vx;
      p.y += p.vy;

      // Dampen
      p.vx *= 0.99;
      p.vy *= 0.99;

      // Random drift nudge
      if (Math.random() < 0.002) {
        p.vx += (Math.random() - 0.5) * 0.1;
        p.vy += (Math.random() - 0.5) * 0.1;
      }

      // Wrap edges
      if (p.x < 0) p.x = this.canvas.width;
      if (p.x > this.canvas.width) p.x = 0;
      if (p.y < 0) p.y = this.canvas.height;
      if (p.y > this.canvas.height) p.y = 0;

      // Draw glow for bright gold stars
      if (p.isBright) {
        const grd = this.ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 5);
        grd.addColorStop(0, `rgba(200,164,74,${currentOpacity * 0.4})`);
        grd.addColorStop(0.5, `rgba(200,164,74,${currentOpacity * 0.08})`);
        grd.addColorStop(1, 'transparent');
        this.ctx.beginPath();
        this.ctx.fillStyle = grd;
        this.ctx.arc(p.x, p.y, p.size * 5, 0, Math.PI * 2);
        this.ctx.fill();

        // 4-point star spike
        this.ctx.save();
        this.ctx.translate(p.x, p.y);
        this.ctx.rotate(this.frame * 0.003);
        this.ctx.fillStyle = `rgba(200,164,74,${currentOpacity * 0.6})`;
        for (let a = 0; a < 4; a++) {
          this.ctx.rotate(Math.PI / 2);
          this.ctx.beginPath();
          this.ctx.moveTo(0, 0);
          this.ctx.lineTo(p.size * 0.3, p.size * 3);
          this.ctx.lineTo(0, p.size * 4);
          this.ctx.lineTo(-p.size * 0.3, p.size * 3);
          this.ctx.closePath();
          this.ctx.fill();
        }
        this.ctx.restore();
      }

      // Draw particle
      this.ctx.beginPath();
      if (p.isGold) {
        this.ctx.fillStyle = `rgba(200,164,74,${currentOpacity})`;
      } else {
        this.ctx.fillStyle = `rgba(180,185,200,${currentOpacity * 0.7})`;
      }
      this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      this.ctx.fill();
    });

    requestAnimationFrame(() => this.tick());
  }
}

// ---- Card Mouse Glow and 3D Tilt Effect ----
function initCardGlow() {
  document.querySelectorAll('.blog-card').forEach(card => {
    card.addEventListener('mousemove', e => {
      const rect = card.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width * 100).toFixed(1);
      const y = ((e.clientY - rect.top) / rect.height * 100).toFixed(1);
      card.style.setProperty('--mx', x + '%');
      card.style.setProperty('--my', y + '%');
      
      // 3D Tilt Effect
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      
      const rotateX = ((mouseY - centerY) / centerY) * 8;
      const rotateY = ((centerX - mouseX) / centerX) * 8;
      
      card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-4px)`;
    });
    
    card.addEventListener('mouseleave', e => {
      card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0)';
    });
  });
}

// ---- Scroll Reveal ----
function initScrollReveal() {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.12,
    rootMargin: '0px 0px -40px 0px',
  });

  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
}

// ---- Nav scroll state ----
function initNav() {
  const nav = document.querySelector('.nav');
  const onScroll = () => {
    if (window.scrollY > 60) nav.classList.add('scrolled');
    else nav.classList.remove('scrolled');
  };
  window.addEventListener('scroll', onScroll, { passive: true });
}

// ---- Hero entrance ----
function initHeroEntrance() {
  const title = document.querySelector('.hero-title');
  const decree = document.querySelector('.hero-decree');
  const sub = document.querySelector('.hero-sub');
  const manifesto = document.querySelector('.hero-manifesto');
  const sigil = document.querySelector('.hero-sigil');

  setTimeout(() => title && title.classList.add('visible'), 400);
  setTimeout(() => decree && decree.classList.add('visible'), 900);
  setTimeout(() => sub && sub.classList.add('visible'), 1300);
  setTimeout(() => manifesto && manifesto.classList.add('visible'), 1700);
}

// ---- Typewriter for decree ----
function initTypewriter() {
  // Optional: add typewriter for extra drama
  // Could replace hero-decree with typewriter version
}

// ---- Smooth scroll for nav links ----
function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const target = document.querySelector(a.getAttribute('href'));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });
}

// ---- Custom Cursor ----
function initCursorGlow() {
  // Create cursor elements
  const cursorDot = document.createElement('div');
  cursorDot.className = 'cursor-dot';
  
  const cursorRing = document.createElement('div');
  cursorRing.className = 'cursor-ring';
  
  const cursorKing = document.createElement('div');
  cursorKing.className = 'cursor-king';
  cursorKing.textContent = '王';
  cursorKing.style.position = 'fixed';
  cursorKing.style.opacity = '0';
  
  document.body.appendChild(cursorDot);
  document.body.appendChild(cursorRing);
  document.body.appendChild(cursorKing);

  let mouseX = 0, mouseY = 0;
  let dotX = 0, dotY = 0;
  let ringX = 0, ringY = 0;
  let isKingMode = false;

  // Mouse move handler
  document.addEventListener('mousemove', e => {
    mouseX = e.clientX;
    mouseY = e.clientY;
  });

  // Create ripple effect
  function createRipple(x, y) {
    const ripple = document.createElement('div');
    ripple.className = 'ripple';
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;
    ripple.style.width = '20px';
    ripple.style.height = '20px';
    document.body.appendChild(ripple);
    
    setTimeout(() => {
      ripple.remove();
    }, 600);
  }

  // Click handler for ripple effect
  document.addEventListener('click', e => {
    createRipple(e.clientX, e.clientY);
  });

  // Handle interactive elements
  const interactiveElements = document.querySelectorAll('a, button');
  
  interactiveElements.forEach(el => {
    el.addEventListener('mouseenter', () => {
      isKingMode = true;
      cursorRing.classList.add('expanded');
      cursorKing.style.opacity = '1';
      cursorDot.style.opacity = '0';
      cursorRing.style.opacity = '0';
    });
    
    el.addEventListener('mouseleave', () => {
      isKingMode = false;
      cursorRing.classList.remove('expanded');
      cursorKing.style.opacity = '0';
      cursorDot.style.opacity = '1';
      cursorRing.style.opacity = '1';
    });
  });

  // Animation loop
  function animate() {
    // Lerp for smooth movement
    const lerpFactor = 0.15;
    
    dotX += (mouseX - dotX) * lerpFactor;
    dotY += (mouseY - dotY) * lerpFactor;
    
    ringX += (mouseX - ringX) * lerpFactor * 0.8;
    ringY += (mouseY - ringY) * lerpFactor * 0.8;
    
    // Update positions
    cursorDot.style.transform = `translate(${dotX}px, ${dotY}px)`;
    cursorRing.style.transform = `translate(${ringX}px, ${ringY}px)`;
    cursorKing.style.transform = `translate(${mouseX}px, ${mouseY}px)`;
    
    requestAnimationFrame(animate);
  }

  animate();
}

// ---- Page Transition System ----
function initPageTransition() {
  // Create transition element
  const transition = document.createElement('div');
  transition.className = 'page-transition';
  document.body.appendChild(transition);

  // Handle page load entrance animation
  function handlePageLoad() {
    transition.classList.add('active', 'expand');
    setTimeout(() => {
      transition.classList.remove('active', 'expand');
    }, 600);
  }

  // Handle link clicks
  function handleLinkClick(e) {
    const link = e.currentTarget;
    const href = link.getAttribute('href');
    
    // Skip if it's an external link or anchor link
    if (href.startsWith('http') || href.startsWith('#')) {
      return;
    }

    e.preventDefault();

    // Start exit animation
    transition.classList.add('active');
    
    setTimeout(() => {
      transition.classList.add('shrink');
      
      setTimeout(() => {
        transition.classList.remove('shrink');
        transition.classList.add('gold-dot');
        
        setTimeout(() => {
          window.location.href = href;
        }, 300);
      }, 500);
    }, 100);
  }

  // Attach event listeners to links
  document.querySelectorAll('a[href]').forEach(link => {
    link.addEventListener('click', handleLinkClick);
  });

  // Trigger entrance animation on page load
  handlePageLoad();
}

// ---- Parallax Effect ----
function initParallax() {
  const canvasContainer = document.getElementById('canvas-container');
  const heroBgChar = document.querySelector('.hero-bg-char');
  const heroTitle = document.querySelector('.hero-title');
  const heroDecree = document.querySelector('.hero-decree');

  if (!canvasContainer || !heroBgChar || !heroTitle || !heroDecree) {
    return;
  }

  document.addEventListener('mousemove', (e) => {
    const windowWidth = window.innerWidth;
    const windowHeight = window.innerHeight;

    // Calculate mouse position relative to center (-1 to 1 range)
    const mouseX = (e.clientX / windowWidth - 0.5) * 2;
    const mouseY = (e.clientY / windowHeight - 0.5) * 2;

    // Parallax rates
    const rate1 = 0.015; // Slowest: hero-bg-char
    const rate2 = 0.03;  // Medium: canvas-container
    const rate3 = 0.05;  // Fastest: hero-title, hero-decree

    // Calculate movement distance (max 30px * rate)
    const move1X = mouseX * rate1 * 30;
    const move1Y = mouseY * rate1 * 30;
    const move2X = mouseX * rate2 * 30;
    const move2Y = mouseY * rate2 * 30;
    const move3X = mouseX * rate3 * 30;
    const move3Y = mouseY * rate3 * 30;

    // Apply transforms
    heroBgChar.style.transform = `translate(${move1X}px, ${move1Y}px)`;
    canvasContainer.style.transform = `translate(${move2X}px, ${move2Y}px)`;
    heroTitle.style.transform = `translate(${move3X}px, ${move3Y}px)`;
    heroDecree.style.transform = `translate(${move3X}px, ${move3Y}px)`;
  });
}

// ---- Music Control ----
function toggleMusic() {
  const music = document.getElementById('background-music');
  const btn = document.getElementById('music-btn');
  
  if (music.paused) {
    music.play().catch(error => {
      console.log('播放失败:', error);
    });
    btn.classList.add('playing');
  } else {
    music.pause();
    btn.classList.remove('playing');
  }
}

// ---- Main boot ----
document.addEventListener('DOMContentLoaded', () => {
  // Start cosmos
  const canvas = document.getElementById('canvas-bg');
  if (canvas) new CosmosEngine(canvas);

  initNav();
  initHeroEntrance();
  initScrollReveal();
  initCardGlow();
  initSmoothScroll();
  initCursorGlow();
  initPageTransition();
  initParallax();

  // Add event listener for music ended
  const music = document.getElementById('background-music');
  const btn = document.getElementById('music-btn');
  
  if (music) {
    music.addEventListener('ended', () => {
      btn.classList.remove('playing');
    });
  }

  console.log(
    '%c王正 · 月之华章 · 序曲%c\n我之所及，皆是疆土。',
    'color: #C8A44A; font-size: 18px; font-family: serif; letter-spacing: 8px;',
    'color: #5A5450; font-size: 12px; letter-spacing: 4px;'
  );
});
