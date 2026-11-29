(() => {
  'use strict';

  const collator = new Intl.Collator('en', {
    sensitivity: 'base',
    numeric: true
  });

  function fold(value) {
    return String(value ?? '')
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[ァ-ヶ]/g, c =>
        String.fromCharCode(c.charCodeAt(0) - 0x60)
      );
  }

  function compact(value) {
    return fold(value)
      .replace(/[\s・.\-‐‑–—_]/g, '');
  }

  function matches(character, query) {
    const terms = fold(query)
      .trim()
      .split(/\s+/)
      .filter(Boolean);

    const fields = [
      character.en,
      character.jp,
      ...(character.aliases || [])
    ]
      .filter(v => typeof v === 'string')
      .map(compact);

    return terms.every(term => {
      const key = compact(term);
      return !key || fields.some(f => f.includes(key));
    });
  }

  function sort(rows) {
    return [...rows].sort((a, b) =>
      collator.compare(a.en, b.en) ||
      collator.compare(String(a.id), String(b.id))
    );
  }

  function search(rows, query) {
    return sort(rows).filter(c => matches(c, query));
  }

  window.PTUICharacters = Object.freeze({
    fold,
    matches,
    sort,
    search
  });
})();
