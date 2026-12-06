(() => {
  'use strict';
  const PROFILE_KEY = 'ascension.profile.v2';
  const FOODS_KEY = 'ascension.nutrition.customFoods.v1';
  const $ = id => document.getElementById(id);
  const read = (key, fallback) => {
    try { const value = JSON.parse(localStorage.getItem(key) || 'null'); return value == null ? fallback : value; }
    catch (_) { return fallback; }
  };
  const profile = Object.assign({age:'',weight:'',height:'',sex:'',activity:'',trainingGoal:''}, read(PROFILE_KEY, {}));
  const suggestedFoods = ['Blanc de poulet','Œufs','Thon au naturel','Saumon','Bœuf haché','Fromage blanc','Skyr','Lait demi-écrémé','Riz','Pâtes','Pommes de terre','Patate douce','Flocons d’avoine','Pain complet','Lentilles','Pois chiches','Tofu','Brocoli','Épinards','Banane','Pomme','Amandes','Beurre de cacahuète','Avocat','Huile d’olive','Whey'];
  const proteinWords = ['poulet','œuf','oeuf','thon','saumon','bœuf','boeuf','fromage blanc','skyr','lait','lentille','pois chiche','tofu','amande','cacahuète','cacahuete','whey'];
  const fiberWords = ['avoine','pain complet','lentille','pois chiche','brocoli','épinard','epinard','banane','pomme','amande','avocat','patate douce','pomme de terre'];
  let customFoods = read(FOODS_KEY, []);
  if (!Array.isArray(customFoods)) customFoods = [];
  customFoods = customFoods.filter(x => typeof x === 'string').slice(0,100);
  function showProfile() {
    const form = $('nutritionProfileForm');
    if (!form) return;
    Object.keys(profile).forEach(key => { const field = form.elements.namedItem(key); if (field) field.value = String(profile[key] || ''); });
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
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
  document.addEventListener('click', event => {
    if (event.target.closest('[data-view="nutrition"]')) setTimeout(() => { showProfile(); showFoods(); }, 0);
  });
})();
