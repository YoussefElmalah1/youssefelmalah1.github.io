

const $=s=>document.querySelector(s), root=$('#app');
const key=localStorage.getItem('whatif-active') ? 'whatif-profile-'+localStorage.getItem('whatif-active') : 'whatif-egypt-v1';
let state={progress:{},theme:'dark',challenges:{}};
try {const saved=JSON.parse(localStorage.getItem(key)||'{}');state={...state,...saved};} catch(e){}
function save(){state.updatedAt=Date.now();try{localStorage.setItem(key,JSON.stringify(state));}catch(e){toast('تعذر حفظ التقدم على الجهاز');}window.WI?.cloudPush(state);}
function toast(msg){const el=$('#toast');el.textContent=msg;el.hidden=false;clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.hidden=true,2600);}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const base=new URL('./',location.href);const url=f=>new URL(f,base).href;
const day=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
function daily(){return scenarios[Math.floor(Date.parse(day()+'T00:00:00Z')/864e5)%scenarios.length];}
function countdown(){let now=new Date(), parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Cairo',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(now).split(':').map(Number);let sec=86400-parts[0]*3600-parts[1]*60-parts[2];return [Math.floor(sec/3600),Math.floor(sec%3600/60),sec%60].map(x=>String(x).padStart(2,'0')).join(':');}
function tick(){let el=$('#timer');if(el)el.textContent=countdown();if(window.lastDay&&window.lastDay!==day())location.reload();window.lastDay=day();}tick();setInterval(tick,1000);
const art={
president:`<g class="bob"><path d="M25 48 85 20l60 28zM32 84h106v10H32z" fill="#eab47e"/><path d="M44 51v31m28-31v31m28-31v31m28-31v31" stroke="#ffe4ad" stroke-width="12"/></g>`,
millions:`<g class="bob"><rect x="27" y="47" width="110" height="42" rx="6" fill="#6bc394"/><circle cx="82" cy="68" r="16" fill="#d7f3b0"/><path d="M38 55h15m58 25h15" stroke="#326e55" stroke-width="4"/></g>`,
bankrupt:`<g class="bob"><path d="M35 45h95v43H35z" fill="#d99872"/><path d="M35 45 110 28v17" fill="#f0c295"/><rect x="99" y="56" width="37" height="19" rx="5" fill="#925c48"/><circle cx="111" cy="65" r="4" fill="#ffe4ad"/></g>`,
metro:`<g class="move"><rect x="30" y="40" width="105" height="42" rx="12" fill="#f4bd65"/><path d="M42 50h24v16H42zm33 0h24v16H75zm33 0h16v16h-16z" fill="#29485e"/><circle cx="52" cy="85" r="7"/><circle cx="113" cy="85" r="7"/></g><path d="M12 94h150" stroke="#fff" stroke-width="3"/>`,
nile:`<g class="bob"><path d="M36 70h96l-18 20H55z" fill="#f6b55b"/><path d="M78 68V23l39 45z" fill="#fff1d5"/></g><path class="waves" d="M-20 96q15-12 30 0t30 0t30 0t30 0t30 0t30 0" fill="none" stroke="#a9e5ff" stroke-width="5"/>`,
school:`<g class="bob"><path d="M32 35q30-9 52 5 22-14 52-5v49q-30-9-52 5-22-14-52-5z" fill="#ffe4ad"/><path d="M84 40v49M43 48l29 5m-29 8 29 5m24-13 29-5m-29 18 29-5" stroke="#926b53" stroke-width="3"/></g>`,
pyramids:`<path d="M12 94 67 24l55 70z" fill="#f2bf73"/><path d="m67 24 55 70H81z" fill="#c78b50"/><path d="m94 94 32-44 35 44z" fill="#e3aa60"/>`,
shade:`<g class="bob"><path d="M80 96V52" stroke="#875d3d" stroke-width="10"/><circle cx="61" cy="49" r="23" fill="#5ac48b"/><circle cx="92" cy="39" r="27" fill="#80d69a"/><circle cx="111" cy="57" r="21" fill="#48ad77"/></g>`,
work:`<g class="bob"><rect x="40" y="41" width="88" height="52" rx="9" fill="#eab47e"/><path d="M66 41v-12h36v12M40 62q44 20 88 0" fill="none" stroke="#805b52" stroke-width="5"/><rect x="76" y="62" width="16" height="14" rx="3" fill="#fff0ba"/></g>`};
function home(){
 const search=$('#search'),cat=$('#category');if(!search)return;
 function filter(){const q=search.value.trim(),c=cat.value;let n=0;document.querySelectorAll('#cards .tile').forEach(el=>{const s=scenarios.find(x=>x.id===el.dataset.id);const ok=(!c||s.category===c)&&(!q||`${s.title} ${s.story} ${s.category}`.includes(q));el.hidden=!ok;if(ok)n++;});$('#empty').hidden=n>0;}
 search.oninput=filter;cat.onchange=filter;filter();}
function challenge(){let s=daily();root.innerHTML=`<section class="hero"><div class="eyebrow">تحدي اليوم · ${day()}</div><h1>${s.title}</h1><p>تحدي جديد كل يوم الساعة 12 بالليل بتوقيت مصر.</p><p>الوقت المتبقي: <strong id="timer" dir="ltr">${countdown()}</strong></p><a class="primary" href="${s.id}.html?daily=${day()}">شارك في التحدي</a><p>نتيجتك اليوم: ${state.challenges[day()]?'بدأت التحدي':'لم تشارك بعد'}</p></section><section><h2>أرشيف مشاركاتك</h2>${Object.entries(state.challenges).filter(([d])=>d!==day()).sort(([a],[b])=>b.localeCompare(a)).map(([d,r])=>`<p>${esc(d)} — <a href="${esc(r.id)}.html">${esc(r.title)}</a> · مشاركة محفوظة</p>`).join('')||'<p>مفيش تحديات سابقة محفوظة على الجهاز.</p>'}</section>`;}

const traits=[
 {name:'التخطيط والتحليل',desc:'بتميل لجمع المعلومات وترتيب الخطوات قبل القرار.'},
 {name:'المبادرة والتجربة',desc:'بتميل للتحرك وتجربة الحلول على أرض الواقع.'},
 {name:'التعاون والتواصل',desc:'بتدي أهمية للناس وسماع الآراء ومشاركة المسؤولية.'},
 {name:'الهدوء والحذر',desc:'بتميل للتأني والحفاظ على الاستقرار وتجنب الالتزام المتسرع.'}
];
function traitFor(text, fallback=0){
 const rules=[
 /أسأل|اسأل|أسمع|اسمع|آراء|أهلي|أصحاب|صاحبك|أتواصل|نتفق|نتعاون|أشارك|أحضر|أتطوع|أساعد|دعم|أستعين|فريق|الناس|السكان|أستشير|رأي|أكلم|أقترح بديل/,
 /أجرب|أبدأ|أشارك|أزور|أروح|هركب|أشتري|أفتح|أنفذ|أعرض|أعمل|أحسم|أدفع|أقبل|أخصص|أغير|أعدل|أركب|أسافر|أستثمر|أطور/,
 /أنتظر|أستنى|أأجل|أؤجل|أرفض|أعتذر|أرتاح|أحافظ|أقلل|أوفر|ما أ|ما أت|أسيب|أكمل زي|احتياطي|أبسط|مش هركب/,
 /أراجع|أحسب|أخطط|أحدد|أعرف|أفحص|أتحقق|أقارن|أرتب|أطلب|دراسة|بيانات|ميزانية|أوزع|أراقب|أتابع|أحصر|أقدر|أفكر/
 ];
 // Prioritize explicit analysis or social consultation over generic action verbs.
 const order=[3,0,2,1];for(const k of order)if(rules[k].test(text))return [2,1,3,0][k];
 return fallback;
}
function profile(s,i,answers){
 let counts=[0,0,0,0],n=0;
 function add(t,f){counts[traitFor(t,f)]++;n++;}
 if(Number.isInteger(i)&&s.options[i])add(s.options[i],i%4);
 const qs=(typeof extra!=='undefined'&&extra[s.id])||[];
 qs.forEach((q,j)=>{let a=answers[j];if(Number.isInteger(a)&&a>=0&&a<3)add(q[1+a*3],(j+a)%4);});
 let ranked=counts.map((v,k)=>({v,k})).sort((a,b)=>b.v-a.v||a.k-b.k);
 return {counts,n,ranked};
}
function record(s){
 const p=state.progress[s.id], i=p?.choice;if(!Number.isInteger(i))return;
 const a=state.followups?.[s.id]||{}, qs=(typeof extra!=='undefined'&&extra[s.id])||[];
 p.run=p.run||`${s.id}-${Date.now()}`;
 const entry={run:p.run,date:new Date().toISOString(),id:s.id,title:s.title,choice:s.options[i],outcome:s.outcomes?.[i]||'',followups:qs.flatMap((q,j)=>Number.isInteger(a[j])?[{question:q[0],answer:q[1+a[j]*3],outcome:q[2+a[j]*3]}]:[])};
 state.history=[entry,...(state.history||[]).filter(h=>h.run!==p.run)].slice(0,100);
}
function scenario(s){
 const dailyMode=new URLSearchParams(location.search).get('daily')===day()&&daily().id===s.id;
 root.innerHTML=`<section class="hero"><div class="scene ${s.id}"><div class="scene-art" aria-hidden="true"><svg viewBox="0 0 170 110"><circle cx="135" cy="24" r="14" fill="#ffe3a0"/>${art[s.id]||''}</svg></div></div><span class="tag">${esc(s.category)}</span><h1>${esc(s.title)}</h1><p class="fun-line">${esc(funIntros[s.id]||"الحكاية بدأت!")}</p><div class="story">${(s.paragraphs||[s.story]).map(p=>`<p>${esc(p)}</p>`).join('')}</div></section><section><h2>اختار قرارك</h2><p>اختار اللي هتعمله فعلًا. مفيش إجابة صح أو غلط.</p><div id="choices">${s.options.map((o,i)=>`<button class="choice" data-i="${i}">${esc(o)}</button>`).join('')}</div><div id="result" aria-live="polite"></div></section><a href="index.html">← كل السيناريوهات</a>`;
 $('#choices').onclick=e=>{let b=e.target.closest('button');if(!b)return;let i=Number(b.dataset.i);state.progress[s.id]={...state.progress[s.id],choice:i};record(s);if(dailyMode)state.challenges[day()]={id:s.id,title:s.title};save();showResult(s,i);};
 let i=state.progress[s.id]?.choice;if(Number.isInteger(i)&&!(dailyMode&&!state.challenges[day()]))showResult(s,i);
}
function showResult(s,i){
 if(!s.options[i])return;
 $('#result').innerHTML=`<div class="result"><h3>اللي هيحصل بعد قرارك</h3><p>${esc(s.outcomes?.[i]||'')}</p></div><div id="followups"></div><div id="personality" class="result"></div><button id="share">مشاركة النتيجة</button> <button id="card">حفظ بطاقة PNG</button> <button id="reset">إعادة التجربة</button>`;
 state.followups=state.followups||{};const answers=state.followups[s.id]||(state.followups[s.id]={});
 const qs=(typeof extra!=='undefined'&&extra[s.id])||[];
 function update(){
 const pr=profile(s,i,answers),top=pr.ranked[0],second=pr.ranked[1];
 $('#personality').innerHTML=`<h2>ملف شخصيتك في السيناريو</h2><p>أجبت عن ${pr.n} من ${qs.length+1} قرار.</p><h3>${pr.n===qs.length+1?'نتيجتك النهائية':'النتيجة المبدئية'}: ${traits[top.k].name}</h3><p>${traits[top.k].desc}</p><p>ميل إضافي: ${traits[second.k].name}.</p>${pr.ranked.map(({k,v})=>`<p>${traits[k].name} · ${v} اختيارات</p><div class="track"><div style="--pct:${v/pr.n*100}%"></div></div>`).join('')}<p>تقييم ترفيهي مبني على اختياراتك، مش اختبار نفسي معتمد.</p>`;
 }
 function draw(){ $('#followups').innerHTML=`<h3>كمّل القصة · ${qs.length} قرار</h3>`+qs.map((q,j)=>{let v=answers[j];return `<article class="result"><p class="fun-line">${funLines[j%funLines.length]} · ${j+1}/${qs.length}</p><h3>${esc(q[0])}</h3>${[0,1,2].map(k=>`<button class="choice" data-q="${j}" data-a="${k}" aria-pressed="${v===k}">${esc(q[1+k*3])}</button>`).join('')}${v!==undefined?`<p><strong>اللي هيحصل:</strong> ${esc(q[2+v*3])}</p>`:''}</article>`;}).join('');update();}
 $('#followups').onclick=e=>{let b=e.target.closest('[data-q]');if(!b)return;answers[Number(b.dataset.q)]=Number(b.dataset.a);record(s);save();draw();};
 $('#card').onclick=async()=>{try{const pr=profile(s,i,answers),blob=await makeCard(s,i,traits[pr.ranked[0].k].name,url(s.id+'.html')),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`what-if-${s.id}.png`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}catch(e){toast('تعذر حفظ البطاقة');}};
 $('#reset').onclick=()=>{delete state.progress[s.id];delete state.followups[s.id];save();scenario(s);};
 $('#share').onclick=async()=>{let pr=profile(s,i,answers),msg=`WHAT IF EGYPT | ${s.title} — أسلوبي: ${traits[pr.ranked[0].k].name} | ${pr.n}/${qs.length+1} قرار`,link=url(s.id+'.html');try{if(navigator.share)await navigator.share({title:s.title,text:msg,url:link});else if(navigator.clipboard){await navigator.clipboard.writeText(msg+' '+link);toast('تم نسخ النتيجة');}else toast('المشاركة غير متاحة في المتصفح');}catch(e){if(e.name!=='AbortError')toast('تعذرت المشاركة');}};
 draw();
}
function makeCard(s,i,trait,link){return new Promise((resolve,reject)=>{let c=document.createElement('canvas');c.width=1200;c.height=800;let x=c.getContext('2d');x.fillStyle='#101b2b';x.fillRect(0,0,1200,800);x.fillStyle='#f8b84e';x.font='bold 60px sans-serif';x.fillText('WHAT IF EGYPT',70,100);x.direction='rtl';x.textAlign='right';x.fillStyle='#ffffff';x.font='bold 48px sans-serif';x.fillText(s.title,1120,250,1040);x.font='38px sans-serif';x.fillText(s.options[i],1120,370,1040);x.fillStyle='#f8b84e';x.font='bold 70px sans-serif';x.fillText(`أسلوبي: ${trait}`,1120,530,1040);x.direction='ltr';x.textAlign='left';x.fillStyle='#ffffff';x.font='24px sans-serif';x.fillText(link,70,720,1060);c.toBlob(b=>b?resolve(b):reject(Error()),'image/png');});}
function leaderboard(){root.innerHTML=`<section class="hero"><h1>لوحة المتصدرين</h1><p>متابعة تقدمك في التجارب.</p></section><section><h2>الترتيب العام</h2><p>غير متاح حاليًا: الترتيب المشترك يحتاج قاعدة بيانات وحسابات. لن نعرض أسماء أو نتائج وهمية.</p><h2>تقدمك على الجهاز</h2><p>سيناريوهات بدأت فيها: ${Object.keys(state.progress).length} / ${scenarios.length}</p><p>تحديات مكتملة: ${Object.keys(state.challenges).length}</p></section>`;}
const page=location.pathname.split('/').pop().replace('.html','');
if(page==='challenge')challenge();else if(page==='leaderboard')leaderboard();else {let s=scenarios.find(s=>s.id===page);if(s)scenario(s);else home();}
