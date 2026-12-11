async function rayburstActiveDiscover(url,diag,signal){
 const get=(address,headers)=>fetch(address,{redirect:'follow',credentials:'omit',headers,signal:AbortSignal.any([signal,AbortSignal.timeout(6000)])});
 const response=await get(url);diag('静态 HTTP '+response.status+' '+response.url);
 if(!response.ok)throw Error('HTTP '+response.status);
 const html=await response.text();
 const decode=value=>String(value).replace(/\\u([0-9a-fA-F]{4})/g,(_,hex)=>String.fromCharCode(parseInt(hex,16))).replace(/\\\//g,'/').replace(/&amp;/g,'&');
 const title=(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]||'').replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim();
 const candidate=(value,source,name=title)=>{try{if(!value)return null;const u=new URL(decode(value),response.url);if(!['http:','https:'].includes(u.protocol)||u.username||u.password||/^(localhost|127(?:\.\d+){3}|\[::1\]|0\.0\.0\.0)$/i.test(u.hostname)||u.href===response.url)return null;const item=({url:u.href,kind:/\.m3u8(?:$|[?#])/i.test(u.href)?'hls':/\.mpd(?:$|[?#])/i.test(u.href)?'dash':''});if(!item||!['hls'].includes(item.kind))return null;diag('静态命中 '+source+' '+item.url);return {items:[item],title:name||title,category:source==='公开接口'?'api':source==='播放器配置'?'config':'static'};}catch{return null;}};
 const page=new URL(url),episode=page.pathname.match(/^\/tv-[^/]+\/(\d+)\/ep(\d+)\.html$/i);
 if((page.hostname==='chinaq.fun'||page.hostname==='www.chinaq.fun')&&episode){
  try{const api=await get(new URL('/qplays/'+episode[1]+'/ep'+episode[2],page).href,{Referer:url});if(!api.ok)throw Error('HTTP '+api.status);const data=await api.json();const play=data.video_plays?.find(x=>x.play_data);const result=candidate(play?.play_data,'公开接口',title.replace(/\s*[-|｜].*$/,'').trim());if(result)return result;}catch(err){signal.throwIfAborted();diag('接口解析失败 '+String(err.message||err));}
 }
 for(const pattern of [/var\s+player_[\w$]+\s*=\s*(\{[\s\S]*?\})\s*<\/script>/i,/player_[\w$]+\s*=\s*(\{[\s\S]*?\})\s*;?\s*<\/script>/i]){
  const hit=html.match(pattern);if(!hit)continue;
  try{const player=JSON.parse(decode(hit[1]));const result=candidate(player.url||player.play_url||player.url_next,'播放器配置',player.vod_data?.vod_name?player.vod_data.vod_name+' 第'+String(player.vod_data.nid||player.nid||episode?.[2]||new URL(url).pathname.match(/-(\d+)\.html$/)?.[1]||'').padStart(2,'0')+'集':title);if(result)return result;}catch{}
 }
 for(const pattern of [/https?:\\?\/\\?\/[^"'<>\s]+?\.m3u8(?:\?[^"'<>\s]*)?/gi,/https?:\\?\/\\?\/[^"'<>\s]+?\.mpd(?:\?[^"'<>\s]*)?/gi,/["'](?:url|playurl|source|file|play_data)["']\s*[:=]\s*["']([^"']+)["']/gi]){
  for(const hit of html.matchAll(pattern)){const result=candidate(hit[1]||hit[0],'源码');if(result)return result;}
 }
 return {items:[],title};
}
