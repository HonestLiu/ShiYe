import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const listeners = [];
const text = { nodeType: 3, nodeValue: '保存设置', parentElement: { closest: () => null } };
const userText = { nodeType: 3, nodeValue: '保存设置', parentElement: { closest: () => null } };
const root = { nodeType: 11, children: [text, userText] };
const context = {
  Node: { TEXT_NODE: 3, ELEMENT_NODE: 1 },
  NodeFilter: { SHOW_TEXT: 4, SHOW_ELEMENT: 1 },
  location: { protocol: 'https:' },
  document: { documentElement: {}, createTreeWalker: root => { let i = -1; return { currentNode: null, nextNode() { if (++i >= root.children.length) return false; this.currentNode = root.children[i]; return true; } }; } },
  chrome: { storage: { local: { get: async () => ({ shiyeLanguage: 'en' }) }, onChanged: { addListener: listener => listeners.push(listener) } } },
};
vm.createContext(context);
vm.runInContext(fs.readFileSync(new URL('./i18n.js', import.meta.url), 'utf8'), context);
context.ShiyeI18n.observe(root);
await context.ShiyeI18n.init();
assert.equal(text.nodeValue, 'Save settings');
userText.nodeValue = '用户输入';
listeners[0]({ shiyeLanguage: { newValue: 'zh-CN' } }, 'local');
assert.equal(text.nodeValue, '保存设置');
assert.equal(userText.nodeValue, '用户输入');
listeners[0]({ shiyeLanguage: { newValue: 'en' } }, 'local');
assert.equal(text.nodeValue, 'Save settings');
assert.equal(userText.nodeValue, '用户输入');
console.log('PASS language selection, switching, and preservation of changed text');
