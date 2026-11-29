// Translate only extension-owned UI text, never captured page content or user input.
(() => {
  if (globalThis.ShiyeI18n) return;
  const en = {
    '拾页 · 稍后读助手':'ShiYe · Read Later','拾页':'ShiYe','个人阅读空间':'Your reading space','插件设置 · 拾页':'Extension settings · ShiYe','插件设置':'Extension settings','设置分类':'Settings categories',
    '当前网页':'Current page','保存当前网页':'Save this page','在此网站自动显示保存入口':'Show the save button on this site','同时保存网页原貌与正文，随时离线阅读。':'Save the original page and a clean article for offline reading.','已启用全站采集权限，普通网页自动显示贴边入口。':'The save button appears on supported pages when site access is enabled.',
    '选择消息':'Select messages','默认选择范围':'Default selection','全部消息':'All messages','仅提问':'Questions only','仅回答':'Answers only','不选择':'Select none','默认导出格式':'Default export format','显示页面内导出按钮':'Show export buttons on the page',
    '必应翻译':'Bing Translator','免密钥翻译文字':'Translate without an API key','本页标注与笔记':'Annotations and notes for this page','查看和同步当前网页的记录':'View and sync notes for this page','阅读笔记':'Reading notes','查看高亮与标注':'View highlights and annotations','连接拾页客户端':'Connect to ShiYe','唤起并检查连接':'Start the app and check the connection','连接与服务设置':'Connection and service settings','管理客户端和导出服务':'Manage the app and export service','打开 ChatGPT 网站 ↗':'Open ChatGPT ↗',
    '对话导出':'Conversation export','网页收藏':'Web capture','阅读与标注':'Reading and annotations','拾页客户端':'ShiYe desktop app','服务连接':'Service connection','PDF 任务':'PDF jobs','你的阅读空间，从这里开始。':'Your reading space starts here.','管理收藏、阅读和导出偏好':'Manage capture, reading, and export preferences','设置 ChatGPT 对话选择与导出的默认方式。':'Choose defaults for selecting and exporting ChatGPT conversations.','导出偏好':'Export preferences','非 PDF 格式复制到剪贴板':'Copy non-PDF exports to clipboard','导出后自动关闭选择窗口':'Close the selector after export','静默导出（不显示成功弹窗）':'Silent export (no success dialog)','每次询问文件保存位置':'Ask where to save each file','保存设置':'Save settings','备份设置':'Back up settings','从备份恢复设置':'Restore settings from backup',
    '网页离线快照':'Offline web snapshots','在普通网站点击浏览器工具栏的拾页图标，选择“保存当前网页”。网页有独立的保存面板，可存到客户端或下载单文件离线 HTML。':'On a web page, click the ShiYe toolbar icon and select “Save this page”. Save to the desktop app or download a standalone offline HTML file.','仅在主动保存时捕获。可按网站开启自动页内入口；不会自动收藏浏览记录。关闭自动入口不会撤销已有资源访问权限；网站权限可在浏览器的扩展管理页调整。':'Pages are captured only when you save them. The on-page button can be enabled per site; browsing history is not automatically saved. Site permissions can be changed in the browser extension manager.','显示网页边缘悬浮入口':'Show the floating page button','恢复已隐藏网站的入口':'Restore buttons hidden on sites',
    '高亮与阅读笔记':'Highlights and reading notes','选中文字后显示划词工具条':'Show the selection toolbar','回到已授权网站时自动恢复高亮':'Restore highlights on authorized sites','默认高亮颜色':'Default highlight color','黄色':'Yellow','绿色':'Green','蓝色':'Blue','粉色':'Pink','紫色':'Purple','自动恢复只读取本机笔记，不收藏浏览记录、不启动客户端。未获得长期站点授权时，请从工具栏打开拾页恢复高亮。':'Restoring highlights reads local notes only. It does not save browsing history or start the app. Without persistent site permission, open ShiYe from the toolbar.','保存阅读设置':'Save reading settings','打开标注与笔记库':'Open annotations and notes',
    '在客户端的“设置 → 浏览器连接”中填入下面的扩展 ID，即可通过“存到拾页”保存原貌内容。':'Enter this extension ID in the desktop app under Settings → Browser connection to save content to ShiYe.','当前扩展 ID':'Current extension ID','复制扩展 ID':'Copy extension ID','检查客户端连接':'Check desktop connection','服务设置':'Service settings','如果你使用的是自建服务，请在这里填写服务器地址和访问令牌。若使用客户端，无需填写，直接忽视。':'For a self-hosted service, enter its address and access token. Desktop app users can leave these fields empty.','服务器地址':'Server address','访问令牌（可选）':'Access token (optional)','保存并检查连接':'Save and check connection','最近的 PDF 任务':'Recent PDF jobs','关闭对话页面后，可在这里继续查询和下载。':'Check and download jobs here after closing the conversation.','刷新任务':'Refresh jobs',
    '设置已保存':'Settings saved','阅读偏好已保存':'Reading preferences saved','扩展 ID 已复制':'Extension ID copied','查询 / 下载':'Check / Download','尚未为任何网站启用自动入口。':'The automatic button is not enabled for any sites.','关闭自动入口':'Disable automatic button','已关闭此网站的自动入口':'Automatic button disabled for this site','已启用此网站的页内入口':'On-page button enabled for this site','已开启边缘入口':'Floating button enabled','已关闭边缘入口，仍可从工具栏保存网页':'Floating button disabled; you can still save from the toolbar','已恢复已隐藏网站的入口':'Buttons restored on hidden sites','正在连接拾页客户端…':'Connecting to ShiYe…','请先打开 ChatGPT 对话页面。':'Open a ChatGPT conversation first.','未开启网页快照权限':'Web snapshot permission was not granted','未获得此网站的访问权限':'Site access permission was not granted','此页面不能创建网页快照':'This page cannot be captured','请打开普通网站后再使用拾页。':'Open a regular web page to use ShiYe.','请先打开普通网页':'Open a web page first',
    '拾页 · 标注与笔记':'ShiYe · Annotations and notes','拾页 · 保存在这台浏览器':'ShiYe · Saved in this browser','标注与笔记':'Annotations and notes','同步全部':'Sync all','备份笔记':'Back up notes','导入笔记':'Import notes','连接与设置':'Connection and settings','全部':'All','未读':'Unread','星标':'Starred','有笔记':'Has notes','让读过的内容留下线索':'Keep track of what you read','在网页选中文字，保存高亮或批注。':'Select text on a page to save a highlight or annotation.','这里可以集中查找、整理与同步。':'Find, organize, and sync your notes here.','网页完整快照保存在拾页客户端，':'Full page snapshots are saved in the ShiYe app.','这里管理浏览器中的标注与笔记。':'Manage browser annotations and notes here.','打开原网页 ↗':'Open original page ↗',
    '翻译 · 拾页':'Translate · ShiYe','使用必应网页翻译，无需密钥。仅点击翻译时将输入文字发送给必应，单次最多 1000 字符。':'Bing Translator requires no API key. Text is sent to Bing only when you translate, up to 1,000 characters at a time.','翻译成':'Translate to','简体中文':'Simplified Chinese','繁体中文':'Traditional Chinese','英语':'English','日语':'Japanese','韩语':'Korean','法语':'French','德语':'German','西班牙语':'Spanish','原文':'Source text','翻译':'Translate','译文':'Translation','复制译文':'Copy translation','清除本地翻译缓存':'Clear local translation cache',
    '补齐离线资源 · 拾页':'Load offline resources · ShiYe','补齐离线资源':'Load offline resources','此网页引用了以下来源的图片、字体或样式。授权后，拾页只读取缺失资源并嵌入快照，不发送网站登录凭据。':'This page references images, fonts, or styles from these origins. If authorized, ShiYe loads missing resources into the snapshot without sending login credentials.','授权并继续保存':'Authorize and continue',
    '打开拾页保存面板':'Open the ShiYe save panel','存到拾页':'Save to ShiYe','留住这一页':'Save this page','关闭保存面板':'Close save panel','收藏标题':'Saved title','滚动页面，加载延迟图片':'Scroll to load lazy images','一次保存原貌快照与正文版本，可在客户端切换阅读。离线 HTML 同时附带正文版本；若正文识别失败，将保留原貌并提示原因。':'Save the original snapshot and article view together. Offline HTML also includes the article; if extraction fails, the original is kept.','保存到客户端':'Save to desktop','下载离线 HTML':'Download offline HTML','请确认以下快照边界：':'Please review these capture limitations:','授权并补齐缺失资源':'Allow and load missing resources','仍然保存当前快照':'Save this snapshot anyway','取消本次保存':'Cancel saving','在此网站隐藏入口':'Hide button on this site','同步到客户端':'Sync to desktop','已保存':'Saved','正在保存…':'Saving…','准备捕获当前页面…':'Preparing to capture the page…','取消':'Cancel','导出':'Export','展开':'Expand','全选消息':'Select all messages','导出设置':'Export settings','保存原貌到拾页客户端':'Save the original to ShiYe','选择范围':'Selection range','选择导出格式':'Export format','打开拾页消息选择器':'Open ShiYe message selector','关闭':'Close','留下一点自己的思考':'Leave a thought','关闭笔记面板':'Close notes','复制':'Copy','高亮':'Highlight','批注':'Annotate','收藏选区':'Save selection','关闭划词工具':'Close selection toolbar','已连接':'Connected','选择要导出的消息':'Select messages to export'
  };
  let language = 'zh-CN';
  const records = new WeakMap();
  const roots = new Set();
  function translate(text) { const trimmed = text.trim(); return language === 'en' && en[trimmed] ? text.replace(trimmed, en[trimmed]) : text; }
  function scanNodes(nodes) {
    for (const node of nodes) {
      if (node.nodeType === Node.TEXT_NODE && node.parentElement && !node.parentElement.closest('script,style,textarea,[data-i18n-skip]')) {
        let record = records.get(node);
        if (!record) { record = { source: node.nodeValue, last: node.nodeValue }; records.set(node, record); }
        if (node.nodeValue !== record.last) continue;
        const next = translate(record.source);
        if (node.nodeValue !== next) node.nodeValue = next;
        record.last = next;
      } else if (node.nodeType === Node.ELEMENT_NODE && !node.closest('[data-i18n-skip]')) {
        let original = records.get(node); if (!original) { original = {}; records.set(node, original); }
        for (const attr of ['title','aria-label','placeholder']) {
          if (!node.hasAttribute(attr)) continue;
          if (!(attr in original)) original[attr] = {source: node.getAttribute(attr), last: node.getAttribute(attr)};
          const record = original[attr]; if (node.getAttribute(attr) !== record.last) continue;
          const next = translate(record.source); if (node.getAttribute(attr) !== next) node.setAttribute(attr, next); record.last = next;
        }
      }
    }
  }
  function nodesIn(root) {
    const nodes = [root], walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    while (walker.nextNode()) nodes.push(walker.currentNode);
    return nodes;
  }
  function scan(root) { scanNodes(nodesIn(root)); }
  function observe(root) { const nodes = nodesIn(root); roots.add(nodes); scanNodes(nodes); }
  async function init() {
    const { shiyeLanguage } = await chrome.storage.local.get('shiyeLanguage');
    language = shiyeLanguage === 'en' ? 'en' : 'zh-CN';
    if (document.documentElement && location.protocol === 'chrome-extension:') document.documentElement.lang = language;
    for (const nodes of roots) scanNodes(nodes);
  }
  chrome.storage.onChanged.addListener((changes, area) => { if (area === 'local' && changes.shiyeLanguage) { language = changes.shiyeLanguage.newValue === 'en' ? 'en' : 'zh-CN'; for (const nodes of roots) scanNodes(nodes); } });
  globalThis.ShiyeI18n = { observe, scan, init, translate, get language() { return language; } };
  void init();
})();
