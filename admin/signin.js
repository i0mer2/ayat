window.onlineConfig=Object.freeze({"api":"https://aolquvckjxcrojqtslmf.supabase.co","key":"sb_publishable__30SwxhjsVZgS7WfQ2O0rQ_AOxsqxaQ"});
(() => {
 const form=document.querySelector('#signin');
 const secret=form.elements.code;
 const email=form.elements.email;
 const owner=form.elements.owner;
 const note=form.querySelector('[role=status]');
 const login=form.querySelector('[type=submit]');
 owner.onchange=()=>{email.closest('label').hidden=!owner.checked;email.required=owner.checked;email.disabled=!owner.checked};
 owner.onchange();
 let token='',address='';
 async function call(op,body){
   const headers={'x-portfolio-code':token,'apikey':window.onlineConfig.key};
   if(address)headers['x-owner-email']=address;
   if(body)headers['Content-Type']=body instanceof Blob?body.type:'application/json';
   let response;
   try{
    response=await fetch(window.onlineConfig.api+'/functions/v1/portfolio-admin?op='+op,{method:'POST',headers,cache:'no-store',body,signal:AbortSignal.timeout(op==='upload'?60000:25000)});
   }catch{throw Error('تعذّر الاتصال بالخادم. تحققي من الإنترنت وحاولي مجدداً.')}
   const result=await response.json().catch(()=>null);
   if(!response.ok||!result)throw Error(result?.error||'خدمة الإدارة غير متاحة حالياً.');
   return result;
 }
 form.onsubmit=async e=>{
   e.preventDefault();
   if(login.disabled)return;
   token=secret.value.trim();
   address=owner.checked?email.value.trim().toLowerCase():'';
   if(!/^[\w-]{32}$/.test(token)){note.textContent='الصقي رمز الدخول الكامل المكوّن من ٣٢ خانة.';return}
   login.disabled=true;
   note.textContent='جاري التحقق…';
   try{
     const result=await call('open');
     if(!result.content?.roles?.length)throw Error('تعذّر تحميل بيانات الموقع.');
     window.PORTFOLIO=result.content;
     window.portfolioRequest=call;
     document.querySelector('[data-op=rotate]').hidden=result.role!=='owner';
     await new Promise((ok,bad)=>{
        const script=document.createElement('script');
        script.src='./admin.js';script.onload=ok;script.onerror=()=>bad(Error('تعذّر تحميل أدوات التعديل.'));document.head.append(script);
     });
     form.reset();form.remove();
     document.body.classList.remove('locked');
     document.querySelector('#desk').hidden=false;
   }catch(err){
     token=address='';note.textContent=err.message;login.disabled=false;
   }
 };
 window.addEventListener('pagehide',e=>{if(e.persisted){token=address='';document.querySelector('#desk').hidden=true}});
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
})();
