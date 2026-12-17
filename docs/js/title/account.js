(function (global, document) {
  'use strict';

  function mount(card, mode, status) {
    var signup = mode === 'signup';
    var reset = mode === 'reset';
    var recovery = mode === 'recovery';
    var english = document.documentElement.lang === 'en';
    var password = card.querySelector('#password');
    var labels = {
      back: '‹ Back to title',
      heading: { login: 'Sign in', signup: 'Create account', reset: 'Reset password', recovery: 'Recovery code' }[mode],
      intro: {
        login: 'Sign in with the username you created in LIFE.',
        signup: 'Create an account to explore LIFE.',
        reset: 'You’ll need the recovery code you saved from My account.',
        recovery: 'Create a code you can use if you forget your password.'
      }[mode],
      username: 'Username',
      hint: '4–12 letters or digits. Usernames are case-insensitive.',
      code: 'Recovery code',
      password: reset ? 'New password' : recovery ? 'Current password' : 'Password',
      confirmation: 'Confirm password',
      submit: { login: 'Sign in', signup: 'Create account', reset: 'Change password', recovery: 'Create code' }[mode],
      alternate: signup ? 'Already have an account?' : 'New to LIFE?',
      alternateLink: signup || reset ? 'Sign in' : 'Create account',
      resetLink: 'Reset password with a recovery code',
      saveCode: 'This is the only time you can see this code. Save it somewhere safe.',
      usedOnce: 'This code can only reset your password once.',
      replaceCode: 'Creating a new code makes the previous code invalid.',
      ruleLength: password.minLength + '+ characters',
      ruleLetter: 'Letter',
      ruleNumber: 'Number',
      ruleSymbol: 'Symbol'
    };
    var notices = {
      registered: 'Account created. Sign in and create a recovery code from My account.',
      invalid: 'Check your username and password.',
      weak: 'Use at least ' + password.minLength + ' characters, including a letter, a number, and a symbol.',
      mismatch: 'The passwords do not match.',
      duplicate: 'That username is already in use. Choose a different one.',
      incorrect: 'Check your username and password.',
      limit: 'Too many attempts. Try again in a few minutes.',
      required: 'Sign in to enter the world map.',
      recoveryRequired: 'Sign in to create a recovery code.',
      badRecovery: 'Check your username and recovery code.',
      currentPassword: 'Check your current password.',
      reset: 'Password changed. Sign in with your new password.'
    };
    if (english) {
      card.querySelectorAll('[data-label]').forEach(function (element) {
        element.textContent = labels[element.dataset.label];
      });
      var notice = card.querySelector('.account-notice');
      if (notice) notice.textContent = notices[status];
    }

    card.querySelectorAll('[data-reveal]').forEach(function (button) {
      var field = card.querySelector('#' + button.dataset.reveal);
      function updateLabel() {
        var visible = field.type === 'text';
        var action = visible ? (english ? 'Hide' : '숨기기') : (english ? 'Show' : '보기');
        var label = field.labels[0].textContent;
        button.dataset.visible = String(visible);
        button.setAttribute('aria-label', english ? action + ' ' + label : label + ' ' + action);
      }
      button.addEventListener('click', function () {
        field.type = field.type === 'password' ? 'text' : 'password';
        updateLabel();
      });
      updateLabel();
      button.hidden = false;
    });

    if (!signup && !reset) return;
    var confirmation = card.querySelector('#confirmation');
    var rules = card.querySelectorAll('[data-rule]');
    var match = card.querySelector('#password-match');
    var weak = english ? notices.weak : '영문·숫자·특수문자를 넣어 ' + password.minLength + '자 이상 입력해 주세요.';
    var mismatch = english ? notices.mismatch : '비밀번호가 일치하지 않아요.';
    var matched = english ? 'Passwords match.' : '비밀번호가 일치해요.';

    function updateRequirements() {
      var value = password.value;
      var checks = {
        length: value.length >= password.minLength,
        letter: /[A-Za-z]/.test(value),
        number: /[0-9]/.test(value),
        symbol: /[\p{P}\p{S}]/u.test(value)
      };
      rules.forEach(function (rule) {
        rule.dataset.met = String(checks[rule.dataset.rule]);
      });
      password.setCustomValidity(value && !Object.values(checks).every(Boolean) ? weak : '');
      var same = Boolean(confirmation.value) && value === confirmation.value;
      confirmation.setCustomValidity(confirmation.value && !same ? mismatch : '');
      match.dataset.matched = String(same);
      match.textContent = confirmation.value ? (same ? matched : mismatch) : '';
    }

    password.addEventListener('input', updateRequirements);
    confirmation.addEventListener('input', updateRequirements);
    updateRequirements();
  }

  var LIFE = (global.LIFE = global.LIFE || {});
  LIFE.accountForm = { mount: mount };

  if (document.body.classList.contains('account-page')) {
    var card = document.querySelector('.account-card');
    mount(card, document.body.dataset.mode, document.body.dataset.status);
    document.title = 'LIFE ? ' + card.querySelector('.account-heading').textContent;
  }
})(window, document);
