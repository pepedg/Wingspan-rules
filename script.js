(function(){
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

/* reveal on scroll + nav highlight + progress */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)e.target.classList.add('in')}),{threshold:.12});
$$('.reveal').forEach(e=>io.observe(e));
const links=$$('#menu a');const tabs=$$('.tabs a');
function onScroll(){
  const h=document.documentElement;
  $('#progress').style.width=(h.scrollTop/(h.scrollHeight-h.clientHeight)*100)+'%';
  let cur=null;$$('section[id]').forEach(s=>{if(s.getBoundingClientRect().top<120)cur=s.id});
  tabs.forEach(a=>a.classList.toggle('active',a.dataset.t===cur));
}
addEventListener('scroll',onScroll,{passive:true});onScroll();

/* menu sheet */
const sheet=$('#sheet');const setSheet=o=>{sheet.classList.toggle('open',o);document.body.style.overflow=o?'hidden':''};
$('#openMenu').onclick=$('#moreBtn').onclick=()=>setSheet(true);
$('#sheetBg').onclick=$('#closeMenu').onclick=()=>setSheet(false);
links.forEach(a=>a.addEventListener('click',()=>setSheet(false)));
addEventListener('keydown',e=>{if(e.key==='Escape')setSheet(false)});
/* search: highlights matching sections */
$('#search').addEventListener('input',e=>{
  const q=e.target.value.trim().toLowerCase();
  $$('mark').forEach(m=>m.replaceWith(...m.childNodes));
  $$('section[data-s]').forEach(s=>{
    const hit=!q||s.textContent.toLowerCase().includes(q);
    s.classList.toggle('hide',!hit);
    if(q&&hit){s.querySelectorAll('.reveal').forEach(r=>r.classList.add('in'));
      s.querySelectorAll('details').forEach(d=>{d.open=d.textContent.toLowerCase().includes(q)});}
  });
  links.forEach(a=>{const s=$(a.getAttribute('href'));a.classList.toggle('hide',s&&s.classList.contains('hide'))});
});

/* rounds */
const CUBES=[8,7,6,5];
const rv=$('#roundsViz');
CUBES.forEach((n,i)=>{rv.insertAdjacentHTML('beforeend',`<div class="round" id="r${i}"><b>Round ${i+1}</b><div class="cubes">${'<div class="cube"></div>'.repeat(n)}</div><small>${n} turns each</small></div>`)});
$('#runRounds').onclick=async()=>{
  $$('.cube').forEach(c=>c.classList.remove('used'));
  for(let i=0;i<4;i++){
    $('#r'+i).classList.add('on');
    for(const c of $$('#r'+i+' .cube')){await sleep(260);c.classList.add('used')}
    await sleep(300);$('#r'+i).classList.remove('on');
  }
};

/* goals */
const GOALS=[[4,1,0],[5,2,1],[6,3,2],[7,4,3]];
$('#goalTbl').innerHTML=GOALS.map((g,i)=>`<tr><td>Round ${i+1}</td>${g.map(p=>`<td>${p}</td>`).join('')}</tr>`).join('');

