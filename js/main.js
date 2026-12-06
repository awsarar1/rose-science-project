import { createWorld, potDrawing, initToolModel } from './lab.js';
import { ar, initSimulation, stages } from './simulation.js';
import { initResults, readLocal, writeLocal } from './charts.js';
import { initQuiz } from './quiz.js';

const $=id=>document.getElementById(id);
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const inquiry='هل تساعد بقايا الطعام على تسريع أو تحسين نمو النباتات؟';
const hypothesis='أتوقع أن النبات المزروع في تربة تحتوي على بقايا الطعام سينمو بصورة أفضل من النبات المزروع في تربة عادية.';
const eco='يمكننا الاستفادة من بقايا الطعام العضوية بدلًا من رميها، وتحويلها إلى سماد يساعد التربة ويحافظ على بيئتنا.';
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let audio;
let sounds=readLocal('sound',false)===true;
const soundButton=$('sound');
function renderSound(){
  soundButton.setAttribute('aria-pressed',sounds);
  soundButton.title=sounds?'إيقاف الصوت':'تشغيل الصوت';
  soundButton.setAttribute('aria-label',soundButton.title);
}
function tone(){
  if(!sounds||!window.AudioContext)return;
  try{
    audio??=new AudioContext();
    if(audio.state==='suspended')audio.resume().catch(()=>{});
    const start=audio.currentTime;
    [523,659,784].forEach((frequency,index)=>{
      const wave=audio.createOscillator(), gain=audio.createGain(), at=start+index*.085;
      wave.frequency.value=frequency;wave.type='sine';
      gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(.13,at+.024);
      gain.gain.exponentialRampToValueAtTime(.0001,at+.26);
      wave.connect(gain).connect(audio.destination);wave.start(at);wave.stop(at+.27);
    });
  }catch{}
}
soundButton.onclick=()=>{sounds=!sounds;writeLocal('sound',sounds);renderSound();tone();};
renderSound();
function celebrate(origin,butterflies=false){
  tone();
  if(reducedMotion)return;
  const box=origin?.getBoundingClientRect(), x=box?.width?box.x+box.width/2:innerWidth/2, y=box?.height?box.y+box.height/2:innerHeight/2;
  for(let i=0;i<9;i++){
    const star=document.createElement('span');
    star.className='sparkle';star.setAttribute('aria-hidden','true');star.textContent=butterflies&&i%3===0?'🦋':'⭐';
    const angle=i/9*2*Math.PI, distance=65+i*5;
    star.style.cssText='left:'+x+'px;top:'+y+'px;--x:'+Math.cos(angle)*distance+'px;--y:'+(Math.sin(angle)*distance-25)+'px';
    document.body.append(star);star.addEventListener('animationend',()=>star.remove(),{once:true});
  }
}
const fields=['student','classroom','teacher'];
const profileLabels=['عمل الطالبة','الصف','إشراف معلمة العلوم'];
const profileForm=$('profile-form');
const publishedProfile={student:'روز أوس أبو عيد',classroom:'أول 2',teacher:'',visible:true};
let profile=readLocal('profile',publishedProfile);
function visibleProfile(){
  return profile?.visible?fields.map((key,i)=>profile[key]?[profileLabels[i],String(profile[key])]:null).filter(Boolean):[];
}
function creditHTML(){
  return visibleProfile().map(([label,value])=>'<p><strong>'+label+'</strong> <span>'+escape(value)+'</span></p>').join('');
}
function showProfile(){
  const html=creditHTML();
  document.querySelectorAll('[data-profile]').forEach(node=>{node.innerHTML=html;node.hidden=!html;});
  const first=profile?.visible?String(profile.student??'').trim().split(/\s+/)[0]:'';
  $('conclusion-title').textContent=first?'ماذا اكتشفت '+first+'؟':'ماذا اكتشفت؟';
}
$('profile-open').onclick=()=>{
  for(const key of fields)profileForm.elements[key].value=profile?.[key]??'';
  profileForm.elements.visible.checked=Boolean(profile?.visible);
  $('profile-dialog').showModal();
};
profileForm.onsubmit=event=>{
  event.preventDefault();
  profile=Object.fromEntries(fields.map(key=>[key,profileForm.elements[key].value.trim()]));
  profile.visible=profileForm.elements.visible.checked;
  writeLocal('profile',profile);showProfile();$('profile-dialog').close();
};
$('profile-import').onchange=async event=>{
  const input=event.currentTarget,file=input.files[0];
  if(!file)return;
  try{
    if(file.size>16000)throw new Error();
    const data=JSON.parse(await file.text());
    for(const key of fields){
      if(typeof data[key]!=='string')throw new Error();
    }
    for(const key of fields)profileForm.elements[key].value=data[key].trim().slice(0,profileForm.elements[key].maxLength);
    profileForm.elements.visible.checked=true;
    $('profile-feedback').textContent='تم تحميل البيانات. اضغطي «حفظ» لإظهارها على هذا الجهاز.';
  }catch{$('profile-feedback').textContent='تعذر قراءة ملف بيانات العرض.';}
  input.value='';
};
showProfile();
document.querySelectorAll('[data-close]').forEach(button=>button.onclick=()=>$(button.dataset.close).close());

