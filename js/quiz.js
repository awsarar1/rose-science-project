import { ar } from './simulation.js';

const questions=[
  ['ماذا وضعنا في الإصيص الثاني؟',[['🍌','بقايا الطعام'],['🧸','لعبة'],['🪁','طائرة ورقية']],0,'أضفنا قشور الموز والبيض إلى تربة الإصيص الثاني.'],
  ['ماذا تحتاج النباتات لتنمو؟',[['🎨','ألوان'],['☀️','ماء وضوء وهواء'],['🧩','قطع لعبة']],1,'تحتاج النباتات إلى الماء والضوء والهواء وعناصر غذائية.'],
  ['لماذا نسقي الإصيصين بكمية متساوية من الماء؟',[['🎵','لتسمع النباتات صوت الماء'],['🌈','ليتغير لون الماء'],['⚖️','لتكون التجربة عادلة']],2,'نُبقي الماء متساويًا لنقارن أثر بقايا الطعام.'],
  ['بماذا نقيس طول النبات؟',[['📏','المسطرة'],['🍴','الشوكة'],['🔔','الجرس']],0,'تكشف المسطرة طول النبات بالسنتيمتر.'],
  ['كيف يمكننا الاستفادة من بقايا الطعام؟',[['🗑️','نرمي كل البقايا'],['♻️','نصنع منها سمادًا عضويًا'],['🎈','نحوّلها إلى بالون']],1,'يمكن تحويل بعض البقايا إلى سماد ينفع التربة.'],
];
export function initQuiz(host,celebrate){
  let index=0,done=false;
  function draw(focus=false){
    if(index===questions.length){
      host.innerHTML='<div class="certificate"><span class="slide-symbol" aria-hidden="true">🏅</span><h3 tabindex="-1">العالمة الصغيرة</h3><p>أجابت عن أسئلة رحلتنا العلمية الخمسة.</p><p class="certificate-name" aria-live="polite"></p><label>اسم المشاركة <input id="certificate-name" maxlength="70" autocomplete="off" placeholder="اكتبي اسمك هنا"></label><p><button class="btn light" data-quiz="restart">إعادة اللعبة</button></p></div>';
      host.querySelector('input').oninput=event=>host.querySelector('.certificate-name').textContent=event.target.value.trim();
    }else{
      const [question,options]=questions[index];
      host.innerHTML='<div class="quiz-head"><h3 tabindex="-1">'+question+'</h3><span class="eyebrow">'+ar(index+1)+' / ٥</span></div><div class="quiz-answers">'+options.map(([icon,label],i)=>'<button class="quiz-option" data-option="'+i+'"><span aria-hidden="true">'+icon+'</span>'+label+'</button>').join('')+'</div><p id="quiz-feedback" role="status"></p><button class="btn primary" data-quiz="next" hidden>'+ (index===questions.length-1?'عرض الشهادة':'السؤال التالي')+'</button>';
    }
    if(focus)host.querySelector('h3').focus();
  }
  host.addEventListener('click',event=>{
    const button=event.target.closest('button');if(!button)return;
    if(button.dataset.quiz==='restart'){index=0;done=false;draw(true);return;}
    if(button.dataset.quiz==='next'&&done){index++;done=false;draw(true);return;}
    if(done||button.dataset.option===undefined)return;
    const feedback=host.querySelector('#quiz-feedback');
    const [, ,answer,explain]=questions[index];
    if(Number(button.dataset.option)!==answer){
      button.classList.add('try');feedback.textContent='جرّبي بطاقة أخرى.';return;
    }
    done=true;button.classList.add('correct');feedback.textContent='أحسنتِ! '+explain;
    celebrate(button,true);
    host.querySelectorAll('[data-option]').forEach(option=>option.disabled=true);
    const next=host.querySelector('[data-quiz="next"]');next.hidden=false;next.focus();
  });
  draw();
}
