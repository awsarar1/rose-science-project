const heights=[[0,2,3.2,4.6,6,7,8,9],[0,2.3,4.4,6.6,9,10.1,11.4,12.6]];
const counts=[[0,2,2,3,4,5,6,7],[0,2,3,5,7,8,9,10]];
export const ar=(value)=>Number(value).toLocaleString('ar-SA',{maximumFractionDigits:2});
const interpolate=(values,week)=>{
  const before=Math.floor(week), after=Math.min(7,before+1);
  return values[before]+(values[after]-values[before])*(week-before);
};
export function sample(week){
  return heights.map((values,i)=>({
    height:Math.round(interpolate(values,week)*10)/10,
    count:Math.round(interpolate(counts[i],week)),
    color:week===0?'—':i===1&&week>=3?'أخضر داكن':'أخضر فاتح',
  }));
}
export const stages=[
  ['تجهيز الإصيصين','ضعي إصيصين متشابهين على الطاولة، ثم أضيفي كمية التربة نفسها إلى كل إصيص.'],
  ['إعداد المجموعتين','اسحبي قشور الموز والبيض إلى الإصيص الثاني. يمكنك لمس القشور ثم الضغط على الإصيص الثاني.'],
  ['زراعة البذور','ضعي العدد نفسه من البذور من النوع نفسه، وعلى العمق نفسه.'],
  ['الري','اسقي الإصيصين بالكمية نفسها كل يوم أو عندما تحتاج التربة إلى الماء.'],
  ['توفير الضوء','ضعي الإصيصين قرب نافذة مشمسة ليصلهما ضوء متساوٍ.'],
  ['مراقبة النباتات','لاحظي الطول وعدد الأوراق ولونها كل يوم. استخدمي المسطرة كل ثلاثة أيام.'],
  ['مرور الوقت','حرّكي شريط الأسابيع أو شغّلي المحاكاة حتى الأسبوع السابع. تابعي الجذور والسيقان والأوراق.'],
  ['مقارنة النتائج','قارني الطول والأوراق والإجابة عن سؤالنا. استخدمي قياساتك الفعلية عندما تتوفر.'],
];
const guided=[
  ['جهّزي الإصيصين','نضع تربة متساوية في الإصيصين.','🪴 ضعي التربة',['setup','soil0','soil1']],
  ['أضيفي القشور','نضع القشور في الإصيص الثاني فقط.','🍌 أضيفي القشور',['food']],
  ['ازرعي البذور','نضع بذورًا متشابهة في الإصيصين.','🌰 ازرعي البذور',['seed0','seed1']],
  ['اسقي النباتين','نسقي الإصيصين بكمية الماء نفسها.','💧 اسقي الإصيصين',['water0','water1']],
  ['ضعيهما في الضوء','نضع الإصيصين قرب نافذة مشمسة.','☀️ أضيئي المكان',['light']],
  ['قيسي النباتين','نقيس الطول ونعدّ الأوراق.','📏 أظهري المسطرة',['measure']],
  ['راقبي النمو','نراقب النباتين حتى نهاية الأسبوع السابع.','▶ شاهدي النمو',['timeline']],
  ['قارني النباتين','قارني الطول والأوراق في الإصيصين.','🌿 قارني النباتين',['compare']],
];
export function initSimulation(world,celebrate,onWeek){
  const $=id=>document.getElementById(id);
  const ids=['pot-one','pot-two'];
  let state={stage:0,week:0,cut:false,measure:false,fast:false,done:new Set(),actions:new Set(),foodSelected:false,free:false};
  let timer, guidedBusy=false, secondWatering;
  const names=['بداية التجربة','الأسبوع ١','الأسبوع ٢','الأسبوع ٣','الأسبوع ٤','الأسبوع ٥','الأسبوع ٦','الأسبوع ٧'];
  $('week-ticks').innerHTML=names.map((name,i)=>'<button type="button" aria-label="'+name+'" data-week="'+i+'">'+(i?ar(i):'البداية')+'</button>').join('');
  const renderButtons=()=>{
    $('stage-list').innerHTML=stages.map(([title],i)=>'<li><button type="button" data-stage="'+i+'" '+(state.stage===i?'aria-current="step"':'')+' '+(i>0&&!state.done.has(i-1)?'disabled':'')+'><span class="step-num">'+(state.done.has(i)?'★':ar(i+1))+'</span>'+title+'</button></li>').join('');
    $('progress').value=state.done.size;$('progress-text').textContent=ar(state.done.size)+' / ٨';
    const [title,info,label]=guided[state.stage];
    $('stage-title').textContent=title;
    $('stage-info').textContent=info;
    const finished=state.done.has(state.stage);
    $('guided-step').hidden=finished;
    $('guided-step').disabled=guidedBusy;
    $('guided-step').textContent=guidedBusy?'انظري إلى الإصيصين…':label;
    $('advance-stage').hidden=!finished;
    $('advance-stage').textContent=state.stage===7?'شاهدي النتائج':'التالي';
    $('lab').classList.toggle('show-view-controls',state.stage>=5);
    const buttons=[
      [['setup','ضعي الإصيصين'],['soil0','تربة للإصيص الأول'],['soil1','تربة للإصيص الثاني']],
      [['food','🍌 🥚 قشور الطعام']],
      [['seed0','بذور للأول'],['seed1','بذور للثاني']],
      [['water0','اسقي الأول'],['water1','اسقي الثاني']],
      [['light','☀ ضعيهما في الضوء']],
      [['measure','📏 قيسي النباتين']],
      [['timeline','▶ شغّلي مرور الوقت']],
      [['compare','قارني النباتين']],
    ][state.stage];
    $('stage-actions').innerHTML=buttons.map(([action,label])=>{
      const disabled=guidedBusy||state.actions.has(action)||(action.startsWith('soil')&&!state.actions.has('setup'));
      return '<button class="mini" type="button" data-action="'+action+'" '+(disabled?'disabled':'')+(action==='food'?' draggable="true" aria-pressed="'+state.foodSelected+'"':'')+'>'+label+'</button>';
    }).join('');
  };
  function paint(){
    const data=sample(state.week);
    const free=state.free;
    world.set({plants:data,week:state.week,cut:state.cut,measure:state.measure,foodReady:free||state.actions.has('food')});
    [0,1].forEach(i=>{
      const suffix=['0','1'][i];
      const soilReady=free||state.actions.has('soil'+suffix);
      const seedReady=free||state.actions.has('seed'+suffix);
      world.preparePot?.(i,{soilReady,seedReady,visible:free||state.actions.has('setup')});
      $(ids[i]+'-stat').textContent=ar(data[i].height)+' سم · '+ar(data[i].count)+' أوراق';
    });
    $('week').value=state.week;
    $('week').setAttribute('aria-valuetext',names[state.week]);
    $('week-badge').textContent=names[state.week];
    for(const btn of $('week-ticks').children)btn.setAttribute('aria-current',Number(btn.dataset.week)===state.week);
    $('cut').setAttribute('aria-pressed',state.cut);
    $('cut').textContent=state.cut?'إخفاء الجذور':'إظهار الجذور';
    $('ruler').setAttribute('aria-pressed',state.measure);
    $('speed').setAttribute('aria-pressed',state.fast);
    $('next-week').disabled=state.week===7;
    onWeek(state.week);
  }
  function complete(origin){
    if(state.done.has(state.stage))return;
    state.done.add(state.stage);$('stage-status').textContent='★ أحسنتِ!';
    celebrate(origin);renderButtons();
    if(origin===$('guided-step'))$('advance-stage').focus({preventScroll:true});
  }
  function setWeek(week,origin){
    state.week=week;state.free=true;paint();
    if(state.stage===6&&week===7)complete(origin);
  }
  function stop(){
    clearInterval(timer);timer=undefined;
    $('play').disabled=false;$('pause').disabled=true;
  }
  function start(origin){
    if(state.week===7)stop();
    if(state.week===7)setWeek(0,origin);
    clearInterval(timer);
    $('play').disabled=true;$('pause').disabled=false;
    timer=setInterval(()=>{
      setWeek(Math.min(7,state.week+1),origin);
      if(state.week===7)stop();
    },state.fast?520:1420);
  }
  function choose(index){
    clearTimeout(secondWatering);guidedBusy=false;state.stage=index;state.foodSelected=false;$('stage-status').textContent='';renderButtons();
    $('stage-title').focus({preventScroll:true});
  }
  function addFood(origin){
    if(state.stage!==1||state.actions.has('food'))return;
    state.actions.add('food');state.foodSelected=false;
    paint();world.effect('food',1);complete(origin);
  }
  function action(name,origin){
    if(name==='food'){
      state.foodSelected=!state.foodSelected;
      $('stage-status').textContent=state.foodSelected?'الآن اضغطي على الإصيص الثاني.':'اختاري القشور ثم ضعيها في الإصيص الثاني.';
      origin.setAttribute('aria-pressed',state.foodSelected);return;
    }
    if(name==='timeline'){start(origin);return;}
    if(state.actions.has(name))return;
    state.actions.add(name);
    const index=Number(name.slice(-1));
    if(name.startsWith('seed'))world.effect('seed',index);
    if(name.startsWith('water'))world.effect('water',index);
    if(name==='light')world.effect('light');
    if(name==='measure'){state.measure=true;setWeek(3,origin);}
    if(name==='compare'){stop();setWeek(7,origin);}
    paint();renderButtons();
    const required=[['setup','soil0','soil1'],['food'],['seed0','seed1'],['water0','water1'],['light'],['measure'],[],['compare']][state.stage];
    if(required.every(key=>state.actions.has(key)))complete(origin);
  }
  $('guided-step').onclick=event=>{
    const origin=event.currentTarget;
    if(guidedBusy||state.done.has(state.stage))return;
    if(state.stage===1){addFood(origin);return;}
    if(state.stage===3&&!state.actions.has('water0')&&!state.actions.has('water1')){
      guidedBusy=true;
      action('water0',origin);
      secondWatering=setTimeout(()=>{
        guidedBusy=false;action('water1',origin);
      },850);
      return;
    }
    if(state.stage===6){
      if(state.week===7)setWeek(0,origin);
      state.fast=!window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      renderButtons();
    }
    for(const name of guided[state.stage][3])action(name,origin);
  };
  $('stage-actions').addEventListener('click',event=>{
    const button=event.target.closest('[data-action]');if(button)action(button.dataset.action,button);
  });
  $('stage-actions').addEventListener('dragstart',event=>{
    if(event.target.dataset.action==='food'){event.dataTransfer.setData('text/plain','rose-food');event.dataTransfer.effectAllowed='copy';}
  });
  [$('pot-two'),$('lab-world')].forEach(zone=>{
    const validPosition=event=>zone.id==='pot-two'||event.clientX>zone.getBoundingClientRect().left+zone.clientWidth/2;
    zone.addEventListener('dragover',event=>{
      if(state.stage===1&&validPosition(event)){event.preventDefault();$('pot-two').classList.add('over');}
    });
    zone.addEventListener('dragleave',()=>$('pot-two').classList.remove('over'));
    zone.addEventListener('drop',event=>{
      $('pot-two').classList.remove('over');
      if(validPosition(event)&&event.dataTransfer.getData('text/plain')==='rose-food'){event.preventDefault();addFood($('pot-two'));}
    });
  });
  ids.forEach((id,i)=>$(id).addEventListener('click',event=>{
    if(state.stage===1&&state.foodSelected){
      if(i===1)addFood(event.currentTarget);
      else $('stage-status').textContent='تبقى تربة الإصيص الأول عادية. جرّبي الإصيص الثاني.';
    }else{
      $('stage-status').textContent=(i?'الإصيص الثاني مع بقايا الطعام. ':'الإصيص الأول بتربة عادية. ')+$(id+'-stat').textContent;
    }
  }));
  $('stage-list').addEventListener('click',event=>{
    const button=event.target.closest('[data-stage]');if(button)choose(Number(button.dataset.stage));
  });
  $('advance-stage').onclick=()=>state.stage===7?document.getElementById('results').scrollIntoView():choose(state.stage+1);
  $('week').oninput=event=>{stop();setWeek(Number(event.target.value),event.target);};
  $('week-ticks').addEventListener('click',event=>{
    const button=event.target.closest('[data-week]');
    if(button){stop();setWeek(Number(button.dataset.week),button);}
  });
  $('play').onclick=event=>start(event.currentTarget);
  $('pause').onclick=stop;
  $('speed').onclick=event=>{state.fast=!state.fast;if(timer)start(event.currentTarget);paint();};
  $('next-week').onclick=event=>{stop();setWeek(Math.min(7,state.week+1),event.currentTarget);};
  $('cut').onclick=()=>{state.cut=!state.cut;if(state.cut)world.reset();paint();};
  $('ruler').onclick=()=>{state.measure=!state.measure;paint();};
  $('rotate-left').onclick=()=>world.rotate(-.42);
  $('rotate-right').onclick=()=>world.rotate(.42);
  $('zoom-in').onclick=()=>world.zoom(.84);
  $('zoom-out').onclick=()=>world.zoom(1.19);
  $('reset-camera').onclick=()=>world.reset();
  function sync3d(){
    for(const id of ['rotate-left','rotate-right','zoom-in','zoom-out','reset-camera'])$(id).disabled=!world.is3d;
    if(!world.is3d)$('lab-hint').textContent='عرض ثنائي الأبعاد · هذه محاكاة للتعلّم. قد تختلف نتيجة زراعتك.';
  }
  $('lab-world').addEventListener('flat-mode',sync3d);
  $('reset-lab').onclick=()=>{
    stop();clearTimeout(secondWatering);guidedBusy=false;state={stage:0,week:0,cut:false,measure:false,fast:false,done:new Set(),actions:new Set(),foodSelected:false,free:false};
    $('stage-status').textContent='بدأتِ تجربة جديدة.';world.reset();renderButtons();paint();
  };
  sync3d();renderButtons();paint();
}
