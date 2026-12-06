(() => {
  'use strict';
  const PROFILE_KEY = 'ascension.profile.v2';
  const OLD_PROFILE_KEY = 'ascension.profile.v1';
  const FOODS_KEY = 'ascension.nutrition.customFoods.v1';
  const JOURNAL_KEY = 'ascension.nutrition.v1';
  const $ = id => document.getElementById(id);
  const read = (key, fallback) => {
    try { const value = JSON.parse(localStorage.getItem(key) || 'null'); return value == null ? fallback : value; }
    catch (_) { return fallback; }
  };
  const blankProfile = {age:'',weight:'',height:'',sex:'',activity:'',trainingGoal:''};
  const oldProfile = read(PROFILE_KEY, read(OLD_PROFILE_KEY, {}));
  const profile = Object.assign({}, blankProfile, oldProfile || {});
  if (!profile.age && oldProfile && oldProfile.birthDate) {
    const birth = new Date(oldProfile.birthDate + 'T00:00:00');
    if (!Number.isNaN(birth.getTime())) {
      const now = new Date();
      let age = now.getFullYear() - birth.getFullYear();
      if (now.getMonth() < birth.getMonth() || (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate())) age -= 1;
      if (age >= 0 && age <= 100) profile.age = String(age);
    }
  }
  if (profile.sex === 'male') profile.sex = 'homme';
  if (profile.sex === 'female') profile.sex = 'femme';

  const suggestedFoods = ['Blanc de poulet','Œufs','Thon au naturel','Saumon','Bœuf haché','Fromage blanc','Skyr','Lait demi-écrémé','Riz','Pâtes','Pommes de terre','Patate douce','Flocons d’avoine','Pain complet','Lentilles','Pois chiches','Tofu','Brocoli','Épinards','Banane','Pomme','Amandes','Beurre de cacahuète','Avocat','Huile d’olive','Whey'];
  const proteinWords = ['poulet','œuf','oeuf','thon','saumon','bœuf','boeuf','fromage blanc','skyr','lait','lentille','pois chiche','tofu','amande','cacahuète','cacahuete','whey'];
  const fiberWords = ['avoine','pain complet','lentille','pois chiche','brocoli','épinard','epinard','banane','pomme','amande','avocat','patate douce','pomme de terre'];
  let customFoods = read(FOODS_KEY, []);
  if (!Array.isArray(customFoods)) customFoods = [];
  customFoods = customFoods.filter(x => typeof x === 'string').slice(0,100);

  function showProfile() {
    const form = $('nutritionProfileForm');
    if (!form) return;
    Object.keys(blankProfile).forEach(key => {
      const field = form.elements.namedItem(key);
      if (field) field.value = String(profile[key] || '');
    });
    const parts = [];
    if (profile.age) parts.push(profile.age + ' ans');
    if (profile.sex) parts.push(profile.sex === 'homme' ? 'Homme' : profile.sex === 'femme' ? 'Femme' : 'Autre / non précisé');
    if (profile.weight) parts.push(String(profile.weight).replace('.', ',') + ' kg');
    if (profile.height) parts.push(profile.height + ' cm');
    const activityLabels = {faible:'Activité faible',leger:'Activité légère',modere:'Activité modérée',eleve:'Activité élevée'};
    const goalLabels = {force:'Force',endurance:'Endurance',regularite:'Régularité',mobilite:'Mobilité'};
    if (profile.activity) parts.push(activityLabels[profile.activity] || 'Activité renseignée');
    if (profile.trainingGoal) parts.push('Objectif : ' + (goalLabels[profile.trainingGoal] || profile.trainingGoal));
    const summary = $('nutritionProfileSummary');
    if (summary) summary.textContent = parts.length ? parts.join(' · ') : 'Profil non renseigné';
  }
  function showFoods() {
    const list = $('nutritionFoodSuggestions');
    if (!list) return;
    list.replaceChildren();
    Array.from(new Set(suggestedFoods.concat(customFoods))).sort((a,b) => a.localeCompare(b,'fr')).forEach(name => {
      const option = document.createElement('option');
      option.value = name;
      list.append(option);
    });
  }
  function download(name, data) {
    const blob = new Blob([JSON.stringify(data,null,2)], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function init() {
    const form = $('nutritionProfileForm');
    if (form && form.dataset.profileReady !== '1') {
      form.dataset.profileReady = '1';
      showProfile();
      form.addEventListener('submit', event => {
        event.preventDefault();
        const data = new FormData(form);
        const age = Number(data.get('age'));
        const weight = Number(String(data.get('weight') || '').replace(',', '.'));
        const height = Number(data.get('height'));
        if (!Number.isInteger(age) || age < 13 || age > 100) { alert('Vérifie l’âge saisi.'); $('nutritionAge').focus(); return; }
        if (!Number.isFinite(weight) || weight < 25 || weight > 350) { alert('Vérifie le poids saisi.'); $('nutritionWeight').focus(); return; }
        if (!Number.isFinite(height) || height < 120 || height > 230) { alert('Vérifie la taille saisie.'); $('nutritionHeight').focus(); return; }
        profile.age = String(age);
        profile.weight = String(weight);
        profile.height = String(height);
        profile.sex = String(data.get('sex') || '');
        profile.activity = String(data.get('activity') || '');
        profile.trainingGoal = String(data.get('trainingGoal') || '');
        localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
        showProfile();
        alert('Profil sportif enregistré sur cet appareil.');
      });
    }

    showFoods();
    const mealInput = $('nutritionMeal');
    const proteinBox = $('nutritionProtein');
    const fiberBox = $('nutritionFiber');
    const rememberBox = $('nutritionRememberFood');
    const mealForm = $('nutritionMealForm');
    if (mealInput && mealInput.dataset.foodAssistReady !== '1') {
      mealInput.dataset.foodAssistReady = '1';
      mealInput.addEventListener('change', () => {
        const name = mealInput.value.toLocaleLowerCase('fr');
        if (proteinBox && proteinWords.some(word => name.includes(word))) proteinBox.checked = true;
        if (fiberBox && fiberWords.some(word => name.includes(word))) fiberBox.checked = true;
      });
    }
    if (mealForm && mealForm.dataset.foodSaveReady !== '1') {
      mealForm.dataset.foodSaveReady = '1';
      mealForm.addEventListener('submit', event => {
        const name = mealInput ? mealInput.value.trim() : '';
        if (!name) return;
        const normalized = name.toLocaleLowerCase('fr');
        if (proteinBox && proteinWords.some(word => normalized.includes(word))) proteinBox.checked = true;
        if (fiberBox && fiberWords.some(word => normalized.includes(word))) fiberBox.checked = true;
        if (rememberBox && rememberBox.checked && !customFoods.some(food => food.toLocaleLowerCase('fr') === normalized)) {
          customFoods.push(name);
          customFoods = customFoods.slice(-100);
          localStorage.setItem(FOODS_KEY, JSON.stringify(customFoods));
        }
      }, true);
    }

    const exportButton = $('nutritionExport');
    if (exportButton && exportButton.dataset.fullExportReady !== '1') {
      exportButton.dataset.fullExportReady = '1';
      exportButton.addEventListener('click', event => {
        event.preventDefault();
        event.stopImmediatePropagation();
        const journal = read(JOURNAL_KEY, {version:1,meals:[],water:{},recovery:{},waterUnit:'ml',waterGoalMl:2000});
        const data = Object.assign({}, journal, {profile:profile,customFoods:customFoods,exportedAt:new Date().toISOString()});
        download('ascension-sauvegarde-' + new Date().toISOString().slice(0,10) + '.json', data);
      }, true);
    }

    const importInput = $('nutritionImport');
    if (importInput && importInput.dataset.fullImportReady !== '1') {
      importInput.dataset.fullImportReady = '1';
      importInput.addEventListener('change', async event => {
        event.stopImmediatePropagation();
        const file = event.target.files && event.target.files[0];
        if (!file) return;
        try {
          const imported = JSON.parse(await file.text());
          if (!Array.isArray(imported.meals) || !imported.water || typeof imported.water !== 'object' || !imported.recovery || typeof imported.recovery !== 'object') throw new Error('format');
          if (!confirm('Remplacer le journal, le profil sportif et les aliments mémorisés par cette sauvegarde ?')) return;
          const journal = {
            version:1,
            meals:imported.meals,
            water:imported.water,
            waterUnit:imported.waterUnit || 'ml',
            waterGoalMl:imported.waterGoalMl || 2000,
            recovery:imported.recovery
          };
          localStorage.setItem(JOURNAL_KEY, JSON.stringify(journal));
          if (imported.profile && typeof imported.profile === 'object') {
            Object.assign(profile, blankProfile, imported.profile);
            localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
          }
          if (Array.isArray(imported.customFoods)) {
            customFoods = imported.customFoods.filter(x => typeof x === 'string').slice(0,100);
            localStorage.setItem(FOODS_KEY, JSON.stringify(customFoods));
          }
          alert('Sauvegarde importée. La page va se recharger.');
          location.reload();
        } catch (_) {
          alert('Fichier invalide : choisis une sauvegarde JSON Ascension du journal.');
        } finally {
          event.target.value = '';
        }
      }, true);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
  document.addEventListener('click', event => {
    if (event.target.closest('[data-view="nutrition"]')) setTimeout(() => { showProfile(); showFoods(); }, 0);
  });
})();
