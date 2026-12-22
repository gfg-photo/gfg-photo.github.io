const carousel = document.querySelector('.carousel');
const viewer = document.querySelector('.viewer');

if (carousel) {
  const track = carousel.querySelector('.carousel__track');
  const slides = [...track.querySelectorAll('figure')];
  const controls = carousel.querySelector('.carousel__controls');
  const [previous, next] = controls.querySelectorAll('[data-slide-step]');
  const position = controls.querySelector('.carousel__position');
  const toggle = controls.querySelector('.carousel__toggle');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const slideDelay = 4000;
  let activeSlide = -1;
  let scrollTimer;
  let advanceTimer;
  let playing;

  // Slide forward past the last photo, then jump back to its identical first frame.
  const firstFrame = slides[0].cloneNode(true);
  firstFrame.inert = true;
  firstFrame.querySelector('a').removeAttribute('data-photo');

  function scheduleAdvance() {
    clearTimeout(advanceTimer);
    if (!playing || document.hidden || viewer.open) return;
    advanceTimer = setTimeout(() => moveSlide(1), slideDelay);
  }

  function setPlaying(enabled) {
    playing = enabled;
    toggle.textContent = playing ? '⏸︎' : '▶︎';
    toggle.setAttribute('aria-label', playing ? 'Pause slideshow' : 'Play slideshow');
    position.setAttribute('aria-live', playing ? 'off' : 'polite');
    scheduleAdvance();
  }

  function setActiveSlide(index) {
    if (activeSlide === index) return;
    if (slides[activeSlide]?.contains(document.activeElement)) {
      track.focus({ preventScroll: true });
    }
    activeSlide = index;
    slides.forEach((slide, slideIndex) => { slide.inert = slideIndex !== index; });
    previous.setAttribute('aria-disabled', String(index === 0));
    position.textContent = `${index + 1} of ${slides.length}`;
  }

  function syncToScroll() {
    clearTimeout(scrollTimer);
    const index = Math.round(track.scrollLeft / track.clientWidth);
    if (firstFrame.isConnected && index === slides.length) {
      track.scrollTo({ left: 0, behavior: 'instant' });
    } else if (slides[index]) {
      setActiveSlide(index);
    }
    firstFrame.remove();
  }

  function moveSlide(step) {
    if (firstFrame.isConnected || viewer.open) return;
    const index = activeSlide + step;
    if (index < 0) return;
    if (index === slides.length) track.append(firstFrame);
    setActiveSlide(index % slides.length);
    track.scrollTo({ left: index * track.clientWidth });
    scheduleAdvance();
  }

  toggle.addEventListener('click', () => setPlaying(!playing));
  reducedMotion.addEventListener('change', () => setPlaying(!reducedMotion.matches));
  document.addEventListener('visibilitychange', scheduleAdvance);
  viewer.addEventListener('close', scheduleAdvance);
  track.addEventListener('focusin', (event) => {
    if (event.target.matches(':focus-visible')) setPlaying(false);
  });
  track.addEventListener('pointerdown', () => clearTimeout(advanceTimer));
  document.addEventListener('pointerup', scheduleAdvance);
  document.addEventListener('pointercancel', scheduleAdvance);
  track.addEventListener('wheel', scheduleAdvance, { passive: true });
  previous.addEventListener('click', () => moveSlide(-1));
  next.addEventListener('click', () => moveSlide(1));
  track.addEventListener('scroll', () => {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(syncToScroll, 160);
  }, { passive: true });
  track.addEventListener('scrollend', syncToScroll);
  carousel.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      moveSlide(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });

  setPlaying(!reducedMotion.matches);
  setActiveSlide(0);
  controls.hidden = false;
}

if (typeof viewer?.showModal === 'function') {
  const photoLinks = [...document.querySelectorAll('[data-photo]')];
  const closeButton = viewer.querySelector('.viewer__close');
  const image = viewer.querySelector('.viewer__photo');
  const status = viewer.querySelector('.viewer__status');
  let currentPhoto = 0;
  let opener;

  function showPhoto(index) {
    currentPhoto = (index + photoLinks.length) % photoLinks.length;
    const link = photoLinks[currentPhoto];
    image.alt = link.querySelector('img').alt;
    image.src = link.href;
    if (status) status.textContent = image.alt;
  }

  photoLinks.forEach((link, index) => {
    link.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      showPhoto(index);
      viewer.showModal();
    });
  });

  viewer.querySelectorAll('[data-step]').forEach((button) => {
    button.addEventListener('click', () => showPhoto(currentPhoto + Number(button.dataset.step)));
  });

  closeButton.addEventListener('click', () => viewer.close());
  viewer.addEventListener('close', () => opener?.focus());
  viewer.addEventListener('click', (event) => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener('keydown', (event) => {
    if (photoLinks.length > 1 && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
      event.preventDefault();
      showPhoto(currentPhoto + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });
}
