(() => {
  const select = document.getElementById('shiye-language');
  if (select) {
    void chrome.storage.local.get('shiyeLanguage').then(({shiyeLanguage}) => { select.value = shiyeLanguage === 'en' ? 'en' : 'zh-CN'; select.dispatchEvent(new Event('input', {bubbles: true})); });
    select.addEventListener('change', async () => { await chrome.storage.local.set({shiyeLanguage: select.value}); location.reload(); });
  }
  ShiyeI18n.observe(document.documentElement);
})();
