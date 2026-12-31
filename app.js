'use strict';
const $ = s => document.querySelector(s);
const tv = $('.tv'), page = $('#page'), home = $('.selection'), stage = $('.stage');
const welcome = $('.welcome'), loading = $('.loading'), play = $('.play');
const preview = window.parent !== window && new URLSearchParams(location.search).has('preview');
let site = window.PORTFOLIO;
let current = 0, mode = 'home', project = 0, photo = 0, audioCtx, bootTimer, noiseTimer;
const reduceMotion=matchMedia('(prefers-reduced-motion:reduce)');
const canMove=()=>site.motion!==false&&!reduceMotion.matches;
const listedClients=()=>site.clients?.filter(c=>c.listed!==false)||[];
const navAvailable=key=>key==='clients'?listedClients().length:site[key]?.length;
const paths = {
  down:'M12 4v16m-7-7 7 7 7-7',up:'M12 20V4m-7 7 7-7 7 7',
  left:'M15 5 8 12l7 7',right:'M9 5l7 7-7 7',
  expand:'M8 3H4a1 1 0 0 0-1 1v4m13-5h4a1 1 0 0 1 1 1v4M3 16v4a1 1 0 0 0 1 1h4m13-5v4a1 1 0 0 1-1 1h-4',
  shrink:'M3 8h5V3m8 0v5h5M3 16h5v5m13-5h-5v5',
  mute:'M3 9h4l5-5v16l-5-5H3zM17 10l5 5m0-5-5 5',
  audio:'M2 9h4l5-5v16l-5-5H2zM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',
  power:'M12 2v10M6.5 5a9 9 0 1 0 11 0',
  phone:'M5 3h3a1 1 0 0 1 1 .8l.9 3.7a1.6 1.6 0 0 1-.45 1.55L8 10.5a14 14 0 0 0 5.5 5.5l1.45-1.45a1.6 1.6 0 0 1 1.55-.45l3.7.9a1 1 0 0 1 .8 1v3a2 2 0 0 1-2.2 2A18 18 0 0 1 3 5.2 2 2 0 0 1 5 3Z',
  mail:'M2 5h20v14H2zM2 6l10 8L22 6',
  open:'M7 17 19 5M6 5h13v13',
  close:'m6 6 12 12M6 18 18 6',
  copy:'M9 9h12v12H9zM15 6V3H3v12h3',
  tick:'m4 13 5 5L20 6',
  lock:'M6 10h12v10H6zM8 10V7a4 4 0 0 1 8 0v3M12 14v2',
  trophy:'M7 3h10v6a5 5 0 0 1-10 0zM7 5H3v2c0 3 2 5 5 5m9-7h4v2c0 3-2 5-5 5m-4 2v4m-4 3 1-3h6l1 3z',
  team:'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M12.5 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M17 3a4 4 0 0 1 0 8m1 3a5 5 0 0 1 4 5v2',
  design:'m14 5 5 5M4 15 17 2l5 5L9 20l-6 1zM4 15l5 5',
  film:'M3 3h18v18H3zM7 3v18M17 3v18M3 8h4M3 15h4M17 8h4m-4 7h4M7 12h10',
  award:'M19 9a7 7 0 1 1-14 0 7 7 0 1 1 14 0M8 15 6 22l6-3 6 3-2-7M10 9l1.5 1.5L15 7',
  building:'M2 21h20M4 21V4l10-2v19m0-14h6v14M8 7h2M8 11h2m-2 4h2'
};
const icon = k => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(['left','right'].includes(k)?3:2)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>';
const esc = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const external = (url,text,image) => /^https?:\/\//i.test(url) ? '<a class="link" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+(image?'<img class="link-logo" alt="" src="'+esc(image)+'">':'')+esc(text)+icon('open')+'</a>' : '';
function tool(kind, glyph, title){
  const el=$('[data-do="'+kind+'"]');
  el.innerHTML=icon(glyph); el.title=title; el.setAttribute('aria-label',title);
}
// Playback starts from a real visitor gesture, including touch and keyboard.
const soundtrack=new Audio();
soundtrack.preload='none';
soundtrack.loop=true;
soundtrack.src='assets/audio/amber-arcade.mp3';
let interacted=false, musicOn=false;
if(!preview)try{musicOn=localStorage.getItem('playfolio.music')==='on'}catch{}
function musicVolume(){
  const level=Number(site.musicLevel??.32);
  return Number.isFinite(level)?Math.max(0,Math.min(1,level)):.32;
}
function syncMusic(){
  const volume=musicVolume();
  if(!interacted||!musicOn||!volume||document.hidden||tv.classList.contains('off')){
    soundtrack.pause();
    return;
  }
  soundtrack.volume=volume;
  if(soundtrack.paused)soundtrack.play().catch(err=>{
    if(err.name==='NotAllowedError')interacted=false;
  });
}
function beginAudio(e){
  if(!e.isTrusted||e.altKey||e.ctrlKey||e.metaKey||e.button>0)return;
  interacted=true;
  if(!e.target.closest?.('[data-do="audio"],[data-pad="audio"],[data-do="power"]')&&soundtrack.paused)syncMusic();
}
document.addEventListener('click',beginAudio,true);
document.addEventListener('keydown',beginAudio,true);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)stopEffects();
  syncMusic();
});
window.addEventListener('pagehide',()=>{soundtrack.pause();stopEffects()});
window.addEventListener('pageshow',syncMusic);
function updateTools(){
  const available=musicVolume()>0;
  const label=musicOn?'إيقاف الموسيقى':'تشغيل الموسيقى';
  tool('audio',musicOn?'audio':'mute',label);
  for(const b of document.querySelectorAll('[data-do="audio"],[data-pad="audio"]')){
    b.hidden=!available;
    b.title=label;b.setAttribute('aria-label',label);b.setAttribute('aria-pressed',String(musicOn&&available));
  }
  syncMusic();
  const full = document.fullscreenElement || document.body.classList.contains('wide');
  document.body.classList.toggle('has-pad',site.controller!==false && !full);
  $('.controller').hidden=!document.body.classList.contains('has-pad');
  cable.refresh();
  tool('expand',full?'shrink':'expand',full?'تصغير الشاشة':'ملء الشاشة');
  tool('power','power',tv.classList.contains('off')?'تشغيل الشاشة':'إطفاء الشاشة');
}
// Standalone clips avoid seeking in a data URL on HTML-only audio players.
const AudioEngine=window.AudioContext||window.webkitAudioContext;
const mediaCues=new Set();
function mediaCue(name,level=1,rate=1,delay=0,limit=Infinity,button=false){
  const bank=window.CONSOLE_AUDIO;
  if(!bank||document.hidden||tv.classList.contains('off'))return;
  const clip=new Audio();
  let timer;
  function finish(){
    clearTimeout(timer);
    clip.pause();
    mediaCues.delete(finish);
  }
  function begin(){
    clip.volume=Math.min(1,level);
    clip.preservesPitch=false;
    clip.playbackRate=rate;
    clip.addEventListener('ended',finish,{once:true});
    if(limit<bank.cues[name][1])clip.addEventListener('playing',()=>{
      timer=setTimeout(finish,1000*limit/rate);
    },{once:true});
    clip.src='assets/audio/'+name+'.mp3';
    clip.play().catch(finish);
  }
  // A short key click can coincide with the start of a new loading sequence.
  if(!button)mediaCues.add(finish);
  if(delay)timer=setTimeout(begin,delay*1000);
  else begin();
}
// Decode the offline sound bank once. The first gesture must unlock Web Audio synchronously.
let soundBank, effectsBus;
function unlockEffects(){
  if(!AudioEngine||document.hidden||tv.classList.contains('off'))return false;
  try {
    audioCtx ??= new AudioEngine({latencyHint:'interactive'});
    if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});
    return true;
  }catch{return false}
}
function stopEffects(){
  for(const stop of mediaCues)stop();
  if(!effectsBus)return;
  const bus=effectsBus;
  effectsBus=null;
  bus.gain.setTargetAtTime(0,audioCtx.currentTime,.008);
  setTimeout(()=>bus.disconnect(),55);
}
function clickSound(tone=460){
  if(!unlockEffects())return mediaCue('fill',.44,Math.min(1.5,tone/460),0,.10,true);
  try {
    const osc=audioCtx.createOscillator(), vol=audioCtx.createGain(), t=audioCtx.currentTime;
    osc.type='triangle'; osc.frequency.setValueAtTime(tone,t); osc.frequency.exponentialRampToValueAtTime(tone*1.55,t+.066);
    vol.gain.setValueAtTime(.115,t); vol.gain.exponentialRampToValueAtTime(.001,t+.078);
    osc.connect(vol).connect(audioCtx.destination); osc.start(); osc.stop(t+.08);
  }catch{}
}
// Each cue specifies the sample, gain, playback speed, delay and optional length in source seconds.
function playEffects(...cues){
  stopEffects();
  if(!unlockEffects())return cues.forEach(cue=>mediaCue(...cue));
  const bank=window.CONSOLE_AUDIO;
  if(!bank)return clickSound();
  const bus=effectsBus=audioCtx.createGain();
  bus.connect(audioCtx.destination);
  soundBank ??= audioCtx.decodeAudioData(Uint8Array.from(atob(bank.mp3),c=>c.charCodeAt(0)).buffer).catch(()=>null);
  soundBank.then(buffer=>{
    if(bus!==effectsBus)return;
    if(!buffer)return cues.forEach(cue=>mediaCue(...cue));
    const now=audioCtx.currentTime;
    for(const [name,level=1,rate=1,delay=0,limit=Infinity] of cues){
      const [offset,length]=bank.cues[name], duration=Math.min(length,limit);
      const source=audioCtx.createBufferSource(), volume=audioCtx.createGain();
      source.buffer=buffer;
      source.playbackRate.value=rate;
      const start=now+delay, end=start+duration/rate;
      volume.gain.setValueAtTime(level,start);
      volume.gain.setValueAtTime(level,end-.024);
      volume.gain.linearRampToValueAtTime(0,end);
      source.connect(volume).connect(bus);
      source.start(start,offset,duration);
    }
  });
}
function roleSound(index){
  const labels={COPYWRITER:'type',SCRIPTWRITER:'film','CONTENT CREATOR':'photo'};
  const label=site.roles[index]?.label?.trim().toUpperCase();
  return labels[label]||['type','film','photo'][index%3];
}
function loadingSound(view,index,duration){
  const seconds=duration/1000;
  if(!view){
    playEffects(['start',1,1,0,seconds],['fill',.58,1.1,seconds*.32,seconds*.74],['done',.77,1,seconds]);
  }else{
    const role=view==='role';
    const cues=role?[[roleSound(index),.94,1,0,seconds]]:[];
    cues.push(['fill',role ? .45 : .59,1.12,seconds*.27,seconds*.81]);
    if(!role)cues.push(['done',.56,1.24,seconds]);
    playEffects(...cues);
  }
}
function endBoot(){
  clearTimeout(bootTimer);clearInterval(noiseTimer);$('.signal').hidden=true;
}
function boot(ms=220,powered=false){
  endBoot();
  if(!site.intro||(!powered&&reduceMotion.matches))return;
  if(reduceMotion.matches)ms=320;
  const signal=$('.signal'), canvas=$('.signal canvas'), ctx=canvas.getContext('2d');
  signal.style.setProperty('--noise-time',ms+'ms');
  const im=ctx.createImageData(canvas.width,canvas.height), pix=new Uint32Array(im.data.buffer);
  function frame(){
    for(let i=0;i<pix.length;i++)pix[i]=0xff000000 | (Math.random()*200|0)*65793;
    ctx.putImageData(im,0,0);ctx.fillStyle='#ffffff25';ctx.fillRect(0,Math.random()*canvas.height,canvas.width,9);
  }
  signal.hidden=false;
  frame();
  if(!reduceMotion.matches)noiseTimer=setInterval(frame,48);
  bootTimer=setTimeout(endBoot,ms);
}
function init(){
  document.body.classList.toggle('still',site.motion===false);
  document.title=site.name+' | '+(site.tagline||site.brand);
  document.documentElement.style.setProperty('--orange',site.accent);
  $('.room').style.backgroundImage='url("'+encodeURI(site.room)+'")';
  $('.maker').textContent=site.brand;
  if(site.controller!==false)$('.controller img').src='assets/images/ayat-pad.webp';
  $('.pad-name').textContent=site.brand;
  for (const id of ['contact','about']){
    const b=$('[data-pad="'+id+'"]'); b.title=site[id];b.setAttribute('aria-label',site[id]);
  }
  $('.identity img').src=site.logo;
  $('link[rel="icon"]').href=site.logo;
  $('.identity span').textContent=site.name;
  const name=site.name.trim().split(/\s+/), surname=name.length>1?name.pop():'';
  $('#welcome-name').innerHTML=esc(name.join(' '))+(surname?' <em>'+esc(surname)+'</em>':'');
  $('.splash-copy p').textContent=site.tagline;
  $('.splash-logo b').textContent=site.brand;
  $('.splash-logo img').src=site.logo;
  $('.splash-art img').src=site.avatar||site.roles[0].image;
  $('.phosphor').hidden=!site.scan;
  const words=site.title.trim().split(/\s+/), last=words.pop();
  $('h1').innerHTML='<strong>'+esc(words.join(' '))+' <em>'+esc(last)+'</em></strong>';
  $('.players').classList.toggle('pair',site.roles.length===2);
  play.setAttribute('aria-label',site.action);
  for(const k of ['about','contact','gallery']) $('footer [data-do="'+k+'"] span').textContent=k==='gallery'?site.action:site[k];
  $('footer [data-do="contact"] i').innerHTML=icon('phone');
  for(const [key,glyph,title] of [['achievements','trophy',site.awardsTitle],['clients','building',site.clientsNav]]){
    const shortcut=$('footer [data-do="'+key+'"]');
    shortcut.hidden=!navAvailable(key);
    shortcut.querySelector('i').innerHTML=icon(glyph);
    shortcut.querySelector('span').textContent=title;
  }
  for(const k of ['left','right']){
    const arrow=$('.arrow.'+k); arrow.innerHTML=icon(k);arrow.hidden=site.roles.length<2;
  }
  $('.players').innerHTML=site.roles.map((role,i)=>
    '<button class="player" data-do="pick" data-i="'+i+'"><span class="card-face"><span class="portrait"><img draggable="false" src="'+esc(role.image)+'" alt=""></span><span class="caption"><b dir="auto">'+esc(role.title)+'</b><small dir="auto">'+esc(role.label)+'</small></span><span class="marker" aria-hidden="true">'+esc(site.marker)+'</span></span></button>'
  ).join('');
  current=Math.min(current, site.roles.length-1);
  updateTools();selectRole(current);
}
// Fit author-supplied names without cropping their Arabic letterforms.
function fitLabels(){
  const compact=matchMedia('(max-aspect-ratio: 6/5)').matches;
  const max=$('.screen').clientWidth;
  function fit(element,width){
    element.style.fontSize='';
    const ratio=(width??element.clientWidth)/element.scrollWidth;
    if(ratio<1)element.style.fontSize=(parseFloat(getComputedStyle(element).fontSize)*ratio*.98)+'px';
  }
  if(!welcome.hidden)fit($('#welcome-name'),$('.splash-copy').clientWidth*.96);
  if(home.hidden)return;
  fit($('h1 strong'),max*(compact ? .67 : .33));
  for(const text of document.querySelectorAll('.caption b,.caption small,.identity span,.maker')){
    fit(text);
  }
}
new ResizeObserver(fitLabels).observe($('.screen'));
document.fonts.addEventListener('loadingdone',fitLabels);
function cycle(i,n=site.roles.length){return (i%n+n)%n}
function selectRole(i){
  current=cycle(i);
  document.querySelectorAll('.player').forEach((btn,j)=>{
    const pos=j===current?'selected':j===cycle(current+1)?'next':j===cycle(current-1)?'prev':'away';
    btn.className='player '+pos;
    btn.tabIndex=pos==='away'?-1:0;
    btn.setAttribute('aria-pressed',String(j===current));
    btn.setAttribute('aria-label',site.roles[j].title+(j===current?'، '+site.action:''));
  });
  $('.sr').textContent=site.roles[current].title;
  fitLabels();
}
// Browsing stays interactive, even when a visitor holds down an arrow.
let switchTimer, loadFrame;
function clearSwitch(){
  clearTimeout(switchTimer);
  play.classList.remove('switching');
}
function chooseRole(i){
  if(current===cycle(i))return;
  selectRole(i);
  playEffects([roleSound(current),.59,1.42]);
  if(preview)return;
  clearSwitch();
  void play.offsetWidth;
  play.classList.add('switching');
  switchTimer=setTimeout(clearSwitch,canMove()?480:240);
}
function stopLoading(){
  if(loadFrame)stopEffects();
  cancelAnimationFrame(loadFrame);
  loadFrame=0;
  endBoot();
  loading.hidden=true;
  clearSwitch();
}
function showStart(){
  home.hidden=page.hidden=$('.identity').hidden=true;
  $('.hud').classList.add('inside');
  welcome.hidden=false;
  fitLabels();
}
function loadScreen(path){
  if(!loading.hidden)return;
  if($('.zoom'))zoom();
  const [view,r,w]=path.split('/'), role=site.roles[r], work=role?.projects[w];
  const labels={about:site.about,contact:site.contact,achievements:site.awardsTitle,clients:site.clientsNav};
  const title=work?.title||role?.title||labels[view]||'تحميل الشخصيات';
  const track=$('.load-track'), percent=$('.load-meter b');
  clearSwitch();
  welcome.hidden=true;
  $('.load-icon').classList.toggle('portrait-icon',!!role);
  $('.load-icon img').src=role?.image||site.logo;
  $('.load-title').textContent=title;
  loading.hidden=false;
  if(!path)boot();
  // Warm the first image while the console transition runs. A missing image never blocks navigation.
  if(work?.images?.[0]){
    const image=new Image();
    image.src=work.images[0];
    image.decode().catch(()=>{});
  }
  const duration=canMove()?(path?760:1370):(path?300:530);
  loadingSound(view,+r,duration);
  const startTime=performance.now();
  function progress(now){
    const elapsed=now-startTime;
    const value=Math.max(0,Math.min(100,Math.floor(100*elapsed/duration)));
    track.style.setProperty('--remaining',(100-value)+'%');
    track.setAttribute('aria-valuenow',value);
    percent.textContent=value+'%';
    if(elapsed<duration+85){loadFrame=requestAnimationFrame(progress);return}
    loadFrame=0;
    if(path)location.hash=path;
    else{
      stopLoading();
      render();
      home.focus({preventScroll:true});
    }
  }
  progress(startTime);
}
function go(path='',instant=false){
  if(location.hash==='#'+path || (!location.hash&&!path))return;
  if(path&&!instant&&!preview)loadScreen(path);
  else location.hash=path;
}
function back(){
  if(history.state?.from==='achievements'&&['clients','role','work'].includes(mode))return history.back();
  let next = mode==='work'?'role/'+current:'';
  if(mode==='contact'&&/^(about|clients|achievements|role\/\d+|work\/\d+\/\d+)$/.test(history.state?.from))next=history.state.from;
  if(history.state?.from===next) history.back();
  else go(next,true);
}
function pageHeader(title){
  return '<div class="page-head"><button class="back" data-do="back" aria-label="رجوع">'+icon('right')+'</button><h2>'+esc(title)+'</h2></div>';
}
function linksOf(p){
  return (p.links??(p.url?[{url:p.url,title:site.projectLink}]:[])).filter(l=>/^https?:\/\//i.test(l.url));
}
function cover(p,detail=false){
  const first=linksOf(p)[0];
  if(p.images.length)return '<img '+(detail?'id="focus-photo"':'loading="lazy"')+' src="'+esc(p.images[0])+'" alt="'+(detail?esc(p.title):'')+'">';
  let host='';
  if(first)try{host=new URL(first.url).hostname.replace(/^www\./,'')}catch{}
  return '<span class="link-cover">'+icon('open')+'<span dir="ltr">'+esc(host||site.brand)+'</span></span>';
}
function tile(p,i,featured){
  const reel=p.format==='reel',first=linksOf(p)[0];
  const client=first&&!reel&&site.clients?.find(c=>c.image&&c.url===first.url&&(!site.roles[current].clientIds||site.roles[current].clientIds.includes(c.id)));
  if(client)return '<button class="tile account" data-do="work" data-i="'+i+'"><img src="'+esc(client.image)+'" alt=""><span><b>'+esc(p.title)+'</b><small>'+esc(p.year||p.type)+'</small></span>'+icon('left')+'</button>';
  const meta='<b>'+esc(p.title)+'</b><small>'+esc([p.type,p.year].filter(Boolean).join(' · '))+'</small>';
  const caption=featured&&!reel?'<span class="feature-body">'+meta+
    (p.description?'<span class="excerpt">'+esc(p.description.split('\n')[0])+'</span>':'')+
    '<span class="read-more">عرض العمل'+icon('left')+'</span></span>':meta;
  return '<button class="tile'+(reel?' reel':'')+'" data-do="work" data-i="'+i+'"><span class="tile-art">'+cover(p)+
    (reel?'<span class="play-film" aria-hidden="true"></span>':first&&p.images.length?'<span class="launch">'+icon('open')+'</span>':'')+
    (p.images.length>1?'<span class="count">'+p.images.length+' صور</span>':'')+'</span>'+caption+'</button>';
}
function roleIntro(role,clients){
  const skills=(role.skills||'').split(/[،,\n]/).map(s=>s.trim()).filter(Boolean);
  const symbol=['design','film','team','award','trophy','building'].includes(role.icon)?role.icon:'design';
  const actions='<div class="role-actions">'+
    (role.projects.length?'<button class="text-action" data-do="jumpWorks">'+esc(site.action)+icon('down')+'</button>':'')+
    (clients.length?'<button class="text-action secondary" data-do="jumpClients">'+icon('building')+esc(role.clientHeading||site.clientsNav)+'</button>':'')+
    (!role.projects.length&&!clients.length?'<button class="text-action" data-do="contact">'+icon('phone')+esc(site.contact)+'</button>':'')+'</div>';
  return '<article class="role-intro"><div class="role-art"><img src="'+esc(role.image)+'" alt="'+esc(role.title)+'">'+
    (role.label?'<span dir="auto">'+esc(role.label)+'</span>':'')+'</div><div class="role-copy">'+
    '<div class="role-kicker">'+icon(symbol)+'نبذة عنّي</div>'+
    '<h3>'+esc(role.summary||site.name)+'</h3>'+
    (role.bio?'<p>'+esc(role.bio)+'</p>':'')+
    (skills.length?'<ul class="skills">'+skills.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul>':'')+
    actions+'</div></article>';
}
function sectionHeading(title){
  return '<div class="role-heading"><h3>'+esc(title)+'</h3><button data-do="jumpIntro" aria-label="العودة إلى النبذة" title="العودة إلى النبذة">'+icon('up')+'</button></div>';
}
function roleBrands(role,clients){
  const contact='<button class="text-action" data-do="contact">'+esc(site.contact)+icon('phone')+'</button>';
  if(!clients.length)return role.projects.length?contact:'';
  const marks=clients.map(c=>{
    const idx=role.projects.findIndex(p=>p.clientId===c.id);
    const mark='<img src="'+esc(c.image)+'" alt=""><b dir="auto">'+esc(c.title)+'</b>';
    if(/^https?:\/\//i.test(c.url))return '<a href="'+esc(c.url)+'" target="_blank" rel="noopener noreferrer">'+mark+'<small>زيارة الحساب'+icon('open')+'</small></a>';
    if(idx>=0)return '<button data-do="work" data-i="'+idx+'" title="'+esc(role.projects[idx].title)+'">'+mark+'<small>عرض العمل'+icon('left')+'</small></button>';
    return '<span>'+mark+'</span>';
  }).join('');
  return '<section class="role-brands">'+sectionHeading(role.clientHeading||site.clientsTitle)+'<div class="brand-grid">'+marks+'</div>'+contact+'</section>';
}
function gallery(role){
  const clients=(site.clients||[]).filter(c=>role.clientIds?.includes(c.id)&&c.image);
  let cards='',prev='';
  role.projects.forEach((p,i)=>{
    const section=p.format==='reel'?'film-row':'work-grid';
    if(section!==prev)cards+=(prev?'</div>':'')+'<div class="'+section+'">';
    cards+=tile(p,i,role.projects.length===1);prev=section;
  });
  const works='<section class="role-works">'+sectionHeading(role.workHeading||'أعمالي')+
    (cards?cards+'</div>':'<p class="empty">'+esc(site.empty)+'</p>')+
    (clients.length?'<button class="text-action secondary" data-do="jumpClients">'+esc(role.clientHeading||site.clientsNav)+icon('down')+'</button>':'')+'</section>';
  return pageHeader(role.title)+'<div class="scroll role-page">'+roleIntro(role,clients)+works+roleBrands(role,clients)+'</div>';
}
function jumpTo(action){
  const area=$('.role-page'), part=$(action==='jumpIntro'?'.role-intro':action==='jumpClients'?'.role-brands':'.role-works');
  if(!area||!part)return;
  area.querySelector('.pad-focus')?.classList.remove('pad-focus');
  const control=part.querySelector('.tile,.role-actions button,.brand-grid a,.brand-grid button')||part.querySelector('button');
  const active=document.activeElement;
  if(active?.matches('[data-pad],:focus-visible')||active===page)control?.classList.add('pad-focus');
  control?.focus({preventScroll:true});
  area.scrollTo({top:Math.max(0,part.offsetTop-4),behavior:canMove()?'smooth':'instant'});
}
function work(role){
  const p=role.projects[project],links=linksOf(p),reel=p.format==='reel'&&links.length;
  const artwork=cover(p,true);
  const note=p.note?'<aside class="work-note">'+(p.noteTitle?'<b>'+esc(p.noteTitle)+'</b>':'')+'<p>'+esc(p.note)+'</p></aside>':'';
  const action=reel||(!p.images.length&&links.length)?
    '<a class="cover-action" href="'+esc(links[0].url)+'" target="_blank" rel="noopener noreferrer" aria-label="'+esc(links[0].title)+'">'+artwork+(reel?'<span class="play-film"></span>':'')+'</a>':
    p.images.length?'<button data-do="zoom" aria-label="تكبير الصورة">'+artwork+'<i>'+icon('expand')+'</i></button>':artwork;
  const thumbnails=p.images.length>1?'<div class="thumbs">'+p.images.map((src,i)=>'<button data-do="thumb" aria-label="الصورة '+(i+1)+'" aria-pressed="'+(i===photo)+'" data-i="'+i+'"><img src="'+esc(src)+'" alt=""></button>').join('')+'</div>':'';
  return pageHeader(role.title)+'<div class="scroll"><article class="detail"><div class="media'+(reel?' movie':'')+'">'+action+
    (reel&&p.images.length?'<button class="zoom-reel" data-do="zoom" aria-label="تكبير الصورة">'+icon('expand')+'</button>':'')+thumbnails+
    '</div><div class="description"><small>'+esc([p.type,p.year].filter(Boolean).join(' · '))+'</small><h3>'+esc(p.title)+'</h3><p>'+esc(p.description)+'</p>'+note+
    '<div class="link-list">'+links.map(l=>external(l.url,l.title)).join('')+'</div>'+
    (role.projects.length>1?'<button class="text-action" data-do="nextWork">'+esc(site.next)+' '+icon('left')+'</button>':'<button class="text-action" data-do="contact">'+esc(site.contact)+icon('phone')+'</button>')+'</div></article></div>';
}
function connections(active){
  return '<div class="connections">'+[
    ['about',site.about,'team'],['achievements',site.awardsTitle,'trophy'],
    ['clients',site.clientsNav,'building'],['contact',site.contact,'phone']
  ].filter(([key])=>key!==active&&(key==='contact'||key==='about'||navAvailable(key)))
    .map(([key,title,glyph])=>'<button class="text-action" data-do="'+key+'">'+icon(glyph)+esc(title)+'</button>').join('')+'</div>';
}
function showcase(key,title,details,sample){
  const hint=sample?'<small class="example">'+(key==='clients'?'شعارات افتراضية':'أرقام افتراضية')+'</small>':'';
  return pageHeader(title)+'<div class="scroll showcase">'+details+hint+connections(key)+'</div>';
}
function companies(){
  const marks=listedClients().filter(c=>c.image).map(c=>{
    const logo='<img src="'+esc(c.image)+'" alt=""><b dir="auto">'+esc(c.title)+'</b>';
    return /^https?:\/\//i.test(c.url)?'<a href="'+esc(c.url)+'" target="_blank" rel="noopener noreferrer">'+logo+icon('open')+'</a>':'<span>'+logo+'</span>';
  }).join('');
  return showcase('clients',site.clientsTitle,'<div class="brand-grid">'+marks+'</div>',site.demoClients);
}
const metals={
  platinum:['بلاتيني','#423f82','#547cc3','#8fe0fa','#e4fcff'],
  gold:['ذهبي','#904313','#ee8d0c','#ffcd35','#fff7b9'],
  silver:['فضي','#48566e','#8696ae','#c6d3e2','#f5fbff'],
  bronze:['برونزي','#80391f','#bf653c','#e69964','#ffe3b0']
};
const metalOf=item=>Object.hasOwn(metals,item.tier)?metals[item.tier]:metals.gold;
function trophy(item,id){
  const [,edge,low,mid,shine]=metalOf(item);
  const emblem=['trophy','design','film','team','award','building'].includes(item.icon)?item.icon:'trophy';
  const gradient=(key,colors,vertical=false)=>'<linearGradient id="'+id+key+'" '+(vertical?'x2="0" y2="1"':'')+'>'+
    colors.map((color,i)=>'<stop offset="'+i/(colors.length-1)+'" stop-color="'+color+'"/>').join('')+'</linearGradient>';
  const fill=k=>'url(#'+id+k+')';
  const handles='M50 39H21Q21 89 67 91M150 39h29Q179 89 133 91';
  return `<svg viewBox="0 0 200 184" class="cup" aria-hidden="true">
    <defs>${gradient('body',[low,mid,shine,mid,low,edge,mid])}
      ${gradient('rim',[shine,mid,low,edge],true)}${gradient('plate',[low,shine,mid,low,shine])}
      ${gradient('base',['#171624','#454055','#282438','#171823','#444357'])}
    </defs>
    <g stroke-linejoin="round" stroke-linecap="round">
      <path d="${handles}" fill="none" stroke="${edge}" stroke-width="15"/>
      <path d="${handles}" fill="none" stroke="${fill('plate')}" stroke-width="10"/>
      <path d="M39 35H17q0 23 12 37M161 35h22q0 19-8 31" stroke="${shine}" stroke-width="2.6" fill="none"/>
      <path d="M85 104h30q-18 30 11 36v8H74v-8q29-6 11-36" fill="${fill('body')}" stroke="${edge}" stroke-width="2.5"/>
      <rect x="84" y="114" width="32" height="8" rx="3" fill="${fill('rim')}"/>
      <path d="M45 26h110c0 58-17 85-55 87-38-2-55-29-55-87Z" fill="${fill('body')}" stroke="${edge}" stroke-width="3"/>
      <path d="M50 42q1 34 16 50L150 46V33H50Z" fill="white" opacity=".18"/>
      <path d="M52 41q2 47 29 60M145 43l-3 17" stroke="${shine}" stroke-width="3" fill="none"/>
      <rect x="39" y="19" width="122" height="15" rx="6" fill="${fill('plate')}" stroke="${edge}" stroke-width="2"/>
      <path d="M44 22h112" stroke="${shine}" stroke-width="3"/>
      <circle cx="100" cy="67" r="29" fill="${fill('rim')}" stroke="${shine}" stroke-width="2"/>
      <circle cx="100" cy="67" r="23" fill="${fill('plate')}" stroke="${edge}" stroke-width="2"/>
      <path d="${paths[emblem]}" transform="translate(81 48) scale(1.58)" stroke="${edge}" stroke-width="2" fill="none"/>
      <rect x="70" y="137" width="60" height="9" rx="4" fill="${fill('plate')}" stroke="${edge}" stroke-width="2"/>
      <path d="M61 147q0-3 4-3h70q4 0 4 3l5 23H56Z" fill="${fill('base')}" stroke="#140f1a" stroke-width="2"/>
      <rect x="51" y="167" width="98" height="8" rx="3" fill="${fill('base')}" stroke="#140f1a" stroke-width="2"/>
      <rect x="74" y="149" width="52" height="15" rx="2" fill="${fill('plate')}"/>
      <path d="m100 150 2 4 5 .6-3.5 3.3.7 4.6-4.2-2-4.2 2 .7-4.6-3.5-3.3 5-.6Z" fill="${edge}"/>
      <path d="M54 3q1 19 19 20-18 2-19 20-1-18-19-20Q53 22 54 3Z" fill="#fff"/>
    </g></svg>`;
}
let awardIndex=0;
const awardKey=item=>JSON.stringify([item.name,item.value,item.label,item.tier]);
const trophySave='playfolio.cups.v1';
const discoveries=new Set();
if(!preview)try{
  const saved=JSON.parse(localStorage.getItem(trophySave));
  if(Array.isArray(saved))saved.forEach(key=>discoveries.add(key));
}catch{}
function awardLink(item){
  if(item.target==='clients'&&listedClients().length)return ['clients',site.clientsNav];
  for(const [r,role] of site.roles.entries()){
    if(role.id&&item.target==='role:'+role.id)return ['role/'+r,site.action];
    const p=role.projects.findIndex(project=>project.id&&item.target==='work:'+project.id);
    if(p>=0)return ['work/'+r+'/'+p,'شاهد المشروع'];
  }
}
function achievements(){
  const list=site.achievements.map((item,i)=>
    '<button class="award-card" data-do="discover" data-i="'+i+'" aria-controls="show-cup">'+
    '<i>'+trophy(item,'mini'+i)+'</i><span><b>'+esc(item.name||item.label)+'</b>'+
    '<span><strong dir="ltr">'+esc(item.value)+'</strong> '+esc(item.label)+'</span></span><em></em></button>').join('');
  const cabinet='<div class="cabinet"><div class="collection"><div class="tally"><b>خزانة الكؤوس</b>'+
    '<span role="status"></span></div><div class="progress"><div></div></div>'+
    '<div class="awards">'+list+'</div></div><div id="show-cup" aria-live="polite"></div></div>';
  return showcase('achievements',site.awardsTitle,cabinet,site.demoAchievements);
}
function discover(i,scroll=false){
  const items=site.achievements;
  awardIndex=cycle(i,items.length);
  const item=items[awardIndex], key=awardKey(item);
  const fresh=!discoveries.has(key);
  discoveries.add(key);
  const seen=items.map(awardKey).filter(id=>discoveries.has(id));
  if(fresh&&!preview)try{localStorage.setItem(trophySave,JSON.stringify(seen))}catch{}
  const complete=seen.length===items.length;
  $('.tally span').textContent=(complete?'اكتملت المجموعة · ':'اكتشفت ')+seen.length+' من '+items.length;
  $('.progress div').style.width=(100*seen.length/items.length)+'%';
  const cards=page.querySelectorAll('.award-card');
  cards.forEach((card,n)=>{
    const found=discoveries.has(awardKey(items[n]));
    card.setAttribute('aria-pressed',String(n===awardIndex));
    card.classList.toggle('discovered',found);
    card.querySelector('em').innerHTML=icon(found?'tick':'lock')+'<span class="sr">'+(found?'مكتشف':'اكتشف الكأس')+'</span>';
  });
  const [tier,,,color,light]=metalOf(item),link=awardLink(item);
  const panel=$('#show-cup');
  panel.style.setProperty('--metal',color);
  panel.style.setProperty('--glint',light);
  panel.innerHTML='<div class="prize'+(fresh?' reveal':'')+'"><div class="cup-art">'+trophy(item,'hero')+
    '<span aria-hidden="true"></span></div><div class="prize-copy"><span class="tier">كأس '+tier+'</span>'+
    '<h3>'+esc(item.name||item.label)+'</h3><p>'+esc(item.story||[item.value,item.label].join(' '))+'</p>'+
    (link?'<button data-do="awardLink">'+esc(link[1])+icon('left')+'</button>':'')+'</div></div>';
  $('.unlock')?.remove();
  if(scroll){
    const el=cards[awardIndex],list=el.closest('.awards');
    const options={behavior:canMove()?'smooth':'instant',block:'nearest'};
    el.scrollIntoView(options);
    if(list.scrollHeight<=list.clientHeight+2&&panel.getBoundingClientRect().bottom<el.closest('.scroll').getBoundingClientRect().top)
      panel.scrollIntoView(options);
    if(fresh&&canMove()){
      const toast=document.createElement('div');
      toast.className='unlock';
      toast.setAttribute('aria-hidden','true');
      toast.innerHTML=trophy(item,'toast')+'<b>'+(complete?'اكتملت مجموعة الكؤوس':'فتحت كأسًا جديدًا')+'</b>';
      toast.addEventListener('animationend',()=>toast.remove(),{once:true});
      page.append(toast);
    }
  }
}
function profile(contact){
  const mail=site.email?'<div class="mail"><a href="mailto:'+esc(site.email)+'">'+icon('mail')+'<b dir="ltr">'+esc(site.email)+'</b></a><button aria-label="نسخ البريد" title="نسخ البريد" data-do="copy">'+icon('copy')+'</button></div>':'';
  const digits=(site.phone||'').replace(/\D/g,'');
  const local=digits.replace(/^964(?=7\d{9}$)/,'0');
  const phone=digits?'<a class="link telephone" href="tel:+'+digits+'">'+icon('phone')+'<b dir="ltr">'+esc(local===digits?site.phone:local)+'</b></a>'+external('https://wa.me/'+digits,site.whatsapp):'';
  const buttons='<div class="contact">'+mail+phone+site.links.map(l=>external(l.url,l.title,l.image)).join('')+'</div>';
  const heading=contact&&site.contactHeading?site.contactHeading:site.name;
  return pageHeader(contact?site.contact:site.about)+'<div class="scroll"><article class="profile">'+(site.avatar?'<img src="'+esc(site.avatar)+'" alt="'+esc(site.name)+'">':'')+
    '<div><h3>'+esc(heading)+'</h3>'+(contact?'<p>'+esc(site.contactText)+'</p>'+buttons:
      '<small>'+esc(site.tagline)+'</small><p>'+esc(site.bio)+'</p>'+connections('about'))+'</div></article></div>';
}
let prior='', lastRolePosition=null;
function render(){
  const [view,r,w]=location.hash.slice(1).split('/');
  const oldMode=mode;
  if(oldMode==='role'&&$('.role-page')){
    lastRolePosition={role:current,top:$('.role-page').scrollTop};
  }
  if((view==='work'||view==='role')&&site.roles[+r]){
    selectRole(+r);project=+w||0;photo=0;
    const works=site.roles[current].projects;
    mode=view==='work'&&works[project]?'work':'role';
  }else if(['achievements','clients'].includes(view)&&navAvailable(view))mode=view;
  else mode=['about','contact'].includes(view)?view:'home';
  const isHome=mode==='home';
  home.hidden=!isHome;page.hidden=isHome;$('.identity').hidden=!isHome;
  $('.hud').classList.toggle('inside',!isHome);
  if(isHome){
    page.replaceChildren();fitLabels();
    if(oldMode!=='home')$('.play').focus({preventScroll:true});
  }else{
    const role=site.roles[current];
    const screens={role:()=>gallery(role),work:()=>work(role),about:()=>profile(false),contact:()=>profile(true),achievements,clients:companies};
    page.innerHTML=screens[mode]();
    if(mode==='achievements')discover(awardIndex);
    if(oldMode!==mode||mode==='work')page.focus({preventScroll:true});
    if(mode==='role'&&['work','contact'].includes(oldMode)&&lastRolePosition?.role===current){
      $('.role-page').scrollTop=lastRolePosition.top;
    }
  }
  if(history.state===null) history.replaceState({from:prior},'');
  prior=location.hash.slice(1);
}
function showPhoto(i){
  const images=site.roles[current].projects[project].images;
  photo=cycle(i,images.length);$('#focus-photo').src=images[photo];
  if($('.zoom'))$('.zoom img').src=images[photo];
  if(canMove()&&images.length>1)($('.zoom img')||$('#focus-photo')).animate([{opacity:.48},{opacity:1}],{duration:230,easing:'ease-out'});
  document.querySelectorAll('.thumbs button').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===photo)));
  if(!$('.zoom'))$('.thumbs [aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'});
}
function zoom(){
  if($('.zoom')){
    $('.zoom').remove();page.inert=false;$('.hud').inert=false;
    $('[data-do="zoom"]').focus({preventScroll:true});return;
  }
  const box=document.createElement('div');box.className='zoom';
  box.innerHTML='<img src="'+esc($('#focus-photo').src)+'" alt="'+esc($('#focus-photo').alt)+'"><button data-do="zoom" aria-label="إغلاق">'+icon('close')+'</button>'+
    ($('.thumbs')?'<button class="zl" data-do="left" aria-label="التالية">'+icon('left')+'</button><button class="zr" data-do="right" aria-label="السابقة">'+icon('right')+'</button>':'');
  $('.screen').append(box);page.inert=true;$('.hud').inert=true;box.querySelector('button').focus();
}
function roleControls(){
  const area=$('.role-page');
  const controls=[...area.querySelectorAll('.text-action,.tile,.brand-grid a,.brand-grid button')];
  const bounds=area.getBoundingClientRect();
  const visible=controls.filter(b=>{
    const box=b.getBoundingClientRect(),center=box.top+box.height/2;
    return center>=bounds.top&&center<=bounds.bottom;
  });
  return {controls,visible};
}
function focusItem(delta){
  const group=mode==='role'?roleControls():null;
  const elements=group?.controls||[...page.querySelectorAll('.contact a, .text-action, .brand-grid a')];
  if(!elements.length)return;
  let i=elements.findIndex(b=>b.classList.contains('pad-focus')||document.activeElement===b);
  if(group?.visible.length&&!group.visible.includes(elements[i]))i=elements.indexOf(group.visible[0]);
  for(const el of elements)el.classList.remove('pad-focus');
  const target=elements[cycle((i<0?0:i)+delta,elements.length)];
  target.classList.add('pad-focus');
  if(mode==='role')target.focus({preventScroll:true});
  target.scrollIntoView({block:'nearest',inline:'nearest',behavior:canMove()?'smooth':'instant'});
}
// The whole grip rocks around the wrists. Keep hit targets and art on the same layer.
const grip=$('.controller');
// Track the two attachment points in viewport coordinates, including the
// controller's idle rotation and button recoil. The slack trails the fingers.
const cable=(()=>{
  const jack=$('.wire-jack'),tip=$('.wire-tip'),wire=$('.pad-wire'),line=$('#wire-line');
  const screen=$('.screen');
  let frame=0,previous=0,trailX,trailY,lastPath='';
  function follow(now){
    frame=0;
    if(grip.hidden||document.hidden)return;
    const port=jack.getBoundingClientRect(),end=tip.getBoundingClientRect();
    const width=grip.offsetWidth;
    if(!port.width||!width)return;
    const x=port.left+port.width/2,y=port.top+port.height*.93;
    const scale=width/500;
    const weight=Math.min(port.width*.48,10*scale);
    const alpha=previous?1-Math.exp(-(now-previous)/120):1;
    previous=now;
    trailX=(trailX??end.x)*(1-alpha)+end.x*alpha;
    trailY=(trailY??end.y)*(1-alpha)+end.y*alpha;
    const bow=Math.min(44*scale,x*.58);
    const low=Math.min(innerHeight-1.8*weight,y+scale*88+(trailY-end.y)*.15);
    const high=Math.max(screen.getBoundingClientRect().bottom+weight,trailY-scale*38);
    const bend=trailX-45*scale;
    const path=[
      'M',x,y,
      'C',x,y+(low-y)*.45,x-bow,low,x+30*scale,low,
      'C',x+105*scale,low,bend-64*scale,high,bend,high,
      'C',end.x-16*scale,high,end.x,end.y-23*scale,end.x,end.y+3*scale
    ].map(v=>typeof v==='number'?v.toFixed(2):v).join(' ');
    if(path!==lastPath){
      line.setAttribute('d',path);
      wire.style.fontSize=weight.toFixed(2)+'px';
      lastPath=path;
    }
    if(canMove())frame=requestAnimationFrame(follow);
  }
  function refresh(){
    cancelAnimationFrame(frame);
    previous=0;
    frame=requestAnimationFrame(follow);
  }
  const observer=new ResizeObserver(refresh);
  for(const element of [tv,grip,jack])observer.observe(element);
  window.addEventListener('resize',refresh);
  document.addEventListener('visibilitychange',refresh);
  reduceMotion.addEventListener('change',refresh);
  return {refresh};
})();
// The neutral grip also supplies the skin and plastic textures for the moving hand.
// Coordinates match the 1380 × 612 artwork. Both skeletons point towards the centre.
const fingerRig=(()=>{
  const W=1380,H=612, half=W/2;
  const photo=grip.querySelector('img');
  const canvas=document.createElement('canvas');
  canvas.className='finger-motion';canvas.width=W;canvas.height=H;
  canvas.setAttribute('aria-hidden','true');
  grip.append(canvas);
  const ctx=canvas.getContext('2d');
  const controls={
    left:[0,365,216], right:[0,461,216], up:[0,414,171], down:[0,414,260], audio:[0,605,232],
    about:[1,958,154], contact:[1,891,217], back:[1,1025,217], accept:[1,960,284], start:[1,770,228]
  };
  // Cross sections in the original photo, from the fixed palm to the last
  // joint. Each edge has its own travel weight so the web can flex separately.
  const hands=[
    {x:371,y:280,angle:-.646,sections:[
      [124,411,0, 211,548,0], [169,373,0, 242,508,0],
      [207,349,.035, 256,476,0], [235,331,.15, 262,445,.024],
      [258,312,.32, 273,417,.115], [280,296,.54, 292,392,.34],
      [303,282,.78, 315,374,.67], [325,268,1, 340,357,1]
    ],tip:[['C',341,259,365,246,380,246],['C',408,245,412,273,400,298],['Q',383,330,340,357]]},
    {x:348,y:292,angle:-.743,sections:[
      [128,422,0, 227,556,0], [168,390,0, 259,520,0],
      [197,370,.035, 271,489,0], [221,352,.15, 276,458,.024],
      [241,332,.32, 281,431,.115], [262,313,.54, 293,406,.34],
      [285,292,.78, 310,385,.67], [308,277,1, 334,361,1]
    ],tip:[['C',324,265,341,259,355,259],['C',381,259,387,282,377,309],['Q',367,331,334,361]]}
  ].map((h,index)=>({...h,index,pose:null}));
  // Reuse the two drawing buffers for either hand. Fade the contact shadow
  // together with the skin, so no shadow is cast across the stationary wrist.
  function buffer(){
    const c=document.createElement('canvas');
    c.width=half;c.height=H;
    return c.getContext('2d');
  }
  const skin=buffer(),layer=buffer();
  const mix=(a,b,t)=>a+(b-a)*t;
  const unit=t=>Math.min(1,Math.max(0,t));
  const ease=t=>{t=unit(t);return t*t*(3-2*t)};
  function material(gradient,stops){
    stops.forEach(([n,color])=>gradient.addColorStop(n,color));
    return gradient;
  }
  // Build only the part of the shell behind each thumb, once, in local coordinates.
  function makeDeck(h){
    const surface=document.createElement('canvas');
    surface.width=460;surface.height=490;
    const c=surface.getContext('2d'),right=h.index;
    c.save();
    c.clip(new Path2D(right?
      'M228 323 Q259 285 310 255 Q345 237 385 245 L386 310 Q386 320 407 345 Q364 379 318 436 L278 476 L249 446 Z':
      'M227 323 Q260 282 342 241 L355 237 L392 236 L414 220 L447 249 L449 343 Q392 373 309 425 L263 469 L239 435 Z'));
    c.fillStyle=material(c.createLinearGradient(252,366,389,418),[
      [0,'#362112'],[.28,'#382816'],[.51,'#513c2a'],[.78,'#6d5941'],[1,'#745f47']]);
    c.fillRect(215,218,245,270);
    const cx=right?422:414,cy=217;
    c.fillStyle=material(c.createLinearGradient(282,305,431,290),right?
      [[0,'#70533c'],[.23,'#94795e'],[.8,'#9d8569'],[1,'#9a8467']]:
      [[0,'#956844'],[.22,'#ad8969'],[.8,'#a58e74'],[1,'#9f8b72']]);
    c.beginPath();c.arc(cx,cy,131,0,Math.PI*2);c.fill();
    c.fillStyle=material(c.createRadialGradient(cx,cy,108,cx,cy,142),[
      [0,'#fff0'],[.23,'#56351420'],[.28,'#fff5d142'],[.33,'#fff0'],
      [.47,'#fff0'],[.53,'#ffeac427'],[.62,'#64472c36'],[.68,'#261102a6'],[1,'#20130600']]);
    c.fillRect(230,220,230,243);
    // The shoulder of the grip is darkest next to the palm.
    c.fillStyle=material(c.createLinearGradient(253,319,300,342),[[0,'#200c02c0'],[.84,'#28170400']]);
    c.fillRect(219,220,205,245);
    if(!right){
      c.save();
      c.translate(414,217);c.rotate(Math.PI);c.translate(-414,-217);
      c.clip(new Path2D('M385 140 H444 V183 L415 210 L385 182 Z'));
      c.drawImage(photo,381,137,68,75,381,137,68,75);
      c.restore();
      c.strokeStyle='#61493180';c.lineWidth=1.6;
      c.beginPath();c.moveTo(398,303);c.lineTo(430,303);c.lineTo(414,321);c.closePath();c.stroke();
    }
    c.restore();
    c.globalCompositeOperation='destination-in';
    for(const [x,y,u,v] of [[234,300,271,314],[0,446,0,363],[0,236,0,244],[right?265:253,245,right?285:273,right?287:280],[right?386:451,0,right?382:427,0]]){
      c.fillStyle=material(c.createLinearGradient(x,y,u,v),[[0,'#0000'],[1,'#000']]);
      c.fillRect(0,0,460,490);
    }
    // Blend into the stationary palm below the joint.
    const edge=c.createLinearGradient(290,437,273,402);
    c.fillStyle=material(edge,[[0,'#0000'],[.72,'#000']]);
    c.fillRect(0,0,460,490);
    const feather=document.createElement('canvas');
    feather.width=surface.width;feather.height=surface.height;
    const mask=feather.getContext('2d');
    mask.filter='blur(5px)';mask.drawImage(surface,0,0);
    c.drawImage(feather,0,0);
    c.globalCompositeOperation='destination-over';
    c.drawImage(feather,0,0);
    return surface;
  }
  // An affine map per triangle, using the same edge vertices on both sides of
  // every joint. Extend the raster a pixel under its neighbours for antialiasing.
  function patch(a,b,c){
    const [s,t,x,y]=a;
    const u=b[0]-s,v=b[1]-t,w=c[0]-s,z=c[1]-t;
    const U=b[2]-x,V=b[3]-y,P=c[2]-x,Q=c[3]-y;
    const det=u*z-v*w;
    const A=(U*z-P*v)/det,B=(V*z-Q*v)/det,C=(P*u-U*w)/det,D=(Q*u-V*w)/det;
    skin.save();
    skin.beginPath();
    // The rounded silhouette can extend beyond a straight chord between
    // sections. Overscan only the outer edge, keeping the texture registered.
    for(const vertex of [a,b,c]){
      const px=vertex[2],py=vertex[3];
      const dx=px-x-(U+P)/3,dy=py-y-(V+Q)/3;
      const k=2.8/Math.hypot(dx,dy);
      skin.lineTo(px+k*dx+.12*(px-b[2]),py+k*dy+.12*(py-b[3]));
    }
    skin.closePath();skin.clip();
    skin.transform(A,B,C,D,x-A*s-C*t,y-B*s-D*t);
    skin.drawImage(photo,0,0);
    skin.restore();
  }
  function paintThumb(h,pose){
    const {x,y,lift,pressure}=pose;
    const rootX=h.x-337*Math.cos(h.angle),rootY=h.y-337*Math.sin(h.angle);
    const reach=Math.hypot(x-rootX,y-rootY);
    const rotation=Math.atan2(y-rootY,x-rootX)-h.angle+.09*lift+.035*pressure+.05*ease((reach-398)/150);
    const cos=Math.cos(rotation),sin=Math.sin(rotation);
    const extension=ease((reach-370)/180);
    const project=(s,t,weight=1,edge=0)=>{
      const dx=s-h.x,dy=t-h.y;
      const bend=Math.sin(weight*Math.PI)*lift;
      const web=edge*extension*Math.sin(Math.PI*Math.sqrt(weight));
      return [s,t,mix(s,x+dx*cos-dy*sin,weight)-bend*4+web*.55,
        mix(t,y+dx*sin+dy*cos,weight)-bend*9+web];
    };
    // Allow more travel on the fleshy underside as the thumb straightens.
    const rows=h.sections.map(([a,b,m,c,d,n])=>[project(a,b,m,-4),project(c,d,n,23)]);
    skin.clearRect(0,0,half,H);
    skin.save();
    // Clip once around the whole hand. The nail is rigid, the palm stays put.
    const trace=points=>{
      for(let i=1;i<points.length-1;i++){
        const [,,x,y]=points[i],next=points[i+1];
        skin.quadraticCurveTo(x,y,(x+next[2])/2,(y+next[3])/2);
      }
      skin.lineTo(...points.at(-1).slice(2));
    };
    skin.beginPath();skin.moveTo(...rows[0][0].slice(2));
    trace(rows.map(r=>r[0]));
    for(const [cmd,...values] of h.tip){
      const pts=[];
      for(let i=0;i<values.length;i+=2)pts.push(...project(values[i],values[i+1]).slice(2));
      if(cmd==='Q')skin.quadraticCurveTo(...pts);else skin.bezierCurveTo(...pts);
    }
    trace(rows.map(r=>r[1]).reverse());
    skin.closePath();skin.clip();
    if(h.index){
      for(const row of rows)for(const pt of row)pt[0]=W-pt[0];
    }
    for(let i=1;i<rows.length;i++){
      const [a,b]=rows[i-1],[c,d]=rows[i];
      patch(a,b,c);patch(b,c,d);
    }
    const [a,b]=rows.at(-1);
    const dx=b[2]-a[2],dy=b[3]-a[3];
    skin.beginPath();
    for(const [t,n] of [[-1,-.025],[2,-.025],[2,3],[-1,3]])
      skin.lineTo(a[2]+dx*t+dy*n,a[3]+dy*t-dx*n);
    skin.closePath();skin.clip();
    skin.translate(x,y);skin.rotate(rotation);skin.translate(-h.x,-h.y);
    if(h.index){skin.translate(W,0);skin.scale(-1,1)}
    skin.drawImage(photo,0,0);
    skin.restore();

    layer.clearRect(0,0,half,H);
    h.deck??=makeDeck(h);
    layer.drawImage(h.deck,0,0);
    if(pressure>0){
      const [side,bx,by]=controls[h.motion.key];
      layer.save();layer.translate(side?W-bx:bx,by);
      layer.globalAlpha=pressure*.82;
      layer.strokeStyle='#ffb358';layer.shadowColor='#ff922d';layer.shadowBlur=12;
      layer.lineWidth=4;
      layer.beginPath();layer.arc(0,3*pressure,side?33:29,0,Math.PI*2);layer.stroke();
      layer.restore();
    }
    layer.save();
    layer.shadowColor='rgba(31,12,4,'+(.47+.2*pressure)+')';
    layer.shadowBlur=10+lift*10-pressure*6;
    layer.shadowOffsetY=10+lift*14-pressure*6;
    layer.shadowOffsetX=6;
    layer.drawImage(skin.canvas,0,0);
    layer.restore();
    layer.save();
    layer.globalCompositeOperation='destination-in';
    const fade=layer.createLinearGradient(174,383,245,371);
    layer.fillStyle=material(fade,[[0,'#0000'],[.15,'#0000'],[.55,'#0007'],[1,'#000']]);
    layer.fillRect(0,0,half,H);
    const wrist=layer.createLinearGradient(0,463,0,507);
    layer.fillStyle=material(wrist,[[0,'#000'],[.48,'#000b'],[1,'#0000']]);
    layer.fillRect(0,0,half,H);
    layer.restore();
    ctx.save();
    if(h.index){ctx.translate(W,0);ctx.scale(-1,1)}
    ctx.globalAlpha=pose.alpha;
    ctx.drawImage(layer.canvas,0,0);
    ctx.restore();
  }
  let frame=0;
  function draw(now){
    frame=0;
    ctx.clearRect(0,0,W,H);
    let animating=false;
    for(const hand of hands){
      const move=hand.motion;
      if(!move)continue;
      const t=Math.max(0,now-move.time), reach=move.duration;
      const end=Math.max(reach+135,move.release);
      const returning=t>end;
      if(t>end+225){hand.motion=null;hand.pose=null;continue}
      const f=returning?1-ease((t-end)/225):ease(t/reach);
      const from=returning?hand:move.from;
      const pressure=ease((t-reach+20)/65)*(1-ease((t-end)/55));
      const lift=Math.sin(f*Math.PI);
      const pose={
        x:mix(from.x,move.x,f),
        y:mix(from.y,move.y,f)-lift*26+pressure*6,
        alpha:returning?unit(f*24):unit((from.alpha||0)+f*24),
        pressure,lift
      };
      hand.pose=pose;
      paintThumb(hand,pose);
      if(Number.isFinite(end)||t<reach+50)animating=true;
    }
    if(animating)frame=requestAnimationFrame(draw);
  }
  function press(key,held=false){
    const target=controls[key];
    if(!target||!canMove()||grip.hidden||!photo.naturalWidth)return;
    const [side,bx,by]=target, hand=hands[side];
    const x=(side?W-bx:bx)-10,y=by+2;
    const from=hand.pose||hand;
    hand.motion={key,from,x,y,duration:Math.min(205,110+Math.hypot(x-from.x,y-from.y)*.37),
      release:held?Infinity:0,time:performance.now()};
    if(!frame)frame=requestAnimationFrame(draw);
  }
  function release(key){
    for(const {motion} of hands)if(motion?.key===key&&motion.release===Infinity)
      motion.release=performance.now()-motion.time;
    if(!frame)frame=requestAnimationFrame(draw);
  }
  return {press,release};
})();
let recoil,handlingPad=false;
function pressPad(key,held=false){
  if(grip.hidden||handlingPad)return;
  fingerRig.press(key,held);
  const button=grip.querySelector('[data-pad="'+key+'"]');
  if(!button)return;
  button.classList.add('pressed');
  setTimeout(()=>button.classList.remove('pressed'),175);
  if(!canMove())return;
  const side=key==='left'?-1:key==='right'?1:0;
  const tilt=side*2.85+(side?0:key==='back'?-.9:.9);
  recoil?.cancel();
  recoil=grip.animate([
    {rotate:'0deg',translate:'-50% 0'},
    {rotate:tilt+'deg',translate:(-50+side*1.65)+'% 4%',offset:.27},
    {rotate:(-tilt*.22)+'deg',translate:(-50-side*.35)+'% -1%',offset:.68},
    {rotate:'0deg',translate:'-50% 0'}
  ],{duration:435,easing:'ease-in-out'});
}
function operatePhysicalButton(key){
  handlingPad=true;
  try{operatePad(key)}finally{handlingPad=false}
}
function operatePad(key){
  if(tv.classList.contains('off'))return handle('power');
  if(!welcome.hidden&&['start','accept'].includes(key))return handle('start');
  if(!welcome.hidden||!loading.hidden)return handle(key);
  if(key==='start'){if($('.zoom'))zoom();if(mode==='home')return handle('gallery');pressPad(key);return go()}
  if(key==='accept'){
    if(mode==='achievements')return handle('awardLink');
    if(mode==='home')return handle('gallery');
    if(mode==='work'){
      if($('.zoom'))return handle('zoom');
      if($('.cover-action'))return $('.cover-action').click();
      if($('#focus-photo'))return handle('zoom');
      return $('.description a')?.click();
    }
    if(mode==='role'){
      const {controls,visible}=roleControls();
      const target=visible.find(b=>b.classList.contains('pad-focus'))||visible[0]||controls[0];
      return target?.click();
    }
    const target=$('.pad-focus')||$('.contact a, .text-action, .brand-grid a');
    return target?.click();
  }
  if(key==='up'||key==='down'){
    pressPad(key);
    const step=key==='down'?1:-1;
    if(mode==='home')return handle(step===1?'right':'left');
    if($('.zoom'))return advance(step);
    if(mode==='achievements')return handle('discover',awardIndex+step);
    if(mode==='role')return focusItem(step);
    if($('.scroll'))$('.scroll').scrollBy(0,step*page.clientHeight*.45);
    return;
  }
  handle(key);
}
function advance(d){
  if(mode==='achievements')return discover(awardIndex+d,true);
  if(['role','contact','about','clients'].includes(mode))return focusItem(-d);
  if(mode==='home')chooseRole(current+d);
  if(mode==='work'){
    if($('.thumbs')||$('.zoom'))showPhoto(photo+d);
    else go('work/'+current+'/'+cycle(project-d,site.roles[current].projects.length));
  }
}
function togglePower(){
  const screen=$('.screen');
  if(!tv.classList.contains('off')){
    // Keep the current picture on the tube while it collapses, including a loading frame.
    cancelAnimationFrame(loadFrame);
    loadFrame=0;
    endBoot();
    playEffects(['shutdown']);
    screen.inert=true;
    tv.classList.add('off');
  }else{
    stopEffects();
    stopLoading();
    if(!preview&&mode==='home')showStart();
    tv.classList.remove('off');
    screen.inert=false;
    boot(700,true);
    if(site.intro)playEffects(['tv',.91,1,0,reduceMotion.matches ? .32 : .69]);
    else clickSound(260);
  }
  updateTools();
}
async function handle(action,i){
  if(!action)return;
  if(action==='power')return togglePower();
  if(tv.classList.contains('off'))return;
  if(!['audio','expand'].includes(action)){
    if(!loading.hidden){
      if(action==='back'&&(!page.hidden||!home.hidden))stopLoading();
      return;
    }
    if(!welcome.hidden){
      if(action==='start'){
        pressPad('start');
        loadScreen('');
      }
      return;
    }
  }
  if(action==='audio'){
    if(!musicVolume())return;
    musicOn=!musicOn;
    if(!preview)try{localStorage.setItem('playfolio.music',musicOn?'on':'off')}catch{}
    updateTools();
  }
  const characterChoice=mode==='home'&&['left','right','pick','gallery'].includes(action);
  if(!characterChoice)clickSound(action==='discover'&&!discoveries.has(awardKey(site.achievements[cycle(i,site.achievements.length)]))?930:420);
  const key=action==='pick'&&i!==current?(i===cycle(current+1)?'right':'left'):
    ['awardLink','discover','work','gallery','pick','zoom','jumpWorks','jumpClients','jumpIntro'].includes(action)?'accept':action;
  pressPad(key);
  switch(action){
    case 'discover':discover(i,true);break;
    case 'awardLink':{
      const link=awardLink(site.achievements[awardIndex]);
      if(link)go(link[0]);else discover(awardIndex+1,true);
      break;
    }
    case 'left': advance(-1);break;
    case 'right':advance(1);break;
    case 'pick': if(i!==current){chooseRole(i);break} // selected portrait opens its own gallery
    case 'gallery':go('role/'+current);break;
    case 'jumpWorks':case 'jumpClients':case 'jumpIntro':jumpTo(action);break;
    case 'about':case 'achievements':case 'clients':case 'contact':go(action);break;
    case 'work':go('work/'+current+'/'+i);break;
    case 'nextWork':go('work/'+current+'/'+cycle(project+1,site.roles[current].projects.length));break;
    case 'back':if($('.zoom'))zoom();else if(mode!=='home')back();break;
    case 'thumb':showPhoto(i);break;
    case 'zoom':zoom();break;
    case 'expand':
      if(document.fullscreenElement)await document.exitFullscreen();
      else if(document.body.classList.contains('wide')) document.body.classList.remove('wide');
      else try{await document.documentElement.requestFullscreen()}catch{document.body.classList.add('wide')}
      updateTools();break;
    case 'copy':{
      const btn=$('[data-do="copy"]');
      try{await navigator.clipboard.writeText(site.email);btn.innerHTML=icon('tick');setTimeout(()=>btn.innerHTML=icon('copy'),1400)}
      catch{window.prompt('انسخ البريد الإلكتروني',site.email)}
      break;
    }
  }
}
const pressedPointers=new Map();
function releasePointer(e){
  const key=pressedPointers.get(e.pointerId);
  if(!key)return;
  pressedPointers.delete(e.pointerId);
  fingerRig.release(key);
}
grip.addEventListener('pointerdown',e=>{
  const button=e.target.closest('[data-pad]');
  if(!button||e.button!==0)return;
  button.setPointerCapture(e.pointerId);
  const key=button.dataset.pad;
  pressedPointers.set(e.pointerId,key);
  pressPad(key,true);
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])grip.addEventListener(event,releasePointer);
window.addEventListener('blur',()=>{
  for(const key of pressedPointers.values())fingerRig.release(key);
  pressedPointers.clear();
});
let start,ignoreClick=false;
document.addEventListener('pointerdown',e=>{
  ignoreClick=false;
  if(e.target.closest('.stage,.media,.zoom')&&!e.target.closest('.thumbs'))start={x:e.clientX,y:e.clientY};
});
document.addEventListener('pointercancel',()=>start=null);
document.addEventListener('pointerup',e=>{
  if(!start)return;
  const dx=e.clientX-start.x,dy=e.clientY-start.y; start=null;
  if(Math.abs(dx)>35 && Math.abs(dx)>Math.abs(dy)*1.3){
    ignoreClick=true;handle(dx<0?'right':'left');
  }
});
document.addEventListener('click',e=>{
  if(ignoreClick&&e.detail)return;
  const pad=e.target.closest('[data-pad]');
  if(pad){
    // Physical keys can trigger another UI action. Animate only the key actually touched.
    if(!e.detail)pressPad(pad.dataset.pad);
    operatePhysicalButton(pad.dataset.pad);
    return;
  }
  const b=e.target.closest('[data-do]');
  if(b)handle(b.dataset.do,+b.dataset.i);
});
document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  if(tv.classList.contains('off'))return;
  if(e.repeat&&['Enter',' '].includes(e.key)){e.preventDefault();return}
  if(!welcome.hidden||!loading.hidden){
    if(!welcome.hidden&&['Enter',' '].includes(e.key)&&!e.target.closest('button,a')){
      e.preventDefault();handle('start');
    }
    if(e.key==='Escape')handle('back');
    return;
  }
  if(mode==='achievements'&&['ArrowDown','ArrowUp','ArrowRight','ArrowLeft'].includes(e.key)){
    e.preventDefault();
    const key=e.key.slice(5).toLowerCase();
    pressPad(key);
    operatePhysicalButton(key);
    $('.award-card[aria-pressed="true"]')?.focus({preventScroll:true});
    return;
  }
  if(mode==='achievements'&&e.key==='Enter'&&(!e.target.closest('button,a')||e.target.closest('.award-card[aria-pressed="true"]'))){
    e.preventDefault();handle('awardLink');return;
  }
  if(e.key==='Escape'){
    if(document.body.classList.contains('wide')){document.body.classList.remove('wide');updateTools()}
    else handle('back');
  }
  if(e.key==='Enter'&&$('.pad-focus')&&!e.target.closest('button,a')){e.preventDefault();operatePad('accept');return}
  if(['ArrowRight','ArrowLeft'].includes(e.key)&&['home','work','role','contact','about','achievements','clients'].includes(mode)){
    e.preventDefault();handle(e.key==='ArrowLeft'?'left':'right');
    if(mode==='home')$('.selected').focus({preventScroll:true});
  }
  if(e.key==='Enter'&&mode==='home'&&!e.target.closest('button,a'))handle('gallery');
  if(e.key==='Enter'&&mode==='role'&&!e.target.closest('button,a'))operatePad('accept');
});
window.addEventListener('hashchange',()=>{
  stopLoading();
  welcome.hidden=true;
  if($('.zoom'))zoom();
  render();
});
document.addEventListener('fullscreenchange',updateTools);
init();
if(preview||location.hash.length>1){
  welcome.hidden=true;
  render();
}else{
  showStart();
  boot(380);
}
document.fonts.ready.then(fitLabels);
if(preview){
  window.addEventListener('message',e=>{
    if(e.origin!==location.origin||e.source!==parent||!e.data?.portfolio)return;
    site=e.data.portfolio;current=e.data.role||0;init();render();
    if(e.data.worksList&&mode==='role')$('.role-page').scrollTop=$('.role-works').offsetTop-4;
  });
}

if(!preview&&window.publishedContent)window.publishedContent.then(fresh=>{
 if(!fresh||JSON.stringify(fresh)===JSON.stringify(site))return;
 function update(){
  if(!loading.hidden||$('.zoom')||tv.classList.contains('off')){setTimeout(update,800);return}
  const start=!welcome.hidden;
  site=window.PORTFOLIO=fresh;
  init();
  if(start)showStart();else render();
  fitLabels();
 }
 update();
});
