// Read the actual rendered document title for the hidden probe only.
window.addEventListener('message',e=>{
 if(e.source!==window.parent||e.origin!==chrome.runtime.getURL('/').replace(/\/$/,'')||e.data?.type!=='FC_TITLE_QUERY')return;
 e.source.postMessage({type:'FC_TITLE_REPLY',nonce:e.data.nonce,title:document.title},e.origin);
});
