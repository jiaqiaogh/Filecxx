// Native folder picker; only the extension popup can invoke it.
let fcFolderBusy=false;
chrome.runtime.onMessage.addListener((req,sender,reply)=>{
 if(req.type!=="FC_PICK_FOLDER"||sender.id!==chrome.runtime.id||sender.url!==chrome.runtime.getURL("popup.html"))return;
 if(fcFolderBusy){reply({ok:false});return}fcFolderBusy=true;
 chrome.runtime.sendNativeMessage("com.filecxx.folderpicker",{action:"pick",path:String(req.path||"")},r=>{
  const error=chrome.runtime.lastError?.message;fcFolderBusy=false;
  if(error||r?.error){chrome.storage.local.set({fcFolderResult:{error:error||r.error}});return}
  if(!r?.path)return;
  chrome.storage.local.get("fcBatchDraft",x=>chrome.storage.local.set({fcBatchDraft:{...x.fcBatchDraft,savePath:r.path},fcFolderResult:{path:r.path}}));
 });reply({ok:true});
});
