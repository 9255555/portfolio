/* 轻松熊 2048 — 一个用最笨的写法做的小游戏
   棋盘用一维数组存 16 个数，0 表示空；每次移动把「行/列」拆出来、合并、再放回去。 */
(function () {
  'use strict';

  var SIZE = 4;
  var TARGET = 2048;
  var BEST_KEY = 'yz-desk-2048-best';

  var boardEl = document.getElementById('board');
  if (!boardEl) return;

  var scoreEl = document.getElementById('score');
  var bestEl = document.getElementById('best');
  var overlay = document.getElementById('overlay');
  var oTitle = document.getElementById('overlay-title');
  var oText = document.getElementById('overlay-text');
  var againBtn = document.getElementById('again');
  var keepBtn = document.getElementById('keep');
  var restartBtn = document.getElementById('restart');

  var cells = [];
  var cellsEl = [];
  var score = 0;
  var best = 0;
  var won = false;
  var over = false;

  try { best = parseInt(localStorage.getItem(BEST_KEY), 10) || 0; } catch (e) { best = 0; }
  bestEl.textContent = best;

  /* 画 16 个格子 */
  for (var i = 0; i < SIZE * SIZE; i++) {
    var d = document.createElement('div');
    d.className = 'cell';
    boardEl.appendChild(d);
    cellsEl.push(d);
  }

  function emptyIndexes() {
    var a = [];
    for (var i = 0; i < cells.length; i++) if (!cells[i]) a.push(i);
    return a;
  }

  function addRandom(fresh) {
    var e = emptyIndexes();
    if (!e.length) return;
    var idx = e[Math.floor(Math.random() * e.length)];
    cells[idx] = Math.random() < 0.9 ? 2 : 4;
    if (fresh) fresh.push(idx);
  }

  function render(fresh, merged) {
    for (var i = 0; i < cells.length; i++) {
      var cell = cellsEl[i];
      var v = cells[i];
      cell.innerHTML = '';
      if (!v) continue;

      var t = document.createElement('span');
      t.className = 'tile';
      t.setAttribute('data-v', String(v));
      t.textContent = String(v);
      if (fresh && fresh.indexOf(i) > -1) t.classList.add('is-new');
      if (merged && merged.indexOf(i) > -1) t.classList.add('is-merged');
      cell.appendChild(t);
    }
    scoreEl.textContent = score;
  }

  /* 方向 -> 每一行（列）里 4 个格子的下标，按「推过去」的顺序 */
  function lineIndexes(k, dir) {
    var idx = [];
    for (var i = 0; i < SIZE; i++) {
      if (dir === 'left') idx.push(k * SIZE + i);
      else if (dir === 'right') idx.push(k * SIZE + (SIZE - 1 - i));
      else if (dir === 'up') idx.push(i * SIZE + k);
      else idx.push((SIZE - 1 - i) * SIZE + k);
    }
    return idx;
  }

  function canMove() {
    if (emptyIndexes().length) return true;
    for (var r = 0; r < SIZE; r++) {
      for (var c = 0; c < SIZE; c++) {
        var v = cells[r * SIZE + c];
        if (c < SIZE - 1 && v === cells[r * SIZE + c + 1]) return true;
        if (r < SIZE - 1 && v === cells[(r + 1) * SIZE + c]) return true;
      }
    }
    return false;
  }

  function maxTile() {
    var m = 0;
    for (var i = 0; i < cells.length; i++) if (cells[i] > m) m = cells[i];
    return m;
  }

  function showOverlay(kind) {
    if (kind === 'win') {
      oTitle.textContent = '合成到 2048 了';
      oText.textContent = '小熊给你点了个赞。';
      againBtn.textContent = '重新开始';
      keepBtn.hidden = false;
    } else {
      oTitle.textContent = '这一步走不动了';
      oText.textContent = '这一局 ' + score + ' 分，要不要再来一次？';
      againBtn.textContent = '再来一局';
      keepBtn.hidden = true;
    }
    overlay.hidden = false;
  }

  function move(dir) {
    if (over) return;

    var merged = [];
    var moved = false;

    for (var k = 0; k < SIZE; k++) {
      var idx = lineIndexes(k, dir);
      var vals = [];
      for (var a = 0; a < idx.length; a++) if (cells[idx[a]]) vals.push(cells[idx[a]]);

      var out = [];
      var flags = [];
      for (var j = 0; j < vals.length; j++) {
        if (j < vals.length - 1 && vals[j] === vals[j + 1]) {
          out.push(vals[j] * 2);
          flags.push(true);
          score += vals[j] * 2;
          j++;
        } else {
          out.push(vals[j]);
          flags.push(false);
        }
      }

      for (var m = 0; m < SIZE; m++) {
        var nv = out[m] || 0;
        if (cells[idx[m]] !== nv) moved = true;
        cells[idx[m]] = nv;
        if (flags[m]) merged.push(idx[m]);
      }
    }

    if (!moved) return;

    var fresh = [];
    addRandom(fresh);

    if (score > best) {
      best = score;
      bestEl.textContent = best;
      try { localStorage.setItem(BEST_KEY, String(best)); } catch (e) {}
    }

    render(fresh, merged);

    if (!won && maxTile() >= TARGET) {
      won = true;
      showOverlay('win');
      return;
    }
    if (!canMove()) {
      over = true;
      showOverlay('over');
    }
  }

  function start() {
    cells = [];
    for (var i = 0; i < SIZE * SIZE; i++) cells.push(0);
    score = 0;
    won = false;
    over = false;
    overlay.hidden = true;
    keepBtn.hidden = true;
    againBtn.textContent = '再来一局';

    var fresh = [];
    addRandom(fresh);
    addRandom(fresh);
    render(fresh, []);
    boardEl.focus({ preventScroll: true });
  }

  /* ---------- 键盘 ---------- */
  var keyMap = {
    arrowleft: 'left', arrowright: 'right', arrowup: 'up', arrowdown: 'down',
    a: 'left', d: 'right', w: 'up', s: 'down'
  };

  document.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var key = String(e.key).toLowerCase();
    var dir = keyMap[key];
    if (!dir) return;
    if (!overlay.hidden) return;
    e.preventDefault();
    move(dir);
  });

  /* ---------- 触屏滑动 ---------- */
  var sx = 0, sy = 0, tracking = false;

  boardEl.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1) return;
    tracking = true;
    sx = e.touches[0].clientX;
    sy = e.touches[0].clientY;
  }, { passive: true });

  boardEl.addEventListener('touchmove', function (e) {
    if (tracking) e.preventDefault();
  }, { passive: false });

  boardEl.addEventListener('touchend', function (e) {
    if (!tracking) return;
    tracking = false;
    var t = e.changedTouches[0];
    var dx = t.clientX - sx;
    var dy = t.clientY - sy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 'right' : 'left');
    else move(dy > 0 ? 'down' : 'up');
  });

  boardEl.addEventListener('click', function () {
    boardEl.focus({ preventScroll: true });
  });

  /* ---------- 按钮 ---------- */
  restartBtn.addEventListener('click', start);
  againBtn.addEventListener('click', start);
  keepBtn.addEventListener('click', function () {
    overlay.hidden = true;
  });

  start();
})();
