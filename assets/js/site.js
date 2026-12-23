/* 梓涵的桌面 — 交互脚本（保持克制，只做必要的几件事） */
(function () {
  'use strict';

  /* ---------- 1. 元素淡入 ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && reveals.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });

    reveals.forEach(function (el, i) {
      el.style.transitionDelay = (i % 4) * 70 + 'ms';
      io.observe(el);
    });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* 兜底：个别环境 IntersectionObserver 不触发，加载后首屏内的元素直接显示 */
  window.addEventListener('load', function () {
    setTimeout(function () {
      reveals.forEach(function (el) {
        if (el.classList.contains('is-in')) return;
        var r = el.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) el.classList.add('is-in');
      });
    }, 350);
  });

  /* ---------- 2. 作品筛选 ---------- */
  var filters = document.querySelectorAll('.filter');
  var cards = document.querySelectorAll('[data-cat]');
  filters.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var key = btn.getAttribute('data-filter');
      filters.forEach(function (b) { b.classList.toggle('is-on', b === btn); });
      cards.forEach(function (card) {
        var match = key === 'all' || card.getAttribute('data-cat').indexOf(key) > -1;
        card.style.display = match ? '' : 'none';
      });
    });
  });

  /* ---------- 3. 作品详情切换 ---------- */
  var panels = document.querySelectorAll('[data-work]');
  if (panels.length) {
    var key = new URLSearchParams(location.search).get('w');
    var target = key ? document.querySelector('[data-work="' + key + '"]') : null;
    if (target) {
      panels.forEach(function (p) { p.hidden = p !== target; });
      var t = target.getAttribute('data-title');
      if (t) document.title = t + ' · 梓涵的桌面';
    }
  }

  /* ---------- 4. 留言表单（含草稿与兜底） ---------- */
  var form = document.querySelector('#contact-form');
  var toast = document.querySelector('.toast');
  var DRAFT_KEY = 'yzh-msg-draft';
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('is-on');
    setTimeout(function () { toast.classList.remove('is-on'); }, 3600);
  }

  function readDraft() {
    try { return JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null'); } catch (e) { return null; }
  }
  function writeDraft(data) {
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(data)); } catch (e) {}
  }

  if (form) {
    var nameEl = form.querySelector('#name');
    var mailEl = form.querySelector('#mail');
    var msgEl  = form.querySelector('#msg');

    /* 上次没发出去的内容，进来先填回去 */
    var draft = readDraft();
    if (draft && !nameEl.value && !msgEl.value) {
      nameEl.value = draft.name || '';
      mailEl.value = draft.mail || '';
      msgEl.value  = draft.msg  || '';
      if (draft.name || draft.msg) showToast('上次没发出去的内容，已经帮你填回来了');
    }

    /* 边写边存，避免点提交后邮件客户端没反应、内容白写 */
    var saveTimer = null;
    function saveDraft() {
      writeDraft({ name: nameEl.value, mail: mailEl.value, msg: msgEl.value });
    }
    [nameEl, mailEl, msgEl].forEach(function (el) {
      el.addEventListener('input', function () {
        clearTimeout(saveTimer);
        saveTimer = setTimeout(saveDraft, 400);
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = nameEl.value.trim();
      var mail = mailEl.value.trim();
      var msg = msgEl.value.trim();

      if (!name || !msg) {
        showToast('名字和想说的话，还差一点点');
        (name ? msgEl : nameEl).focus();
        return;
      }

      saveDraft();

      var body = '你好杨梓涵，我是 ' + name + (mail ? '（' + mail + '）' : '') + '。\n\n' + msg;
      var href = 'mailto:2761562422@qq.com?subject=' +
        encodeURIComponent('来自作品集的留言 · ' + name) +
        '&body=' + encodeURIComponent(body);

      showToast('内容已装进邮件，也在本地存了草稿；没弹出邮件就点下面的复制邮箱');
      setTimeout(function () {
        try { location.href = href; } catch (err) {}
      }, 700);
    });
  }

  /* 4b. 复制邮箱（邮件客户端不可用时的备用通道） */
  var copyBtn = document.querySelector('#copy-mail');
  var mailText = document.querySelector('#mail-text');
  if (copyBtn && mailText) {
    copyBtn.addEventListener('click', function () {
      var text = mailText.textContent.trim();
      function ok() { showToast('邮箱已复制：' + text); }
      function fallback() {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); ok(); }
        catch (err) { showToast('复制失败，手动记一下：' + text); }
        document.body.removeChild(ta);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(ok, fallback);
      } else {
        fallback();
      }
    });
  }

  /* ---------- 5. 页脚年份 ---------- */
  var yearEl = document.querySelector('[data-year]');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- 6. 详情页：作品完整链接 ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('[data-app-url]'), function (el) {
    var path = el.getAttribute('data-app-url');
    var base = location.origin && location.origin !== 'null' ? location.origin : '';
    var sc = '';
    try { sc = new URLSearchParams(location.search).get('sharecode') || ''; } catch (e) {}
    el.textContent = base + location.pathname.replace(/[^/]*$/, '') + path + (sc ? '?sharecode=' + sc : '');
  });
})();
