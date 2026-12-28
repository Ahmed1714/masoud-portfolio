{
const $=i=>document.getElementById(i), A=window.ANIMALS, G=window.GROUPS;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const T={
ar:{title:'أطلس أصوات الحيوانات',search:'ابحث باسم الحيوان',other:'English',h1:'شاهد الحيوان واسمع صوته الحقيقي',
 lead:(n,s)=>`${n} من الحيوانات والطيور والزواحف والحشرات والأسماك، منها ${s} بتسجيلات صوتية حقيقية.`,
 hear:n=>`اسمع: ${n}`,stop:'إيقاف الصوت',play:'تشغيل الصوت',only:'بالصوت فقط',quiet:'لا صوت مسموع',norec:'لا يوجد تسجيل',
 quietL:'هذا الحيوان لا يصدر عادةً صوتًا يسمعه الإنسان بوضوح.',norecL:'لم نجد تسجيلًا حرًا وموثوقًا لصوت هذا الحيوان.',
 none:'لا توجد نتائج. جرّب اسمًا آخر أو ابحث بالإنجليزية.',prev:'السابق',next:'التالي',close:'إغلاق',photo:'الصورة',sound:'الصوت',fail:'تعذر تشغيل الصوت',
 fh:'مصادر الصور والأصوات',ft:'الصور من موقع iNaturalist، والتسجيلات منه ومن أرشيف أصوات الحيوانات في متحف برلين للتاريخ الطبيعي (Tierstimmenarchiv)، وكلها بتراخيص المشاع الإبداعي. العناصر التي تحمل الرمز NC للاستخدام غير التجاري فقط. قُصّت الصور وصُغّرت، واختُصرت التسجيلات وضُبط مستوى صوتها.',cs:'عرض أصحاب الصور والتسجيلات',animal:'الحيوان'},
en:{title:'Animal sounds atlas',search:'Search for an animal',other:'العربية',h1:'See the animal, hear its real voice',
 lead:(n,s)=>`${n} mammals, birds, reptiles, insects, fish and more, ${s} of them with real sound recordings.`,
 hear:n=>`Hear: ${n}`,stop:'Stop sound',play:'Play sound',only:'With sound only',quiet:'No audible call',norec:'No recording',
 quietL:'This animal does not usually make a sound that people can clearly hear.',norecL:'We found no free, reliable recording of this animal.',
 none:'No matches. Try another name, or search in Arabic.',prev:'Previous',next:'Next',close:'Close',photo:'Photo',sound:'Sound',fail:'Sound could not play',
 fh:'Photo and sound sources',ft:'Photos come from iNaturalist. Recordings come from iNaturalist and the Animal Sound Archive (Tierstimmenarchiv) at the Museum für Naturkunde Berlin. All are under Creative Commons licences; items marked NC are for non-commercial use only. Photos were cropped and resized, and recordings were trimmed and levelled.',cs:'Show photographers and recordists',animal:'Animal'}};
const store=(k,v)=>{try{return v===undefined?localStorage.getItem(k):localStorage.setItem(k,v)}catch{return null}};
const hashLang=()=>['ar','en'].find(x=>location.hash==='#'+x);
let L=hashLang()||store('atlas-lang')||'ar', only=false, cur=null, hero=null, shown=[], open=null;
const au=$('au'), by=Object.fromEntries(A.map(a=>[a.id,a])), O=()=>L==='ar'?'en':'ar', t=()=>T[L];
const big=a=>`img/${a.id}${a.snd?'-l':''}.jpg`; // silent animals have one image
const PICKS=['lion','elephant','wolf','rooster','nightingale','barn-owl','marsh-frog','alligator','cicada','humpback'].filter(i=>by[i]?.snd);
const norm=s=>s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\u064b-\u065f]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي');
for(const a of A)a.key=norm([a.en,a.ar,a.sci].join(' '));

function card(a){return `<article class="card"><div class="pic"><img loading="lazy" src="img/${a.id}.jpg" alt="${esc(a[L])}" width="640" height="480">
${a.snd?`<button class="play" data-play="${a.id}" aria-label="${esc(t().play+': '+a[L])}"><span class="ico"></span></button>`:`<span class="tag">${a.quiet?t().quiet:t().norec}</span>`}</div>
<button class="open" data-open="${a.id}"><b>${esc(a[L])}</b><span lang="${O()}" dir="auto">${esc(a[O()])}</span></button></article>`}

function list(){
 const w=norm($('q').value.trim()).split(/\s+/).filter(Boolean);
 shown=A.filter(a=>(!only||a.snd)&&w.every(x=>a.key.includes(x)));
 $('main').innerHTML=G.map(g=>{const c=shown.filter(a=>a.cat===g.id);if(!c.length)return'';
  return `<section class="cat" id="${g.id}"><h2>${g[L]}</h2><p>${g['d_'+L]}</p>${g.subs.map(s=>{const m=c.filter(a=>a.sub===s.id);return m.length?`<h3>${s[L]}</h3><div class="grid">${m.map(card).join('')}</div>`:''}).join('')}</section>`}).join('')||`<p class="none">${t().none}</p>`;
 $('cats').innerHTML=`<button id="only" aria-pressed="${only}">${t().only}</button>`+G.map(g=>[g,shown.filter(a=>a.cat===g.id).length]).filter(x=>x[1]).map(([g,n])=>`<a href="#${g.id}">${g[L]} <span>${n}</span></a>`).join('');
 paint();spy();
}
function setHero(id){hero=id;const a=by[id];$('heroImg').src=big(a);$('heroImg').alt=a[L];
 $('picks').innerHTML=PICKS.map(i=>`<button data-pick="${i}" aria-pressed="${i===id}"><img src="img/${i}.jpg" alt="">${esc(by[i][L])}</button>`).join('');paint()}
