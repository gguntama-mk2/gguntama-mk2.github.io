/* Test-only helpers. No production data, credentials or network writes. */
const { createHash } = require('node:crypto');
function canon(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(canon).join(',') + ']';
  return '{' + Object.keys(value).sort().filter(k => value[k] !== undefined).map(k => JSON.stringify(k) + ':' + canon(value[k])).join(',') + '}';
}
function sheetFixture(chars) {
  const byId = new Map(chars.map(c => [c.id, c]));
  const characters = Object.fromEntries(chars.map(c => [c.id, {
    moves: c.moves.length, hash: createHash('sha256').update(canon({char_id:c.id,moves:c.moves})).digest('hex')
  }]));
  const meta = chars.map(c => ({...c,n:c.moves.length}));
  function staticData(pathname, res) {
    let data;
    if (pathname === '/checksheet-base.json') data = {algo:'sha256-canon-v1',characters};
    else if (/^\/c\/[a-z0-9-]+\.json$/.test(pathname)) data = byId.get(pathname.slice(3,-5))?.moves;
    if (data === undefined) return false;
    res.writeHead(200, {'Content-Type':'application/json; charset=utf-8'}); res.end(JSON.stringify(data)); return true;
  }
  function apiData(pathname) {
    if (pathname === '/api/v1/admin/checksheet') return {characters:[]};
    if (pathname === '/api/v1/admin/checksheet-choices') return {columns:{}};
    if (pathname === '/api/v1/checksheet/overrides') return {schema:1,characters:{}};
    const m = /^\/api\/v1\/admin\/checksheet\/([a-z0-9-]+)(\/history)?$/.exec(pathname);
    if (m && byId.has(m[1])) return m[2] ? {history:[]} : {exists:false,version:0,current_base_hash:characters[m[1]].hash,manifest_ok:true,moves:[],published:null};
    return undefined;
  }
  return {meta,staticData,apiData};
}
// Only modules outside the assertions of BOTH existing tests; tested icons,
// media, cloud, sheet, users and audit are not replaced here.
function installUntestedModules() {
  window.PTAdminComboVideos = {mount(){},updateData(){}};
  window.PTAdminCommunity = {mountPlayers(){},mountTournaments(){}};
  window.PTAdminCommunityPublish = {mount(){},refresh(){}};
  window.PTAdminPxImages = {mount(){},updateCharacters(){}};
  window.PTAdminKaitai = {mount(){}};
}
module.exports = {sheetFixture,installUntestedModules};