const tools=[
  ['🪴','إصيصان','نضع فيهما التربة والبذور. نختار إصيصين متشابهين.'],
  ['🟤','التربة','تثبت البذور وتحيط بالجذور. نستخدم كمية متساوية.'],
  ['🌰','البذور','منها يبدأ النبات. نزرع العدد والنوع نفسيهما.'],
  ['💧','الماء','تحتاج البذور والنباتات إلى الماء. نسقي الإصيصين بالتساوي.'],
  ['🍌','قشور الموز','نضيف القشور إلى تربة الإصيص الثاني في تجربتنا.'],
  ['🥚','قشور البيض','نضع بعض القشور في الإصيص الثاني مع قشور الموز.'],
  ['📏','المسطرة','نقيس بها طول النبات بالسنتيمتر كل ثلاثة أيام.'],
  ['☀️','مصدر الضوء','نضع الإصيصين قرب نافذة مشمسة ليصلهما ضوءٌ متساوٍ.'],
];
const toolGrid=$('tool-grid'), packed=new Set();
let selected=0;
const examine=initToolModel($('tool-model'));
toolGrid.innerHTML=tools.map(([icon,name],i)=>'<button class="tool" draggable="true" type="button" data-tool="'+i+'" aria-pressed="false"><span aria-hidden="true">'+icon+'</span>'+name+'</button>').join('');
function selectTool(i){
  selected=i;$('tool-name').textContent=tools[i][1];$('tool-info').textContent=tools[i][2];
  for(const button of toolGrid.children)button.setAttribute('aria-pressed',Number(button.dataset.tool)===i);
  $('pack-tool').disabled=packed.has(i);
  examine(i,tools[i][0]);
}
function pack(i,origin){
  if(packed.has(i)||!tools[i])return;
  packed.add(i);selectTool(i);$('tools-packed').textContent=ar(packed.size)+' / ٨ · '+[...packed].map(index=>tools[index][1]).join('، ');
  if(packed.size===tools.length)celebrate(origin);
}
toolGrid.addEventListener('click',event=>{const btn=event.target.closest('[data-tool]');if(btn)selectTool(Number(btn.dataset.tool));});
toolGrid.addEventListener('dragstart',event=>{
  const btn=event.target.closest('[data-tool]');
  if(btn){selectTool(Number(btn.dataset.tool));event.dataTransfer.setData('text/plain','rose-tool:'+btn.dataset.tool);event.dataTransfer.effectAllowed='copy';}
});
const basket=$('tool-drop');
basket.addEventListener('dragover',event=>{event.preventDefault();basket.classList.add('over');});
basket.addEventListener('dragleave',()=>basket.classList.remove('over'));
basket.addEventListener('drop',event=>{
  event.preventDefault();basket.classList.remove('over');
  const match=/^rose-tool:([0-7])$/.exec(event.dataTransfer.getData('text/plain'));
  if(match)pack(Number(match[1]),basket);
});
$('pack-tool').onclick=event=>pack(selected,event.currentTarget);selectTool(0);
const fairness=[['🪴','إصيصان متشابهان'],['🟤','كمية التربة نفسها'],['🌰','عدد البذور ونوعها متساويان'],['📏','عمق الزراعة نفسه'],['💧','كمية الماء نفسها'],['☀️','كمية الضوء نفسها']];
$('fair-grid').innerHTML=fairness.map(([icon,label])=>'<div class="fair-item"><span aria-hidden="true">'+icon+'</span><strong>'+label+'</strong></div>').join('');

const results=initResults();
const hero=createWorld($('hero-world'),'hero');
hero.set({plants:[{height:6.6,count:5},{height:11.3,count:8}],week:5},false);
const lab=createWorld($('lab-world'),'lab');
initSimulation(lab,celebrate,value=>results.setWeek(value));
const closingObserver=new IntersectionObserver(([entry],observer)=>{
  if(entry.isIntersecting){createWorld($('closing-world'),'closing');observer.disconnect();}
},{rootMargin:'220px'});
closingObserver.observe($('closing-world'));
initQuiz($('quiz-content'),celebrate);