/* interactive mat */
const HAB=[{k:'play',id:'forest',name:'🌲 Forest',cls:'forest'},{id:'grass',name:'🌾 Grassland',cls:'grass'},{id:'wet',name:'💧 Wetland',cls:'wetland'}];
// reward per number of birds already in the row (0..5)
const YIELD={forest:[1,1,2,2,3,3],grass:[2,2,3,3,4,4],wet:[1,1,2,2,3,3]};
const EGGCOST=[0,1,1,2,2];
const state={};
function resetMat(){HAB.forEach(h=>state[h.id]={birds:0,eggs:0});drawMat();say('Place birds by clicking a habitat\'s name, then pick an action.')}
function say(t){$('#log').innerHTML=t}
function drawMat(hl){
  $('#mat').innerHTML=HAB.map(h=>{
    const st=state[h.id];
    let slots='';
    for(let i=0;i<5;i++){
      const has=i<st.birds;
      slots+=`<div class="slot ${has?'has':''} ${hl&&hl.id===h.id&&hl.i===i?'hl':''}" style="--c:var(--${h.id==='forest'?'forest':h.id==='grass'?'grass':'wet'})">`+
        (has?`<svg class="bird" viewBox="0 0 64 40"><use href="#birdsym"/></svg><div>${'<span class="egg"></span>'.repeat(Math.floor((st.eggs+i)/st.birds))}</div>`:`<span class="cost">${i+1}<br>${EGGCOST[i]} egg${EGGCOST[i]===1?'':'s'}</span>`)+`</div>`;
    }
    return `<div class="habrow ${h.cls}"><button class="hablabel" data-h="${h.id}" title="Tap to add a bird"><span>${h.name}</span><small>+ bird</small></button>${slots}</div>`;
  }).join('')+`<div id="res">Eggs on mat: <span id="eggTotal">${total('eggs')}</span> · Food: <span id="foodTotal">${S.food}</span> · Cards: <span id="cardTotal">${S.cards}</span></div>`;
  $$('.hablabel').forEach(b=>b.onclick=()=>{const s=state[b.dataset.h];if(s.birds<5){s.birds++;drawMat({id:b.dataset.h,i:s.birds-1});say(`Bird placed in column ${s.birds}. It would cost <b>${EGGCOST[s.birds-1]}</b> egg(s) to play.`)}else say('Row full – 5 birds max.')});
}
const S={food:0,cards:0};
const total=k=>HAB.reduce((a,h)=>a+state[h.id][k],0);
$$('[data-act]').forEach(b=>b.onclick=()=>{
  const a=b.dataset.act;
  $$('[data-act]').forEach(x=>x.classList.remove('on'));b.classList.add('on');
  if(a==='play')return say('<b>Play a bird:</b> pay food, pay eggs (0/1/1/2/2 by column), place it in the leftmost open spot. White power triggers once.');
  const id=a==='food'?'forest':a==='eggs'?'grass':'wet';
  const st=state[id],n=YIELD[id][st.birds],what=a==='food'?'food':a==='eggs'?'eggs':'cards';
  if(a==='food')S.food+=n;if(a==='cards')S.cards+=n;if(a==='eggs')st.eggs+=n;
  drawMat();
  say(`<b>${a==='food'?'Gain food':a==='eggs'?'Lay eggs':'Draw cards'}:</b> with <b>${st.birds}</b> bird(s) in the row you get <b>${n} ${what}</b>. Then your ${st.birds} bird(s) fire right to left (${st.birds?'brown powers':'nothing yet'}).`);
});
$('#resetMat').onclick=()=>{S.food=0;S.cards=0;resetMat();$$('[data-act]').forEach(x=>x.classList.remove('on'))};
resetMat();

/* bird card hotspots */
function sel(i){$$('.hot').forEach(h=>h.classList.toggle('sel',h.dataset.i==i));$$('#anat li').forEach(l=>l.classList.toggle('sel',l.dataset.i==i))}
$$('.hot,#anat li').forEach(e=>e.onclick=()=>sel(e.dataset.i));

/* power runner */
const run=$('#runner');
for(let i=0;i<5;i++)run.insertAdjacentHTML('beforeend',`<div class="slot has" style="--c:var(--forest)"><svg class="bird" viewBox="0 0 64 40"><use href="#birdsym"/></svg><span>#${i+1}</span></div>`);
$('#runPow').onclick=async()=>{
  const s=$$('#runner .slot');s.forEach(x=>x.classList.remove('fire'));
  for(let i=s.length-1;i>=0;i--){s[i].classList.add('fire');await sleep(550)}
};

/* feeder */
const FACES=['🐛','🌾','🐟','🍒','🐭','🐛/🌾'];
const fe=$('#feeder');
function rollAll(){fe.innerHTML='';for(let i=0;i<5;i++){const d=document.createElement('div');d.className='die rolling';d.style.fontSize='1.2rem';d.textContent=FACES[Math.floor(Math.random()*6)];fe.appendChild(d)}
}
$('#roll').onclick=rollAll;
$('#takeDie').onclick=()=>{const l=$$('.die:not(.taken)');if(!l.length)return rollAll();l[Math.floor(Math.random()*l.length)].classList.add('taken')};
rollAll();

/* scoring calculator */
const SC=[['Bird points','Sum of the points printed on your birds'],['Bonus cards','Points from your bonus card(s)'],['Round goals','Total from all 4 round goals'],['Eggs','1 point per egg'],['Cached food','1 point per food token on birds'],['Tucked cards','1 point per card tucked']];
$('#score').innerHTML=SC.map((s,i)=>`<label>${s[0]}<small>${s[1]}</small><input type="number" min="0" value="0" data-sc></label>`).join('');
const upd=()=>{const t=$$('[data-sc]').reduce((a,i)=>a+(+i.value||0),0);const sp=$('#total span');sp.textContent=t;sp.style.transform='scale(1.3)';setTimeout(()=>sp.style.transform='',200)};
$$('[data-sc]').forEach(i=>i.oninput=upd);
})();
