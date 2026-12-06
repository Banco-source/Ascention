(() => {
  'use strict';
  const KEY = 'ascension.nutrition.v1';
  const PROFILE_KEY = 'ascension.profile.v2';
  const $ = id => document.getElementById(id);
  const today = () => {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
  };
  const blank = () => ({version:2,meals:[],water:{},waterUnit:'ml',waterGoalMl:2000,recovery:{}});
  let state = blank();

  function normalizeMeal(m) {
    return {
      id:m.id || ('m' + Math.random().toString(36).slice(2)),
      date:m.date || today(), moment:m.moment || 'Repas',
      title:String(m.title || ''), note:String(m.note || ''),
      protein:!!m.protein, fiber:!!m.fiber,
      calories:Math.max(0,Number(m.calories)||0),
      proteinGrams:Math.max(0,Number(m.proteinGrams)||0),
      carbsGrams:Math.max(0,Number(m.carbsGrams)||0),
      fatGrams:Math.max(0,Number(m.fatGrams)||0),
      createdAt:Number(m.createdAt)||Date.now()
    };
  }
  try {
    const old = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (old && typeof old === 'object') {
      state = Object.assign(blank(), old);
      state.meals = Array.isArray(old.meals) ? old.meals.map(normalizeMeal) : [];
      state.water = old.water && typeof old.water === 'object' ? Object.assign({},old.water) : {};
      if (old.waterUnit !== 'ml') {
        Object.keys(state.water).forEach(d => state.water[d] = Math.max(0,Number(state.water[d])||0)*250);
      }
      state.waterUnit = 'ml';
      state.waterGoalMl = Math.max(250,Math.min(6000,Number(old.waterGoalMl)||2000));
      state.recovery = old.recovery && typeof old.recovery === 'object' ? old.recovery : {};
    }
  } catch (_) { state = blank(); }

  const save = () => {
    try { localStorage.setItem(KEY,JSON.stringify(state)); }
    catch (_) { alert('Sauvegarde impossible sur cet appareil. Exporte ton journal.'); }
  };
  const day = () => $('nutritionFilterDate').value || today();
  const fmt = n => Number(n||0).toLocaleString('fr-FR',{maximumFractionDigits:1});
  const fmtLitres = ml => (ml/1000).toLocaleString('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2}) + ' L';
  const setBar = (id,v) => {
    const el = $(id);
    if (el) el.style.width = Math.max(0,Math.min(100,Number(v)||0)) + '%';
  };
  const optionalNumber = id => {
    const el = $(id);
    if (!el || el.value.trim() === '') return 0;
    const value = Number(String(el.value).replace(',','.'));
    return Number.isFinite(value) && value >= 0 ? value : 0;
  };
  function profileTargets() {
    try {
      const profile = JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null');
      return profile && window.AscensionNutritionTargets
        ? window.AscensionNutritionTargets.calculate(profile)
        : null;
    } catch (_) { return null; }
  }

  function render() {
    const selectedDay = day();
    const meals = state.meals.filter(m => m.date === selectedDay).sort((a,b) => a.createdAt-b.createdAt);
    const water = Math.max(0,Number(state.water[selectedDay])||0);
    const waterGoal = state.waterGoalMl || 2000;
    const proteinMeals = meals.filter(m => m.protein).length;
    const fiberMeals = meals.filter(m => m.fiber).length;
    const totals = meals.reduce((sum,m) => {
      sum.calories += m.calories;
      sum.protein += m.proteinGrams;
      sum.carbs += m.carbsGrams;
      sum.fat += m.fatGrams;
      return sum;
    },{calories:0,protein:0,carbs:0,fat:0});
    const targets = profileTargets();

    if ($('nutritionWaterLitres')) $('nutritionWaterLitres').textContent = fmtLitres(water);
    if ($('nutritionWaterMl')) $('nutritionWaterMl').textContent = Math.round(water).toLocaleString('fr-FR') + ' ml enregistrés';
    if ($('nutritionWaterGoal')) $('nutritionWaterGoal').value = String(waterGoal/1000);
    setBar('nutritionWaterProgress',water/waterGoal*100);
    if ($('nutritionWaterCaption')) $('nutritionWaterCaption').textContent = Math.round(water/waterGoal*100) + ' % du repère · ' + fmtLitres(waterGoal);

    if ($('nutritionCaloriesConsumed')) $('nutritionCaloriesConsumed').textContent = Math.round(totals.calories).toLocaleString('fr-FR');
    if ($('nutritionProteinGramsConsumed')) $('nutritionProteinGramsConsumed').textContent = fmt(totals.protein) + ' g';
    if ($('nutritionCarbsGramsConsumed')) $('nutritionCarbsGramsConsumed').textContent = fmt(totals.carbs) + ' g';
    if ($('nutritionFatGramsConsumed')) $('nutritionFatGramsConsumed').textContent = fmt(totals.fat) + ' g';
    if (targets) {
      if ($('nutritionCaloriesTarget')) $('nutritionCaloriesTarget').textContent = 'Objectif : ' + Math.round(targets.calories).toLocaleString('fr-FR') + ' kcal';
      const difference = targets.calories - totals.calories;
      if ($('nutritionCaloriesRemaining')) {
        $('nutritionCaloriesRemaining').textContent = difference >= 0
          ? Math.round(difference).toLocaleString('fr-FR') + ' kcal restantes'
          : Math.round(Math.abs(difference)).toLocaleString('fr-FR') + ' kcal au-dessus';
      }
      setBar('nutritionCaloriesProgress',targets.calories>0 ? totals.calories/targets.calories*100 : 0);
      if ($('nutritionProteinGramsTarget')) $('nutritionProteinGramsTarget').textContent = 'Objectif : ' + targets.protein + ' g';
      if ($('nutritionCarbsGramsTarget')) $('nutritionCarbsGramsTarget').textContent = 'Objectif : ' + targets.carbs + ' g';
      if ($('nutritionFatGramsTarget')) $('nutritionFatGramsTarget').textContent = 'Objectif : ' + targets.fat + ' g';
    } else {
      if ($('nutritionCaloriesTarget')) $('nutritionCaloriesTarget').textContent = 'Objectif : à calculer';
      if ($('nutritionCaloriesRemaining')) $('nutritionCaloriesRemaining').textContent = 'Complète ton profil';
      setBar('nutritionCaloriesProgress',0);
      ['nutritionProteinGramsTarget','nutritionCarbsGramsTarget','nutritionFatGramsTarget'].forEach(id => { if ($(id)) $(id).textContent = 'Objectif : —'; });
    }

    if ($('nutritionProteinCount')) $('nutritionProteinCount').textContent = proteinMeals + ' / ' + meals.length;
    if ($('nutritionFiberCount')) $('nutritionFiberCount').textContent = fiberMeals + ' / ' + meals.length;
    setBar('nutritionProteinProgress',meals.length ? proteinMeals/meals.length*100 : 0);
    setBar('nutritionFiberProgress',meals.length ? fiberMeals/meals.length*100 : 0);

    const recovery = state.recovery[selectedDay] || {};
    if ($('nutritionRecovery')) $('nutritionRecovery').value = recovery.label || '';
    if ($('nutritionRecoveryNote')) $('nutritionRecoveryNote').value = recovery.note || '';

    const list = $('nutritionMealsList');
    if (!list) return;
    list.replaceChildren();
    if (!meals.length) {
      const empty = document.createElement('p');
      empty.className = 'nutrition-empty';
      empty.textContent = 'Aucun repas enregistré pour cette date.';
      list.append(empty);
      return;
    }
    meals.forEach(meal => {
      const card = document.createElement('article');
      card.className = 'nutrition-meal';
      const box = document.createElement('div');
      const tag = document.createElement('small');
      const title = document.createElement('strong');
      tag.textContent = meal.moment;
      title.textContent = meal.title;
      box.append(tag,title);
      const macroParts = [];
      if (meal.calories) macroParts.push(Math.round(meal.calories) + ' kcal');
      if (meal.proteinGrams) macroParts.push(fmt(meal.proteinGrams) + ' g protéines');
      if (meal.carbsGrams) macroParts.push(fmt(meal.carbsGrams) + ' g glucides');
      if (meal.fatGrams) macroParts.push(fmt(meal.fatGrams) + ' g lipides');
      if (macroParts.length) {
        const p = document.createElement('p');
        p.textContent = macroParts.join(' · ');
        box.append(p);
      }
      const labels = [];
      if (meal.protein) labels.push('Source de protéines');
      if (meal.fiber) labels.push('Aliment riche en fibres');
      if (labels.length) {
        const p = document.createElement('p');
        p.textContent = labels.join(' · ');
        box.append(p);
      }
      if (meal.note) {
        const p = document.createElement('p');
        p.textContent = meal.note;
        box.append(p);
      }
      const del = document.createElement('button');
      del.className = 'nutrition-delete';
      del.type = 'button';
      del.textContent = '×';
      del.setAttribute('aria-label','Supprimer le repas');
      del.addEventListener('click',() => {
        if (confirm('Supprimer ce repas ?')) {
          state.meals = state.meals.filter(item => item.id !== meal.id);
          save();
          render();
        }
      });
      card.append(box,del);
      list.append(card);
    });
  }

  function setDay(date) {
    $('nutritionDate').value = date;
    $('nutritionFilterDate').value = date;
    render();
  }
  function download(name,data) {
    const blob = new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url),1000);
  }

  function init() {
    const section = $('view-nutrition');
    if (!section || section.dataset.finalReady) return;
    section.dataset.finalReady = '1';
    setDay(today());

    $('nutritionMealForm').addEventListener('submit',event => {
      event.preventDefault();
      const title = $('nutritionMeal').value.trim();
      if (!title) { $('nutritionMeal').focus(); return; }
      const meal = normalizeMeal({
        id:window.crypto && window.crypto.randomUUID ? window.crypto.randomUUID() : ('m'+Date.now()),
        date:$('nutritionDate').value || today(),
        moment:$('nutritionMoment').value,
        title,
        note:$('nutritionNote').value.trim(),
        protein:$('nutritionProtein').checked,
        fiber:$('nutritionFiber').checked,
        calories:optionalNumber('nutritionMealCalories'),
        proteinGrams:optionalNumber('nutritionMealProteinGrams'),
        carbsGrams:optionalNumber('nutritionMealCarbsGrams'),
        fatGrams:optionalNumber('nutritionMealFatGrams'),
        createdAt:Date.now()
      });
      state.meals.push(meal);
      save();
      ['nutritionMeal','nutritionNote','nutritionMealCalories','nutritionMealProteinGrams','nutritionMealCarbsGrams','nutritionMealFatGrams'].forEach(id => { if ($(id)) $(id).value = ''; });
      $('nutritionProtein').checked = false;
      $('nutritionFiber').checked = false;
      setDay($('nutritionDate').value || today());
    });

    $('nutritionFilterDate').addEventListener('change',() => {
      $('nutritionDate').value = day();
      render();
    });
    const addWater = ml => {
      const selectedDay = day();
      state.water[selectedDay] = Math.max(0,(Number(state.water[selectedDay])||0)+ml);
      save();
      render();
    };
    $('nutritionWaterMinus25').addEventListener('click',() => addWater(-250));
    $('nutritionWaterPlus25').addEventListener('click',() => addWater(250));
    $('nutritionWaterPlus50').addEventListener('click',() => addWater(500));
    $('nutritionWaterGoal').addEventListener('change',() => {
      const value = Number(String($('nutritionWaterGoal').value).replace(',','.'));
      if (!Number.isFinite(value) || value < .25 || value > 6) { render(); return; }
      state.waterGoalMl = Math.round(value*1000);
      save();
      render();
    });
    $('nutritionSaveRecovery').addEventListener('click',() => {
      state.recovery[day()] = {label:$('nutritionRecovery').value,note:$('nutritionRecoveryNote').value.trim()};
      save();
      alert('Ressenti enregistré.');
    });
    $('nutritionExport').addEventListener('click',() => download('ascension-journal-'+today()+'.json',state));
    $('nutritionImport').addEventListener('change',async event => {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      try {
        const imported = JSON.parse(await file.text());
        if (!Array.isArray(imported.meals) || !imported.water || !imported.recovery) throw new Error('format');
        if (!confirm('Remplacer le journal actuel par cette sauvegarde ?')) return;
        state = Object.assign(blank(),imported);
        if (imported.waterUnit !== 'ml') Object.keys(state.water).forEach(d => state.water[d] = Math.max(0,Number(state.water[d])||0)*250);
        state.waterUnit = 'ml';
        state.meals = imported.meals.map(normalizeMeal);
        save();
        render();
        alert('Journal importé.');
      } catch (_) {
        alert('Fichier invalide.');
      } finally { event.target.value = ''; }
    });
    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
  document.addEventListener('click',event => {
    if (event.target.closest('[data-view="nutrition"]')) setTimeout(render,0);
  });
  document.addEventListener('ascension:nutrition-targets-changed',render);
})();