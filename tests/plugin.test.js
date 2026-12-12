'use strict';
// Open Files Directly with a mocked Obsidian: extension list, the openWithDefaultApp wrapper, settings, unload.
// Run in the plugin folder: node tests/plugin.test.js
const path = require('path');
const Module = require('module');
let ok = 0, n = 0;
const check = (name, cond, info) => { n++; if (cond) ok++; console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ' — ' + (info === undefined ? '' : JSON.stringify(info))}`); };

class Plugin {
  constructor(app, manifest) { this.app = app; this.manifest = manifest; this._cleanups = []; this._data = null; }
  async loadData() { return this._data; }
  async saveData(d) { this._data = JSON.parse(JSON.stringify(d)); }
  register(fn) { this._cleanups.push(fn); }
  addSettingTab(t) { this.settingTab = t; }
  unload() { for (const fn of this._cleanups.splice(0)) fn(); }
}
class El {
  constructor(tag) { this.tag = tag; this.children = []; this.text = ''; this.cls = ''; }
  createEl(tag, o = {}) { const e = new El(tag); e.text = o.text || ''; e.cls = o.cls || ''; this.children.push(e); return e; }
  createDiv() { return this.createEl('div'); }
  appendChild(e) { this.children = this.children.filter((c) => c !== e); this.children.push(e); }
  empty() { this.children = []; }
  allText() { return [this.text, ...this.children.map((c) => c.allText())].join(' '); }
}
class PluginSettingTab { constructor(app, plugin) { this.app = app; this.plugin = plugin; this.containerEl = new El('div'); } }
class Setting {
  constructor(el) { this.el = el; Setting.last = this; }
  setName(s) { this.name = s; return this; }
  setDesc(s) { this.desc = s; return this; }
  addTextArea(cb) { const t = { setPlaceholder() { return t; }, setValue(v) { t.value = v; return t; }, onChange(f) { t.change = f; return t; } }; cb(t); this.text = t; (Setting.byName ||= {})[this.name] = this; return this; }
  addText(cb) { return this.addTextArea(cb); }
}
const obsidian = { Plugin, PluginSettingTab, Setting };
const load = Module._load;
Module._load = function (req, ...rest) { return req === 'obsidian' ? obsidian : load.call(this, req, ...rest); };
const P = require(path.resolve(__dirname, '..', 'main.js'));

(async () => {
  // extension list
  let r = P.parseExtensions('cdx, cdxml, mnova, pdf');
  check('default list', JSON.stringify(r) === JSON.stringify({ list: ['cdx', 'cdxml', 'mnova', 'pdf'], refused: [] }), r);
  r = P.parseExtensions(' .CDXML;*.cdx\nmnova  cdx ,, ');
  check('dots, stars, case, ; and new lines, repeats', JSON.stringify(r.list) === JSON.stringify(['cdxml', 'cdx', 'mnova']) && r.refused.length === 0, r);
  r = P.parseExtensions('cdxml, exe, .bat, sh, html, svg, docm, app, c:/x, ../y');
  check('programs, scripts, pages and junk are refused', JSON.stringify(r.list) === '["cdxml"]' && ['exe', 'bat', 'sh', 'html', 'svg', 'docm', 'app'].every((e) => r.refused.includes(e)) && r.refused.length === 9, r);
  check('extension of a vault path', P.extensionOf('Files/A_437.CDXML') === 'cdxml' && P.extensionOf('Files/IM_1 copy.mnova') === 'mnova' && P.extensionOf('Files/README') === '' && P.extensionOf('Files/.hidden') === '', null);

  // folder
  check('folder: inside Files and its subfolders only', P.inFolder('Files/A_1.cdxml', 'Files') && P.inFolder('Files/old/A_1.cdxml', 'Files') && !P.inFolder('Journal/A_1.cdxml', 'Files') && !P.inFolder('FilesX/A_1.cdxml', 'Files') && !P.inFolder('A_1.cdxml', 'Files'), null);
  check('folder: . and .. parts and absolute paths are never inside', !P.inFolder('Files/../A_1.cdxml', 'Files') && !P.inFolder('Files/./A_1.cdxml', 'Files') && !P.inFolder('/Files/A_1.cdxml', 'Files') && !P.inFolder('../A_1.cdxml', ''), null);
  check('folder: written as /Files/, Files\\sub or with spaces', P.normalizeFolder(' /Files/ ') === 'Files' && P.normalizeFolder('Files\\sub//') === 'Files/sub' && P.inFolder('Files/sub/x.cdx', ' Files\\sub '), P.normalizeFolder('Files\\sub//'));
  check('folder: empty = whole vault', P.inFolder('A_1.cdxml', '') && P.inFolder('Journal/x/A_1.cdxml', ' / '), null);

  // wrapper
  const calls = [];
  let wrongThis = 0;
  class App { openWithDefaultApp(p, direct) { if (this !== app) wrongThis++; calls.push([p, direct]); return 'opened'; } }
  const app = new App();
  const plugin = new P(app, { id: 'open-files-directly' });
  await plugin.onload();
  const last = () => calls[calls.length - 1];
  check('returns what Obsidian returns', app.openWithDefaultApp('Files/A_1.cdxml') === 'opened');
  check('.cdxml link opens directly', JSON.stringify(last()) === '["Files/A_1.cdxml",true]', last());
  app.openWithDefaultApp('Files/A_1.CDX'); const a = last(); app.openWithDefaultApp('Files/IM_1.mnova'); const b = last(); app.openWithDefaultApp('Files/IM_1.pdf'); const c = last();
  check('.cdx (any case), .mnova and .pdf open directly', a[1] === true && b[1] === true && c[1] === true, [a, b, c]);
  app.openWithDefaultApp('Files/data.xlsx'); const d = last(); app.openWithDefaultApp('Files/run.exe'); const e = last();
  check('other types keep Obsidian\'s question', d[1] === false && e[1] === false, [d, e]);
  app.openWithDefaultApp('Journal/A_1.cdxml'); const j = last(); app.openWithDefaultApp('A_1.cdxml'); const k = last();
  check('a listed type outside Files keeps Obsidian\'s question', j[1] === false && k[1] === false, [j, k]);
  app.openWithDefaultApp('Files/data.xlsx', true);
  check('a call that already opens directly stays direct (Open in default app menu)', last()[1] === true, last());
  check('Obsidian\'s own method is called with the app as this', calls.length === 9 && wrongThis === 0, [calls.length, wrongThis]);

  // settings
  plugin.settingTab.display();
  check('settings: list and folder shown', plugin.settingTab.containerEl.allText().includes('Opened with one click: .cdx, .cdxml, .mnova, .pdf, in Files and its subfolders.'), plugin.settingTab.containerEl.allText());
  await Setting.byName['Folder'].text.change(' /Journal/ ');
  app.openWithDefaultApp('Journal/A_1.cdxml'); const m = last(); app.openWithDefaultApp('Files/A_1.cdxml'); const q = last();
  check('settings: another folder applies at once (saved normalized)', m[1] === true && q[1] === false && plugin._data.folder === 'Journal', [m, q, plugin._data]);
  await Setting.byName['Folder'].text.change('');
  app.openWithDefaultApp('A_1.cdxml');
  check('settings: empty folder = whole vault', last()[1] === true && plugin.settingTab.containerEl.allText().includes('anywhere in the vault'), last());
  await Setting.byName['Folder'].text.change('Files');
  await Setting.byName['File types'].text.change('cdxml, exe');
  app.openWithDefaultApp('Files/A_1.cdx'); const f = last(); app.openWithDefaultApp('Files/x.exe'); const g = last(); app.openWithDefaultApp('Files/A_1.cdxml'); const h = last();
  check('settings change applies at once; a refused type is never direct', f[1] === false && g[1] === false && h[1] === true, [f, g, h]);
  check('settings: refused type named', plugin.settingTab.containerEl.allText().includes('Not opened directly') && plugin.settingTab.containerEl.allText().includes('.exe'), plugin.settingTab.containerEl.allText());
  check('settings saved', plugin._data && plugin._data.extensions === 'cdxml, exe' && plugin._data.folder === 'Files', plugin._data);
  const again = new P(app, {}); again._data = plugin._data; await again.onload(); again.unload();
  check('saved list read back on load', again.extensions && again.extensions.has('cdxml') && !again.extensions.has('cdx'), again.extensions && [...again.extensions]);

  // unload
  plugin.unload();
  check('unload: Obsidian\'s method is back', !Object.prototype.hasOwnProperty.call(app, 'openWithDefaultApp') && app.openWithDefaultApp === App.prototype.openWithDefaultApp);
  app.openWithDefaultApp('Files/A_1.cdxml');
  check('unload: links ask again (called exactly as by Obsidian)', last().length === 2 && last()[1] === undefined, last());

  // another plugin wraps after this one, then this one is unloaded
  const p2 = new P(app, {}); await p2.onload();
  const mine = app.openWithDefaultApp; let other = 0;
  app.openWithDefaultApp = function (...args) { other++; return mine.apply(this, args); };
  p2.unload();
  app.openWithDefaultApp('Files/A_1.cdxml');
  check('unload under another wrapper: that wrapper kept, calls passed on unchanged', other === 1 && last()[1] === false, [other, last()]);

  // no openWithDefaultApp at all (other Obsidian versions): nothing breaks
  const bare = {}; const p3 = new P(bare, {}); const warn = console.warn; let warned = ''; console.warn = (m) => { warned = m; };
  await p3.onload(); console.warn = warn; p3.unload();
  check('without app.openWithDefaultApp: a warning, nothing patched', /no app\.openWithDefaultApp/.test(warned) && !('openWithDefaultApp' in bare), warned);

  console.log(`\n${ok}/${n} passed`);
  process.exit(ok === n ? 0 : 1);
})();