if(window.gsap&&!reducedMotion)window.gsap.from('.hero-copy > :not([hidden])',{opacity:0,y:14,stagger:.085,duration:.63,ease:'power2.out',clearProps:'transform,opacity'});
const presentation=$('presentation');
let slide=0;
let browserFullscreen=false;
function drawSlide(){
  const finding=results.getFinding();
  const slides=[
    ['🌱','من بقايا الطعام إلى الحياة','مشروع العلوم','أقارِن نباتين لأعرف أثر بقايا الطعام في نموهما.',creditHTML()],
    ['❔','سؤال الاستقصاء',inquiry,'توقعتُ أن ينمو نبات الإصيص الثاني بصورة أفضل.'],
    ['⚖️','تجربتي العادلة','زرعتُ البذور نفسها في إصيصين متشابهين، مع تربة وماء وضوء بكميات متساوية.','أضفتُ بقايا الطعام إلى الإصيص الثاني فقط.'],
    ['📏','ماذا قستُ؟','قستُ الطول وعددتُ الأوراق ولاحظتُ لونها. سجّلتُ قياس الطول كل ثلاثة أيام.',finding.evidence],
    ['💡','إجابتي عن السؤال',finding.answer,'أستند إلى ما لاحظتُه وإلى قياسات الإصيصين.'],
    ['♻️','كيف نستفيد من البقايا؟',eco,'هل تستطيعين ذكر بقايا طعام يمكن وضعها في صندوق السماد؟'],
    ['🦋','شكرًا لحسن استماعكم','معًا نحافظ على بيئتنا ونزرع مستقبلًا أخضر','',creditHTML()],
  ];
  const [symbol,title,first,second,credit]=slides[slide];
  $('slide').innerHTML='<div class="slide-symbol" aria-hidden="true">'+symbol+'</div><h2>'+title+'</h2><p>'+escape(first)+'</p>'+(second?'<p>'+escape(second)+'</p>':'')+(credit?'<div class="slide-credits">'+credit+'</div>':'');
  $('slide-count').textContent=ar(slide+1)+' / '+ar(slides.length);
  $('prev-slide').disabled=slide===0;
  $('next-slide').textContent=slide===slides.length-1?'إنهاء العرض':'التالي';
}
function prev(){if(slide>0){slide--;drawSlide();}}
function next(){if(slide<6){slide++;drawSlide();}else presentation.close();}
function startPresentation(){
  slide=0;drawSlide();presentation.showModal();
  if(presentation.requestFullscreen)presentation.requestFullscreen().then(()=>{browserFullscreen=true;}).catch(()=>{});
}
$('present-open').onclick=startPresentation;$('replay-presentation').onclick=startPresentation;
$('prev-slide').onclick=prev;$('next-slide').onclick=next;
presentation.addEventListener('keydown',event=>{
  if(event.key==='ArrowLeft'){event.preventDefault();next();}
  if(event.key==='ArrowRight'){event.preventDefault();prev();}
  if(event.key==='Home'){event.preventDefault();slide=0;drawSlide();}
  if(event.key==='End'){event.preventDefault();slide=6;drawSlide();}
});
presentation.addEventListener('close',()=>{
  if(browserFullscreen&&document.fullscreenElement===presentation)document.exitFullscreen().catch(()=>{});
  browserFullscreen=false;
});
function print(){
  const finding=results.getFinding();
  $('print-sheet').innerHTML='<header><p><strong>مشروع العلوم</strong></p><h1>من بقايا الطعام إلى الحياة</h1><p>أثر بقايا الطعام في نمو النباتات</p>'+creditHTML()+'</header><h2>سؤال الاستقصاء</h2><p>'+inquiry+'</p><h2>الفرضية</h2><p>'+hypothesis+'</p><div class="print-pots"><div>'+potDrawing({height:7,count:5})+'الإصيص الأول · تربة عادية</div><div>'+potDrawing({height:10,count:7,cut:true,foodReady:true})+'الإصيص الثاني · تربة مع بقايا الطعام</div></div><h2>خطوات التجربة</h2><ol>'+stages.map(([title,description],i)=>'<li><strong>'+title+'</strong> '+(i===1?'أضيفي قشور الموز والبيض إلى الإصيص الثاني فقط.':description)+'</li>').join('')+'</ol><h2>القياسات الفعلية</h2>'+(results.printTable()?'<table>'+results.printTable()+'</table>':'<p>لم تُسجّل قياسات فعلية بعد.</p>')+'<h2>الخلاصة</h2><p>'+escape(finding.evidence)+'</p><p>'+escape(finding.answer)+'</p><p>'+eco+'</p>';
}
window.addEventListener('beforeprint',print);
document.querySelectorAll('[data-print]').forEach(button=>button.onclick=()=>{print();window.print();});