function text(){
 const d=document.documentElement;d.lang=L;d.dir=L==='ar'?'rtl':'ltr';document.title=t().title;
 $('brand').textContent=t().title;$('q').placeholder=t().search;$('q').setAttribute('aria-label',t().search);
 $('lang').textContent=t().other;$('lang').href='#'+O();$('lang').lang=O();
 $('h1').textContent=t().h1;$('lead').textContent=t().lead(A.length,A.filter(a=>a.snd).length);
 for(const k of['fh','ft','cs'])$(k).textContent=t()[k];
 $('dPrev').textContent=t().prev;$('dNext').textContent=t().next;$('dClose').setAttribute('aria-label',t().close);
 $('ch').innerHTML=`<tr><th>${t().animal}</th><th>${t().photo}</th><th>${t().sound}</th></tr>`;
 $('cb').innerHTML=A.map(a=>`<tr><td>${esc(a[L])}</td><td>${cr(a.img)}</td><td>${a.snd?cr(a.snd):'–'}</td></tr>`).join('');
 setHero(hero||PICKS[0]);list();if(open)show(open);
}
const cr=m=>`<a href="${esc(m.page)}" target="_blank" rel="noopener"><bdi>${esc(m.by)}</bdi></a>, <bdi>${esc(m.lic)}</bdi>`;

function paint(){
 for(const b of document.querySelectorAll('.play')){const on=b.dataset.play===cur;b.classList.toggle('on',on);if(!on)b.style.removeProperty('--p');
  b.setAttribute('aria-label',(on?t().stop:t().play)+': '+by[b.dataset.play][L])}
 $('heroPlay').classList.toggle('on',cur===hero);$('heroLabel').textContent=cur===hero?t().stop:t().hear(by[hero][L]);
 if(open){$('dPlay').classList.toggle('on',cur===open);$('dLabel').textContent=cur===open?t().stop:t().play}
}
function stop(){au.pause();cur=null;paint()}
function toggle(id){
 if(cur===id)return stop();
 cur=id;au.src=`audio/${id}.mp3`;paint();
 au.play().catch(e=>{if(e.name==='AbortError'||cur!==id)return;cur=null;paint();
  const l=open===id?$('dLabel'):hero===id?$('heroLabel'):null;if(l)l.textContent=t().fail});
}
au.addEventListener('ended',stop);
au.addEventListener('timeupdate',()=>{const b=cur&&document.querySelector(`.play[data-play="${cur}"]`);if(b&&au.duration)b.style.setProperty('--p',100*au.currentTime/au.duration+'%')});

function show(id){open=id;const a=by[id];$('dImg').src=big(a);$('dImg').alt=a[L];
 $('dName').textContent=a[L];$('dOther').innerHTML=`<bdi lang="${O()}">${esc(a[O()])}</bdi> · <i dir="ltr">${esc(a.sci)}</i>`;$('dFact').textContent=a['f_'+L];
 $('dPlay').hidden=!a.snd;$('dQuiet').hidden=!!a.snd;$('dQuiet').textContent=a.quiet?t().quietL:t().norecL;
 $('dCredit').innerHTML=`${t().photo}: ${cr(a.img)}`+(a.snd?`<br>${t().sound}: ${cr(a.snd)}`:'');
 paint();if(!$('dlg').open)$('dlg').showModal()}
function step(d){const l=shown.length?shown:A,i=l.findIndex(a=>a.id===open);stop();show(l[(i+d+l.length)%l.length].id)}

function spy(){let c=null;for(const s of document.querySelectorAll('.cat'))if(s.getBoundingClientRect().top<140)c=s.id;
 for(const l of document.querySelectorAll('.cats a')){const on=l.hash==='#'+c;if(on!==l.hasAttribute('aria-current')){l.toggleAttribute('aria-current',on);
  if(on){const n=$('cats'),r=l.getBoundingClientRect(),p=n.getBoundingClientRect();n.scrollBy({left:r.left+r.width/2-p.left-p.width/2})}}}}
let raf;addEventListener('scroll',()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(spy)},{passive:true});

document.addEventListener('click',e=>{const b=e.target.closest('[data-play],[data-open],[data-pick],#only');if(!b)return;
 if(b.dataset.play)toggle(b.dataset.play);
 else if(b.dataset.open)show(b.dataset.open);
 else if(b.dataset.pick){setHero(b.dataset.pick);if(cur!==hero)toggle(hero)}
 else{only=!only;list()}});
$('heroPlay').onclick=()=>toggle(hero);$('dPlay').onclick=()=>toggle(open);
$('dPrev').onclick=()=>step(-1);$('dNext').onclick=()=>step(1);$('dClose').onclick=()=>$('dlg').close();
$('dlg').addEventListener('click',e=>{if(e.target===$('dlg'))$('dlg').close()});
$('dlg').addEventListener('close',()=>{if(cur===open)stop();open=null});
$('dlg').addEventListener('keydown',e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(d)step(L==='ar'?-d:d)});
$('q').addEventListener('input',list);
$('brand').onclick=e=>{e.preventDefault();scrollTo({top:0})};
const setLang=x=>{if(x===L)return;L=x;store('atlas-lang',x);text()};
$('lang').onclick=e=>{e.preventDefault();const x=O();setLang(x);try{history.replaceState(null,'','#'+x)}catch{}};
addEventListener('hashchange',()=>{const x=hashLang();if(x)setLang(x)});
text();
}
