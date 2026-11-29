(() => {
  'use strict';

  function createStore(storage, now = () => Date.now()) {
    const PREFIX = 'pt-ui-view-v1:';
    const MAX = 32768;
    const TTL = 8 * 60 * 60 * 1000;

    const valid = scope =>
      /^(pc|sp):(vs|stats|sheet|combo|punish|update|gallery|glossary|players|tournaments|stage)$/
        .test(scope);

    return Object.freeze({
      save(scope, state, clean) {
        if (!valid(scope) ||
            typeof clean !== 'function') return false;

        try {
          const v = clean(state);
          if (!v || typeof v !== 'object') return false;

          const s = JSON.stringify({
            v: 1,
            t: now(),
            state: v
          });

          if (s.length > MAX) return false;

          storage().setItem(PREFIX + scope, s);
          return true;
        } catch {
          return false;
        }
      },

      load(scope, clean) {
        if (!valid(scope) ||
            typeof clean !== 'function') return null;

        try {
          const st = storage();
          const s = st.getItem(PREFIX + scope);
          if (!s) return null;

          const p = s.length <= MAX ? JSON.parse(s) : null;
          const age = p ? now() - p.t : NaN;

          if (!p || p.v !== 1 ||
              !Number.isFinite(age) ||
              age < 0 || age > TTL) {
            st.removeItem(PREFIX + scope);
            return null;
          }

          return clean(p.state) || null;
        } catch {
          return null;
        }
      },

      clear(scope) {
        if (!valid(scope)) return;

        try {
          storage().removeItem(PREFIX + scope);
        } catch {}
      },

      clearAll() {
        try {
          const st = storage();

          for (let i = st.length - 1; i >= 0; i--) {
            const k = st.key(i);

            if (k?.startsWith(PREFIX)) {
              st.removeItem(k);
            }
          }
        } catch {}
      }
    });
  }

  window.PTUIState = createStore(
    () => window.sessionStorage
  );
})();
