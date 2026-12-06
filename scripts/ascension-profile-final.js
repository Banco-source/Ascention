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
  const blankProfile = {age:'',weight:'',height:'',sex:'',activity:'',trainingGoal:'',nutritionGoal:'maintien'};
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
  if (!['maintien','prise','perte'].includes(profile.nutritionGoal)) profile.nutritionGoal = 'maintien';

  const activityFactors = {faible:1.2,leger:1.375,modere:1.55,eleve:1.725};
  const activityLabels = {faible:'Sédentaire',leger:'Légère',modere:'Modérée',eleve:'Élevée'};
  const goalLabels = {maintien:'Maintien du poids',prise:'Prise de poids / masse',perte:'Perte de poids'};
  function calculateNutritionTargets(p) {
    const age = Number(p.age);
    const weight = Number(String(p.weight || '').replace(',', '.'));
    const height = Number(p.height);
    const factor = activityFactors[p.activity];
    if (!Number.isInteger(age) || age < 18 || age > 100 || !Number.isFinite(weight) || weight < 25 || weight > 350 ||
        !Number.isFinite(height) || height < 120 || height > 230 || !factor || !['homme','femme','autre'].includes(p.sex)) return null;
    const sexOffset = p.sex === 'homme' ? 5 : p.sex === 'femme' ? -161 : -78;
    const bmr = 10 * weight + 6.25 * height - 5 * age + sexOffset;
    const maintenance = bmr * factor;
    const adjustment = p.nutritionGoal === 'prise' ? 250 : p.nutritionGoal === 'perte' ? -250 : 0;
    const calories = Math.round(maintenance + adjustment);
    const protein = Math.round(weight * (p.nutritionGoal === 'maintien' ? 1.6 : 1.8));
    const fat = Math.round(weight * 0.8);
    const carbs = Math.max(0, Math.round((calories - protein * 4 - fat * 9) / 4));
    const fiber = Math.round(calories / 1000 * 14);
    return {
      bmr:Math.round(bmr), maintenance:Math.round(maintenance), calories,
      protein, carbs, fat, fiber, waterLitres:Math.round(weight * 0.035 * 10) / 10,
      activity:activityLabels[p.activity], goal:goalLabels[p.nutritionGoal] || goalLabels.maintien,
      sexNote:p.sex === 'autre' ? 'Calcul basé sur la moyenne des deux constantes de la formule.' : ''
    };
  }
  window.AscensionNutritionTargets = {calculate:calculateNutritionTargets};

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
    if (profile.sex) parts.push(profile.sex === 'homme' ? 'Homme' : profile.sex === 'femme' ? 'Femme' : 'Autre / moyenne estimative');
    if (profile.weight) parts.push(String(profile.weight).replace('.', ',') + ' kg');
    if (profile.height) parts.push(profile.height + ' cm');
    if (profile.activity) parts.push(activityLabels[profile.activity] || 'Activité renseignée');
    if (profile.trainingGoal) parts.push('Entraînement : ' + profile.trainingGoal);
    if (profile.nutritionGoal) parts.push('Objectif : ' + (goalLabels[profile.nutritionGoal] || goalLabels.maintien));
    const summary = $('nutritionProfileSummary');
    if (summary) summary.textContent = parts.length ? parts.join(' · ') : 'Profil non renseigné';
    renderEstimate();
  }

  function currentFormProfile() {
    const form = $('nutritionProfileForm');
    if (!form) return profile;
    const data = new FormData(form);
    return {
      age:data.get('age'), weight:data.get('weight'), height:data.get('height'),
      sex:data.get('sex'), activity:data.get('activity'),
      trainingGoal:data.get('trainingGoal'), nutritionGoal:data.get('nutritionGoal') || 'maintien'
    };
  }

  function renderEstimate() {
    const container = $('nutritionEnergyResult');
    if (!container) return;
    const current = currentFormProfile();
    const age = Number(current.age);
    const weight = Number(String(current.weight || '').replace(',', '.'));
    const height = Number(current.height);
    if (age && age < 18) {
      container.innerHTML = '<p class="nutrition-estimate-note">Cette estimation est conçue pour les adultes. Pour un mineur, les besoins doivent être évalués avec un professionnel de santé.</p>';
      return;
    }
    const result = calculateNutritionTargets(current);
    if (!result) {
      container.innerHTML = '<p class="nutrition-estimate-note">Renseigne ton âge, ton poids, ta taille, ton sexe et ton niveau d’activité pour calculer tes besoins journaliers.</p>';
      return;
    }
    const n = value => Math.round(value).toLocaleString('fr-FR');
    container.innerHTML = [
      '<div class="nutrition-estimate-main"><span>Objectif calorique quotidien estimé</span><strong>' + n(result.calories) + ' kcal</strong><span>' + result.goal + ' · activité ' + result.activity.toLowerCase() + '</span></div>',
      '<div class="nutrition-estimate-grid">',
      '<div><b>' + n(result.bmr) + ' kcal</b><span>Métabolisme de base estimé</span></div>',
      '<div><b>' + n(result.maintenance) + ' kcal</b><span>Maintien estimé</span></div>',
      '<div><b>' + n(result.protein) + ' g</b><span>Protéines / jour</span></div>',
      '<div><b>' + n(result.carbs) + ' g</b><span>Glucides / jour</span></div>',
      '<div><b>' + n(result.fat) + ' g</b><span>Lipides / jour</span></div>',
      '<div><b>' + n(result.fiber) + ' g</b><span>Fibres / jour</span></div>',
      '</div>',
      '<p class="nutrition-estimate-note">Formule de Mifflin-St Jeor × coefficient d’activité. La prise ou la perte utilise un ajustement initial de 250 kcal/jour ; observe l’évolution sur plusieurs semaines et ajuste si besoin. Ce chiffre reste une estimation.</p>',
      result.sexNote ? '<p class="nutrition-estimate-note">' + result.sexNote + '</p>' : ''
    ].join('');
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
      form.addEventListener('input', renderEstimate);
      form.addEventListener('change', renderEstimate);
      form.addEventListener('submit', event => {
        event.preventDefault();
        const data = new FormData(form);
        const age = Number(data.get('age'));
        const weight = Number(String(data.get('weight') || '').replace(',', '.'));
        const height = Number(data.get('height'));
        if (!Number.isInteger(age) || age < 18 || age > 100) { alert('Pour ce calculateur, l’âge doit être compris entre 18 et 100 ans.'); $('nutritionAge').focus(); return; }
        if (!Number.isFinite(weight) || weight < 25 || weight > 350) { alert('Vérifie le poids saisi.'); $('nutritionWeight').focus(); return; }
        if (!Number.isFinite(height) || height < 120 || height > 230) { alert('Vérifie la taille saisie.'); $('nutritionHeight').focus(); return; }
        if (!['homme','femme','autre'].includes(String(data.get('sex') || ''))) { alert('Choisis une option pour le calcul.'); $('nutritionSex').focus(); return; }
        if (!activityFactors[String(data.get('activity') || '')]) { alert('Choisis ton niveau d’activité.'); $('nutritionActivity').focus(); return; }
        Object.assign(profile, {
          age:String(age), weight:String(weight), height:String(height),
          sex:String(data.get('sex')), activity:String(data.get('activity')),
          trainingGoal:String(data.get('trainingGoal') || ''),
          nutritionGoal:String(data.get('nutritionGoal') || 'maintien')
        });
        try { localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); }
        catch (_) { alert('Impossible d’enregistrer le profil sur cet appareil.'); return; }
        showProfile();
        document.dispatchEvent(new CustomEvent('ascension:nutrition-profile-updated'));
        alert('Profil enregistré et objectifs nutritionnels calculés.');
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
        const journal = read(JOURNAL_KEY, {version:2,meals:[],water:{},recovery:{},waterUnit:'ml',waterGoalMl:2000});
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
            version:2, meals:imported.meals, water:imported.water,
            waterUnit:imported.waterUnit || 'ml', waterGoalMl:imported.waterGoalMl || 2000,
            recovery:imported.recovery
          };
          localStorage.setItem(JOURNAL_KEY, JSON.stringify(journal));
          if (imported.profile && typeof imported.profile === 'object') {
            Object.assign(profile, blankProfile, imported.profile);
            if (!['maintien','prise','perte'].includes(profile.nutritionGoal)) profile.nutritionGoal = 'maintien';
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
    if (event.target.closest('[data-view="nutrition"]')) setTimeout(() => { showProfile(); showFoods(); renderEstimate(); }, 0);
  });
  document.addEventListener('ascension:nutrition-profile-updated', () => {
    document.dispatchEvent(new CustomEvent('ascension:nutrition-targets-changed'));
  });
})();