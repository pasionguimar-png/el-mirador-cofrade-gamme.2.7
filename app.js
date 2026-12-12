(() => {
'use strict';
const $ = id => document.getElementById(id);
const screens = ['welcome','quiz','break','finish'];
let level = 0, question = 0, score = 0, answered = false;
const total = GAME_LEVELS.reduce((n,l)=>n+l.questions.length,0);
const completed = new Set();

function show(id){
  screens.forEach(s=>$(s).classList.toggle('hidden',s!==id));
  window.scrollTo({top:0,behavior:'smooth'});
}
function renderRail(){
  $('levelList').innerHTML = GAME_LEVELS.map((l,i)=>
    `<li class="${i===level?'active ':''}${completed.has(i)?'done':''}">${completed.has(i)?'✦':String(i+1).padStart(2,'0')} · ${l.title}</li>`
  ).join('');
}
function renderQuestion(){
  const data=GAME_LEVELS[level], item=data.questions[question];
  $('levelNo').textContent=`RETO ${String(level+1).padStart(2,'0')} / ${GAME_LEVELS.length}`;
  $('levelTitle').textContent=data.title;
  $('counter').textContent=`${question+1} / ${data.questions.length}`;
  $('bar').style.width=`${((GAME_LEVELS.slice(0,level).reduce((n,l)=>n+l.questions.length,0)+question)/total)*100}%`;
  $('category').textContent=data.category;
  const questionNo=GAME_LEVELS.slice(0,level).reduce((n,l)=>n+l.questions.length,0)+question+1;
  $('qnum').textContent=`PREGUNTA ${String(questionNo).padStart(2,'0')} / ${total}`;
  $('question').textContent=item.q;
  $('answers').innerHTML='';
  $('feedback').classList.add('hidden');
  $('score').textContent=`ACIERTOS: ${score}`;
  $('photoBox').classList.add('hidden');
  const levelPhoto = item.image || data.image;
  if(levelPhoto){
    $('photo').src=levelPhoto;
    $('photo').alt=item.caption||data.caption||'Fotografía de la Semana Santa lagunera';
    $('credit').textContent=item.credit||data.credit||'';
    $('photoBox').classList.remove('hidden');
  }
  item.a.forEach((answer,i)=>{
    const b=document.createElement('button');
    b.className='answer';b.textContent=answer;
    b.addEventListener('click',()=>choose(i));
    $('answers').appendChild(b);
  });
  renderRail();answered=false;show('quiz');
}
function choose(index){
  if(answered)return;
  answered=true;
  const item=GAME_LEVELS[level].questions[question];
  const buttons=[...$('answers').children], good=index===item.correct;
  if(good)score++;
  buttons.forEach((b,i)=>{
    b.disabled=true;
    if(i===item.correct)b.classList.add('correct');
    else if(i===index)b.classList.add('wrong');
  });
  $('feedback').innerHTML=`<strong>${good?'¡Muy bien!':'Vamos aprendiendo.'}</strong> ${item.why}`;
  $('feedback').classList.remove('hidden');
  $('score').textContent=`ACIERTOS: ${score}`;
  const next=document.createElement('button');
  next.className='primary';next.style.marginTop='16px';
  const lastQuestion=question===GAME_LEVELS[level].questions.length-1;
  const lastLevel=level===GAME_LEVELS.length-1;
  next.textContent=lastQuestion?(lastLevel?'Conseguir insignia y ver resultado final':'Conseguir mi insignia'):'Siguiente pregunta →';
  next.addEventListener('click',advance);
  $('feedback').appendChild(document.createElement('br'));
  $('feedback').appendChild(next);
}
function advance(){
  if(question < GAME_LEVELS[level].questions.length-1){
    question++;renderQuestion();return;
  }
  completed.add(level);
  const data=GAME_LEVELS[level];
  const badge=$('medal');
  badge.innerHTML='';
  const img=document.createElement('img');
  img.className='badge-art';
  img.alt=`Insignia ${level+1}: ${data.badge}`;
  img.src=data.badgeImage || `insignias/insignia-${String(level+1).padStart(2,'0')}.svg`;
  img.onerror=()=>{badge.textContent='✝';};
  badge.appendChild(img);
  badge.classList.add('badge-unlock');
  $('breakTitle').textContent='¡Reto superado!';
  $('breakText').textContent=`Has completado «${data.title}». Ya tienes una nueva insignia en tu recorrido por la Semana Santa lagunera.`;
  $('awardName').textContent=data.badge || `Insignia del reto ${level+1}`;
  $('gallery').innerHTML=(data.galleryImages||[]).map(p=>
    `<figure class="gallery-item"><img src="${p.src}" alt="${p.alt}" loading="lazy"><figcaption>${p.credit}</figcaption></figure>`
  ).join('');
  $('next').textContent=level===GAME_LEVELS.length-1?'Ver resultado final →':'Continuar el recorrido →';
  show('break');
}
function finishGame(){
  $('finalText').textContent=`Has completado los ${GAME_LEVELS.length} retos y conseguido todas las insignias. Resultado: ${score} aciertos de ${total} preguntas.`;
  const finishMedal=document.querySelector('#finish .medal');
  finishMedal.innerHTML='';
  const title=document.createElement('strong');
  title.textContent='🏆';
  finishMedal.appendChild(title);
  const summary=document.createElement('p');
  summary.className='earned-summary';
  summary.textContent=`${completed.size} de ${GAME_LEVELS.length} insignias conseguidas`;
  if(!finishMedal.parentNode.querySelector('.earned-summary'))finishMedal.after(summary);
  show('finish');
}
$('start').addEventListener('click',()=>{
  level=0;question=0;score=0;completed.clear();
  $('next').textContent='Continuar el recorrido →';
  renderQuestion();
});
$('next').addEventListener('click',()=>{
  if(level===GAME_LEVELS.length-1){finishGame();return;}
  level++;question=0;renderQuestion();
});
$('again').addEventListener('click',()=>{
  level=0;question=0;score=0;completed.clear();renderQuestion();
});
$('home').addEventListener('click',e=>{e.preventDefault();show('welcome');});
show('welcome');
})();