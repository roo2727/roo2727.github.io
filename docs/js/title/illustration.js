/**
 * LIFE — illustration.js
 * js/config/illustration.js 의 설정을 읽어 우측 일러스트 레이어를 만든다.
 * HTML의 미리보기를 먼저 표시하고, 현재 테마의 원본부터 불러온다.
 */
(function (global, doc) {
  'use strict';

  var LIFE = global.LIFE;

  function buildMedia(conf) {
    var el;
    if (conf.type === 'video') {
      el = doc.createElement('video');
      el.muted = true;
      el.loop = true;
      el.playsInline = true;
      el.setAttribute('muted', '');
      el.setAttribute('playsinline', '');
      if (conf.poster) el.poster = conf.poster;
    } else {
      el = doc.createElement('img');
      el.alt = '';
      el.decoding = 'async';
    }
    el.className = 'illustration__media';
    if (conf.fit) el.style.objectFit = conf.fit;
    if (conf.position) el.style.objectPosition = conf.position;
    return el;
  }

  function mount(container) {
    var config = (LIFE.config && LIFE.config.illustration) || {};
    var reduceMotion = global.matchMedia('(prefers-reduced-motion: reduce)');
    var layers = [];

    LIFE.theme.THEMES.forEach(function (variant) {
      var conf = config[variant];
      if (!conf || !conf.src || conf.type === 'none') return;

      var layer = doc.createElement('div');
      layer.className = 'illustration__layer motion-' + (conf.motion || 'none');
      layer.setAttribute('data-variant', variant);

      var media = buildMedia(conf);
      if (media.tagName === 'IMG') layer.classList.add('illustration__full');
      layer.appendChild(media);
      container.appendChild(layer);
      layers.push({ el: media, layer: layer, variant: variant, src: conf.src });
    });

    // 영상은 현재 테마의 것만 재생하고, 모션 감소 시에는 정지
    function syncTheme() {
      var theme = LIFE.theme.get();
      layers.forEach(function (item) {
        var current = item.variant === theme;
        if (current && !item.el.hasAttribute('src')) {
          if (item.el.tagName === 'IMG') {
            var reveal = function () {
              if (item.el.naturalWidth) item.layer.classList.add('is-decoded');
            };
            item.el.fetchPriority = 'high';
            if (!item.el.decode) item.el.addEventListener('load', reveal, { once: true });
            item.el.src = item.src;
            if (item.el.decode) item.el.decode().then(reveal, reveal);
          } else {
            item.el.src = item.src;
          }
        }
        if (item.el.tagName !== 'VIDEO') return;
        if (current && !reduceMotion.matches) {
          var p = item.el.play();
          if (p && p.catch) p.catch(function () { /* 자동 재생 차단 시 무시 */ });
        } else {
          item.el.pause();
        }
      });
    }

    doc.addEventListener('life:themechange', syncTheme);
    if (reduceMotion.addEventListener) reduceMotion.addEventListener('change', syncTheme);
    syncTheme();
  }

  LIFE.illustration = { mount: mount };
})(window, document);
