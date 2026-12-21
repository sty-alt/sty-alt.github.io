const nav = document.getElementById('site-nav');
const menuBtn = document.getElementById('menu-btn');
const header = document.getElementById('site-header');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/* Меню */
const setMenu = (open) => {
  nav.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', String(open));
};

menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.addEventListener('click', (event) => {
  if (event.target.closest('a')) setMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') setMenu(false);
});

/* Шапка: прозрачная над узором, плотная после прокрутки */
const syncHeader = () => header.classList.toggle('is-solid', window.scrollY > 24);
window.addEventListener('scroll', syncHeader, { passive: true });
syncHeader();

/* Фильтр списка работ */
const chips = document.querySelectorAll('.chip');
const works = document.querySelectorAll('#work-list li');
works.forEach((item, i) => { item.style.viewTransitionName = `work-${i}`; });

const applyFilter = (filter) => {
  works.forEach((item) => {
    item.hidden = filter !== 'all' && item.dataset.kind !== filter;
  });
};

chips.forEach((chip) => {
  chip.addEventListener('click', () => {
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
    const run = () => applyFilter(chip.dataset.filter);
    if (document.startViewTransition && !reducedMotion) document.startViewTransition(run);
    else run();
  });
});

window.addEventListener('beforeprint', () => works.forEach((item) => { item.hidden = false; }));
document.getElementById('year').textContent = new Date().getFullYear();

/* Наклон скриншотов за курсором */
const initTilt = (box) => {
  box.addEventListener('pointermove', (event) => {
    const rect = box.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    box.classList.add('is-tilting');
    box.style.setProperty('--ry', `${(px * 7).toFixed(2)}deg`);
    box.style.setProperty('--rx', `${(-py * 6).toFixed(2)}deg`);
  });
  box.addEventListener('pointerleave', () => {
    box.classList.remove('is-tilting');
    box.style.setProperty('--ry', '0deg');
    box.style.setProperty('--rx', '0deg');
  });
};
if (finePointer && !reducedMotion) document.querySelectorAll('[data-tilt]').forEach(initTilt);

/* Первый экран: сцены из работ сменяют друг друга */
const hero = document.getElementById('top');
const scenes = [...hero.querySelectorAll('.scene')];
const sceneTabs = [...hero.querySelectorAll('.scene-tab')];
const scenePause = hero.querySelector('.scene-pause');
const sceneSuffix = window.matchMedia('(max-width: 860px)').matches ? '-m' : '';
let sceneHeld = reducedMotion;
let heroVisible = true;
const loadScene = (video) => {
  if (!video.poster) video.poster = `${video.dataset.src}${sceneSuffix}.webp`;
};
const currentScene = () => scenes.find((video) => video.classList.contains('is-on'));
const runScene = () => {
  const video = currentScene();
  if (sceneHeld || !heroVisible) { video.pause(); return; }
  if (!video.src) video.src = `${video.dataset.src}${sceneSuffix}.mp4`;
  video.play().catch(() => {});
};
const setScene = (name) => {
  scenes.forEach((video) => {
    const on = video.dataset.scene === name;
    if (on) { loadScene(video); if (video.src) video.currentTime = 0; }
    else video.pause();
    video.classList.toggle('is-on', on);
  });
  sceneTabs.forEach((tab) => {
    tab.setAttribute('aria-pressed', String(tab.dataset.scene === name));
    tab.style.setProperty('--p', 0);
  });
  hero.dataset.scene = name;
  header.classList.toggle('on-light', currentScene().dataset.tone === 'light');
  runScene();
};
const syncPause = () => {
  scenePause.classList.toggle('is-held', sceneHeld);
  scenePause.setAttribute('aria-label', sceneHeld ? 'Запустить движение' : 'Остановить движение');
};
scenes.forEach((video, i) => {
  video.addEventListener('timeupdate', () => {
    if (video.duration) sceneTabs[i].style.setProperty('--p', video.currentTime / video.duration);
  });
  video.addEventListener('ended', () => setScene(scenes[(i + 1) % scenes.length].dataset.scene));
});
sceneTabs.forEach((tab) => tab.addEventListener('click', () => setScene(tab.dataset.scene)));
scenePause.addEventListener('click', () => { sceneHeld = !sceneHeld; syncPause(); runScene(); });
new IntersectionObserver(([entry]) => { heroVisible = entry.isIntersecting; runScene(); }).observe(hero);
syncPause();
setScene(scenes[0].dataset.scene);
window.addEventListener('load', () => scenes.forEach(loadScene));

