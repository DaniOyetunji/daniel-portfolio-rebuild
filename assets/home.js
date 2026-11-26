(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- Name: split into letters so each can scatter ---- */
  const stage = document.querySelector('.pt');
  const name = stage?.querySelector('.pt-name');
  if (stage && name) {
    const label = name.textContent.trim();
    name.setAttribute('aria-label', label);
    name.textContent = '';
    let i = 0;
    label.split(' ').forEach((word, w, all) => {
      const wordEl = document.createElement('span');
      wordEl.className = 'pt-word';
      wordEl.setAttribute('aria-hidden', 'true');
      [...word].forEach(ch => {
        const l = document.createElement('span');
        l.className = 'pt-letter';
        l.textContent = ch;
        const dir = i - (label.length - 1) / 2;
        // Gentle scatter: a few pixels outward, small alternating lift and tilt.
        l.style.setProperty('--x', `${Math.round(dir * 2.6)}px`);
        l.style.setProperty('--y', `${(i % 2 ? 1 : -1) * (3 + (i % 4) * 2)}px`);
        l.style.setProperty('--r', `${(i % 2 ? 1 : -1) * (1.5 + (i % 3))}deg`);
        l.style.setProperty('--d', `${(i % 7) * 14}ms`);
        wordEl.appendChild(l);
        i++;
      });
      name.appendChild(wordEl);
      if (w < all.length - 1) {
        const gap = document.createElement('span');
        gap.className = 'pt-gap';
        gap.setAttribute('aria-hidden', 'true');
        name.appendChild(gap);
        i++;
      }
    });

    /* ---- Interaction: only the portrait itself and the name respond ---- */
    const hit = stage.querySelector('.pt-hit');
    let leaveTimer = 0;
    const activate = () => {
      clearTimeout(leaveTimer);
      stage.classList.add('is-active');
      if (!reduce) stage.style.setProperty('--lift', '-8px');
    };
    const idle = () => {
      stage.classList.remove('is-active');
      stage.style.setProperty('--lift', '0px');
      stage.style.setProperty('--tx', '0deg');
      stage.style.setProperty('--ty', '0deg');
    };
    // Short grace period so moving between the portrait and the name never flickers.
    const release = () => { clearTimeout(leaveTimer); leaveTimer = setTimeout(idle, 90); };
    const targets = [hit, name].filter(Boolean);
    targets.forEach(t => {
      t.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') activate(); });
      t.addEventListener('pointerleave', release);
    });
    if (hit && !reduce) {
      hit.addEventListener('pointermove', e => {
        if (e.pointerType === 'touch') return;
        const r = hit.getBoundingClientRect();   // static box: it never moves with the float
        const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
        const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
        stage.style.setProperty('--tx', `${(dx * 2.6).toFixed(2)}deg`);
        stage.style.setProperty('--ty', `${(dy * -2).toFixed(2)}deg`);
      });
    }
    stage.addEventListener('focus', activate);
    stage.addEventListener('blur', idle);
  }

  /* ---- Ticker bands: idle drift, speed up with scroll, reverse upward; band B runs the other way ---- */
  const tracks = [...document.querySelectorAll('.pt-track')];
  if (tracks.length && !reduce) {
    const IDLE = 14;
    let offset = 0, velocity = IDLE, target = IDLE;
    let lastY = window.scrollY, lastT = performance.now(), lastScroll = 0;
    let loops = [];
    const measure = () => { loops = tracks.map(t => t.firstElementChild.getBoundingClientRect().width); };
    measure();
    window.addEventListener('resize', measure, { passive: true });
    window.addEventListener('load', measure);
    document.fonts?.ready.then(measure);
    window.addEventListener('scroll', () => {
      const y = window.scrollY, d = y - lastY; lastY = y;
      if (Math.abs(d) < 0.5) return;
      const push = 50 + Math.min(Math.abs(d) * 3, 260);
      target = d > 0 ? push : -push;
      lastScroll = performance.now();
    }, { passive: true });
    const frame = now => {
      const dt = Math.min((now - lastT) / 1000, 0.05); lastT = now;
      if (now - lastScroll > 140) target = IDLE;
      velocity += (target - velocity) * Math.min(1, dt * 2.6);
      offset += velocity * dt;
      tracks.forEach((track, i) => {
        const L = loops[i];
        if (!L) return;
        const off = ((offset % L) + L) % L;
        const dir = Number(track.dataset.dir) || 1;
        track.style.transform = `translate3d(${dir > 0 ? -off : off - L}px,0,0)`;
      });
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
})();
