/* CliniQ Theme Manager & Dynamic Favicon */
(function () {
  var STORAGE_KEY = 'cliniq.theme';

  var THEME_OPTIONS = [
    { value: 'light', label: 'Light', hint: 'Default', accent: '#2161A8', surface: '#FFFFFF', dark: false },
    { value: 'dark', label: 'Dark', hint: 'Low light', accent: '#1B7385', surface: '#141922', dark: true },
    { value: 'warm', label: 'Warm', hint: 'Reduced glare', accent: '#755330', surface: '#EAE6D7', dark: false },
    { value: 'forest', label: 'Forest', hint: 'Deep green', accent: '#17855A', surface: '#12211A', dark: true },
    { value: 'mint', label: 'Mint', hint: 'Fresh green', accent: '#178A57', surface: '#F1FBF6', dark: false },
    { value: 'rose', label: 'Rose', hint: 'Soft pink', accent: '#B01E56', surface: '#FFF5F8', dark: false },
    { value: 'violet', label: 'Violet', hint: 'Purple', accent: '#7130C2', surface: '#F7F4FE', dark: false },
    { value: 'ocean', label: 'Ocean', hint: 'Cool cyan', accent: '#1A7C9B', surface: '#F0FAFD', dark: false },
    { value: 'amber', label: 'Amber', hint: 'Warm gold', accent: '#8E5B10', surface: '#FEFAF0', dark: false },
    { value: 'indigo', label: 'Indigo', hint: 'Deep indigo', accent: '#4E4BC7', surface: '#14152E', dark: true }
  ];

  var THEME_NAMES = THEME_OPTIONS.map(function (o) { return o.value; });
  var OPTION_MAP = {};
  THEME_OPTIONS.forEach(function (o) { OPTION_MAP[o.value] = o; });

  var faviconCache = {};
  var masksPromise = null;

  function adjustHex(hex, ratio) {
    var clean = hex.replace('#', '');
    if (clean.length !== 6) return hex;
    var r = parseInt(clean.slice(0, 2), 16);
    var g = parseInt(clean.slice(2, 4), 16);
    var b = parseInt(clean.slice(4, 6), 16);
    function ch(v) {
      var next = ratio < 0 ? v * (1 + ratio) : v + (255 - v) * ratio;
      return Math.max(0, Math.min(255, Math.round(next))).toString(16).padStart(2, '0');
    }
    return '#' + ch(r) + ch(g) + ch(b);
  }

  function loadImg(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = reject;
      img.src = src;
    });
  }

  function getMasks() {
    if (!masksPromise) {
      masksPromise = Promise.all([
        loadImg('/static/logos/cliniq-mark-deep.png'),
        loadImg('/static/logos/cliniq-mark-primary.png'),
        loadImg('/static/logos/cliniq-mark-accent.png')
      ]);
    }
    return masksPromise;
  }

  function updateFavicon(theme) {
    var opt = OPTION_MAP[theme] || THEME_OPTIONS[0];
    if (faviconCache[theme]) {
      setFaviconHref(faviconCache[theme]);
      return;
    }
    getMasks().then(function (masks) {
      var size = 64;
      var canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      var ctx = canvas.getContext('2d');
      var scratch = document.createElement('canvas');
      scratch.width = size;
      scratch.height = size;
      var sctx = scratch.getContext('2d');
      if (!ctx || !sctx) return;

      var colors = [
        adjustHex(opt.accent, opt.dark ? 0.18 : -0.25),
        opt.accent,
        '#F59E0B'
      ];
      masks.forEach(function (mask, idx) {
        sctx.globalCompositeOperation = 'source-over';
        sctx.clearRect(0, 0, size, size);
        sctx.drawImage(mask, 0, 0, size, size);
        sctx.globalCompositeOperation = 'source-in';
        sctx.fillStyle = colors[idx];
        sctx.fillRect(0, 0, size, size);
        ctx.drawImage(scratch, 0, 0);
      });
      var url = canvas.toDataURL('image/png');
      faviconCache[theme] = url;
      setFaviconHref(url);
    }).catch(function () {});
  }

  function setFaviconHref(dataUrl) {
    document.querySelectorAll('link[rel="icon"]').forEach(function (el) {
      el.type = 'image/png';
      el.removeAttribute('sizes');
      el.href = dataUrl;
    });
  }

  function currentTheme() {
    try {
      var stored = localStorage.getItem(STORAGE_KEY);
      if (OPTION_MAP[stored]) return stored;
    } catch (e) {}
    return 'light';
  }

  function applyTheme(theme) {
    var opt = OPTION_MAP[theme] || THEME_OPTIONS[0];
    var root = document.documentElement;
    THEME_NAMES.forEach(function (t) { root.classList.remove(t); });
    root.classList.add(opt.value);
    root.classList.toggle('dark', opt.dark);
    root.style.colorScheme = opt.dark ? 'dark' : 'light';

    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', opt.accent);

    var dot = document.getElementById('themeCurrentDot');
    if (dot) {
      dot.style.backgroundImage = 'linear-gradient(135deg, ' + opt.accent + ' 0 50%, ' + opt.surface + ' 50% 100%)';
    }
    var trigger = document.getElementById('themeTrigger');
    if (trigger) {
      trigger.setAttribute('aria-label', 'Theme: ' + opt.label);
      trigger.setAttribute('title', 'Theme: ' + opt.label);
    }

    document.querySelectorAll('.swatch-btn').forEach(function (btn) {
      var active = btn.getAttribute('data-theme') === opt.value;
      btn.classList.toggle('is-selected', active);
      btn.setAttribute('aria-checked', active ? 'true' : 'false');
      var badge = btn.querySelector('.swatch-check');
      if (badge) badge.hidden = !active;
    });

    updateFavicon(opt.value);
  }

  function selectTheme(theme) {
    if (!OPTION_MAP[theme]) return;
    try { localStorage.setItem(STORAGE_KEY, theme); } catch (e) {}
    applyTheme(theme);
  }

  function buildSwatches() {
    var grid = document.getElementById('themeSwatchGrid');
    if (!grid) return;
    grid.innerHTML = '';
    THEME_OPTIONS.forEach(function (opt) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'swatch-btn';
      btn.setAttribute('role', 'radio');
      btn.setAttribute('data-theme', opt.value);
      btn.setAttribute('aria-label', opt.label + ' theme');
      btn.setAttribute('title', opt.hint);

      var chip = document.createElement('span');
      chip.className = 'swatch-chip';
      chip.setAttribute('aria-hidden', 'true');
      chip.style.backgroundImage = 'linear-gradient(135deg, ' + opt.accent + ' 0 50%, ' + opt.surface + ' 50% 100%)';

      var checkWrap = document.createElement('span');
      checkWrap.className = 'swatch-check';
      checkWrap.hidden = true;
      var badge = document.createElement('span');
      badge.className = 'swatch-check-badge';
      badge.style.backgroundColor = opt.accent;
      badge.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
      checkWrap.appendChild(badge);
      chip.appendChild(checkWrap);

      var lbl = document.createElement('span');
      lbl.className = 'swatch-label';
      lbl.textContent = opt.label;

      btn.appendChild(chip);
      btn.appendChild(lbl);
      btn.addEventListener('click', function () {
        selectTheme(opt.value);
        closePopover();
      });
      grid.appendChild(btn);
    });
  }

  function closePopover() {
    var pop = document.getElementById('themePopover');
    var trigger = document.getElementById('themeTrigger');
    if (pop) pop.hidden = true;
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
  }

  document.addEventListener('DOMContentLoaded', function () {
    buildSwatches();
    applyTheme(currentTheme());

    var trigger = document.getElementById('themeTrigger');
    var pop = document.getElementById('themePopover');
    if (trigger && pop) {
      trigger.addEventListener('click', function (e) {
        e.stopPropagation();
        var nextHidden = !pop.hidden;
        pop.hidden = nextHidden;
        trigger.setAttribute('aria-expanded', nextHidden ? 'false' : 'true');
      });

      document.addEventListener('click', function (e) {
        if (!pop.hidden && !pop.contains(e.target) && !trigger.contains(e.target)) {
          closePopover();
        }
      });

      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !pop.hidden) {
          closePopover();
          trigger.focus();
        }
      });
    }

    var navBtn = document.getElementById('mobileNavToggle');
    var navMenu = document.getElementById('bannerNav');
    if (navBtn && navMenu) {
      navBtn.addEventListener('click', function () {
        var open = navMenu.classList.toggle('is-open');
        navBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    }

    window.addEventListener('storage', function (e) {
      if (e.key === STORAGE_KEY && OPTION_MAP[e.newValue]) {
        applyTheme(e.newValue);
      }
    });
  });
})();
