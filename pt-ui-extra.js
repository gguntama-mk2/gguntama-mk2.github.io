
(() => {
  'use strict';

  if (window.PTUIExtra) return;

  // ========================================
  // UI_Standard03：表示状態の保存・復元
  // ========================================

  const PREFIX = 'pt-ui-view-v1:';
  const TTL = 8 * 60 * 60 * 1000;
  const MAX = 32768;

  const validScope = scope =>
    /^(pc|sp):(vs|stats|sheet|combo|punish|update|gallery|glossary|players|tournaments|stage)$/
      .test(scope);

  const state = Object.freeze({
    save(scope, data, clean) {
      if (!validScope(scope) ||
          typeof clean !== 'function') return false;

      try {
        const value = clean(data);
        if (!value || typeof value !== 'object')
          return false;

        const raw = JSON.stringify({
          v: 1,
          t: Date.now(),
          state: value
        });

        if (raw.length > MAX) return false;

        sessionStorage.setItem(PREFIX + scope, raw);
        return true;
      } catch {
        return false;
      }
    },

    load(scope, clean) {
      if (!validScope(scope) ||
          typeof clean !== 'function') return null;

      try {
        const key = PREFIX + scope;
        const raw = sessionStorage.getItem(key);

        if (!raw) return null;

        const data = raw.length <= MAX
          ? JSON.parse(raw) : null;

        if (!data || data.v !== 1 ||
            !Number.isFinite(data.t) ||
            Date.now() - data.t < 0 ||
            Date.now() - data.t > TTL) {
          sessionStorage.removeItem(key);
          return null;
        }

        return clean(data.state) || null;
      } catch {
        return null;
      }
    },

    clear(scope) {
      if (!validScope(scope)) return;
      try {
        sessionStorage.removeItem(PREFIX + scope);
      } catch {}
    },

    clearAll() {
      try {
        for (let i = sessionStorage.length - 1;
             i >= 0; i--) {
          const key = sessionStorage.key(i);

          if (key?.startsWith(PREFIX)) {
            sessionStorage.removeItem(key);
          }
        }
      } catch {}
    }
  });

  // ========================================
  // UI_Standard04：並び替え・展開
  // ========================================

  const collator = new Intl.Collator('en', {
    numeric: true,
    sensitivity: 'base'
  });

  function sortRows(rows, get, st, kind, tie = () => 0) {
    if (!['number', 'text'].includes(kind))
      throw new TypeError('kind');

    const missing = v => kind === 'number'
      ? !Number.isFinite(v)
      : typeof v !== 'string' || !v.trim();

    const dir = st.d === 'desc' ? -1 : 1;

    return rows
      .map((row, i) => ({
        row, i, v: get(row, st.k)
      }))
      .sort((a, b) => {
        const ma = missing(a.v);
        const mb = missing(b.v);

        if (ma !== mb) return ma ? 1 : -1;

        if (!ma) {
          const c = kind === 'number'
            ? (a.v < b.v ? -1 : a.v > b.v ? 1 : 0)
            : collator.compare(a.v, b.v);

          if (c) return c * dir;
        }

        return tie(a.row, b.row) || a.i - b.i;
      })
      .map(x => x.row);
  }

  function nextSort(st, key, defaults) {
    if (!Object.prototype.hasOwnProperty.call(
      defaults, key
    )) return st;

    return {
      k: key,
      d: st.k === key
        ? (st.d === 'asc' ? 'desc' : 'asc')
        : (defaults[key] === 'asc' ? 'asc' : 'desc')
    };
  }

  function setExpanded(ids, visibleIds, open) {
    const result = new Set(ids);

    for (const id of visibleIds) {
      if (open) result.add(id);
      else result.delete(id);
    }

    return result;
  }

  const list = Object.freeze({
    sortRows,
    nextSort,
    setExpanded
  });

  // ========================================
  // UI_Standard05：通知管理
  // ========================================

  function createNoticeState(paint, schedule, cancel) {
    const kinds = new Set([
      'loading', 'success', 'error',
      'empty', 'auth', 'info'
    ]);

    const channels = new Map();
    let seq = 0;
    let revision = 0;

    function begin(channel, message = '読み込み中…') {
      const previous = channels.get(channel);

      if (previous?.timer != null)
        cancel(previous.timer);

      const token = ++seq;

      channels.set(channel, {
        token,
        rev: ++revision,
        kind: 'loading',
        timer: null
      });

      paint(channel, {
        kind: 'loading',
        message: String(message)
      });

      return token;
    }

    function set(channel, token, kind, message) {
      const current = channels.get(channel);

      if (!current ||
          current.token !== token ||
          !kinds.has(kind)) return false;

      if (current.timer != null)
        cancel(current.timer);

      const rev = ++revision;

      current.rev = rev;
      current.timer = null;
      current.kind = kind;

      paint(channel, {
        kind,
        message: String(message)
      });

      if (kind === 'success') {
        current.timer = schedule(() => {
          const latest = channels.get(channel);

          if (latest?.token !== token ||
              latest.rev !== rev ||
              latest.kind !== 'success') return;

          latest.timer = null;
          latest.kind = 'idle';

          paint(channel, {
            kind: 'idle',
            message: ''
          });
        }, 3000);
      }

      return true;
    }

    function clear(channel) {
      const current = channels.get(channel);

      if (current?.timer != null)
        cancel(current.timer);

      channels.delete(channel);

      paint(channel, {
        kind: 'idle',
        message: ''
      });
    }

    return Object.freeze({ begin, set, clear });
  }

  const notice = Object.freeze({
    createNoticeState
  });

  // ========================================
  // UI_Standard06：動画・キー操作
  // ========================================

  const editing = [
    'input', 'textarea', 'select',
    '[contenteditable]:not([contenteditable="false"])',
    '[role="textbox"]', '[role="combobox"]',
    '[role="slider"]', '[role="spinbutton"]',
    '[role="listbox"]', '[role="option"]',
    'iframe', 'video', 'audio'
  ].join(',');

  const interactive = [
    editing, 'button', 'a[href]', 'summary',
    '[role="menuitem"]', '[role="button"]'
  ].join(',');

  function keyAction(e, ctx = {}) {
    if (
      e.defaultPrevented ||
      e.isComposing ||
      e.keyCode === 229 ||
      e.ctrlKey || e.metaKey ||
      e.altKey || e.shiftKey ||
      !ctx.active || ctx.blocked
    ) return null;

    const path = typeof e.composedPath === 'function'
      ? e.composedPath() : [e.target];

    const inside = selector => path.some(n =>
      n && (
        (selector === editing && n.isContentEditable) ||
        (typeof n.matches === 'function' &&
         n.matches(selector))
      )
    );

    if (inside(editing)) return null;

    if (e.key === 'Escape') {
      return ctx.ownsEscape && !e.repeat
        ? 'close' : null;
    }

    if (inside(interactive)) return null;

    if (ctx.videoFocus && !e.repeat) {
      if (e.key === ' ' || e.key === 'Spacebar')
        return 'playPause';

      if (e.key === '[') return 'frameBack';
      if (e.key === ']') return 'frameForward';
    }

    if (ctx.historyFocus && !ctx.videoFocus) {
      if (e.key === 'ArrowLeft')
        return 'previousMatch';

      if (e.key === 'ArrowRight')
        return 'nextMatch';
    }

    return null;
  }

  function handleKey(e, ctx, actions) {
    const action = keyAction(e, ctx);

    if (!action ||
        !Object.prototype.hasOwnProperty.call(
          actions, action
        ) ||
        typeof actions[action] !== 'function')
      return false;

    if (actions[action]() !== true)
      return false;

    e.preventDefault();
    e.stopPropagation();
    return true;
  }

  const video = Object.freeze({
    keyAction,
    handleKey
  });

  // 既存の組み込み指示との互換性を維持
  window.PTUIState = state;
  window.PTUIList = list;
  window.PTUINotice = notice;
  window.PTUIVideo = video;

  window.PTUIExtra = Object.freeze({
    version: 1,
    state,
    list,
    notice,
    video
  });
})();
