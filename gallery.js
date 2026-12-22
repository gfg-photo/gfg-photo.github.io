const carousel = document.querySelector('.carousel');

if (carousel) {
  const track = carousel.querySelector('.carousel__track');
  const slides = [...track.querySelectorAll('figure')];
  const controls = carousel.querySelector('.carousel__controls');
  const [previous, next] = controls.querySelectorAll('[data-slide-step]');
  const position = controls.querySelector('.carousel__position');
  let activeSlide = -1;
  let scrollTimer;

  function setActiveSlide(index) {
    if (activeSlide === index) return;
    if (slides[activeSlide]?.contains(document.activeElement)) {
      track.focus({ preventScroll: true });
    }
    activeSlide = index;
    slides.forEach((slide, slideIndex) => { slide.inert = slideIndex !== index; });
    previous.setAttribute('aria-disabled', String(index === 0));
    next.setAttribute('aria-disabled', String(index === slides.length - 1));
    position.textContent = `${index + 1} of ${slides.length}`;
  }

  function syncToScroll() {
    clearTimeout(scrollTimer);
    const index = Math.round(track.scrollLeft / track.clientWidth);
    if (slides[index]) setActiveSlide(index);
  }

  function moveSlide(step) {
    const index = activeSlide + step;
    if (!slides[index]) return;
    setActiveSlide(index);
    track.scrollTo({ left: index * track.clientWidth });
  }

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

  setActiveSlide(0);
  controls.hidden = false;
}

const viewer = document.querySelector('.viewer');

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
