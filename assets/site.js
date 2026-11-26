(() => {
  // Reveal content gently as it enters the viewport. No animation library required.
  // Observe every element already marked for reveal, including the homepage
  // portrait and introduction, as well as reusable components on other pages.
  const revealTargets = document.querySelectorAll(
    '.reveal, .section-head, .path-card, .direction-card, .direction-statement, .portrait-frame, .portrait-copy, .split, .statement, .feature, .project, .tool-row, .timeline-item, .callout, .page-hero, .note, .plain-list li, .stats, .site-footer, .hero-image, .hero-copy'
  );

  revealTargets.forEach((el, index) => {
    el.classList.add('reveal');
    // Small stagger for grouped cards and list items, without making the page feel slow.
    if (el.matches('.path-card, .direction-card, .project, .callout, .timeline-item, .tool-row')) {
      el.style.setProperty('--reveal-delay', `${(index % 4) * 85}ms`);
    }
  });

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries, currentObserver) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          currentObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealTargets.forEach(el => {
      // These large homepage sections should never be left hidden by a missed observer event.
      if (el.closest('.portrait-intro') || el.closest('.intro-section')) {
        el.classList.add('is-visible');
      } else {
        observer.observe(el);
      }
    });
  } else {
    revealTargets.forEach(el => el.classList.add('is-visible'));
  }


  // Interactive portrait: the image lifts and the name scatters into letters.
  const portrait = document.querySelector('.portrait-hero-image');
  const portraitName = portrait?.querySelector('.portrait-name');
  if (portrait && portraitName) {
    const label = portraitName.textContent.trim();
    portraitName.textContent = '';
    [...label].forEach((character, index) => {
      const letter = document.createElement('span');
      letter.className = character === ' ' ? 'name-letter name-space' : 'name-letter';
      letter.setAttribute('aria-hidden', 'true');
      if (character !== ' ') letter.textContent = character;
      const direction = index - (label.length - 1) / 2;
      const x = Math.round(direction * 4 + ((index % 3) - 1) * 3);
      const y = Math.round((index % 2 === 0 ? -1 : 1) * (9 + (index % 4) * 4));
      const rotation = Math.round((index % 2 === 0 ? -1 : 1) * (5 + (index % 5) * 2));
      letter.style.setProperty('--scatter-x', `${x}px`);
      letter.style.setProperty('--scatter-y', `${y}px`);
      letter.style.setProperty('--scatter-r', `${rotation}deg`);
      letter.style.setProperty('--letter-delay', `${(index % 8) * 12}ms`);
      portraitName.appendChild(letter);
    });
    const deactivate = () => portrait.classList.remove('is-hovered');
    portrait.addEventListener('focus', () => portrait.classList.add('is-hovered'));
    portrait.addEventListener('blur', deactivate);

    // Restrict the pointer interaction to a centered zone covering roughly half the visual.
    // The float animation stays on its wrapper; tilt remains on the inner image.
    const tilt = portrait.querySelector('.portrait-tilt');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (tilt && !reduceMotion) {
      portrait.addEventListener('pointermove', event => {
        if (event.pointerType === 'touch') return;
        const bounds = portrait.getBoundingClientRect();
        const zoneWidth = bounds.width * 0.5;
        const zoneHeight = bounds.height * 0.5;
        const left = bounds.left + (bounds.width - zoneWidth) / 2;
        const top = bounds.top + (bounds.height - zoneHeight) / 2;
        const inside = event.clientX >= left && event.clientX <= left + zoneWidth &&
                       event.clientY >= top && event.clientY <= top + zoneHeight;
        if (!inside) {
          deactivate();
          tilt.style.transform = 'rotateX(0deg) rotateY(0deg)';
          return;
        }
        portrait.classList.add('is-hovered');
        const x = (event.clientX - (left + zoneWidth / 2)) / (zoneWidth / 2);
        const y = (event.clientY - (top + zoneHeight / 2)) / (zoneHeight / 2);
        const rotateY = x * 2.8;
        const rotateX = y * -2;
        tilt.style.transform = `rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
      });
      const resetTilt = () => {
        deactivate();
        tilt.style.transform = 'rotateX(0deg) rotateY(0deg)';
      };
      portrait.addEventListener('pointerleave', resetTilt);
      portrait.addEventListener('blur', resetTilt);
    }
  }

  // Scroll-reactive ticker: a continuous, gentle drift at rest, with momentum
  // in the direction of page scrolling. Scrolling upward reverses its direction.
  const ticker = document.querySelector('.portrait-ticker');
  const tickerTrack = ticker?.querySelector('.portrait-ticker-track');
  if (ticker && tickerTrack && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let offset = 0;
    let velocity = 8; // slow idle drift, in CSS pixels per second
    let targetVelocity = 8;
    let lastScrollY = window.scrollY;
    let lastFrame = performance.now();
    let lastScrollAt = 0;
    let loopWidth = 0;

    const measureTicker = () => {
      const firstCopy = tickerTrack.querySelector('span');
      loopWidth = firstCopy ? firstCopy.getBoundingClientRect().width : tickerTrack.scrollWidth / 2;
    };
    measureTicker();
    window.addEventListener('resize', measureTicker, { passive: true });
    window.addEventListener('scroll', () => {
      const currentY = window.scrollY;
      const delta = currentY - lastScrollY;
      if (Math.abs(delta) > 0.5) {
        const direction = Math.sign(delta);
        const intensity = Math.min(Math.abs(delta) * 2.8, 230);
        targetVelocity = direction > 0 ? (42 + intensity) : -(42 + intensity);
        lastScrollAt = performance.now();
      }
      lastScrollY = currentY;
    }, { passive: true });

    const animateTicker = now => {
      const dt = Math.min((now - lastFrame) / 1000, 0.05);
      lastFrame = now;
      if (now - lastScrollAt > 150) targetVelocity = 8;
      // Ease into scroll momentum and gently settle back to the idle drift.
      velocity += (targetVelocity - velocity) * Math.min(1, dt * 3.2);
      offset += velocity * dt;
      if (loopWidth > 0) {
        offset = ((offset % loopWidth) + loopWidth) % loopWidth;
        tickerTrack.style.transform = `translate3d(${-offset}px,0,0)`;
      }
      window.requestAnimationFrame(animateTicker);
    };
    window.requestAnimationFrame(animateTicker);
  }

  // Data-page category filters and project search.
  const chips = [...document.querySelectorAll('[data-filter]')];
  const cards = [...document.querySelectorAll('[data-category]')];
  const search = document.querySelector('#project-search');
  const count = document.querySelector('#project-count');
  const empty = document.querySelector('#empty-state');
  if (!cards.length) return;

  let filter = 'all';
  let term = '';
  function update() {
    let shown = 0;
    cards.forEach(card => {
      const matches = (filter === 'all' || card.dataset.category === filter) && card.textContent.toLowerCase().includes(term);
      card.hidden = !matches;
      if (matches) shown++;
    });
    if (count) count.textContent = `${shown} ${shown === 1 ? 'project' : 'projects'}`;
    if (empty) empty.hidden = shown !== 0;
  }
  chips.forEach(chip => chip.addEventListener('click', () => {
    filter = chip.dataset.filter;
    chips.forEach(item => item.setAttribute('aria-pressed', String(item === chip)));
    update();
  }));
  search?.addEventListener('input', event => {
    term = event.target.value.trim().toLowerCase();
    update();
  });
})();
