(() => {
'use strict';
const KEY='ascension.nutrition.v1';
const $=id=>document.getElementById(id);
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const blank=()=>({version:1,meals:[],water:{},waterUnit:'ml',waterGoalMl:2000,recovery:{}});
let state=blank();
try{
 const old=JSON.parse(localStorage.getItem(KEY)||'null');
 if(old&&typeof old==='object'){
  state={...blank(),...old};
  state.meals=Array.isArray(old.meals)?old.meals.map(m=>({id:m.id||('m'+Math.random()),date:m.date||today(),moment:m.moment||'Repas',title:m.title||'',note:m.note||'',protein:!!m.protein,fiber:!!m.fiber,createdAt:Number(m.createdAt)||Date.now()})): [];
  state.water=old.water&&typeof old.water==='object'?{...old.water}:{};
  if(old.waterUnit!=='ml')Object.keys(state.water).forEach(d=>state.water[d]=Math.max(0,Number(state.water[d])||0)*250);
  state.waterUnit='ml';state.waterGoalMl=Math.max(250,Math.min(6000,Number(old.waterGoalMl)||2000));
  state.recovery=old.recovery&&typeof old.recovery==='object'?old.recovery:{};
 }
}catch(e){state=blank()}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){alert('Sauvegarde impossible sur cet appareil. Exporte ton journal.')}};
const day=()=> $('nutritionFilterDate').value||today();
const fmt=ml=>(ml/1000).toLocaleString('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2})+' L';
const setBar=(id,v)=>{const e=$(id);if(e)e.style.width=Math.max(0,Math.min(100,v))+'%'};
function render(){
 const d=day(),meals=state.meals.filter(m=>m.date===d).sort((a,b)=>a.createdAt-b.createdAt),water=Math.max(0,Number(state.water[d])||0),goal=state.waterGoalMl||2000,protein=meals.filter(m=>m.protein).length,fiber=meals.filter(m=>m.fiber).length,pct=Math.min(100,water/goal*100);
 $('nutritionWaterLitres').textContent=fmt(water);$('nutritionWaterMl').textContent=water.toLocaleString('fr-FR')+' ml enregistrés';$('nutritionWaterGoal').value=String(goal/1000);setBar('nutritionWaterProgress',pct);$('nutritionWaterCaption').textContent=Math.round(pct)+' % du repère · '+fmt(goal);
 $('nutritionProteinCount').textContent=protein+' / '+meals.length;$('nutritionFiberCount').textContent=fiber+' / '+meals.length;setBar('nutritionProteinProgress',meals.length?protein/meals.length*100:0);setBar('nutritionFiberProgress',meals.length?fiber/meals.length*100:0);
 const r=state.recovery[d]||{};$('nutritionRecovery').value=r.label||'';$('nutritionRecoveryNote').value=r.note||'';
 const list=$('nutritionMealsList');list.replaceChildren();
 if(!meals.length){const e=document.createElement('p');e.className='nutrition-empty';e.textContent='Aucun repas enregistré pour cette date.';list.append(e);return}
 meals.forEach(m=>{const card=document.createElement('article');card.className='nutrition-meal';const box=document.createElement('div'),tag=document.createElement('small'),title=document.createElement('strong');tag.textContent=m.moment;title.textContent=m.title;box.append(tag,title);const labels=[];if(m.protein)labels.push('Source de protéines');if(m.fiber)labels.push('Aliment riche en fibres');if(labels.length){const p=document.createElement('p');p.textContent=labels.join(' · ');box.append(p)}if(m.note){const p=document.createElement('p');p.textContent=m.note;box.append(p)}const del=document.createElement('button');del.className='nutrition-delete';del.type='button';del.textContent='×';del.setAttribute('aria-label','Supprimer le repas');del.addEventListener('click',()=>{if(confirm('Supprimer ce repas ?')){state.meals=state.meals.filter(x=>x.id!==m.id);save();render()}});card.append(box,del);list.append(card)});
}
function setDay(d){$('nutritionDate').value=d;$('nutritionFilterDate').value=d;render()}
function download(name,data){const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function init(){const section=$('view-nutrition');if(!section||section.dataset.finalReady)return;section.dataset.finalReady='1';setDay(today());
 $('nutritionMealForm').addEventListener('submit',e=>{e.preventDefault();const title=$('nutritionMeal').value.trim();if(!title){$('nutritionMeal').focus();return}state.meals.push({id:globalThis.crypto?.randomUUID?.()||('m'+Date.now()),date:$('nutritionDate').value||today(),moment:$('nutritionMoment').value,title,note:$('nutritionNote').value.trim(),protein:$('nutritionProtein').checked,fiber:$('nutritionFiber').checked,createdAt:Date.now()});save();$('nutritionMeal').value='';$('nutritionNote').value='';$('nutritionProtein').checked=false;$('nutritionFiber').checked=false;setDay($('nutritionDate').value||today())});
 $('nutritionFilterDate').addEventListener('change',()=>{$('nutritionDate').value=day();render()});
 const add=ml=>{const d=day();state.water[d]=Math.max(0,(Number(state.water[d])||0)+ml);save();render()};
 $('nutritionWaterMinus25').addEventListener('click',()=>add(-250));$('nutritionWaterPlus25').addEventListener('click',()=>add(250));$('nutritionWaterPlus50').addEventListener('click',()=>add(500));
 $('nutritionWaterGoal').addEventListener('change',()=>{const n=Number(String($('nutritionWaterGoal').value).replace(',','.'));if(!Number.isFinite(n)||n<.25||n>6){render();return}state.waterGoalMl=Math.round(n*1000);save();render()});
 $('nutritionSaveRecovery').addEventListener('click',()=>{state.recovery[day()]={label:$('nutritionRecovery').value,note:$('nutritionRecoveryNote').value.trim()};save();alert('Ressenti enregistré.')});
 $('nutritionExport').addEventListener('click',()=>download('ascension-journal-'+today()+'.json',state));
 $('nutritionImport').addEventListener('change',async e=>{const f=e.target.files&&e.target.files[0];if(!f)return;try{const x=JSON.parse(await f.text());if(!Array.isArray(x.meals)||!x.water||!x.recovery)throw Error('format');if(!confirm('Remplacer le journal actuel par cette sauvegarde ?'))return;state={...blank(),...x};if(x.waterUnit!=='ml')Object.keys(state.water).forEach(d=>state.water[d]=Math.max(0,Number(state.water[d])||0)*250);state.waterUnit='ml';state.meals=x.meals.map(m=>({id:m.id||('m'+Date.now()),date:m.date||today(),moment:m.moment||'Repas',title:m.title||'',note:m.note||'',protein:!!m.protein,fiber:!!m.fiber,createdAt:Number(m.createdAt)||Date.now()}));save();render();alert('Journal importé.')}catch(err){alert('Fichier invalide.')}finally{e.target.value=''}});
 render();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
document.addEventListener('click',e=>{if(e.target.closest('[data-view="nutrition"]'))setTimeout(render,0)});
})();