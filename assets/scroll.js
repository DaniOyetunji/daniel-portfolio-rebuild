/* Scroll-pinned portrait section (GSAP + ScrollTrigger).
   The portrait stays fixed while the bands open into an X, the background tint shifts,
   the caption changes, the four interest labels appear in turn and the name lifts. */
(() => {
  if (!window.gsap || !window.ScrollTrigger) return;   // everything stays visible without GSAP
  gsap.registerPlugin(ScrollTrigger);
  const stage = document.querySelector('.pt');
  if (!stage) return;

  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    document.documentElement.classList.add('has-pin');

    const labels = gsap.utils.toArray('.pt-labels a');
    const words = gsap.utils.toArray('.pt-name .pt-word');

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: stage,
        start: 'top top',
        end: '+=170%',
        pin: true,
        pinSpacing: true,
        scrub: 0.7,
        anticipatePin: 1,
        invalidateOnRefresh: true
      }
    });

    // 0 - 0.4: the two bands swing open into an X
    tl.fromTo('.pt-band.is-a', { rotation: -5 }, { rotation: -17, ease: 'power2.out', duration: 0.4 }, 0)
      .fromTo('.pt-band.is-b', { rotation: 5 }, { rotation: 17, ease: 'power2.out', duration: 0.4 }, 0)
      // 0.4 - 1: background drifts to a cooler tint, the name lifts word by word
      .to('.pt-tint', { opacity: 1, duration: 0.6 }, 0.4)
      .to(words, { y: i => -8 - i * 10, duration: 0.6, ease: 'power1.out' }, 0.4)
      // caption swap
      .to('.pt-caption-1', { autoAlpha: 0, y: -10, duration: 0.1 }, 0.4)
      .fromTo('.pt-caption-2', { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.12 }, 0.5);

    // the four interests arrive one after another
    labels.forEach((el, i) => {
      tl.fromTo(el, { autoAlpha: 0, y: 26 }, { autoAlpha: 1, y: 0, duration: 0.14, ease: 'power2.out' }, 0.4 + i * 0.12);
    });

    return () => document.documentElement.classList.remove('has-pin');
  });

  window.addEventListener('load', () => ScrollTrigger.refresh());
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
})();
