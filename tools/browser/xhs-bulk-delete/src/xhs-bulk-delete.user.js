// ==UserScript==
// @name         小红书批量删除笔记
// @namespace    https://creator.xiaohongshu.com/
// @version      1.1.0
// @description  按关键词或直接批量删除笔记
// @author       TAB
// @match        https://creator.xiaohongshu.com/new/note-manager*
// @grant        none
// @run-at       document-idle
// @license      MIT
// ==/UserScript==

(function () {
  'use strict';

  const STYLE = `
    #xhs-bulk-delete-panel {
      position: fixed; top: 80px; right: 20px; z-index: 99999;
      background: #fff; border: 1px solid #e0e0e0; border-radius: 12px;
      padding: 16px; width: 300px;
      box-shadow: 0 4px 20px rgba(0,0,0,0.12);
      font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', sans-serif;
      font-size: 13px;
    }
    #xhs-bulk-delete-panel h3 {
      margin: 0 0 12px; font-size: 15px; font-weight: 600; color: #222;
    }
    #xhs-bulk-delete-panel textarea {
      width: 100%; height: 80px; border: 1px solid #ddd; border-radius: 8px;
      padding: 8px; font-size: 12px; resize: vertical;
      box-sizing: border-box; outline: none; color: #333; line-height: 1.6;
    }
    #xhs-bulk-delete-panel textarea:focus { border-color: #ff2442; }
    #xhs-bulk-delete-panel .hint { color: #999; font-size: 11px; margin: 4px 0 10px; }
    #xhs-bulk-delete-panel .mode-row {
      display: flex; align-items: center; gap: 6px; margin: 8px 0;
      font-size: 12px; color: #444; cursor: pointer; user-select: none;
    }
    #xhs-bulk-delete-panel .mode-row input { accent-color: #ff2442; }
    #xhs-bulk-delete-panel .btn-row { display: flex; gap: 8px; flex-wrap: wrap; }
    #xhs-bulk-delete-panel button {
      flex: 1; padding: 8px 0; border: none; border-radius: 8px;
      cursor: pointer; font-size: 13px; font-weight: 500; transition: opacity .2s;
      min-width: calc(50% - 4px);
    }
    #xhs-bulk-delete-panel button:hover { opacity: .85; }
    #btn-preview { background: #f5f5f5; color: #333; }
    #btn-start   { background: #ff2442; color: #fff; }
    #btn-delete-all { background: #d9001b; color: #fff; flex: 1 1 100%; }
    #btn-stop    { background: #ff8800; color: #fff; display: none; flex: 1 1 100%; }
    #xhs-bulk-delete-panel .log-box {
      margin-top: 10px; background: #fafafa; border: 1px solid #eee;
      border-radius: 8px; padding: 8px; max-height: 180px; overflow-y: auto;
      font-size: 11px; color: #555; line-height: 1.8;
    }
    .log-err  { color: #ff2442; }
    .log-ok   { color: #07c160; }
    .log-warn { color: #ff8800; }
    #xhs-bulk-delete-panel .progress {
      margin-top: 8px; font-size: 12px; color: #666; text-align: center;
    }
    #xhs-bulk-delete-panel .toggle-btn {
      position: absolute; top: 12px; right: 12px; cursor: pointer;
      color: #aaa; font-size: 16px; background: none; border: none;
      flex: unset; padding: 0; width: auto; min-width: unset;
    }
  `;

  const styleEl = document.createElement('style');
  styleEl.textContent = STYLE;
  document.head.appendChild(styleEl);

  const panel = document.createElement('div');
  panel.id = 'xhs-bulk-delete-panel';
  panel.innerHTML = `
    <h3>🗑️ 批量删除笔记</h3>
    <button class="toggle-btn" id="btn-collapse">－</button>
    <div id="panel-body">
      <textarea id="kw-input" placeholder="输入关键词，每行一个&#10;例：&#10;平潭蓝眼泪&#10;海鲜小白楼"></textarea>
      <label class="mode-row">
        <input type="checkbox" id="delete-all-mode">
        <span>直接删除全部笔记（忽略关键词）</span>
      </label>
      <div class="hint" id="mode-hint">⚠️ 标题包含任意关键词即会被删除，操作不可逆</div>
      <div class="btn-row">
        <button id="btn-preview">👁 预览</button>
        <button id="btn-start">🚀 按关键词删除</button>
        <button id="btn-delete-all">⚠️ 直接删除全部</button>
        <button id="btn-stop">⏹ 停止</button>
      </div>
      <div class="progress" id="progress-text"></div>
      <div class="log-box" id="log-box"></div>
    </div>
  `;
  document.body.appendChild(panel);

  const kwInput       = panel.querySelector('#kw-input');
  const deleteAllMode = panel.querySelector('#delete-all-mode');
  const modeHint      = panel.querySelector('#mode-hint');
  const btnPreview    = panel.querySelector('#btn-preview');
  const btnStart      = panel.querySelector('#btn-start');
  const btnDeleteAll  = panel.querySelector('#btn-delete-all');
  const btnStop       = panel.querySelector('#btn-stop');
  const logBox        = panel.querySelector('#log-box');
  const progressTxt   = panel.querySelector('#progress-text');
  const btnCollapse   = panel.querySelector('#btn-collapse');
  const panelBody     = panel.querySelector('#panel-body');

  let running  = false;
  let stopFlag = false;

  btnCollapse.addEventListener('click', () => {
    const collapsed = panelBody.style.display === 'none';
    panelBody.style.display = collapsed ? '' : 'none';
    btnCollapse.textContent = collapsed ? '－' : '＋';
  });

  deleteAllMode.addEventListener('change', () => {
    const all = deleteAllMode.checked;
    kwInput.disabled = all;
    modeHint.textContent = all
      ? '⚠️ 将删除当前列表中的全部笔记，操作不可逆！'
      : '⚠️ 标题包含任意关键词即会被删除，操作不可逆';
  });

  const delay = ms => new Promise(r => setTimeout(r, ms));

  function log(msg, cls = '') {
    const line = document.createElement('div');
    if (cls) line.className = cls;
    line.textContent = msg;
    logBox.appendChild(line);
    logBox.scrollTop = logBox.scrollHeight;
  }

  function getKeywords() {
    return kwInput.value.split('\n').map(s => s.trim()).filter(Boolean);
  }

  function matchesKeyword(title, keywords) {
    return keywords.some(kw => title.includes(kw));
  }

  function getNoteCards() {
    const newCards = [...document.querySelectorAll('.note-card')].filter(
      el => el.querySelector('.note-card__title, .info .title')
    );
    if (newCards.length) return newCards;
    return [...document.querySelectorAll('.note')];
  }

  function getNoteTitle(note) {
    const el = note.querySelector('.note-card__title, .info .title');
    return el ? el.textContent.trim() : '';
  }

  function getDeleteBtn(note) {
    return note.querySelector('.note-card__action-btn--del, .control.data-del');
  }

  function noteMatches(note, keywords, deleteAll) {
    if (deleteAll) return true;
    if (!keywords.length) return false;
    const title = getNoteTitle(note);
    return title && matchesKeyword(title, keywords);
  }

  function findFirstMatchNote(keywords, deleteAll) {
    for (const note of getNoteCards()) {
      if (note.dataset.xhsProcessing) continue;
      if (noteMatches(note, keywords, deleteAll)) return note;
    }
    return null;
  }

  function countMatchNotes(keywords, deleteAll) {
    return getNoteCards().filter(note => noteMatches(note, keywords, deleteAll)).length;
  }

  function getScrollContainer() {
    const content = document.querySelector('.notes-container .content');
    if (content) return content;

    const note = document.querySelector('.note-card, .note');
    if (note) {
      let el = note.parentElement;
      while (el && el !== document.body) {
        const style = getComputedStyle(el);
        if (/(auto|scroll)/.test(style.overflowY) && el.scrollHeight > el.clientHeight + 10) {
          return el;
        }
        el = el.parentElement;
      }
    }

    return document.scrollingElement || document.documentElement;
  }

  function scrollToLoadMore(container) {
    const cards = getNoteCards();
    if (cards.length) {
      cards[cards.length - 1].scrollIntoView({ block: 'end' });
    }
    if (container === document.documentElement || container === document.body) {
      window.scrollTo(0, document.body.scrollHeight);
    } else {
      container.scrollTop = container.scrollHeight;
    }
  }

  async function clickConfirmButton(timeout = 5000) {
    const selectors = [
      'button.confirm-btn',
      '.model-footer-confirm-btn',
      '.btn-footer-confirm',
      '.d-modal-footer .d-button-primary',
      '.d-modal-footer button:last-child',
    ];

    const start = Date.now();
    while (Date.now() - start < timeout) {
      for (const sel of selectors) {
        const btn = document.querySelector(sel);
        if (btn && btn.offsetParent !== null && !btn.disabled) {
          btn.click();
          await delay(800);
          return true;
        }
      }

      const dialog = document.querySelector('[role="dialog"], .d-modal');
      if (dialog) {
        const buttons = [...dialog.querySelectorAll('button')];
        const confirm = buttons.find(b => /确定|确认|删除/.test(b.textContent.trim()));
        if (confirm && confirm.offsetParent !== null && !confirm.disabled) {
          confirm.click();
          await delay(800);
          return true;
        }
      }

      await delay(100);
    }

    const cancelBtn = document.querySelector(
      '[role="dialog"] button:first-of-type, .d-modal-footer button:first-child, .model-footer-cancel-btn'
    );
    if (cancelBtn && cancelBtn.offsetParent !== null) cancelBtn.click();
    return false;
  }

  async function waitForListRefresh(prevCount, timeout = 4000) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      if (getNoteCards().length < prevCount) return;
      await delay(200);
    }
  }

  async function loadAllNotes() {
    log('📜 滚动加载全部笔记...');
    const container = getScrollContainer();
    let prevCount = 0;
    let stableRounds = 0;

    while (stableRounds < 3) {
      if (stopFlag) break;
      scrollToLoadMore(container);
      await delay(1500);
      const cur = getNoteCards().length;
      if (cur === prevCount) stableRounds++;
      else { stableRounds = 0; prevCount = cur; }
    }

    const first = getNoteCards()[0];
    if (first) first.scrollIntoView({ block: 'start' });
    else if (container !== document.documentElement) container.scrollTop = 0;
    await delay(600);
    log(`✅ 共加载 ${getNoteCards().length} 篇笔记`);
  }

  function previewMatches(deleteAll) {
    const keywords = getKeywords();
    if (!deleteAll && !keywords.length) {
      log('⚠️ 请先输入关键词，或勾选「直接删除全部」', 'log-warn');
      return;
    }

    logBox.innerHTML = '';
    const matched = getNoteCards()
      .map(n => getNoteTitle(n))
      .filter(title => deleteAll || (title && matchesKeyword(title, keywords)));

    if (!matched.length) {
      log('当前列表无匹配笔记', 'log-warn');
      return;
    }

    log(`🔍 匹配到 ${matched.length} 篇：`);
    matched.forEach((title, i) => log(`  ${i + 1}. ${title.slice(0, 28)}${title.length > 28 ? '...' : ''}`));
  }

  btnPreview.addEventListener('click', () => {
    previewMatches(deleteAllMode.checked);
  });

  btnStop.addEventListener('click', () => {
    stopFlag = true;
    log('⏹ 正在停止...', 'log-warn');
  });

  async function runDelete(deleteAll) {
    if (running) return;

    const keywords = getKeywords();
    if (!deleteAll && !keywords.length) {
      log('⚠️ 请先输入关键词', 'log-warn');
      return;
    }

    if (deleteAll && !confirm('确定要删除当前列表中的全部笔记吗？此操作不可恢复！')) {
      return;
    }

    running = true;
    stopFlag = false;
    logBox.innerHTML = '';
    btnStart.style.display = 'none';
    btnDeleteAll.style.display = 'none';
    btnStop.style.display = '';
    progressTxt.textContent = '';

    if (deleteAll) {
      log('🚀 开始直接删除全部笔记');
    } else {
      log(`🚀 开始删除，关键词：${keywords.join(' / ')}`);
    }

    await loadAllNotes();
    if (stopFlag) { finish(0); return; }

    const totalMatched = countMatchNotes(keywords, deleteAll);
    if (!totalMatched) {
      log('😕 未找到可删除的笔记', 'log-warn');
      finish(0);
      return;
    }
    log(`📋 共 ${totalMatched} 篇，逐条删除中...`);

    let deleted = 0;
    let failed = 0;
    let round = 0;

    while (!stopFlag) {
      const note = findFirstMatchNote(keywords, deleteAll);
      if (!note) break;

      round++;
      const title = getNoteTitle(note) || '(未知)';
      const prevNoteCount = getNoteCards().length;

      progressTxt.textContent = `进度：${deleted + failed} / ${totalMatched}`;
      note.scrollIntoView({ behavior: 'smooth', block: 'center' });
      await delay(500);

      const delBtn = getDeleteBtn(note);
      if (!delBtn) {
        log(`⚠️ [${round}] 找不到删除按钮，跳过`, 'log-warn');
        note.dataset.xhsProcessing = '1';
        failed++;
        continue;
      }

      log(`🗑 [${round}] 删除：${title.slice(0, 22)}${title.length > 22 ? '...' : ''}`);
      note.dataset.xhsProcessing = '1';
      delBtn.click();

      await delay(600);

      const confirmed = await clickConfirmButton(5000);
      if (confirmed) {
        log('  ✅ 删除成功', 'log-ok');
        deleted++;
        await waitForListRefresh(prevNoteCount, 3000);
        await delay(800);
      } else {
        log('  ❌ 确认弹窗超时，跳过', 'log-err');
        failed++;
        await delay(500);
      }
    }

    finish(deleted, failed);
  }

  btnStart.addEventListener('click', () => runDelete(false));
  btnDeleteAll.addEventListener('click', () => runDelete(true));

  function finish(deleted, failed = 0) {
    running = false;
    btnStart.style.display = '';
    btnDeleteAll.style.display = '';
    btnStop.style.display = 'none';
    progressTxt.textContent = `完成：删除 ${deleted} 篇 / 失败 ${failed} 篇`;
    log(`\n🎉 完成！成功 ${deleted} 篇，跳过 ${failed} 篇`, 'log-ok');
  }

})();
