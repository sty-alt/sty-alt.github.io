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
/* Метка вверху страницы вместо чтения scrollY: чтение на каждом шаге прокрутки пересчитывает стили */
const topMark = document.createElement('i');
topMark.className = 'top-mark';
topMark.setAttribute('aria-hidden', 'true');
document.body.prepend(topMark);
new IntersectionObserver(([entry]) => header.classList.toggle('is-solid', !entry.isIntersecting)).observe(topMark);

/* Фильтр списка работ */
const chips = document.querySelectorAll('.chip');
const works = document.querySelectorAll('#work-list li');
const nameWorks = (on) => works.forEach((item, i) => { item.style.viewTransitionName = on ? `work-${i}` : ''; });

const applyFilter = (filter) => {
  works.forEach((item) => {
    item.hidden = filter !== 'all' && item.dataset.kind !== filter;
  });
};

chips.forEach((chip) => {
  chip.addEventListener('click', () => {
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
    const run = () => applyFilter(chip.dataset.filter);
    if (document.startViewTransition && !reducedMotion) {
      nameWorks(true);
      document.startViewTransition(run).finished.finally(() => nameWorks(false));
    } else run();
  });
});

window.addEventListener('beforeprint', () => works.forEach((item) => { item.hidden = false; }));
document.getElementById('year').textContent = new Date().getFullYear();

/* Наклон скриншотов за курсором */
const initTilt = (box) => {
  let rect = null;
  let frame = 0;
  let point = null;
  const paint = () => {
    frame = 0;
    if (!rect) return;
    box.style.setProperty('--ry', `${(((point.x - rect.left) / rect.width - 0.5) * 7).toFixed(2)}deg`);
    box.style.setProperty('--rx', `${(-((point.y - rect.top) / rect.height - 0.5) * 6).toFixed(2)}deg`);
  };
  box.addEventListener('pointermove', (event) => {
    if (!rect) {
      rect = box.getBoundingClientRect();
      box.classList.add('is-tilting');
      window.addEventListener('scroll', reset, { passive: true, once: true });
    }
    point = { x: event.clientX, y: event.clientY };
    if (!frame) frame = requestAnimationFrame(paint);
  });
  const reset = () => {
    if (!rect) return;
    rect = null;
    box.classList.remove('is-tilting');
    box.style.setProperty('--ry', '0deg');
    box.style.setProperty('--rx', '0deg');
  };
  box.addEventListener('pointerleave', reset);
};
if (finePointer && !reducedMotion) document.querySelectorAll('[data-tilt]').forEach(initTilt);

/* Живые схемы двигаются, только пока их видно */
const vizWatcher = new IntersectionObserver((entries) => {
  entries.forEach(({ target, isIntersecting }) => target.classList.toggle('is-seen', isIntersecting));
});
document.querySelectorAll('.viz').forEach((viz) => vizWatcher.observe(viz));

/* Переход по ссылке внутри страницы: на время прокрутки считаем все блоки точно, иначе промахнёмся */
const root = document.documentElement;
let jumpTimer = 0;
const endJump = () => { clearTimeout(jumpTimer); root.classList.remove('is-jumping'); };
document.addEventListener('click', (event) => {
  if (!event.target.closest('a[href^="#"]')) return;
  root.classList.add('is-jumping');
  clearTimeout(jumpTimer);
  jumpTimer = setTimeout(endJump, 2500);
  window.addEventListener('scrollend', endJump, { once: true });
});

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
/* Следующая сцена грузится заранее, чтобы смена шла без паузы */
const warmScene = (video) => {
  if (video.src || sceneHeld) return;
  video.preload = 'auto';
  video.src = `${video.dataset.src}${sceneSuffix}.mp4`;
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
    tab.classList.remove('is-moving');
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
    if (!video.duration || !video.classList.contains('is-on')) return;
    const part = video.currentTime / video.duration;
    if (part > 0.01) sceneTabs[i].classList.add('is-moving');
    sceneTabs[i].style.setProperty('--p', part);
    if (part > 0.4) warmScene(scenes[(i + 1) % scenes.length]);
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
    if (video.paused) { video.dataset.asked = '1'; playVideo(video); }
    else video.pause();
  });
});
/* Играет одно видео, самое заметное на экране. Соседнее грузится заранее,
   а те, что промелькнули при быстрой прокрутке, не грузятся совсем. */
if ('IntersectionObserver' in window && !reducedMotion) {
  const seen = new Map();
  let timer = 0;
  const settle = () => {
    timer = 0;
    const [best] = [...seen].filter(([video, part]) => part >= 0.35 && !video.dataset.held).sort((x, y) => y[1] - x[1])[0] || [];
    videos.forEach((video) => { if (video !== best && !video.paused && !video.dataset.asked) video.pause(); });
    if (!best) return;
    if (best.paused) playVideo(best);
    const next = videos[[...videos].indexOf(best) + 1];
    if (next && next.preload === 'none' && !navigator.connection?.saveData) {
      const warm = () => { next.preload = 'auto'; };
      if (best.readyState > 3) warm();
      else best.addEventListener('canplaythrough', warm, { once: true });
    }
  };
  const watcher = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting, intersectionRatio }) => {
      seen.set(target, isIntersecting ? intersectionRatio : 0);
      if (!isIntersecting) { delete target.dataset.asked; target.pause(); }
    });
    clearTimeout(timer);
    timer = setTimeout(settle, 140);
  }, { threshold: [0, 0.35, 0.7, 1] });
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
    inner.style.setProperty('--i', i);
    outer.append(inner);
    el.append(outer, i < words.length - 1 ? ' ' : '');
    return inner;
  });
};

if (!reducedMotion && !window.matchMedia('print').matches) splitWords(document.getElementById('hero-title'));
