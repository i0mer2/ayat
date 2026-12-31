window.onlineConfig=Object.freeze({"api":"https://aolquvckjxcrojqtslmf.supabase.co","key":"sb_publishable__30SwxhjsVZgS7WfQ2O0rQ_AOxsqxaQ"});
(() => {
 if(window.parent!==window&&new URLSearchParams(location.search).has('preview'))return;
 const cache='ayat.portfolio.v1';
 const valid=d=>d?.name&&Array.isArray(d.roles)&&d.roles.length&&d.roles.every(r=>Array.isArray(r.projects));
 const original=window.PORTFOLIO;
 try{const saved=JSON.parse(localStorage.getItem(cache));if(valid(saved))window.PORTFOLIO=saved}catch{}
 const {api,key}=window.onlineConfig;
 const controller=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),6500);
 window.publishedContent=fetch(api+'/rest/v1/portfolio_content?id=eq.1&select=content',{
   headers:{apikey:key},signal:controller.signal,cache:'no-store',referrerPolicy:'no-referrer'
 }).then(r=>r.ok?r.json():null).then(rows=>{
   const content=rows?.[0]?.content;
   if(!valid(content))return;
   try{localStorage.setItem(cache,JSON.stringify(content))}catch{}
   return content;
 }).catch(()=>undefined).finally(()=>clearTimeout(timeout));
})();
