import { ar, sample } from './simulation.js';
const $=id=>document.getElementById(id);
const colors=['غير ظاهر','أخضر فاتح','أخضر داكن','أصفر','بني','لون آخر'];
const names=['الإصيص الأول','الإصيص الثاني'];
const colorsChart=['#bc6034','#347747'];
const days=Array.from({length:17},(_,i)=>i*3);
const nullable=entry=>entry??null;
export function readLocal(key,fallback){
  try{return JSON.parse(localStorage.getItem('rose-'+key))??fallback;}
  catch{return fallback;}
}
export function writeLocal(key,value){
  try{localStorage.setItem('rose-'+key,JSON.stringify(value));return true;}
  catch{return false;}
}
function trend(current,previous,elapsed){
  if(!current||!previous||!elapsed)return '—';
  return ar((current.height-previous.height)/elapsed)+' سم/يوم';
}
export function initResults(){
  let mode='sim', week=0;
  const saved=readLocal('records',{});
  const records={};
  for(const day of days){
    const row=saved[day];
    if(Array.isArray(row)&&row.length===2&&row.every(p=>Number.isFinite(p?.height)&&p.height>=0&&Number.isInteger(p.count)&&p.count>=0&&colors.includes(p.color)))records[day]=row;
  }
  let custom=readLocal('conclusion','');
  if(typeof custom!=='string')custom='';
  const edit=$('conclusion-edit');edit.value=custom;
  const form=$('measurement-form'), comparison=$('comparison');
  $('day').innerHTML=days.map(day=>'<option value="'+day+'">'+(day?'اليوم '+ar(day):'يوم البداية')+'</option>').join('');
  $('measure-fields').innerHTML=names.map((name,i)=>'<fieldset><legend>'+name+'</legend><label>الطول (سم)<input required name="height'+i+'" type="number" min="0" max="999" step=".1" inputmode="decimal"></label><label>عدد الأوراق<input required name="count'+i+'" type="number" min="0" max="999" step="1" inputmode="numeric"></label><label>لون الأوراق<select required name="color'+i+'">'+colors.map(color=>'<option>'+color+'</option>').join('')+'</select></label></fieldset>').join('');
  let line, bars;
  const common={responsive:true,maintainAspectRatio:false,animation:false,locale:'ar-SA',plugins:{legend:{rtl:true,labels:{usePointStyle:true,font:{family:'Cairo',size:13}}}},scales:{x:{ticks:{font:{family:'Cairo'},maxTicksLimit:9}},y:{beginAtZero:true,ticks:{font:{family:'Cairo'}}}}};
  const datasets=(type)=>names.map((label,i)=>({
    label,data:[],borderColor:colorsChart[i],backgroundColor:type==='line'?colorsChart[i]:colorsChart[i]+'cc',
    tension:.27,pointRadius:3,borderRadius:type==='bar'?7:0,
  }));
  function charts(labels,rows,current){
    if(!window.Chart)return;
    if(!line){
      line=new Chart($('height-chart'),{type:'line',data:{labels:[],datasets:datasets('line')},options:common});
      bars=new Chart($('leaf-chart'),{type:'bar',data:{labels:['آخر قراءة معروضة'],datasets:datasets('bar')},options:{...common,scales:{...common.scales,y:{...common.scales.y,ticks:{...common.scales.y.ticks,precision:0}}}}});
    }
    line.data.labels=labels;
    line.data.datasets.forEach((s,i)=>s.data=rows.map(row=>nullable(row?.[i]?.height)));
    bars.data.datasets.forEach((s,i)=>s.data=[nullable(current?.[i]?.count)]);
    line.update();bars.update();
  }
  const realDays=()=>days.filter(day=>records[day]);
  function outcome(){
    const measured=realDays(), latest=measured.at(-1);
    if(latest===undefined)return {evidence:'سنكتب النتائج بعد تسجيل القياسات الفعلية.',answer:'لم نجب بعد. نحتاج إلى قياس النباتين ومقارنتهما.'};
    const [a,b]=records[latest], delta=Math.round((b.height-a.height)*10), extra=b.count-a.count;
    const evidence='في اليوم '+ar(latest)+'، كان طول الأول '+ar(a.height)+' سم وله '+ar(a.count)+' أوراق، وطول الثاني '+ar(b.height)+' سم وله '+ar(b.count)+' أوراق.';
    if(measured.length===1)return {evidence,answer:'هذه قراءة واحدة. نحتاج إلى قياس في يوم آخر لنعرف سرعة النمو.'};
    const earlier=records[measured[0]];
    const growth=Math.round(((b.height-earlier[1].height)-(a.height-earlier[0].height))*10);
    let answer='تغيّر الطول بالمقدار نفسه في الإصيصين.';
    if(growth)answer='زاد طول الإصيص '+(growth>0?'الثاني':'الأول')+' أكثر خلال أيام القياس.';
    if(delta)answer+=' في آخر قياس كان الإصيص '+(delta>0?'الثاني':'الأول')+' أطول.';
    if(extra)answer+=' وكان في الإصيص '+(extra>0?'الثاني':'الأول')+' أوراق أكثر.';
    return {evidence,answer:answer+' هذه نتيجة تجربتنا مع هذين النباتين.'};
  }
  function tableContent(list,source){
    const rows=list.map(day=>{
      const row=source(day);
      return '<tr><td>'+ar(day)+'</td>'+[0,1].map(i=>row?'<td>'+ar(row[i].height)+'</td><td>'+ar(row[i].count)+'</td><td>'+row[i].color+'</td>':'<td>—</td><td>—</td><td>—</td>').join('')+'</tr>';
    }).join('');
    return '<thead><tr><th scope="col" rowspan="2">اليوم</th><th scope="colgroup" colspan="3">الإصيص الأول</th><th scope="colgroup" colspan="3">الإصيص الثاني</th></tr><tr>'+Array.from({length:2},()=>'<th scope="col">سم</th><th scope="col">أوراق</th><th scope="col">اللون</th>').join('')+'</tr></thead><tbody>'+rows+'</tbody>';
  }
  function render(){
    const actual=mode==='real', seen=realDays(), latest=seen.at(-1), before=seen.at(-2);
    const row=actual?records[latest]:sample(week), previous=actual?records[before]:week?sample(week-1):null;
    const elapsed=actual?latest-before:week?7:0;
    $('sim-mode').setAttribute('aria-pressed',!actual);$('real-mode').setAttribute('aria-pressed',actual);
    $('result-caption').textContent=actual?(row?'آخر قياس فعلي · اليوم '+ar(latest):'أدخلي أول قياس لعرض النتائج.'):'بيانات افتراضية للتعلّم · '+(week?'الأسبوع '+ar(week):'بداية التجربة');
    form.hidden=!actual;
    const measures=[
      ['الطول',p=>ar(p.height)+' سم'],['عدد الأوراق',p=>ar(p.count)],['لون الأوراق',p=>p.color],
      ['سرعة النمو',(p,i)=>trend(p,previous?.[i],elapsed)],
    ];
    comparison.innerHTML=measures.map(([label,measure])=>'<tr><th scope="row">'+label+'</th>'+[0,1].map(i=>'<td>'+(row?measure(row[i],i):'—')+'</td>').join('')+'</tr>').join('');
    $('record-table').innerHTML=tableContent(days,actual?day=>records[day]:day=>sample(day/7));
    charts(actual?seen.map(day=>'يوم '+ar(day)):Array.from({length:8},(_,i)=>i?'أسبوع '+ar(i):'البداية'),
      actual?seen.map(day=>records[day]):Array.from({length:8},(_,i)=>sample(i)),row);
    const finding=outcome();
    $('conclusion-evidence').textContent='النتائج · '+finding.evidence;
    $('conclusion-answer').textContent='إجابتي · '+(custom.trim()||finding.answer);
  }
  function fill(){
    const row=records[$('day').value];
    for(let i=0;i<2;i++){
      form.elements['height'+i].value=row?.[i].height??'';
      form.elements['count'+i].value=row?.[i].count??'';
      form.elements['color'+i].value=row?.[i].color??colors[0];
    }
    $('delete-record').disabled=!row;
  }
  $('day').onchange=()=>{fill();$('record-status').textContent='';};
  form.onsubmit=event=>{
    event.preventDefault();
    const fields=new FormData(form);
    records[fields.get('day')]=[0,1].map(i=>({height:Number(fields.get('height'+i)),count:Number(fields.get('count'+i)),color:fields.get('color'+i)}));
    const saved=writeLocal('records',records);
    $('record-status').textContent=saved?'تم حفظ القياس على هذا الجهاز.':'ظهر القياس الآن، وتعذر حفظه للإعادة على هذا الجهاز.';
    fill();render();
  };
  $('delete-record').onclick=()=>{
    if(!window.confirm('حذف قياس هذا اليوم؟'))return;
    delete records[$('day').value];
    const saved=writeLocal('records',records);
    $('record-status').textContent=saved?'حُذف قياس هذا اليوم.':'حُذف العرض الحالي وتعذّر تحديث التخزين.';
    fill();render();
  };
  $('sim-mode').onclick=()=>{mode='sim';render();};
  $('real-mode').onclick=()=>{mode='real';$('observations').open=true;fill();render();};
  edit.oninput=()=>{
    custom=edit.value;const saved=writeLocal('conclusion',custom);
    $('conclusion-save').textContent=saved?'حُفظت الخلاصة على هذا الجهاز.':'تعذّر حفظ الخلاصة على هذا الجهاز.';
    $('conclusion-answer').textContent='إجابتي · '+(custom.trim()||outcome().answer);
  };
  fill();render();
  return {
    setWeek(value){week=value;if(mode==='sim')render();},
    printTable(){const seen=realDays();return seen.length?tableContent(seen,day=>records[day]):'';},
    getFinding(){const finding=outcome();return {...finding,answer:custom.trim()||finding.answer};},
  };
}
