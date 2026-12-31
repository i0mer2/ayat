'use strict';
const $ = s => document.querySelector(s);
const data = window.PORTFOLIO;
data.achievements??=[];data.awardsTitle??='إنجازاتي';data.clientsNav??='الشركات';
data.contactHeading??='';data.contactText??='';
data.motion??=true;data.clients??=[];data.controller??=true;data.clientsTitle??='جهات تعاونت معها';
for(const client of data.clients){
  client.id??=crypto.randomUUID();
  client.listed??=true;
}
data.musicLevel??='0.32';
for(const role of data.roles){
  role.clientIds??=[];
  role.id??=crypto.randomUUID();
}
for(const role of data.roles)for(const p of role.projects){
  p.id??=crypto.randomUUID();
  p.links??=p.url?[{url:p.url,title:data.projectLink}]:[];
  delete p.url;
  p.format??='photo';
}
const editor=$('#editor');
let tab='profile', roleId=0, workId=-1, dirty=false, busy=false, messageTimer;
const role=()=>data.roles[roleId];
const project=()=>role().projects[workId];
const sections={
  achievements:['الإنجازات','اختاري لكل إنجاز كأسًا ورمزًا واكتبي قصته. تگدرين تربطينه بشخصية أو مشروع حتى يفتحه الزائر من الكأس.','M7 3h10v6a5 5 0 0 1-10 0zM7 5H3v2c0 3 2 5 5 5m9-7h4v2c0 3-2 5-5 5m-4 2v4m-4 3 1-3h6l1 3z'],
  clients:['الشركات والعملاء','أضيفي اسم الجهة وشعارها ورابطها الاختياري، وحدّدي إذا تظهر في التعاونات العامة أو مع شخصية معيّنة أو بالاثنين.','M2 21h20M4 21V4l10-2v19m0-14h6v14M8 7h2M8 11h2m-2 4h2'],
  profile:['ملفي الشخصي','عدّلي الاسم والمسمّى والصورة والنبذة اللي تظهر في «من أنا».','M20 21v-2a5 5 0 0 0-5-5H9a5 5 0 0 0-5 5v2M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0'],
  social:['روابط التواصل','تظهر هذه الروابط في شاشة «تواصل معي».','M10 13a5 5 0 0 0 7 .5l4-4a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7-.5l-4 4a5 5 0 1 0 7 7l2-2'],
  roles:['الشخصيات','لكل شخصية نبذة ومهارات وأعمال وجهات خاصة بيها. الشخصية الأولى تظهر بالنص عند فتح الموقع.','M4 5h16l2 14h-4l-3-4H9l-3 4H2zM6 10h4m-2-2v4m7-1h.1M18 9h.1'],
  works:['صور وروابط الأعمال','اختاري الشخصية ثم أضيفي عملًا بصور، روابط، أو الاثنين معًا.','M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'],
  design:['واجهة الموقع','عدّلي شكل التلفزيون ونصوص الواجهة. تگدرين تعاينين التعديلات قبل الحفظ.','M3 5h18v13H3zM8 21h8M12 18v3']
};
const x = v => String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const target= (path) => path.split('.').reduce((obj,key)=>obj[key],data);
const setValue=(path,value)=>{
  const keys=path.split('.'), last=keys.pop();
  keys.reduce((obj,key)=>obj[key],data)[last]=value;
};
const R=()=>'roles.'+roleId+'.', P=()=>R()+'projects.'+workId+'.';
function changed(value=true){
  dirty=value;$('#status').textContent=value?'تغييرات غير محفوظة':'منشور على الموقع';
}
function notice(text,error=false){
  const el=$('.notice');el.hidden=false;el.classList.toggle('error',error);el.textContent=text;
  clearTimeout(messageTimer); messageTimer=setTimeout(()=>el.hidden=true,error?6100:4500);
}
function btn(op,title,style='',i=''){
  return '<button class="btn '+style+'" data-op="'+op+'" data-i="'+i+'">'+title+'</button>';
}
function fields(...children){return '<div class="fields">'+children.join('')+'</div>'}
function card(...children){return '<section class="card">'+children.join('')+'</section>'}
function line(title,actions=''){return '<div class="line"><h3>'+x(title)+'</h3><div class="buttons">'+actions+'</div></div>'}
function input(key,title,limit=80,type='text',hint=''){
  const attr=' data-key="'+key+'" maxlength="'+limit+'" dir="'+(['email','tel','url'].includes(type)?'ltr':'auto')+'" placeholder="'+x(hint)+'"';
  const value=x(target(key));
  return '<label>'+x(title)+(type==='area'?'<textarea'+attr+'>'+value+'</textarea>':'<input type="'+type+'"'+attr+' value="'+value+'">')+'</label>';
}
function toggle(key,title){
  return '<label class="toggle"><input type="checkbox" data-key="'+key+'" '+(data[key]?'checked':'')+'>'+x(title)+'</label>';
}
function picker(key,label,many=false){
  return '<label class="btn sm" tabindex="0">'+label+'<input hidden type="file" data-upload="'+key+'" '+(many?'multiple':'')+' accept="image/png,image/jpeg,image/webp,image/gif,image/avif"></label>';
}
function upload(key,title,wide=false){
  const src=target(key);
  return '<div class="upload">'+(src?'<img src="'+imgSrc(src)+'" alt="" class="'+(wide?'widepic':'')+'">':'')+'<div><b>'+title+'</b>'+picker(key,src?'تغيير الصورة':'إضافة صورة')+'</div></div>';
}
function assignClient(r,i,label){
  const active=data.roles[r].clientIds.includes(data.clients[i].id);
  return '<label class="toggle"><input type="checkbox" data-role-index="'+r+'" data-client-index="'+i+'" '+(active?'checked':'')+'>'+label+'</label>';
}
function clientVisibility(i){
  return '<div class="client-visibility"><b>تظهر في</b><label class="toggle"><input type="checkbox" data-key="clients.'+i+'.listed" '+(data.clients[i].listed?'checked':'')+'>التعاونات العامة</label>'+
    data.roles.map((r,j)=>assignClient(j,i,x(r.title))).join('')+'</div>';
}
function linkEditor(path,group){
  const clients=group==='clients',social=group==='links',items=target(path);
  return items.map((item,i)=>{
    const key=path+'.'+i;
    const badge=clients?'شعار الجهة':'أيقونة اختيارية';
    const title=clients?'اسم الجهة':social?'اسم المنصّة':'نص الزر';
    return '<div class="link-row">'+
      '<div class="line"><b>'+(clients?'الجهة':social?'المنصّة':'الرابط')+' '+(i+1)+'</b><div class="buttons">'+controls(group,i,items.length)+btn(group+'Remove','حذف','sm remove',i)+'</div></div>'+
      fields(input(key+'.title',title,55,'text',clients?'اسم الشركة':social?'إنستغرام':'شاهد الفيديو'),input(key+'.url',clients?'رابط اختياري':'الرابط',2048,'url','https://'))+
      (clients?clientVisibility(i):'')+
      (social||clients?'<div class="inline-icon">'+(item.image?'<img src="'+imgSrc(item.image)+'" alt="">':'')+picker(key+'.image',item.image?'تغيير الصورة':'+ '+badge)+(item.image?btn(group+'Clear','إزالة الصورة','sm',i):'')+'</div>':'')+
      '</div>';
  }).join('');
}
function editProfile(){
  return card(line('بطاقتك الشخصية'),'<div class="line">'+upload('avatar','صورة النبذة')+(data.avatar?btn('removeAvatar','إخفاء الصورة','sm'):'')+'</div>',
    fields(input('name','الاسم',28),input('tagline','المسمّى أو التعريف المختصر',90)),input('bio','نبذة عنك',2500,'area'),
    line('التواصل',btn('social','إدارة روابط التواصل','sm')));
}
function editClients(){
  return card(line('شعارات الشركات',btn('addClient','+ إضافة شركة','orange')),
    fields(input('clientsTitle','عنوان الصفحة',45),input('clientsNav','اسم الزر الرئيسي',13)),
    toggle('demoClients','إظهار تنبيه «شعارات افتراضية»'),
    data.clients.length?'<div class="company-edit">'+linkEditor('clients','clients')+'</div>':'<p>أضيفي أول شركة حتى يظهر زر الشركات على الشاشة الرئيسية.</p>');
}
function dropdown(key,label,options,fallback=''){
  const value=target(key)??fallback;
  const rows=Object.entries(options).map(([v,title])=>'<option value="'+x(v)+'" '+(value===v?'selected':'')+'>'+x(title)+'</option>').join('');
  return '<label>'+x(label)+'<select data-key="'+key+'">'+rows+'</select></label>';
}
function editAchievements(){
  const destinations={'':'بدون رابط'};
  if(data.clients.some(c=>c.listed!==false))destinations.clients=data.clientsNav;
  for(const role of data.roles){
    destinations['role:'+role.id]='شخصية · '+role.title;
    for(const p of role.projects)destinations['work:'+p.id]='مشروع · '+p.title;
  }
  const options={design:'تصميم',film:'فيديو',team:'عملاء',award:'خبرة',trophy:'كأس',building:'شركة'};
  const rows=data.achievements.map((item,i)=>{
    const key='achievements.'+i+'.';

    return '<div class="link-row stat-editor">'+line('إنجاز '+(i+1),controls('achievements',i,data.achievements.length)+btn('achievementsRemove','حذف','sm remove',i))+
      '<div class="stat-fields">'+input(key+'value','الرقم',9,'text','24+')+input(key+'label','وصف الإنجاز',45,'text','حملة إعلانية')+
      dropdown(key+'icon','الرمز',options,'trophy')+'</div>'+
      fields(input(key+'name','اسم الكأس',32,'text','شركاء الحكاية'),dropdown(key+'tier','مستوى الكأس',{bronze:'برونزي',silver:'فضي',gold:'ذهبي',platinum:'بلاتيني'},'gold'))+
      input(key+'story','قصة الإنجاز',150,'area')+dropdown(key+'target','يفتح الكأس',destinations)+'</div>';
  });
  return card(line('بطاقات الإنجازات',btn('addAchievement','+ إضافة إنجاز','orange')),
    input('awardsTitle','اسم القسم والزر',14),toggle('demoAchievements','إظهار تنبيه «أرقام افتراضية»'),
    rows.length?rows.join(''):'<p>أضيفي أول إنجاز حتى يظهر زر الإنجازات على الشاشة الرئيسية.</p>');
}
function editLinks(){
  return card(line('دعوة للتواصل'),input('contactHeading','عنوان صفحة التواصل',48),input('contactText','نص الدعوة',220,'area'))+
    card(line('حساباتك وروابطك',btn('addLink','+ إضافة رابط','orange')),
    fields(input('email','البريد الإلكتروني',125,'email'),input('phone','رقم الاتصال وواتساب مع رمز الدولة',22,'tel','+964 …')),
    '<small>أضيفي بريدًا أو رقمًا أو رابطًا واحدًا على الأقل. تگدرين تضيفين صورة صغيرة يم كل رابط.</small>',linkEditor('links','links'));
}
function roleTabs(){
  return '<div class="tabs">'+data.roles.map((r,i)=>'<button aria-current="'+(i===roleId)+'" data-op="role" data-i="'+i+'"><img src="'+imgSrc(r.image)+'" alt="">'+x(r.title||'بلا اسم')+'</button>').join('')+
    (tab==='roles'?btn('addRole','+ إضافة شخصية'):'')+'</div>';
}
function controls(group,i,n){
  return (i>0?btn(group+'Up','تقديم','sm',i):'')+(i<n-1?btn(group+'Down','تأخير','sm',i):'');
}
function editRole(){
  return roleTabs()+card(line('الشخصية '+(roleId+1),controls('role',roleId,data.roles.length)+
    (data.roles.length>1?btn('deleteRole','حذف الشخصية','sm remove') :'')),
    upload(R()+'image','صورة الشخصية · يفضّل صورة عمودية'),
    fields(input(R()+'title','اسم الشخصية',24),input(R()+'label','النص أسفل الاسم',35)),
    input(R()+'summary','عنوان النبذة',170),input(R()+'bio','نبذة عنّي في هذا التخصّص',1400,'area'),
    fields(input(R()+'skills','المهارات، افصلي بينها بفاصلة',210),
      '<label>رمز النبذة<select data-key="'+R()+'icon">'+Object.entries({design:'قلم',film:'فيلم',team:'أشخاص',building:'شركة',trophy:'كأس',award:'وسام'}).map(([id,label])=>'<option value="'+id+'" '+(role().icon===id?'selected':'')+'>'+label+'</option>').join('')+'</select></label>'),
    input(R()+'workHeading','عنوان قسم الأعمال',55),
    line('أعمال الشخصية ('+role().projects.length+')',btn('openWorks','إدارة الأعمال','orange')))+
    card(line('شركات وعملاء الشخصية',btn('addRoleClient','+ إضافة جهة للشخصية','sm')),
      input(R()+'clientHeading','عنوان القسم والزر',35),
      '<small>اختاري الجهات المرتبطة بهالتخصّص. تقدرين تختارين نفس الجهة لأكثر من شخصية، أو تخلّينها ضمن نماذج الأعمال فقط.</small>',
      '<div class="role-choices">'+data.clients.map((c,i)=>assignClient(roleId,i,(c.image?'<img src="'+imgSrc(c.image)+'" alt="">':'')+'<span dir="auto">'+x(c.title||'جهة جديدة')+'</span>')).join('')+'</div>');
}
function editWorks(){
  const list=role().projects;
  if(workId===-1){
    return roleTabs()+card(line('أعمال '+role().title,btn('newLink','+ إضافة رابط')+btn('newImages','+ إضافة صور')+btn('addWork','+ إضافة عمل','orange')),
      list.length?'<div>'+list.map((p,i)=>'<div class="item">'+(p.images[0]?'<img src="'+imgSrc(p.images[0])+'" alt="">':'<span class="url-image">↗</span>')+'<button class="name" data-op="editWork" data-i="'+i+'">'+x(p.title||'عمل بلا عنوان')+'<small>'+x([p.type,p.year,p.images.length?'صور ('+p.images.length+')':'',p.links.length?'روابط ('+p.links.length+')':''].filter(Boolean).join(' · '))+'</small></button><div class="buttons">'+controls('work',i,list.length)+btn('editWork','تعديل','sm',i)+btn('deleteWork','حذف','sm remove',i)+'</div></div>').join('')+'</div>':
      '<p>ماكو أعمال بعد. أضف أول عمل حتى يظهر بمعرض هذه الشخصية.</p>');
  }
  const p=project();
  return card(line('تفاصيل العمل',btn('openWorks','رجوع للأعمال','sm')),
    fields(input(P()+'title','عنوان العمل'),input(P()+'type','نوع العمل')),
    fields(input(P()+'year','السنة أو فترة التعاون',45),'<label>شكل العرض<select data-key="'+P()+'format"><option value="photo">صور وتصاميم</option><option value="reel" '+(p.format==='reel'?'selected':'')+'>مقطع عمودي مع زر تشغيل</option></select></label>'),
    line('روابط العمل',btn('addWorkLink','+ إضافة رابط','sm')),
    linkEditor(P()+'links','workLinks')||'<small>روابط لفيديو أو منشور أو موقع. تگدرين تحفظين العمل برابط فقط، بدون غلاف.</small>',
    line('صور العمل'),
    '<div class="drop" tabindex="0">'+picker(P()+'images','+ إضافة صور من الجهاز',true)+'<span>أو اسحبي الصور هنا أو الصقيها باستخدام Ctrl + V</span></div>',
    '<small>الصورة الأولى هي الغلاف. اضغطي «تقديم» لاختيار غلاف آخر. إذا كان أول رابط مطابقًا لرابط جهة في قسم الشركات، يظهر شعارها على البطاقة. أول رابط للمقطع العمودي هو رابط التشغيل.</small>',
    '<div>'+p.images.map((src,i)=>'<div class="item"><img src="'+imgSrc(src)+'" alt=""><b class="name">'+(i===0?'الغلاف':'صورة '+(i+1))+'</b><div class="buttons">'+controls('img',i,p.images.length)+picker(P()+'images.'+i,'استبدال')+btn('deleteImg','حذف','sm remove',i)+'</div></div>').join('')+'</div>',
    input(P()+'description','قصة العمل',4000,'area'),
    fields(input(P()+'noteTitle','عنوان تفصيلة إضافية (اختياري)',80,'text','فكرة النص أو إيقاع المشهد'),
      '<label>ربط العمل بجهة (اختياري)<select data-key="'+P()+'clientId"><option value="">بدون جهة</option>'+data.clients.filter(c=>role().clientIds.includes(c.id)).map(c=>'<option value="'+x(c.id)+'" '+(p.clientId===c.id?'selected':'')+'>'+x(c.title)+'</option>').join('')+'</select></label>'),
    input(P()+'note','تفصيلة إضافية تظهر تحت قصة العمل',1000,'area'),
    '<label>الشخصية<select id="move">'+data.roles.map((r,i)=>'<option value="'+i+'" '+(roleId===i?'selected':'')+'>'+x(r.title)+'</option>').join('')+'</select></label>',
    line('',btn('openWorks','تم، رجوع للأعمال','orange')));
}
function editDesign(){
  return card(line('نصوص شاشة الاختيار'),
    fields(input('title','العنوان الرئيسي',24),input('action','زر عرض الأعمال',19)),
    fields(input('contact','زر التواصل',16),input('about','زر النبذة',16)),
    fields(input('brand','الاسم على إطار التلفزيون',18),input('marker','شارة الاختيار',4)),
    fields(input('next','زر العمل التالي',25),input('projectLink','زر رابط العمل',25)),
    fields(input('empty','رسالة المعرض الفارغ',80),input('whatsapp','زر واتساب',25)))+
    card(line('هوية الموقع'),input('accent','اللون الرئيسي',7,'color'),
    fields(upload('room','خلفية الغرفة',true),upload('logo','رمز الموقع')),
    line('المؤثرات'),toggle('controller','إظهار اليدين ويد التحكّم التفاعلية'),toggle('motion','حركة اليد والبطاقات والانتقالات السلسة'),toggle('intro','تشويش قصير عند التشغيل'),toggle('scan','خطوط شاشة التلفزيون'),
    dropdown('musicLevel','مستوى الموسيقى عند تشغيلها من زر السماعة',{'0':'بدون موسيقى','0.16':'منخفض','0.32':'متوسط','0.55':'مرتفع'}),
    '<p>المؤثرات الصوتية تشتغل دائمًا. الموسيقى تبدأ مطفّية، ويتذكّر المتصفح اختيار الزائر.</p>');
}
function draw(top=false){
  document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-current',String(b.dataset.tab===tab)));
  const [title,hint]=sections[tab];
  editor.innerHTML='<h2>'+title+'</h2><p>'+hint+'</p>'+({profile:editProfile,clients:editClients,achievements:editAchievements,social:editLinks,roles:editRole,works:editWorks,design:editDesign}[tab])();
  if(top)window.scrollTo(0,0);
}
function reorder(list,i,offset){
  const j=i+offset;
  [list[i],list[j]]=[list[j],list[i]];return j;
}
const request=window.portfolioRequest;
const imgSrc=value=>x(/^https?:\/\//.test(value)?value:"../"+value);
async function run(task){
  if(busy)return;
  busy=true;editor.inert=true;
  try{await task()}catch(err){notice(err.message==='Failed to fetch'?'انقطع الاتصال. تحققي من الإنترنت ثم أعيدي المحاولة.':err.message,true)}
  finally{editor.inert=false;busy=false}
}
async function uploadImage(file){
  let bitmap;
  try{bitmap=await createImageBitmap(file)}catch{throw new Error('تعذّر فتح الصورة. جرّب صورة JPG أو PNG.')}
  const ratio=Math.min(1,2400/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(bitmap.width*ratio));canvas.height=Math.max(1,Math.round(bitmap.height*ratio));
  const ctx=canvas.getContext('2d');ctx.imageSmoothingQuality='high';
  ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
  let blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.91));
  if(!blob||blob.type!=='image/webp'){ctx.globalCompositeOperation='destination-over';ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.88))}
  if(!blob||!['image/webp','image/jpeg'].includes(blob.type))throw new Error('تعذّر تحويل الصورة.');
  return (await request('upload',blob)).ref;
}
document.addEventListener('input',e=>{
  const t=e.target;
  if(t.dataset.clientIndex!==undefined){
    const r=data.roles[Number(t.dataset.roleIndex)],id=data.clients[Number(t.dataset.clientIndex)].id;
    if(t.checked&&!r.clientIds.includes(id))r.clientIds.push(id);
    if(!t.checked)unassign(r,id);
    changed();return;
  }
  if(t.dataset.key){
    setValue(t.dataset.key,t.type==='checkbox'?t.checked:t.value);
    if(t.dataset.key===R()+'title')$('.tabs button[aria-current=true]').lastChild.textContent=t.value||'بلا اسم';
    changed();
  }
});
document.addEventListener('change',e=>{
  const t=e.target;
  if(t.id==='move'){
    const [p]=role().projects.splice(workId,1);roleId=Number(t.value);
    if(!role().clientIds.includes(p.clientId))delete p.clientId;
    workId=role().projects.push(p)-1;changed();draw();return;
  }
  if(t.dataset.upload&&t.files?.length){
    importImages(t.dataset.upload,[...t.files],t.multiple).finally(()=>t.value='');
  }
});
async function importImages(key,files,multiple){
  const images=files.filter(f=>/^image\/(png|jpeg|webp|gif|avif)$/i.test(f.type));
  if(!images.length)return notice('اختر صورة بصيغة JPG أو PNG أو WebP أو AVIF.',true);
  await run(async()=>{
    const incoming=[];
    for(const file of images){
      notice('تجهيز الصورة '+(incoming.length+1)+' من '+images.length+'…');
      incoming.push(await uploadImage(file));
    }
    if(multiple)target(key).push(...incoming);else setValue(key,incoming[0]);
    changed();draw();notice('أُضيفت الصور. اضغطي حفظ التغييرات لتثبيتها.');
  });
}
editor.addEventListener('dragover',e=>{
  if(!$('.drop'))return;
  e.preventDefault();$('.drop').classList.add('hot');
});
editor.addEventListener('dragleave',e=>{
  if(!editor.contains(e.relatedTarget))$('.drop')?.classList.remove('hot');
});
editor.addEventListener('drop',e=>{
  if(!$('.drop'))return;
  e.preventDefault();$('.drop').classList.remove('hot');
  importImages(P()+'images',[...e.dataTransfer.files],true);
});
document.addEventListener('paste',e=>{
  if(!busy&&$('.drop')&&e.clipboardData.files.length){
    e.preventDefault();importImages(P()+'images',[...e.clipboardData.files],true);
  }
});
function unassign(r,id){
  r.clientIds=r.clientIds.filter(k=>k!==id);
  for(const p of r.projects)if(p.clientId===id)delete p.clientId;
}
function normalizeLinks(){
  const groups=[data.links,data.clients,...data.roles.flatMap(r=>r.projects.map(p=>p.links))];
  for(const items of groups)for(const item of items){
    item.url=item.url.trim();
    if(item.url && !/^[a-z]+:/i.test(item.url))item.url='https://'+item.url.replace(/^\/\//,'');
    if(item.url&&!item.title.trim()){
      try{item.title=new URL(item.url).hostname.replace(/^www\./i,'')}catch{}
    }
  }
}
function preview(){
  const frame=$('iframe'), dialog=$('#preview');
  const hash=tab==='roles'?'#role/'+roleId:tab==='works'?(workId>=0?'#work/'+roleId+'/'+workId:'#role/'+roleId):tab==='profile'?'#about':tab==='social'?'#contact':['achievements','clients'].includes(tab)?'#'+tab:'';
  frame.onload=()=>frame.contentWindow.postMessage({portfolio:data,worksList:tab==='works'&&workId===-1,role:tab==='roles'||tab==='works'?roleId:0},location.origin);
  frame.src='../?preview='+Date.now()+hash;dialog.showModal();
}
document.addEventListener('click',e=>{
  if(busy)return;
  const button=e.target.closest('button');if(!button)return;
  if(button.dataset.tab){tab=button.dataset.tab;workId=-1;draw(true);return}
  const op=button.dataset.op,i=Number(button.dataset.i);
  if(!op)return;
  const step=op.endsWith('Down')?1:-1;
  const group=/^(achievements|clients|links|workLinks)(Up|Down|Clear|Remove)$/.exec(op);
  if(group){
    const list=group[1]==='workLinks'?project().links:data[group[1]];
    if(group[2]==='Remove'){
      if(group[1]==='clients')for(const r of data.roles)unassign(r,list[i].id);
      list.splice(i,1);
    }
    else if(group[2]==='Clear')list[i].image='';
    else reorder(list,i,step);
    changed();draw();return;
  }
  switch(op){
    case 'preview':normalizeLinks();draw();preview();return;
    case 'social':tab='social';draw(true);return;
    case 'close':$('#preview').close();return;
    case 'save':run(async()=>{
      normalizeLinks();draw();
      if(!dirty){notice("ماكو تغييرات جديدة للنشر.");return}
      const result=await request('save',JSON.stringify(data));data.revision=result.revision;
      changed(false);notice('تم نشر التغييرات على الموقع.');
    });return;
case 'signout':
      if(dirty&&!confirm('تسجيل الخروج وإلغاء التعديلات غير المحفوظة؟'))return;
      dirty=false;location.reload();return;
    case 'rotate':
      if(!confirm('تبديل رمز آيات؟ يتوقف الرمز القديم مباشرة.'))return;
      run(async()=>{
        const answer=await request('rotate');
        $('#replacement input').value=answer.secret;
        $('#replacement').showModal();
      });return;
    case 'copyCode':
      $('#replacement input').select();
      navigator.clipboard.writeText($('#replacement input').value).then(()=>button.textContent='تم النسخ').catch(()=>button.textContent='انسخ يدوياً');
      return;
    case 'doneCode':
      $('#replacement').close();$('#replacement input').value='';return;

    case 'role':roleId=i;workId=-1;draw();return;
    case 'openWorks':tab='works';workId=-1;draw(true);return;
    case 'editWork':workId=i;draw(true);return;
    case 'addLink':data.links.push({title:'',url:'',image:''});break;
    case 'addAchievement':data.achievements.push({value:'',label:'',icon:'trophy',tier:'gold',name:'',story:'',target:''});break;
    case 'addClient':case 'addRoleClient':{
      const id=crypto.randomUUID();
      data.clients.push({title:'',url:'',image:'',id,listed:op==='addClient'});
      if(op==='addRoleClient'){role().clientIds.push(id);tab='clients'}
      break;
    }
    case 'addWorkLink':project().links.push({title:'',url:''});break;
    case 'removeAvatar':data.avatar='';break;
    case 'addRole':roleId=data.roles.push({id:crypto.randomUUID(),title:'شخصية جديدة',label:'',image:role().image,summary:'',bio:'',skills:'',icon:'design',workHeading:'أعمالي',clientHeading:'عملائي',clientIds:[],projects:[]})-1;break;
    case 'deleteRole':
      if(data.roles.length===1||!confirm('حذف شخصية «'+role().title+'» وكل أعمالها من الموقع؟'))return;
      data.roles.splice(roleId,1);roleId=0;break;
    case 'roleUp':case 'roleDown':roleId=reorder(data.roles,i,step);break;
    case 'newImages':case 'newLink':case 'addWork':
      workId=role().projects.push({id:crypto.randomUUID(),title:'عمل جديد',type:'',description:'',year:String(new Date().getFullYear()),format:'photo',links:op==='newLink'?[{title:data.projectLink,url:''}]:[],images:[]})-1;
      break;
    case 'deleteWork':
      if(!confirm('حذف «'+role().projects[i].title+'» من المعرض؟'))return;
      role().projects.splice(i,1);break;
    case 'workUp':case 'workDown':reorder(role().projects,i,step);break;
    case 'imgUp':case 'imgDown':reorder(project().images,i,step);break;
    case 'deleteImg':project().images.splice(i,1);break;
    default:return;
  }
  changed();draw(['addWork','addRole','newImages','newLink'].includes(op));
  if(['addAchievement','addClient','addRoleClient','addLink','addWorkLink','newLink'].includes(op)){
    const row=[...document.querySelectorAll('.link-row')].at(-1);
    row.querySelector(op==='newLink'?'input[type=url]':'input').focus();
    row.scrollIntoView({block:'center'});
  }
  if(op==='newImages'){
    $('.drop').scrollIntoView({block:'center'});
    $('.drop input').click();
  }
});
document.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&e.target.matches('label[tabindex]'))e.target.querySelector('input').click();
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();$('[data-op="save"]').click()}
});
window.addEventListener('beforeunload',e=>{if(dirty||busy){e.preventDefault();e.returnValue=''}});
$('#preview').addEventListener('close',()=>{$('iframe').onload=null;$('iframe').removeAttribute('src')});
for(const b of document.querySelectorAll('nav button')){
  b.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+sections[b.dataset.tab][2]+'"/></svg>');
}
changed(false);draw();
