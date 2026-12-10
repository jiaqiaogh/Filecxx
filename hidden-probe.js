/* MV2 adaptation of Rayburst's scoped offscreen discovery. */
async function filecHiddenProbe(url,signal,diag,kind,sleep,meta){
 const api=chrome.webRequest, filter={urls:['http://*/*','https://*/*']};
 const origin=chrome.runtime.getURL('/').replace(/\/$/,''), roots=new Set([url]), docs=new Set(), requests=new Set(), items=new Set(), pending=new Map(), headers=new Map();
 let last=0, count=0;const frame=document.createElement('iframe');frame.style.cssText='position:absolute;width:1024px;height:768px;left:-12000px;top:0';
 const nonce=crypto.randomUUID();const initialTitle=meta.title||'';let title='',titleChanged=0,locked=false;const onTitle=e=>{if(e.source===frame.contentWindow&&e.data?.type==='FC_TITLE_REPLY'&&e.data.nonce===nonce&&typeof e.data.title==='string'&&e.data.title&&e.data.title!==title&&!locked){title=e.data.title;titleChanged=Date.now();if(initialTitle&&title!==initialTitle)locked=true}};
 const scoped=x=>x.tabId===-1&&(requests.has(x.requestId)||docs.has(x.documentId)||docs.has(x.parentDocumentId));
 const bind=x=>{requests.add(x.requestId);if(x.documentId)docs.add(x.documentId)};
 const before=x=>{if(x.tabId!==-1)return;if(scoped(x)||(x.type==='sub_frame'&&roots.has(x.url)&&x.initiator===origin))bind(x)};
 const redirect=x=>{if(scoped(x)&&x.type==='sub_frame'&&roots.has(x.url))roots.add(x.redirectUrl)};
 const sent=x=>{if(x.tabId===-1&&headers.size<4096)headers.set(x.requestId,x.requestHeaders||[])};
 const accept=x=>{bind(x);count++;const mime=(x.responseHeaders||[]).find(h=>h.name.toLowerCase()==='content-type')?.value||'';if(x.type==='sub_frame'&&roots.has(x.url))diag('iframe HTTP '+x.statusCode);if(x.statusCode>=200&&x.statusCode<300&&kind(x.url,mime)&&!items.has(x.url)){items.add(x.url);last=Date.now();diag('发现 '+kind(x.url,mime)+' '+new URL(x.url).pathname)}};
 const linked=x=>{const ref=(headers.get(x.requestId)||[]).find(h=>h.name.toLowerCase()==='referer')?.value;return x.tabId===-1&&roots.has(ref)};
 const replay=()=>{for(const [id,x] of pending)if(scoped(x)||linked(x)){pending.delete(id);accept(x)}};
 const received=x=>{if(x.tabId!==-1)return;if(scoped(x)||linked(x)){accept(x);replay()}else if(pending.size<4096)pending.set(x.requestId,x)};
 const failed=x=>{if(scoped(x))diag('网络错误 '+x.error)};
 const listeners=[[api.onBeforeRequest,before,[]],[api.onBeforeRedirect,redirect,[]],[api.onBeforeSendHeaders,sent,['requestHeaders','extraHeaders']],[api.onHeadersReceived,received,['responseHeaders']],[api.onErrorOccurred,failed,[]]];
 try{signal.throwIfAborted();for(const [event,fn,opts] of listeners)event.addListener(fn,filter,opts);window.addEventListener('message',onTitle);frame.src=url;document.body.appendChild(frame);const deadline=Date.now()+15000;while(Date.now()<deadline){signal.throwIfAborted();frame.contentWindow?.postMessage({type:'FC_TITLE_QUERY',nonce},'*');if(items.size&&title&&Date.now()-Math.max(last,titleChanged)>=1500)break;await sleep(100)}diag('离屏响应 '+count+' / 文档 '+docs.size+' / 资源 '+items.size);if(title)meta.title=title;return [...items]}
 finally{window.removeEventListener('message',onTitle);frame.remove();for(const [event,fn] of listeners)event.removeListener(fn)}
}
