{
const $=i=>document.getElementById(i), A=window.ANIMALS, G=window.GROUPS, CLIPS=window.CLIPS;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`), $$=q=>document.querySelectorAll(q);
const T={
ar:{title:'أطلس أصوات الحيوانات',search:'ابحث باسم الحيوان',other:'English',h1:'شاهد الحيوان واسمع اسمه وصوته',
 lead:['اضغط على أي صورة لتسمع اسم الحيوان وصوته.','اضغط زر التشغيل لتسمع الاسم بالعربية ثم بالإنجليزية ثم الصوت الحقيقي. اضغط الصورة لتعرف معلومة.','كل حيوانات الأطلس مع اسمها العلمي ومجموعتها ومعلومة عنها.'],
 ageQ:'اختر عمرك',ages:['من 3 إلى 6 سنوات','من 7 إلى 10 سنوات','من 11 إلى 15 سنة'],lv:['الصغار','المستكشفون','الخبراء'],cnt:n=>n+(n%100>10?' حيوانًا':' حيوان'),
 hear:n=>`اسمع: ${n}`,stop:'إيقاف',play:'الاسم والصوت',say:'اسمع الاسم',nar:'الاسم بالعربية',nen:'الاسم بالإنجليزية',nsnd:'صوت الحيوان',more:'المزيد عن',only:'بالصوت فقط',quiet:'لا صوت مسموع',norec:'لا يوجد تسجيل',
 quietL:'هذا الحيوان لا يصدر عادةً صوتًا يسمعه الإنسان بوضوح.',norecL:'لم نجد تسجيلًا حرًا وموثوقًا لصوت هذا الحيوان.',
 none:'لا توجد نتائج. جرّب اسمًا آخر أو ابحث بالإنجليزية.',results:'نتائج البحث',prev:'السابق',next:'التالي',close:'إغلاق',photo:'الصورة',sound:'الصوت',fail:'تعذر تشغيل الصوت',
 fh:'للأهل والمعلمين: مصادر الصور والأصوات',ft:'أسماء الحيوانات وجُمل اللعبة أصوات مولّدة بالذكاء الاصطناعي من ElevenLabs، أما أصوات الحيوانات نفسها فتسجيلات حقيقية. الصور من موقع iNaturalist، والتسجيلات منه ومن أرشيف أصوات الحيوانات في متحف برلين للتاريخ الطبيعي (Tierstimmenarchiv)، وكلها بتراخيص المشاع الإبداعي. العناصر التي تحمل الرمز NC للاستخدام غير التجاري فقط. قُصّت الصور وصُغّرت، واختُصرت التسجيلات وضُبط مستوى صوتها.',animal:'الحيوان',
 game:'لعبة: من صاحب الصوت؟',who:'من صاحب هذا الصوت؟',find:n=>`أين ${n}؟`,fact:'من أنا؟',good1:'أحسنت!',good2:'إجابة صحيحة!',bad:'ليس هذا، حاول مرة أخرى.',end:'انتهينا، هيا نعدّ النجوم!',
 again:'العب مرة أخرى',replay:'اسمع مرة أخرى',score:(n,m)=>`جمعت ${n} من ${m} نجوم`,scoreL:(n,m)=>`النجوم: ${n} من ${m}`},
en:{title:'Animal sounds atlas',search:'Search for an animal',other:'العربية',h1:'See the animal, hear its name and sound',
 lead:['Press any picture to hear the animal’s name and sound.','Press play to hear the name in English, then Arabic, then the real sound. Press the picture to learn a fact.','Every animal in the atlas, with its scientific name, group and a fact.'],
 ageQ:'Choose your age',ages:['Ages 3 to 6','Ages 7 to 10','Ages 11 to 15'],lv:['Little ones','Explorers','Experts'],cnt:n=>n+' animals',
 hear:n=>`Hear: ${n}`,stop:'Stop',play:'Name and sound',say:'Hear the name',nar:'Arabic name',nen:'English name',nsnd:'Animal sound',more:'More about',only:'With sound only',quiet:'No audible call',norec:'No recording',
 quietL:'This animal does not usually make a sound that people can clearly hear.',norecL:'We found no free, reliable recording of this animal.',
 none:'No matches. Try another name, or search in Arabic.',results:'Search results',prev:'Previous',next:'Next',close:'Close',photo:'Photo',sound:'Sound',fail:'Sound could not play',
 fh:'For parents and teachers: photo and sound sources',ft:'Animal names and the game’s phrases are AI-generated voices from ElevenLabs; the animal sounds themselves are real recordings. Photos come from iNaturalist. Recordings come from iNaturalist and the Animal Sound Archive (Tierstimmenarchiv) at the Museum für Naturkunde Berlin. All are under Creative Commons licences; items marked NC are for non-commercial use only. Photos were cropped and resized, and recordings were trimmed and levelled.',animal:'Animal',
 game:'Game: whose sound is it?',who:'Who makes this sound?',find:n=>`Can you find this animal? ${n}`,fact:'Who am I?',good1:'Well done!',good2:'That’s right!',bad:'Not this one, try again.',end:'All done, let’s count the stars!',
 again:'Play again',replay:'Hear it again',score:(n,m)=>`You got ${n} of ${m} stars`,scoreL:(n,m)=>`Stars: ${n} of ${m}`}};
const store=(k,v)=>{try{return v===undefined?localStorage.getItem(k):localStorage.setItem(k,v)}catch{return null}};
const hashLang=()=>['ar','en'].find(x=>location.hash==='#'+x);
let L=hashLang()||store('atlas-lang')||'ar', lv=+store('atlas-level')||1, only=false, cur=null, hero=null, shown=[], open=null;
const au=$('au'), by=Object.fromEntries(A.map(a=>[a.id,a])), O=()=>L==='ar'?'en':'ar', t=()=>T[L];
const big=a=>`img/${a.id}${a.snd?'-l':''}.jpg`; // silent animals have one image
const nm=(a,l=L)=>lv===1&&a['k_'+l]||a[l];       // short names for the youngest level
const ICON={mammals:'lion',birds:'macaw',reptiles:'green-turtle',amphibians:'red-eyed',insects:'ladybird',invertebrates:'octopus',fish:'clownfish'}, HERO=['lion','toucan','lynx'], AGE=[['cat','elephant'],['panda','toucan'],['lynx','bee-eater']];
const norm=s=>s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\u064b-\u065f]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي');
for(const a of A)a.key=norm([a.en,a.ar,a.k_en,a.k_ar,a.sci].join(' '));
const STAR='<path d="m12 1.8 3.1 6.6 7.1.9-5.200 5 1.300 7.100L12 17.900l-6.300 3.500 1.300-7.100-5.200-5 7.100-.9z"/>';

function card(a){
 const p=`<button class="play" data-play="${a.id}"><span class="ico"></span></button>`, tag=a.snd||lv===1?'':`<span class="tag">${a.quiet?t().quiet:t().norec}</span>`, n=`<b>${esc(nm(a))}</b><span lang="${O()}" dir="auto">${esc(nm(a,O()))}</span>`;
 return `<article class="card"><div class="pic"><img loading="lazy" src="img/${a.id}.jpg" alt="" width="640" height="480">${p}${tag}${lv===1?`<button class="more" data-open="${a.id}" aria-label="${esc(t().more+' '+nm(a))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>`:''}</div>
<button class="open" ${lv===1?'data-tap':'data-open'}="${a.id}">${n}${lv===3?`<i dir="ltr" lang="la">${esc(a.sci)}</i>`:''}</button></article>`}

function list(){
 const w=norm($('q').value.trim()).split(/\s+/).filter(Boolean), M=$('main');
 shown=A.filter(a=>w.length?w.every(x=>a.key.includes(x)):a.lv<=lv&&(!only||a.snd)); // search always covers every age
 M.className='l'+lv;
 M.innerHTML=G.map(g=>{const c=shown.filter(a=>a.cat===g.id);if(!c.length)return'';
  return `<section class="cat" id="${g.id}"><header><h2>${g[L]}</h2>${lv>1?`<p>${g['d_'+L]}</p>`:''}</header>${lv===1||w.length?`<div class="grid">${c.map(card).join('')}</div>`:g.subs.map(s=>{const m=c.filter(a=>a.sub===s.id);return m.length?`<h3>${s[L]}</h3><div class="grid">${m.map(card).join('')}</div>`:''}).join('')}</section>`}).join('')||`<p class="none">${t().none}</p>`;
 $('cats').innerHTML=`<button class="g" data-game>${t().game}</button>`+G.map(g=>[g,shown.filter(a=>a.cat===g.id).length]).filter(x=>x[1]).map(([g,n])=>`<a href="#${g.id}"><img src="img/${ICON[g.id]}.jpg" alt="">${g[L]} <span class="n">${n}</span></a>`).join('')+(lv>1?`<button id="only" aria-pressed="${only}">${t().only}</button>`:'');
 paint();spy();
}
function level(){
 $('lead').textContent=t().lead[lv-1];
 $('ages').innerHTML=[1,2,3].map(n=>`<button data-level="${n}" aria-pressed="${n===lv}"><i>${AGE[n-1].map(i=>`<img src="img/${i}.jpg" alt="">`).join('')}</i><div><b>${t().lv[n-1]}</b><span>${t().ages[n-1]}</span><span>${t().cnt(A.filter(a=>a.lv<=n).length)}</span></div></button>`).join('');
 hero=HERO[lv-1];$('heroImg').src=big(by[hero]);$('heroImg').alt=nm(by[hero]);list();
}
function text(){
 const d=document.documentElement;d.lang=L;d.dir=L==='ar'?'rtl':'ltr';document.title=$('bt').textContent=t().title;
 $('q').placeholder=t().search;$('q').setAttribute('aria-label',t().search);
 $('lang').textContent=t().other;$('lang').href='#'+O();$('lang').lang=O();
 for(const k of['h1','ageQ','fh','ft'])$(k).textContent=t()[k];
 $('gBtn').textContent=$('gBtn2').textContent=t().game;
 $('dPrev').textContent=t().prev;$('dNext').textContent=t().next;$('gAgain').textContent=t().again;
 for(const b of $$('[data-close]'))b.setAttribute('aria-label',t().close);
 $('ch').innerHTML=`<tr><th>${t().animal}</th><th>${t().photo}</th><th>${t().sound}</th></tr>`;
 $('cb').innerHTML=A.map(a=>`<tr><td>${esc(a[L])}</td><td>${cr(a.img,1)}</td><td>${a.snd?cr(a.snd,1):'–'}</td></tr>`).join('');
 level();if(open)show(open);
}
// links to source sites live only in the parents' section, not in the children's view
const cr=(m,link)=>(link?`<a href="${esc(m.page)}" target="_blank" rel="noopener"><bdi>${esc(m.by)}</bdi></a>`:`<bdi>${esc(m.by)}</bdi>`)+`, <bdi>${esc(m.lic)}</bdi>`;

function paint(){
 for(const b of $$('.play')){const a=by[b.dataset.play],on=a.id===cur;b.classList.toggle('on',on);if(!on)b.style.removeProperty('--p');b.setAttribute('aria-label',(on?t().stop:a.snd?t().play:t().say)+': '+nm(a))}
 $('heroPlay').classList.toggle('on',cur===hero);$('heroLabel').textContent=cur===hero?t().stop:t().hear(nm(by[hero]));
 $('gHear').classList.toggle('on',cur==='?');$('gHearL').textContent=cur==='?'?t().stop:t().replay;
 if(open){$('dPlay').classList.toggle('on',cur===open);$('dLabel').textContent=cur===open?t().stop:by[open].snd?t().play:t().say;
  for(const b of $$('[data-part]'))b.setAttribute('aria-pressed',cur===open&&part===b.dataset.part)}
}

// Sound. audio/{id}.mp3 holds the spoken names and then the real sound; CLIPS (data.js) says where each part starts and ends.
// Animals without a recording, and the game's phrases, are in names.js as base64 MP3s.
// No fetch() here: the live page runs in a sandboxed frame, where fetching its own files is refused.
const SILENT='data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQIAAAAAAA==';
const voices=new Promise(ok=>{if(window.VOICE)return ok();$('voice').addEventListener('load',ok);$('voice').addEventListener('error',ok)});
let part=null,queue=[],pos=0,run=0,heard=false,ready=false,since=0,done=null,clock;
const say=k=>({v:`${L}_${k}`});
function cut(id,...ks){ // parts that follow each other in the file play in one go
 const out=[],c=CLIPS[id];for(const k of ks){if(!c){out.push({v:`${k}_${id}`,short:lv===1});continue}
  const[a,b]=lv===1&&c[k+'1']||c[k],p=out.at(-1);if(p&&a>=p.b&&a-p.b<.6)p.b=b;else out.push({f:`audio/${id}.mp3`,a,b})}
 return out}
function halt(){run++;clearInterval(clock);au.pause();cur=part=done=null;ready=false}
function stop(){halt();paint()}
function start(id,p,steps,then){halt();cur=id;part=p;queue=steps;pos=0;heard=false;done=then||null;for(const b of $$('.play'))b.style.removeProperty('--p');paint();clock=setInterval(tick,60);next()}
function toggle(id,p='all'){
 if(cur===id&&part===p)return stop();
 start(id,p,p==='all'?cut(id,L,O(),...(by[id].snd?['snd']:[])):cut(id,p));
}
async function next(){
 const me=++run,s=queue[pos];ready=false;
 if(!s){const ok=heard,id=cur,f=done;stop();if(!ok){const l=open===id?$('dLabel'):hero===id?$('heroLabel'):null;if(l)l.textContent=t().fail}if(f)f();return}
 try{
  if(s.v){
   if(!window.VOICE){au.muted=false;au.src=SILENT;au.play().catch(()=>{});await voices;if(me!==run)return} // keeps the tap's permission to play
   const b=s.short&&VOICE[s.v+'~']||VOICE[s.v];s.f='data:audio/mpeg;base64,'+b;s.a=0;s.b=1e3}
  const jump=s.a>.3;au.muted=jump; // silent until the start point is reached
  au.src=s.f+(jump?'#t='+s.a:'');
  await au.play();if(me!==run)return;
  if(jump&&Math.abs(au.currentTime-s.a)>.3)au.currentTime=s.a;
  heard=ready=true;since=Date.now();
 }catch(e){if(me===run){pos++;next()}}
}
function tick(){
 const s=queue[pos],n=au.currentTime;if(!cur||!ready||!s)return;
 if(au.muted&&!au.seeking&&(n>=s.a-.1||Date.now()-since>2500))au.muted=false;
 const b=document.querySelector(`.play[data-play="${cur}"]`);if(b)b.style.setProperty('--p',100*(pos+Math.min(1,Math.max(0,(n-s.a)/((s.v?au.duration||2:s.b)-s.a))))/queue.length+'%');
 if(n>=s.b){pos++;next()}
}
au.addEventListener('timeupdate',tick);
au.addEventListener('ended',()=>{if(cur&&ready){pos++;next()}});

function show(id){open=id;const a=by[id],g=G.find(g=>g.id===a.cat);$('dImg').src=big(a);$('dImg').alt=nm(a);
 $('dName').textContent=nm(a);$('dOther').innerHTML=`<bdi lang="${O()}">${esc(nm(a,O()))}</bdi>`+(lv===3?` · <i dir="ltr" lang="la">${esc(a.sci)}</i><br>${g[L]} · ${g.subs.find(s=>s.id===a.sub)[L]}`:'');$('dFact').textContent=a['f_'+L];
 $('dParts').innerHTML=[L,O(),...(a.snd?['snd']:[])].map(p=>`<button data-part="${p}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11"/></svg>${t()['n'+p]}</button>`).join('');$('dQuiet').hidden=!!a.snd;$('dQuiet').textContent=a.quiet?t().quietL:t().norecL;
 $('dCredit').innerHTML=`${t().photo}: ${cr(a.img)}`+(a.snd?`<br>${t().sound}: ${cr(a.snd)}`:'');
 paint();if(!$('dlg').open)$('dlg').showModal()}
function step(d){const l=shown.length?shown:A,i=l.findIndex(a=>a.id===open);stop();show(l[(i+d+l.length)%l.length].id)}

// Game: find the animal by its sound, its name (youngest) or a fact (older)
const FACTS='giraffe camel koala panda cheetah polar-bear fly octopus bee seahorse jellyfish mosquito ostrich cuckoo clownfish electric-eel goldfish hedgehog dog scarab ladybird monarch rattlesnake chameleon ant lemur humpback toucan sloth starfish squirrel elephant emperor-penguin beluga vulture kingfisher pelican swallow orangutan goat meerkat mantis komodo iguana'.split(' ').map(i=>by[i]);
const ALIKE=['dog wolf coyote jackal fox','bee fly mosquito bumblebee hornet','hooded-crow raven magpie','elephant asian-elephant','penguin emperor-penguin donkey','nile-croc alligator','cow buffalo bison','goat sheep','humpback blue-whale sperm-whale','mouse rat'].map(s=>s.split(' '));
const mix=a=>{a=[...a];for(let i=a.length;i>1;){const j=Math.random()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};
let Q=null,timer;
function play(){
 const n=[6,8,10][lv-1],P=A.filter(a=>a.lv<=lv),S=mix(P.filter(a=>a.snd)),N=mix(P),F=mix(FACTS.filter(a=>a.lv<=lv)),used=new Set(),take=l=>{const a=l.find(a=>!used.has(a.id));used.add(a.id);return a};
 // newer animals of the level come first, so each age gets its own challenge
 if(lv>1)for(const l of[S,F])l.sort((a,b)=>(b.lv===lv)-(a.lv===lv)||0);
 Q={i:0,stars:[],list:Array.from({length:n},(_,i)=>{const k=lv===1?(i%2?'snd':'find'):i%3===2?'fact':'snd',a=take(k==='snd'?S:k==='fact'?F:N);
  const ok=P.filter(b=>b.id!==a.id&&(b.sub!==a.sub||b.cat!==a.cat)&&!ALIKE.some(g=>g.includes(a.id)&&g.includes(b.id))),near=lv===3?mix(ok.filter(b=>b.cat===a.cat)):[];
  return{k,a,o:mix([a,...[...near,...mix(ok)].filter((b,j,l)=>l.indexOf(b)===j).slice(0,lv===1?2:3)])}})};
 $('gEnd').hidden=true;$('gOpts').hidden=$('gHear').hidden=false;if(!$('game').open)$('game').showModal();ask();
}
function stars(){$('gStars').innerHTML=Q.list.map((_,i)=>`<svg viewBox="0 0 24 24" class="${i in Q.stars?Q.stars[i]?'got':'miss':''}">${STAR}</svg>`).join('');$('gStars').setAttribute('aria-label',t().scoreL(Q.stars.filter(Boolean).length,Q.list.length))}
const askSteps=q=>q.k==='snd'?[say('who'),...cut(q.a.id,'snd')]:q.k==='find'?[say('find'),...cut(q.a.id,L)]:[say('fact')];
const asking=()=>{const q=Q.list[Q.i];$('gAsk').textContent=q.k==='snd'?t().who:q.k==='find'?t().find(nm(q.a)):t().fact};
function ask(){const q=Q.list[Q.i];Q.miss=false;Q.won=false;stars();
 asking();$('gFact').textContent=q.k==='fact'?q.a['f_'+L]:'';
 $('gOpts').style.setProperty('--n',q.o.length);
 $('gOpts').innerHTML=q.o.map(a=>`<button data-pick="${a.id}"><img src="img/${a.id}.jpg" alt=""><span>${esc(nm(a))}</span></button>`).join('');
 start('?','ask',askSteps(q))}
function pick(b){const q=Q.list[Q.i];if(Q.won||b.disabled)return;
 if(b.dataset.pick!==q.a.id){Q.miss=true;b.disabled=true;b.classList.add('wrong');$('gAsk').textContent=$('gLive').textContent=t().bad;return start('!','bad',[say('bad')],asking)}
 Q.won=true;Q.stars[Q.i]=!Q.miss;b.classList.add('right');stars();const g=Q.i%2?'good2':'good1';$('gAsk').textContent=t()[g];$('gLive').textContent=t()[g]+' '+nm(q.a);
 start('!','good',[say(g),...cut(q.a.id,L,...(q.k==='snd'||!q.a.snd?[]:['snd']))],()=>{timer=setTimeout(()=>{if(++Q.i<Q.list.length)ask();else finish()},600)})}
function finish(){const n=Q.stars.filter(Boolean).length;$('gOpts').hidden=$('gHear').hidden=true;$('gFact').textContent='';$('gEnd').hidden=false;$('gAsk').textContent=t().end;$('gScore').textContent=t().score(n,Q.list.length);start('!','end',[say('end')]);$('gAgain').focus()}
$('gHear').onclick=()=>cur==='?'?stop():Q.won||(asking(),start('?','ask',askSteps(Q.list[Q.i])));
$('gAgain').onclick=play;$('game').addEventListener('close',()=>{clearTimeout(timer);stop()});

function spy(){let c=null;for(const s of $$('.cat'))if(s.getBoundingClientRect().top<150)c=s.id;
 for(const l of $$('.cats a')){const on=l.hash==='#'+c;if(on!==l.hasAttribute('aria-current')){l.toggleAttribute('aria-current',on);
  if(on){const n=$('cats'),r=l.getBoundingClientRect(),p=n.getBoundingClientRect();n.scrollBy({left:r.left+r.width/2-p.left-p.width/2})}}}}
let raf;addEventListener('scroll',()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(spy)},{passive:true});

document.addEventListener('click',e=>{const b=e.target.closest('[data-play],[data-tap],[data-open],[data-part],[data-level],[data-game],[data-pick],[data-close],#only');if(!b)return;const d=b.dataset;
 if(d.play||d.tap)toggle(d.play||d.tap);
 else if(d.open)show(d.open);
 else if(d.part)toggle(open,d.part);
 else if(d.level){lv=+d.level;only=false;$('q').value='';store('atlas-level',lv);stop();level();$('ages').querySelector(`[data-level="${lv}"]`).focus({preventScroll:true})}
 else if('game'in d)play();
 else if(d.pick)pick(b);
 else if('close'in d)b.closest('dialog').close();
 else{only=!only;list()}});
$('heroPlay').onclick=()=>toggle(hero);$('dPlay').onclick=()=>toggle(open);
$('dPrev').onclick=()=>step(-1);$('dNext').onclick=()=>step(1);
$('dlg').addEventListener('click',e=>{if(e.target===$('dlg'))$('dlg').close()});
$('dlg').addEventListener('close',()=>{if(cur===open)stop();open=null});
$('dlg').addEventListener('keydown',e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(d)step(L==='ar'?-d:d)});
$('q').addEventListener('input',list);
$('brand').onclick=e=>{e.preventDefault();scrollTo({top:0})};
const setLang=x=>{if(x===L)return;L=x;store('atlas-lang',x);stop();text()};
$('lang').onclick=e=>{e.preventDefault();const x=O();setLang(x);try{history.replaceState(null,'','#'+x)}catch{}};
addEventListener('hashchange',()=>{const x=hashLang();if(x)setLang(x)});
text();
}