/* Видео новых работ: играют только на экране, кнопка ставит на паузу */
const videos = document.querySelectorAll('.show-video video');
const playVideo = (video) => video.play().catch(() => {});
videos.forEach((video) => {
  const btn = video.nextElementSibling;
  const sync = () => {
    btn.classList.toggle('is-playing', !video.paused);
    btn.setAttribute('aria-label', video.paused ? 'Запустить видео' : 'Остановить видео');
  };
  video.addEventListener('play', sync);
  video.addEventListener('pause', sync);
  btn.addEventListener('click', () => {
    video.dataset.held = video.paused ? '' : '1';
    if (video.paused) playVideo(video);
    else video.pause();
  });
});
if ('IntersectionObserver' in window && !reducedMotion) {
  const watcher = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting) target.pause();
      else if (!target.dataset.held) playVideo(target);
    });
  }, { threshold: 0.35 });
  videos.forEach((video) => watcher.observe(video));
}

/* Просмотр картинок крупно: стрелки, клавиши, свайп */
const viewer = document.getElementById('viewer');
const viewerImg = document.getElementById('viewer-img');
let shots = [];
let shotIndex = 0;
const showShot = (index) => {
  shotIndex = (index + shots.length) % shots.length;
  const shot = shots[shotIndex];
  viewerImg.src = shot.dataset.full;
  viewerImg.alt = shot.dataset.cap;
  document.getElementById('viewer-cap').textContent = shot.dataset.cap;
  document.getElementById('viewer-count').textContent = `${shotIndex + 1} из ${shots.length}`;
};
document.querySelectorAll('.shot').forEach((shot) => {
  shot.addEventListener('click', () => {
    shots = [...shot.closest('.show-media').querySelectorAll('.shot')];
    showShot(shots.indexOf(shot));
    viewer.showModal();
  });
});
viewer.querySelector('.viewer-prev').addEventListener('click', () => showShot(shotIndex - 1));
viewer.querySelector('.viewer-next').addEventListener('click', () => showShot(shotIndex + 1));
viewer.querySelector('.viewer-close').addEventListener('click', () => viewer.close());
viewer.addEventListener('click', (event) => {
  if (event.target === viewer) viewer.close();
});
viewer.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft') showShot(shotIndex - 1);
  if (event.key === 'ArrowRight') showShot(shotIndex + 1);
});
let touchX = null;
viewer.addEventListener('touchstart', (event) => { touchX = event.changedTouches[0].clientX; }, { passive: true });
viewer.addEventListener('touchend', (event) => {
  const dx = event.changedTouches[0].clientX - touchX;
  if (touchX !== null && Math.abs(dx) > 50) showShot(shotIndex + (dx < 0 ? 1 : -1));
  touchX = null;
});

/* Заголовок по словам: каждое слово выезжает из-под своей строки */
const splitWords = (el) => {
  const words = el.textContent.split(' ');
  el.setAttribute('aria-label', el.textContent);
  el.textContent = '';
  return words.map((word, i) => {
    const outer = document.createElement('span');
    const inner = document.createElement('span');
    outer.className = 'w';
    outer.setAttribute('aria-hidden', 'true');
    inner.textContent = word;
    outer.append(inner);
    el.append(outer, i < words.length - 1 ? ' ' : '');
    return inner;
  });
};

const initMotion = () => {
  const { gsap, ScrollTrigger } = window;
  if (!gsap || !ScrollTrigger || reducedMotion || window.matchMedia('print').matches) return;
  gsap.registerPlugin(ScrollTrigger);

  const words = splitWords(document.getElementById('hero-title'));
  gsap.timeline({ defaults: { ease: 'expo.out' } })
    .from(words, { yPercent: 115, duration: 1.1, stagger: 0.055 })
    .from('.hero-copy > :not(h1):not(.print-only)', { y: 22, autoAlpha: 0, duration: 0.8, stagger: 0.08 }, 0.45)
    .from('.scene-bar', { autoAlpha: 0, duration: 0.8 }, 0.7);

  gsap.utils.toArray('.case-media, .show-media').forEach((media) => {
    gsap.from(media, {
      clipPath: 'inset(12% 8% 12% 8% round 28px)',
      ease: 'none',
      scrollTrigger: { trigger: media, start: 'top 95%', end: 'top 45%', scrub: 0.5 },
    });
  });

  window.addEventListener('beforeprint', () => {
    ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
    gsap.set('.case-media, .show-media, .hero-copy > *, .scene-bar', { clearProps: 'all' });
  });
};
initMotion();
