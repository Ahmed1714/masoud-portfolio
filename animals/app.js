{
const $=i=>document.getElementById(i), A=window.ANIMALS, G=window.GROUPS, NAMES=window.NAMES;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`), $$=q=>document.querySelectorAll(q);
const T={
ar:{title:'أطلس أصوات الحيوانات',search:'ابحث باسم الحيوان',other:'English',h1:'شاهد الحيوان واسمع اسمه وصوته',
 lead:['اضغط على أي صورة لتسمع اسم الحيوان وصوته.','اضغط زر التشغيل لتسمع الاسم بالعربية ثم بالإنجليزية ثم الصوت الحقيقي. اضغط الصورة لتعرف معلومة.','كل حيوانات الأطلس مع اسمها العلمي ومجموعتها ومعلومة عنها.'],
 ageQ:'اختر عمرك',ages:['من 3 إلى 6 سنوات','من 7 إلى 10 سنوات','من 11 إلى 15 سنة'],lv:['الصغار','المستكشفون','الخبراء'],cnt:n=>n+(n%100>10?' حيوانًا':' حيوان'),
 hear:n=>`اسمع: ${n}`,stop:'إيقاف',play:'الاسم والصوت',say:'اسمع الاسم',nar:'الاسم بالعربية',nen:'الاسم بالإنجليزية',nsnd:'صوت الحيوان',more:'المزيد عن',only:'بالصوت فقط',quiet:'لا صوت مسموع',norec:'لا يوجد تسجيل',
 quietL:'هذا الحيوان لا يصدر عادةً صوتًا يسمعه الإنسان بوضوح.',norecL:'لم نجد تسجيلًا حرًا وموثوقًا لصوت هذا الحيوان.',
 none:'لا توجد نتائج. جرّب اسمًا آخر أو ابحث بالإنجليزية.',results:'نتائج البحث',prev:'السابق',next:'التالي',close:'إغلاق',photo:'الصورة',sound:'الصوت',fail:'تعذر تشغيل الصوت',
 fh:'للأهل والمعلمين: مصادر الصور والأصوات',ft:'أسماء الحيوانات وصوت البطة أصوات مولّدة بالذكاء الاصطناعي من ElevenLabs، أما أصوات الحيوانات نفسها فتسجيلات حقيقية. الصور من موقع iNaturalist، والتسجيلات منه ومن أرشيف أصوات الحيوانات في متحف برلين للتاريخ الطبيعي (Tierstimmenarchiv)، وكلها بتراخيص المشاع الإبداعي. العناصر التي تحمل الرمز NC للاستخدام غير التجاري فقط. قُصّت الصور وصُغّرت، واختُصرت التسجيلات وضُبط مستوى صوتها.',animal:'الحيوان',
 game:'العب مع البطة',duck:'البطة، اضغط لتتكلم',hello:'أهلًا! أنا البطة. يلا نسمع أصوات الحيوانات!',who:'مين صاحب الصوت ده؟',find:n=>`يلا ندوّر على… ${n}`,fact:'أنا مين؟',good1:'برافو عليك!',good2:'صح كده! هايل!',bad:'لأ، مش ده. نجرّب تاني!',end:'خلّصنا! يلا نعدّ النجوم!',
 again:'العب مرة أخرى',replay:'اسمع مرة أخرى',score:(n,m)=>`جمعت ${n} من ${m} نجوم`,scoreL:(n,m)=>`النجوم: ${n} من ${m}`},
en:{title:'Animal sounds atlas',search:'Search for an animal',other:'العربية',h1:'See the animal, hear its name and sound',
 lead:['Press any picture to hear the animal’s name and sound.','Press play to hear the name in English, then Arabic, then the real sound. Press the picture to learn a fact.','Every animal in the atlas, with its scientific name, group and a fact.'],
 ageQ:'Choose your age',ages:['Ages 3 to 6','Ages 7 to 10','Ages 11 to 15'],lv:['Little ones','Explorers','Experts'],cnt:n=>n+' animals',
 hear:n=>`Hear: ${n}`,stop:'Stop',play:'Name and sound',say:'Hear the name',nar:'Arabic name',nen:'English name',nsnd:'Animal sound',more:'More about',only:'With sound only',quiet:'No audible call',norec:'No recording',
 quietL:'This animal does not usually make a sound that people can clearly hear.',norecL:'We found no free, reliable recording of this animal.',
 none:'No matches. Try another name, or search in Arabic.',results:'Search results',prev:'Previous',next:'Next',close:'Close',photo:'Photo',sound:'Sound',fail:'Sound could not play',
 fh:'For parents and teachers: photo and sound sources',ft:'Animal names and the duck are AI-generated voices from ElevenLabs; the animal sounds themselves are real recordings. Photos come from iNaturalist. Recordings come from iNaturalist and the Animal Sound Archive (Tierstimmenarchiv) at the Museum für Naturkunde Berlin. All are under Creative Commons licences; items marked NC are for non-commercial use only. Photos were cropped and resized, and recordings were trimmed and levelled.',animal:'Animal',
 game:'Play with the duck',duck:'The duck. Press to hear her talk',hello:'Hello! I’m the duck. Let’s hear the animals!',who:'Who makes this sound?',find:n=>`Let’s find the… ${n}`,fact:'Who am I?',good1:'Well done!',good2:'That’s right! Amazing!',bad:'Not this one. Let’s try again!',end:'All done! Let’s count the stars!',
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
const DUCK=`<svg viewBox="0 0 220 254" aria-hidden="true"><g fill="url(#dy)"><path d="M108 40C96 30 78 26 70 6c18 2 32 12 40 26C104 18 106 6 112-6c8 12 10 24 6 38 6-12 16-22 32-24-4 18-20 26-34 34z"/><ellipse cx="110" cy="182" rx="80" ry="62"/><ellipse cx="34" cy="172" rx="20" ry="40" transform="rotate(24 34 172)"/><ellipse cx="186" cy="172" rx="20" ry="40" transform="rotate(-24 186 172)"/></g><ellipse cx="110" cy="146" rx="50" ry="14" fill="#c98600" opacity=".4"/><circle cx="110" cy="92" r="66" fill="url(#dy)"/><g fill="url(#do)"><ellipse cx="74" cy="238" rx="31" ry="14"/><ellipse cx="146" cy="238" rx="31" ry="14"/></g><g fill="#07100f"><ellipse cx="82" cy="86" rx="14" ry="18"/><ellipse cx="138" cy="86" rx="14" ry="18"/></g><g fill="#fff"><circle cx="87" cy="79" r="5.5"/><circle cx="143" cy="79" r="5.5"/><circle cx="78" cy="94" r="2.6"/><circle cx="134" cy="94" r="2.6"/></g><g fill="none" stroke="#3a2a08" stroke-width="4.5" stroke-linecap="round"><path d="M64 60q12-11 27-5M156 60q-12-11-27-5"/></g><path class="jaw" d="M86 118q24 9 48 0-4 20-24 20t-24-20z" fill="#b94d05"/><path d="M78 116c4-10 20-16 32-16s28 6 32 16c-8 9-20 11-32 11s-24-2-32-11z" fill="url(#do)"/><g fill="#fff"><ellipse cx="72" cy="48" rx="17" ry="8" opacity=".6" transform="rotate(-36 72 48)"/><ellipse cx="62" cy="160" rx="9" ry="20" opacity=".4" transform="rotate(26 62 160)"/></g></svg>`;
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
 for(const k of['h1','ageQ','fh','ft','hello'])$(k).textContent=t()[k];
 $('gBtn').textContent=$('gBtn2').textContent=t().game;$('duck').setAttribute('aria-label',t().duck);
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

// Spoken clips: one packed MP3 per language, cut by the byte lengths in names.js
const packs={},clips={},SILENT='data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQIAAAAAAA==';
const pack=l=>packs[l]??=fetch(`audio/names-${l}.mp3`).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()}).then(b=>{let o=0;
  for(const[id,n]of Object.entries(NAMES[l])){clips[l+id]=URL.createObjectURL(new Blob([b.slice(o,o+n)],{type:'audio/mpeg'}));o+=n}}).catch(e=>{delete packs[l];throw e});
// a queue step is [language, clip] or ['snd', animal]
const src=([k,id])=>k==='snd'?`audio/${id}.mp3`:clips[k+id];
const said=(id,l)=>[l,lv===1&&NAMES[l]['~'+id]?'~'+id:id];
let part=null,queue=[],pos=0,run=0,heard=false,done=null;
const halt=()=>{run++;au.pause();cur=part=done=null;talk(false)};
function stop(){halt();paint()}
function talk(x){for(const d of $$('.duck'))d.classList.toggle('talk',!!x)}
function start(id,p,steps,then){halt();cur=id;part=p;queue=steps;pos=0;heard=false;done=then||null;for(const b of $$('.play'))b.style.removeProperty('--p');paint();next()}
function toggle(id,p='all'){
 if(cur===id&&part===p)return stop();
 start(id,p,p==='all'?[said(id,L),said(id,O()),...(by[id].snd?[['snd',id]]:[])]:[p==='snd'?['snd',id]:said(id,p)]);
}
async function next(){
 const me=++run,s=queue[pos];
 if(!s){const ok=heard,id=cur,f=done;stop();if(!ok){const l=open===id?$('dLabel'):hero===id?$('heroLabel'):null;if(l)l.textContent=t().fail}if(f)f();return}
 talk(s[1][0]==='_');
 try{
  if(!src(s)){if(!pos){au.src=SILENT;au.play().catch(()=>{})} // keeps the tap's permission to play while the clips load
   await pack(s[0]);if(me!==run)return}
  au.src=src(s);await au.play();heard=true;
 }catch(e){if(me===run){pos++;next()}}
}
au.addEventListener('ended',()=>{if(cur&&au.src!==SILENT){pos++;next()}});
au.addEventListener('timeupdate',()=>{const b=cur&&document.querySelector(`.play[data-play="${cur}"]`);if(b&&au.duration&&au.src!==SILENT)b.style.setProperty('--p',100*(pos+au.currentTime/au.duration)/queue.length+'%')});
addEventListener('load',()=>setTimeout(()=>{pack(L).catch(()=>{});pack(O()).catch(()=>{})},600));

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
const askSteps=q=>q.k==='snd'?[[L,'_who'],['snd',q.a.id]]:q.k==='find'?[[L,'_find'],said(q.a.id,L)]:[[L,'_fact']];
const asking=()=>{const q=Q.list[Q.i];$('gAsk').textContent=q.k==='snd'?t().who:q.k==='find'?t().find(nm(q.a)):t().fact};
function ask(){const q=Q.list[Q.i];Q.miss=false;Q.won=false;stars();
 asking();$('gFact').textContent=q.k==='fact'?q.a['f_'+L]:'';
 $('gOpts').style.setProperty('--n',q.o.length);
 $('gOpts').innerHTML=q.o.map(a=>`<button data-pick="${a.id}"><img src="img/${a.id}.jpg" alt=""><span>${esc(nm(a))}</span></button>`).join('');
 start('?','ask',askSteps(q))}
function pick(b){const q=Q.list[Q.i];if(Q.won||b.disabled)return;
 if(b.dataset.pick!==q.a.id){Q.miss=true;b.disabled=true;b.classList.add('wrong');$('gAsk').textContent=$('gLive').textContent=t().bad;return start('duck','bad',[[L,'_bad']],asking)}
 Q.won=true;Q.stars[Q.i]=!Q.miss;b.classList.add('right');stars();const g=Q.i%2?'good2':'good1';$('gAsk').textContent=t()[g];$('gLive').textContent=t()[g]+' '+nm(q.a);
 start('duck','good',[[L,'_'+g],said(q.a.id,L),...(q.k==='snd'||!q.a.snd?[]:[['snd',q.a.id]])],()=>{timer=setTimeout(()=>{if(++Q.i<Q.list.length)ask();else finish()},600)})}
function finish(){const n=Q.stars.filter(Boolean).length;$('gOpts').hidden=$('gHear').hidden=true;$('gFact').textContent='';$('gEnd').hidden=false;$('gAsk').textContent=t().end;$('gScore').textContent=t().score(n,Q.list.length);start('duck','end',[[L,'_end']]);$('gAgain').focus()}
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
$('duck').innerHTML=$('gDuck').innerHTML=DUCK;$('duck').onclick=()=>cur==='duck'?stop():start('duck','hello',[[L,'_hello']]);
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
