(() => {
  const runtime=chrome.runtime,version=runtime.getManifest?.().version||'1.9.2';
  if(globalThis.__archiveOverlay?.version===version&&globalThis.__archiveOverlay.alive?.())return;
  globalThis.__archiveOverlay?.dispose?.();
  const restored=globalThis.__archiveRestore;delete globalThis.__archiveRestore;
  const lifetime=new AbortController();
  const listen=(target,type,handler,options={})=>target.addEventListener(type,handler,{...options,signal:lifetime.signal});
  let disconnected=false;
  const alive=()=>{try{return !disconnected&&Boolean(runtime.id);}catch{return false;}};
  const C=ArchiveCore;
  const host=document.createElement('div');
  host.id='conversation-archive';
  const root=host.attachShadow({mode:'open'});
  const roleIcon=ArchiveRoleIcons.install(root);
  const style=document.createElement('link');style.rel='stylesheet';style.href=chrome.runtime.getURL('content.css');root.append(style);
  const toolbar=document.createElement('div');toolbar.className='button-bar';
  toolbar.innerHTML='<div class="split"><button data-action="select">SELECT</button><button data-action="selection-menu" aria-label="选择范围" aria-haspopup="menu">▾</button></div><div class="split"><button data-action="export" disabled>EXPORT</button><button data-action="export-menu" disabled aria-label="选择导出格式" aria-haspopup="menu">▾</button></div>';
  root.append(toolbar);
  const launcher=document.createElement('button');launcher.className='chat-edge-launcher';launcher.setAttribute('aria-label','打开拾页消息选择器');launcher.title='存到拾页 · 拖动可调整位置';launcher.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg>';root.append(launcher);
  let edge={side:'right',y:.65},edgeDisabled=false,edgeDrag=null,suppressEdgeClick=false;
  function placeEdge(){launcher.dataset.side=edge.side;launcher.style.left=edge.side==='left'?'0':'auto';launcher.style.right=edge.side==='right'?'0':'auto';launcher.style.top=Math.max(8,Math.min(innerHeight-44,edge.y*Math.max(1,innerHeight-44)))+'px';}
  function readEdge(data){const value=data.edgeLauncher||{};edge={side:value.side==='left'?'left':'right',y:Number.isFinite(value.y)?Math.max(0,Math.min(1,value.y)):.65};edgeDisabled=value.disabled===true||(data.edgeHiddenSites||[]).includes(location.origin);placeEdge();if(typeof state!=='undefined')launcher.hidden=edgeDisabled||state.prefs.displayBtns===false;}
  listen(launcher,'pointerdown',e=>{if(e.button!==0)return;edgeDrag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};suppressEdgeClick=false;launcher.setPointerCapture(e.pointerId);});
  listen(launcher,'pointermove',e=>{if(!edgeDrag||e.pointerId!==edgeDrag.id)return;if(Math.hypot(e.clientX-edgeDrag.x,e.clientY-edgeDrag.y)>5)edgeDrag.moved=true;if(!edgeDrag.moved)return;launcher.dataset.dragging='';edge={side:e.clientX<innerWidth/2?'left':'right',y:Math.max(0,Math.min(1,(e.clientY-18)/Math.max(1,innerHeight-44)))};placeEdge();});
  listen(launcher,'pointerup',e=>{if(!edgeDrag||e.pointerId!==edgeDrag.id)return;suppressEdgeClick=edgeDrag.moved;edgeDrag=null;delete launcher.dataset.dragging;if(suppressEdgeClick)void chrome.storage.local.get('edgeLauncher').then(({edgeLauncher={}})=>chrome.storage.local.set({edgeLauncher:{...edgeLauncher,...edge}})).catch(()=>{});});
  for(const name of ['pointercancel','lostpointercapture'])listen(launcher,name,()=>{edgeDrag=null;delete launcher.dataset.dragging;});
  listen(launcher,'click',e=>{e.preventDefault();if(suppressEdgeClick){suppressEdgeClick=false;return;}state.open?close():void open();});

  const panel=document.createElement('aside');panel.className='selector';panel.hidden=true;panel.setAttribute('aria-label','选择消息');
  panel.innerHTML=`<div class="resize" role="separator" aria-label="调整选择器宽度" aria-orientation="vertical" tabindex="0"></div>
    <header><button data-action="dock" class="icon" title="停靠到左侧" aria-label="停靠到左侧">⇤</button><h2>选择消息</h2><button data-action="reload" class="icon" title="重新读取" aria-label="重新读取">↻</button><button data-action="close" class="icon" title="关闭选择器" aria-label="关闭选择器">×</button></header>
    <div class="tips">Shift 点击可连续选择；点击消息可展开预览。<button data-action="tips" aria-label="隐藏提示">×</button></div>
    <nav aria-label="批量选择"><button data-selection="all">全部</button><button data-selection="questions">提问</button><button data-selection="answers">回答</button><button data-selection="none">清空</button><button data-selection="invert">反选</button></nav>
    <p class="source" role="status"></p><div class="list" tabindex="-1"></div><button class="bottom icon" data-action="bottom" aria-label="滚动到底部" title="滚动到底部">↓</button>
    <footer><div class="summary"><input type="checkbox" aria-label="全选消息" id="archive-all"><span class="count">0/0</span><button data-action="expand">展开</button><button data-action="reverse" class="icon" aria-label="最新消息在前" title="最新消息在前" aria-pressed="false">⇅</button><button data-action="settings" class="icon settings" aria-label="导出设置" title="导出设置">⚙</button></div>
    <div class="actions"><button data-action="close" class="cancel">取消</button><button data-action="save-client" title="保存原貌到拾页客户端">存到拾页</button><button data-action="format" aria-haspopup="menu">MD ▾</button><button data-action="export" class="primary" disabled>导出</button></div><p class="status" role="status" aria-live="polite"></p></footer>`;
  root.append(panel);
  globalThis.ShiyeI18n?.observe(root);
  const state={active:true,prefs:{...C.defaults},conversation:{messages:[]},selected:new Set(),expanded:new Set(),open:false,loading:false,busy:false,last:null,href:location.href,revision:0,dialog:null};
  const find=s=>root.querySelector(s);
  const persist=async patch=>{state.prefs={...state.prefs,...patch};try{await C.savePreferences(patch);}catch(error){message(error.message);}};
  const selected=()=>state.conversation.messages.filter(m=>state.selected.has(m.id));
  const message=text=>{find('.status').textContent=text;};

  function layout(){
    const left=state.prefs.side==='left';panel.dataset.side=left?'left':'right';
    panel.style.width=Math.min(innerWidth,Math.max(260,Math.min(800,state.prefs.width)))+'px';
    const dock=find('[data-action=dock]');dock.textContent=left?'⇥':'⇤';dock.title=dock.ariaLabel=left?'停靠到右侧':'停靠到左侧';
    const reverse=find('[data-action=reverse]');reverse.ariaPressed=String(state.prefs.reversed);reverse.title=reverse.ariaLabel=state.prefs.reversed?'最早消息在前':'最新消息在前';
    host.dataset.theme=document.documentElement.classList.contains('dark')||document.documentElement.dataset.theme==='dark'?'dark':'light';
  }
  function update(){
    const total=state.conversation.messages.length,n=selected().length;
    find('.count').textContent=`${n}/${total}`;
    const all=find('#archive-all');all.checked=total>0&&n===total;all.indeterminate=n>0&&n<total;
    for(const input of root.querySelectorAll('[data-message]'))input.checked=state.selected.has(input.dataset.message);
    for(const button of root.querySelectorAll('[data-action=export],[data-action=export-menu],[data-action=save-client]'))button.disabled=!state.open||!n||state.loading||state.busy||!alive();
    find('[data-action=format]').textContent=(state.prefs.format==='txt'?'TEXT':state.prefs.format.toUpperCase())+' ▾';
    find('.actions [data-action=export]').textContent=state.busy?'处理中…':state.prefs.format!=='pdf'&&state.prefs.copyToClipboard?'复制':'导出';
    find('.button-bar [data-action=export]').textContent=state.prefs.format!=='pdf'&&state.prefs.copyToClipboard?'COPY':'EXPORT';
    find('[data-action=select]').textContent=state.open?'CANCEL':'SELECT';
    find('[data-action=expand]').textContent=state.expanded.size?'折叠':'展开';
  }
  function render(){
    const list=find('.list');list.replaceChildren();
    const messages=state.prefs.reversed?[...state.conversation.messages].reverse():state.conversation.messages;
    for(const m of messages){
      const row=document.createElement('div');row.className='row '+m.role;
      const label=document.createElement('label');label.className='row-check';label.title=m.role==='user'?'用户':'助手';
      const input=document.createElement('input');input.type='checkbox';input.dataset.message=m.id;input.ariaLabel=`选择${m.role==='user'?'提问':'回答'}：${(m.text||m.markdown).slice(0,60)}`;
      input.onclick=event=>toggle(m.id,event.shiftKey);
      label.append(input,roleIcon(m.role));
      const preview=document.createElement('button');preview.className='preview';preview.textContent=m.text||m.markdown||'…';preview.title=preview.textContent;
      preview.ariaLabel=`预览${m.role==='user'?'提问':'回答'}：${preview.textContent.slice(0,60)}`;
      const expand=()=>{const open=state.expanded.has(m.id);preview.ariaExpanded=String(open);preview.classList.toggle('expanded',open);};
      preview.onclick=()=>{state.expanded.has(m.id)?state.expanded.delete(m.id):state.expanded.add(m.id);expand();update();};expand();row.append(label,preview);list.append(row);
    }
    if(!messages.length&&!state.loading){const empty=document.createElement('p');empty.className='empty';empty.textContent='未找到消息。请先打开一条已有对话，或发送至少一条消息后重新读取。';list.append(empty);}
    update();
  }
  function toggle(id,shift){
    const order=state.conversation.messages,idx=order.findIndex(m=>m.id===id),checked=!state.selected.has(id);
    if(shift){const anchor=state.last??(state.prefs.reversed?order.length-1:0);for(let i=Math.min(anchor,idx);i<=Math.max(anchor,idx);i++)checked?state.selected.add(order[i].id):state.selected.delete(order[i].id);}
    else checked?state.selected.add(id):state.selected.delete(id);
    state.last=idx;update();
  }
  function selection(type,save=true){
    for(const m of state.conversation.messages){const checked=type==='invert'?!state.selected.has(m.id):type==='all'||type==='questions'&&m.role==='user'||type==='answers'&&m.role==='assistant';checked?state.selected.add(m.id):state.selected.delete(m.id);}
    state.last=null;if(save&&type!=='invert')void persist({selectType:type});update();
  }
  async function open(type){
    if(state.loading)return;
    state.open=true;panel.hidden=false;layout();state.loading=true;update();find('.source').textContent='正在读取消息…';
    const revision=++state.revision;
    try{
      const conversation=await captureConversation();if(revision!==state.revision||location.href!==state.href)return;
      state.conversation=conversation;state.selected.clear();state.expanded=new Set(state.prefs.expandAll?conversation.messages.map(m=>m.id):[]);
      selection(type||state.prefs.selectType,false);find('.source').textContent=`${conversation.source} · ${conversation.messages.length} 条消息`;
    }catch(error){message(error.message);}
    finally{if(revision===state.revision){state.loading=false;render();if(state.open)find('#archive-all').focus();}}
  }
  function close(){if(state.dialog?.open)state.dialog.close();state.open=false;panel.hidden=true;update();}
  function menu(trigger,items,choose){
    for(const old of root.querySelectorAll('.menu'))old.remove();
    const menu=document.createElement('div');menu.className='menu';menu.popover='auto';menu.setAttribute('role','menu');
    for(const [value,label] of items){const button=document.createElement('button');button.setAttribute('role','menuitem');button.textContent=label;button.onclick=()=>{menu.hidePopover();menu.remove();choose(value);};menu.append(button);}
    root.append(menu);const r=trigger.getBoundingClientRect();menu.style.left=Math.max(8,Math.min(innerWidth-190,r.left))+'px';menu.style.top=Math.max(8,r.top-items.length*38-10)+'px';menu.showPopover();menu.querySelector('button').focus();
    menu.onkeydown=e=>{const buttons=[...menu.querySelectorAll('button')],i=buttons.indexOf(root.activeElement);if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();buttons[e.key==='Home'?0:e.key==='End'?buttons.length-1:(i+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length].focus();}};
    menu.addEventListener('toggle',()=>{if(!menu.matches(':popover-open')){menu.remove();trigger.focus();}},{once:false});
  }
  const formats=[['csv','CSV'],['json','JSON'],['txt','TEXT'],['md','MARKDOWN'],['pdf','PDF']];
  async function exportChosen(format=state.prefs.format){
    if(state.busy||state.loading||!selected().length)return;
    state.busy=true;update();
    try{
      await persist({format});
      if(format==='pdf'){pdfDialog();return;}
      await C.exportText(state.conversation,selected(),{...state.prefs,format});complete(state.prefs.copyToClipboard?'已复制到剪贴板':'导出成功','文件已交给浏览器下载。');
    }
    catch(error){message(error.message);}finally{state.busy=false;update();}
  }
  function dialog(title,html){
    if(state.dialog?.open)state.dialog.close();
    const node=document.createElement('dialog');node.className='modal';node.setAttribute('closedby','any');node.setAttribute('aria-labelledby','archive-dialog-title');
    node.innerHTML=`<header><h2 id="archive-dialog-title"></h2><button type="button" class="icon" aria-label="关闭">×</button></header>${html}`;
    node.querySelector('h2').textContent=title;node.querySelector('header button').onclick=()=>node.close();
    if(!('closedBy' in HTMLDialogElement.prototype)){
      let outside=false;const isOutside=e=>{const r=node.getBoundingClientRect();return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom;};
      node.addEventListener('pointerdown',e=>{outside=isOutside(e);});node.addEventListener('pointerup',e=>{if(outside&&isOutside(e))node.close();});
    }
    node.addEventListener('close',()=>{node.returnValue='';node.remove();if(state.dialog===node)state.dialog=null;},{once:true});
    root.append(node);state.dialog=node;node.showModal();return node;
  }
  function pdfDialog(){
    const node=dialog('导出为 PDF',`<form class="pdf-form" method="post">
      <fieldset class="pdf-target"><legend>生成位置</legend><label><input type="radio" name="pdfTarget" value="client" checked>拾页客户端</label><label><input type="radio" name="pdfTarget" value="server">PDF 服务</label></fieldset><div class="checks client-save-choice"><label><input name="saveToClient" type="checkbox">同时保存到拾页</label></div><p class="client-pdf-hint hint">由拾页生成原貌 PDF，默认在后台生成并交给浏览器下载。保存方式可在客户端设置中切换。取消“同时保存到拾页”可仅导出 PDF。支持下方全部原貌设置；“目录”生成 PDF 侧栏书签，“目录页”单独生成可点击目录。</p><label>文件名<input name="fileName" required autofocus></label><div class="checks"><label><input name="includeContentTitle" type="checkbox">添加内容标题</label></div><label data-content-title>内容标题<input name="contentTitle" maxlength="300"></label><div data-pdf-options><label data-server-engine>生成方式<select name="engine"><option value="chromium">网页原貌（推荐）</option><option value="pandoc">Pandoc 排版</option></select></label>
      <div class="pair"><label>页面格式<select name="pageSize"><option value="a4">A4</option><option value="a5">A5</option><option value="letter">Letter</option></select></label><label>方向<select name="pageOrient"><option value="portrait">纵向</option><option value="landscape">横向</option></select></label></div>
      <div class="pair"><label>页面边距<select name="margin"><option value="normal">普通</option><option value="narrow">窄</option><option value="wide">宽</option></select></label><label>字体<select name="fontFamily"><option value="default">默认</option><option value="serif">衬线</option><option value="mono">等宽</option></select></label></div>
      <div class="pair"><label>字体大小（%）<input name="fontSize" type="number" min="50" max="200"></label><label>语言<select name="lang"><option value="zh-CN">简体中文</option><option value="en">English</option><option value="ja">日本語</option></select></label></div>
      <div class="checks">${[['darkMode','暗黑模式'],['outline','目录'],['toc','目录页'],['pageBreakPerPrompt','每个提问分页'],['removePageNumber','移除页码'],['includeConvoLink','对话链接'],['includeModelName','模型名称'],['includePerMsgTime','消息时间戳']].map(([key,text])=>`<label><input name="${key}" type="checkbox">${text}</label>`).join('')}</div>
      </div><p class="hint server-pdf-hint">“目录”控制 PDF 侧栏书签，“目录页”在正文前插入可点击的目录页面。网页原貌会滚动收集所选消息的网页样式；仍无法读取的消息经确认后重新排版。字体和额外元信息使用 Pandoc 排版。</p><p class="pdf-status" role="status"></p><div class="dialog-actions"><button type="button" data-cancel>取消</button><button type="submit" class="primary">导出 PDF</button></div></form>`);
    const form=node.querySelector('form');
    for(const [key,value] of Object.entries(state.prefs)){const input=form.elements.namedItem(key);if(input){if(input.type==='checkbox')input.checked=value===true;else input.value=value;}}
    form.elements.fileName.value=C.filename(C.selectionTitle(state.conversation,selected()),'pdf');form.elements.contentTitle.value=state.conversation.title;form.elements.lang.value=state.prefs.lang||'zh-CN';
    const updateContentTitle=()=>{const enabled=form.elements.includeContentTitle.checked;form.elements.contentTitle.disabled=!enabled;form.elements.contentTitle.closest('[data-content-title]').hidden=!enabled;};
    updateContentTitle();
    const updateTarget=()=>{const client=form.elements.pdfTarget.value==='client';node.querySelector('[data-server-engine]').hidden=client;node.querySelector('.server-pdf-hint').hidden=client;node.querySelector('.client-pdf-hint').hidden=!client;node.querySelector('.client-save-choice').hidden=!client;};
    form.addEventListener('change',event=>{if(event.target.name==='pdfTarget')updateTarget();if(event.target.name==='includeContentTitle')updateContentTitle();});updateTarget();
    ArchiveCustomSelect.enhance(node);
    node.querySelector('[data-cancel]').onclick=()=>node.close();
    form.onsubmit=async event=>{
      event.preventDefault();if(state.busy)return;
      state.busy=true;update();const button=form.querySelector('[type=submit]');button.disabled=true;
      const opt={...state.prefs,...Object.fromEntries(new FormData(form)),format:'pdf'};
      for(const input of form.querySelectorAll('[type=checkbox]'))opt[input.name]=input.checked;opt.contentTitle=opt.includeContentTitle?form.elements.contentTitle.value.trim():'';opt.fontSize=Number(opt.fontSize);
      const {fileName,contentTitle,...prefs}=opt;
      const messages=selected(),conversation=state.conversation;
      const progress=text=>{node.querySelector('.pdf-status').textContent=text;message(text);};
      try{
        await persist(prefs);
        if(opt.pdfTarget==='client'){
          progress('正在连接拾页客户端…');
          const exportRequest={id:crypto.randomUUID(),browserDownload:true,saveToLibrary:opt.saveToClient,filename:C.filename(C.selectionTitle(conversation,messages),'pdf',opt.fileName),options:Object.fromEntries(['pageSize','pageOrient','margin','fontFamily','fontSize','lang','darkMode','outline','toc','pageBreakPerPrompt','removePageNumber','includeContentTitle','includeConvoLink','includeModelName','includePerMsgTime','contentTitle'].map(key=>[key,opt[key]]))};
          const job=await C.saveClient(conversation,messages,{...opt,exportRequest},{progress});
          if(!job.jobId)throw Error('客户端未创建 PDF 任务，请升级拾页后重试');
          progress(job.delivery==='browser'?'拾页正在后台生成 PDF…':'请在拾页客户端选择 PDF 保存位置…');
          const deadline=Date.now()+30*60*1000;
          while(Date.now()<deadline){
            const result=await C.request({action:'clientRequest',request:{action:'export_status',jobId:job.jobId}});
            if(result.status==='done'){if(result.delivery==='browser'){progress('正在交给浏览器下载…');await C.request({action:'clientDownload',jobId:job.jobId,saveAs:opt.saveAs});}if(node.open)node.close();complete('导出成功',result.delivery==='browser'?'PDF 已交给浏览器下载。':'PDF 已保存至客户端选择的位置。');return;}
            if(result.status==='cancelled')throw Error('已在客户端取消 PDF 保存');
            if(result.status==='failed')throw Error(result.error||'客户端 PDF 生成失败');
            await new Promise(resolve=>setTimeout(resolve,1500));
          }
          throw Error('等待客户端导出超时，请在拾页中查看收藏后重新导出');
        }
        progress('正在捕获网页原貌…');const job=await C.createPdf(conversation,messages,opt,{progress,confirmFallback:info=>window.confirm(`已捕获 ${info.domCount}/${info.messageCount} 条消息的网页样式。仍有 ${info.fallbackCount} 条无法读取网页节点。\n\n是否使用会话正文重新排版补全？补全部分可能缺少网页独有图表。选择取消将停止导出。`)});
        progress('正在生成 PDF，可继续浏览；任务也可在设置中恢复。');
        const deadline=Date.now()+30*60*1000;
        while(Date.now()<deadline){
          const result=await C.request({path:'/api/pdf/v1/'+job.jobId,server:job.server});
          if(result.status==='failed')throw Error(result.errmsg||'PDF 生成失败');
          if(result.status==='done'){
            await C.request({path:'/api/pdf/v1/'+job.jobId+'/download',download:true,server:job.server,filename:C.filename(conversation.title,'pdf',opt.fileName),saveAs:opt.saveAs});
            if(node.open)node.close();complete('导出成功','PDF 已交给浏览器下载。');return;
          }
          await new Promise(resolve=>setTimeout(resolve,1500));
        }
        throw Error('等待超时。请在导出设置中的最近任务继续查询。');
      }catch(error){progress(error.message);}
      finally{state.busy=false;button.disabled=false;update();}
    };
  }
  async function saveToClient(){
    if(state.busy||state.loading||!selected().length)return;
    state.busy=true;update();message('正在连接拾页客户端…');
    try{const result=await C.saveClient(state.conversation,selected(),state.prefs,{progress:message});complete(result.duplicate?'已在拾页收藏中':'已保存到拾页','可打开拾页客户端阅读和整理。');}
    catch(error){message(error.message);}
    finally{state.busy=false;update();}
  }
  function complete(title,description){
    message(title);if(state.prefs.autoCloseSelector)close();
    if(!state.prefs.muteExport){const node=dialog(title,'<p class="success-description"></p><div class="dialog-actions"><button class="primary" autofocus>完成</button></div>');node.classList.add('success-modal');node.querySelector('p').textContent=title==='已复制到剪贴板'?'所选消息已复制。':description;node.querySelector('.dialog-actions button').onclick=()=>node.close();}
  }
  listen(root,'click',event=>{if(!alive()){event.preventDefault();event.stopImmediatePropagation();markDisconnected();}},{capture:true});
  listen(root,'click',event=>{
    const button=event.target.closest('button');if(!button)return;
    if(button.dataset.selection){selection(button.dataset.selection);return;}
    const action=button.dataset.action;
    if(action==='select'){state.open?close():void open();}
    if(action==='close')close();
    if(action==='reload')void open();
    if(action==='dock'){void persist({side:state.prefs.side==='right'?'left':'right'});layout();}
    if(action==='reverse'){void persist({reversed:!state.prefs.reversed});layout();render();}
    if(action==='expand'){const expand=state.expanded.size===0;state.expanded=new Set(expand?state.conversation.messages.map(m=>m.id):[]);void persist({expandAll:expand});render();}
    if(action==='bottom')find('.list').scrollTo({top:find('.list').scrollHeight,behavior:'smooth'});
    if(action==='tips')find('.tips').hidden=true;
    if(action==='settings')void C.request({action:'settings'});
    if(action==='selection-menu')menu(button,[['all','全部'],['questions','仅提问'],['answers','仅回答'],['none','不选择']],type=>{void persist({selectType:type});void open(type);});
    if(action==='format')menu(button,formats.map(([value,label])=>[value,label+(state.prefs.format===value?' ✓':'')]),format=>{void persist({format});update();});
    if(action==='export-menu')menu(button,formats.map(([value,label])=>[value,'导出为 '+label]),format=>void exportChosen(format));
    if(action==='save-client')void saveToClient();
    if(action==='export')void exportChosen();
  });
  find('#archive-all').onchange=e=>selection(e.target.checked?'all':'none',false);
  const resize=find('.resize');let drag=null;
  resize.onpointerdown=event=>{drag={id:event.pointerId};resize.setPointerCapture(event.pointerId);event.preventDefault();};
  resize.onpointermove=event=>{if(drag){state.prefs.width=Math.max(260,Math.min(800,state.prefs.side==='right'?innerWidth-event.clientX:event.clientX));layout();}};
  const endResize=()=>{if(drag){drag=null;void persist({width:state.prefs.width});}};resize.onpointerup=endResize;resize.onpointercancel=endResize;
  resize.onkeydown=event=>{if(['ArrowLeft','ArrowRight'].includes(event.key)){event.preventDefault();const delta=(event.key==='ArrowRight'?1:-1)*(state.prefs.side==='right'?-1:1)*20;void persist({width:Math.max(260,Math.min(800,state.prefs.width+delta))});layout();}};
  listen(document,'keydown',event=>{if(event.key==='Escape'&&!state.dialog?.open&&!root.querySelector('.menu:popover-open')&&state.open)close();});
  function mount(){
    if(!state.active)return;
    if(!alive()){markDisconnected();return;}
    if(host.parentElement!==document.body)document.body.append(host);
    host.dataset.placement='edge';toolbar.hidden=true;launcher.hidden=state.prefs.displayBtns===false||edgeDisabled;placeEdge();layout();
    if(state.href!==location.href){state.href=location.href;state.revision++;state.loading=false;state.conversation={messages:[]};state.selected.clear();close();message('');}
  }
  let mountFrame=0;
  // Streaming replies mutate the page continuously. Only repair a detached
  // overlay or reset on navigation; ordinary content changes need no layout.
  const observer=new MutationObserver(()=>{
    if(!state.active||mountFrame)return;
    if(host.parentElement===document.body&&state.href===location.href)return;
    mountFrame=requestAnimationFrame(()=>{mountFrame=0;mount();});
  });
  observer.observe(document.documentElement,{subtree:true,childList:true});
  const themeObserver=new MutationObserver(layout);themeObserver.observe(document.documentElement,{attributes:true,attributeFilter:['class','data-theme']});
  listen(window,'resize',mount);
  const runtimeListener=(event,sender,respond)=>{
    if(sender.id!==runtime.id)return;
    if(event.action==='archive-health'){respond({version,alive:alive()});return;}
    if(event.action==='open-selector'){void open(event.selectType);respond({ok:true});}
    if(event.action==='export-selected'){void exportChosen(event.format);respond({ok:true});}
  };
  const storageListener=(changes,area)=>{if(area==='local'&&(changes.edgeLauncher||changes.edgeHiddenSites))void chrome.storage.local.get(['edgeLauncher','edgeHiddenSites']).then(readEdge).catch(()=>{});if(area==='local'&&changes.preferences&&state.active){state.prefs={...C.defaults,...changes.preferences.newValue};mount();update();}};
  runtime.onMessage.addListener(runtimeListener);
  chrome.storage.onChanged.addListener(storageListener);
  function markDisconnected(){
    if(!state.active||disconnected)return;disconnected=true;
    try{if(runtime.id)runtime.sendMessage({action:'ensurePage'}).catch(()=>{});}catch{}
    for(const b of root.querySelectorAll('[data-action=export],[data-action=save-client]'))b.disabled=true;
    message('扩展已更新，正在恢复连接。若未恢复，可从浏览器工具栏点击“选择消息”重新连接，无需检查客户端设置。');
  }
  function dispose(){
    if(!state.active)return;state.active=false;state.revision++;
    observer.disconnect();themeObserver.disconnect();lifetime.abort();
    if(mountFrame){cancelAnimationFrame(mountFrame);mountFrame=0;}
    try{runtime.onMessage.removeListener?.(runtimeListener);}catch{}
    try{chrome.storage.onChanged.removeListener?.(storageListener);}catch{}
    state.dialog?.remove();host.remove();
    if(globalThis.__archiveOverlay?.dispose===dispose)delete globalThis.__archiveOverlay;
  }
  globalThis.__archiveOverlay={open,close,dispose,alive,version,markDisconnected};
  void chrome.storage.local.get(['edgeLauncher','edgeHiddenSites']).then(readEdge).catch(()=>{});
  void C.preferences().then(async prefs=>{
    if(!state.active)return;state.prefs=prefs;mount();update();
    if(restored?.url===location.href){
      await open('none');if(!state.active)return;
      const ids=new Set(restored.selected);
      state.selected=new Set(state.conversation.messages.filter(m=>ids.has(m.id)).map(m=>m.id));
      update();message('扩展连接已恢复，请继续导出。');
    }
  }).catch(error=>{if(state.active)message(error.message);});
})();
