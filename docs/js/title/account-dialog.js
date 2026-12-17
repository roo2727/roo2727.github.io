(function (global, document) {
  'use strict';

  const LIFE = global.LIFE;
  const dialog = document.getElementById('account-dialog');
  if (!dialog || typeof dialog.showModal !== 'function') return;

  const panel = dialog.querySelector('.account-dialog__card');
  const content = dialog.querySelector('.account-dialog__content');
  const status = dialog.querySelector('.account-dialog__status');
  const close = dialog.querySelector('.account-dialog__close');
  const routes = new Set(['/login', '/signup', '/reset', '/recovery']);
  const reducedMotion = global.matchMedia('(prefers-reduced-motion: reduce)');
  let opener;
  let pending;
  let heightAnimation;
  let viewAnimation;

  function announce(key, quietly = false) {
    status.classList.toggle('visually-hidden', quietly);
    status.hidden = !key;
    status.textContent = key ? LIFE.i18n.t(key) : '';
  }

  function dismiss(force = false) {
    if (pending?.submitting && !force) return;
    pending?.controller.abort();
    pending = null;
    heightAnimation?.cancel();
    viewAnimation?.cancel();
    panel.classList.remove('is-resizing');
    close.disabled = false;
    dialog.close();
    content.replaceChildren();
    announce();
    const target = opener?.isConnected ? opener : document.querySelector('.account-menu summary');
    target?.focus({ preventScroll: true });
  }

  async function renderCard(page, card, request, fields) {
    const mode = page.body.dataset.mode;
    const hadContent = content.hasChildNodes();
    const changingMode = hadContent && content.dataset.mode !== mode;
    const animate = hadContent && !reducedMotion.matches;
    const username = card.querySelector('#username');
    if (username) username.value = fields?.get('username') ?? content.querySelector('#username')?.value ?? '';

    if (changingMode && animate) {
      viewAnimation?.cancel();
      const fade = content.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 110, fill: 'forwards' });
      viewAnimation = fade;
      await fade.finished.catch(() => {});
      if (pending !== request) return;
      fade.cancel();
    }

    const previousHeight = panel.offsetHeight;
    heightAnimation?.cancel();
    panel.classList.remove('is-resizing');
    announce();
    content.replaceChildren(...card.childNodes);
    content.dataset.mode = mode;
    LIFE.accountForm.mount(content, mode, page.body.dataset.status);
    panel.scrollTop = 0;
    const nextHeight = panel.offsetHeight;

    if (animate && previousHeight !== nextHeight) {
      const resize = panel.animate([{ height: `${previousHeight}px` }, { height: `${nextHeight}px` }], {
        duration: 340, easing: 'cubic-bezier(.22,.72,.28,1)'
      });
      heightAnimation = resize;
      panel.classList.add('is-resizing');
      resize.finished.then(() => {
        if (heightAnimation === resize) panel.classList.remove('is-resizing');
      }, () => {});
    }
    if (changingMode && animate) {
      viewAnimation = content.animate([
        { opacity: 0, transform: 'translateY(5px)' },
        { opacity: 1, transform: 'none' }
      ], { duration: 270, easing: 'ease-out' });
    }

    const heading = content.querySelector('.account-heading');
    const focus = content.querySelector('.account-notice') || heading;
    dialog.setAttribute('aria-label', heading.textContent);
    focus.tabIndex = -1;
    focus.focus({ preventScroll: true });
  }

  async function load(url, fields) {
    if (pending) return;
    const request = { controller: new AbortController(), submitting: Boolean(fields) };
    pending = request;
    close.disabled = request.submitting;
    const previousForm = content.querySelector('form');
    if (previousForm) previousForm.inert = true;
    announce(request.submitting ? 'account.working' : 'account.loading', content.hasChildNodes());
    const timeout = global.setTimeout(() => request.controller.abort(), 12000);

    try {
      const response = await fetch(url, {
        method: fields ? 'POST' : 'GET',
        body: fields,
        credentials: 'same-origin',
        signal: request.controller.signal
      });
      const destination = new URL(response.url);
      if (pending !== request) return;
      if (!response.ok || destination.origin !== global.location.origin) throw new Error('Account request failed');

      if (destination.pathname === '/pages/lobby.html') {
        dismiss(true);
        LIFE.transition.go(destination.href);
        return;
      }

      const page = new DOMParser().parseFromString(await response.text(), 'text/html');
      if (pending !== request) return;

      if (destination.pathname === '/' || destination.pathname === '/index.html') {
        const currentAccount = document.querySelector('.account-links, .account-menu');
        const nextAccount = page.querySelector('.account-links, .account-menu');
        if (!currentAccount || !nextAccount) throw new Error('Account menu missing');
        currentAccount.replaceWith(nextAccount);
        LIFE.i18n.translate(document);
        dismiss(true);
        return;
      }

      const card = page.querySelector('.account-card');
      if (!card || !routes.has(destination.pathname)) throw new Error('Account form missing');
      await renderCard(page, card, request, fields);
    } catch {
      if (pending === request) {
        announce(request.submitting ? 'account.tryAgain' : 'account.unavailable');
        status.tabIndex = -1;
        status.focus();
      }
    } finally {
      global.clearTimeout(timeout);
      if (pending === request) {
        pending = null;
        close.disabled = false;
        if (previousForm) previousForm.inert = false;
      }
    }
  }

  function open(url, trigger) {
    if (!dialog.open) {
      opener = trigger;
      dialog.setAttribute('aria-label', LIFE.i18n.t('account.dialog'));
      dialog.showModal();
      close.focus({ preventScroll: true });
    }
    void load(url);
  }

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    if (!link || event.defaultPrevented || event.button !== 0 || event.altKey ||
        event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (!link.closest('.account-links, .account-menu, .account-dialog')) return;
    const url = new URL(link.href);
    if (url.origin !== global.location.origin || !routes.has(url.pathname)) return;
    event.preventDefault();
    open(url, link);
  });

  dialog.addEventListener('submit', (event) => {
    event.preventDefault();
    if (pending) return;
    const form = event.target;
    void load(form.action, new URLSearchParams(new FormData(form)));
  });
  close.addEventListener('click', () => dismiss());
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    dismiss();
  });
  let pressedBackdrop = false;
  dialog.addEventListener('pointerdown', (event) => { pressedBackdrop = event.target === dialog; });
  dialog.addEventListener('click', (event) => {
    if (pressedBackdrop && event.target === dialog) dismiss();
    pressedBackdrop = false;
  });

  LIFE.accountDialog = { open };
})(window, document);
