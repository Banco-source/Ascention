import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.argv[2] || '.');
const htmlPath = path.join(root, 'index.html');
const nutritionScript = path.resolve('scripts/ascension-nutrition-final.js');
const profileScript = path.resolve('scripts/ascension-profile-final.js');
if (!fs.existsSync(htmlPath) || !fs.existsSync(nutritionScript) || !fs.existsSync(profileScript)) throw new Error('Fichiers Nutrition introuvables.');
let html = fs.readFileSync(htmlPath, 'utf8');

function removeElement(start, endTag) {
  const startAt = html.indexOf(start);
  if (startAt < 0) return;
  const endAt = html.indexOf(endTag, startAt);
  if (endAt < 0) throw new Error('Balise de fermeture introuvable pour ' + start);
  html = html.slice(0, startAt) + html.slice(endAt + endTag.length);
}
removeElement('<article class="panel nutrition-calorie-card">', '</article>');

const calorieLabel = '<label class="field-label" for="nutritionCalories">';
const calorieStart = html.indexOf(calorieLabel);
if (calorieStart >= 0) {
  const inputStart = html.indexOf('<input class="text-input" id="nutritionCalories"', calorieStart);
  if (inputStart < 0) throw new Error('Champ calories mal formé.');
  const inputEnd = html.indexOf('>', inputStart);
  if (inputEnd < 0) throw new Error('Fin du champ calories introuvable.');
  html = html.slice(0, calorieStart) + html.slice(inputEnd + 1);
}

const profileMarkup = [
'        <article class="panel nutrition-profile-panel">',
'          <div class="panel-head"><div><span class="eyebrow">PROFIL SPORTIF</span><h3>Mes informations</h3></div><span class="nutrition-symbol">◎</span></div>',
'          <form id="nutritionProfileForm" class="nutrition-profile-form">',
'            <label class="profile-field"><span>Âge (ans)</span><input class="text-input" id="nutritionAge" name="age" type="number" min="13" max="100" step="1" placeholder="Ex. 20" required></label>',
'            <label class="profile-field"><span>Sexe</span><select class="text-input" id="nutritionSex" name="sex"><option value="">Non renseigné</option><option value="homme">Homme</option><option value="femme">Femme</option><option value="autre">Autre / préfère ne pas préciser</option></select></label>',
'            <label class="profile-field"><span>Poids actuel (kg)</span><input class="text-input" id="nutritionWeight" name="weight" type="number" min="25" max="350" step="0.1" placeholder="Ex. 70" required></label>',
'            <label class="profile-field"><span>Taille (cm)</span><input class="text-input" id="nutritionHeight" name="height" type="number" min="120" max="230" step="1" placeholder="Ex. 175" required></label>',
'            <label class="profile-field"><span>Activité</span><select class="text-input" id="nutritionActivity" name="activity"><option value="">Non renseignée</option><option value="faible">Faible</option><option value="leger">Légère</option><option value="modere">Modérée</option><option value="eleve">Élevée</option></select></label>',
'            <label class="profile-field"><span>Objectif sportif</span><select class="text-input" id="nutritionTrainingGoal" name="trainingGoal"><option value="">Non renseigné</option><option value="force">Force</option><option value="endurance">Endurance</option><option value="regularite">Régularité</option><option value="mobilite">Mobilité</option></select></label>',
'            <button class="primary-btn full profile-submit" type="submit">Enregistrer mon profil</button>',
'          </form>',
'          <p id="nutritionProfileSummary" class="nutrition-profile-summary">Profil non renseigné</p>',
'          <p class="nutrition-profile-footnote">Profil enregistré localement. Le poids sert au suivi sportif, sans cible de perte de poids ni quota alimentaire automatique.</p>',
'        </article>'
].join('\n');

if (!html.includes('id="view-nutrition"')) throw new Error('Section Nutrition introuvable.');
if (!html.includes('id="nutritionProfileForm"')) {
  const anchor = '        <div class="nutrition-grid">';
  if (!html.includes(anchor)) throw new Error('Point d’insertion du profil introuvable.');
  html = html.replace(anchor, profileMarkup + '\n' + anchor);
}

const mealOld = '<input class="text-input" id="nutritionMeal" maxlength="140" placeholder="Ex. pâtes, légumes et œufs" required>';
if (html.includes(mealOld) && !html.includes('id="nutritionFoodSuggestions"')) {
  html = html.replace(mealOld, '<input class="text-input" id="nutritionMeal" list="nutritionFoodSuggestions" maxlength="140" placeholder="Ex. pâtes, légumes et œufs" required><datalist id="nutritionFoodSuggestions"></datalist>');
}
const checks = '<div class="nutrition-checks"><label><input id="nutritionProtein" type="checkbox"> Source de protéines</label><label><input id="nutritionFiber" type="checkbox"> Aliment riche en fibres</label></div>';
if (!html.includes('id="nutritionProtein"')) {
  const suggestionEnd = '<datalist id="nutritionFoodSuggestions"></datalist>';
  if (!html.includes(suggestionEnd)) throw new Error('Champ repas introuvable pour les repères protéines/fibres.');
  html = html.replace(suggestionEnd, suggestionEnd + '\n' + checks);
}
const rememberAnchor = checks;
if (html.includes(rememberAnchor) && !html.includes('id="nutritionRememberFood"')) {
  html = html.replace(rememberAnchor, rememberAnchor + '\n<label class="nutrition-remember-food"><input id="nutritionRememberFood" type="checkbox"> Mémoriser cet aliment dans mes suggestions</label>');
}

// Convert the old glass counter into explicit 25 cl / 50 cl actions and a litre display.
if (!html.includes('id="nutritionWaterPlus25"')) {
  const waterStart = '<p class="muted small">Verres bus</p>';
  const waterEnd = '<div class="nutrition-divider"></div>';
  const startAt = html.indexOf(waterStart);
  const endAt = startAt < 0 ? -1 : html.indexOf(waterEnd, startAt);
  if (startAt < 0 || endAt < 0) throw new Error('Ancien compteur d’eau introuvable.');
  const waterMarkup = [
    '<div class="water-total"><strong id="nutritionWaterLitres">0,00 L</strong><span id="nutritionWaterMl">0 ml enregistrés</span></div>',
    '<div class="water-actions"><button class="secondary-btn" id="nutritionWaterMinus25" type="button">− 25 cl</button><button class="secondary-btn" id="nutritionWaterPlus25" type="button">+ 25 cl</button><button class="primary-btn" id="nutritionWaterPlus50" type="button">+ 50 cl</button></div>',
    '<label class="field-label" for="nutritionWaterGoal">Repère personnel (litres)</label><input class="text-input" id="nutritionWaterGoal" type="number" min="0.25" max="6" step="0.25" value="2">',
    '<div class="nutrition-progress-track"><i id="nutritionWaterProgress"></i></div><div class="water-caption" id="nutritionWaterCaption">0 % du repère</div>'
  ].join('\n');
  html = html.slice(0, startAt) + waterMarkup + '\n            ' + html.slice(endAt);
}

// Add the daily food-balance progress bars when building from the clean source archive.
if (!html.includes('id="nutritionProteinProgress"')) {
  const historyAnchor = '        <article class="panel nutrition-history-panel">';
  if (!html.includes(historyAnchor)) throw new Error('Bloc historique Nutrition introuvable.');
  const progressCard = [
    '        <article class="panel nutrition-progress-panel">',
    '          <div class="panel-head"><div><span class="eyebrow">REPÈRES DU JOUR</span><h3>Équilibre des repas</h3></div></div>',
    '          <div class="nutrition-progress-item"><div class="row"><b>Repas avec source de protéines</b><span id="nutritionProteinCount" class="muted small">0 / 0</span></div><div class="nutrition-progress-track"><i id="nutritionProteinProgress"></i></div></div>',
    '          <div class="nutrition-progress-item"><div class="row"><b>Repas avec aliment riche en fibres</b><span id="nutritionFiberCount" class="muted small">0 / 0</span></div><div class="nutrition-progress-track"><i id="nutritionFiberProgress"></i></div></div>',
    '          <p class="muted small">Repères visuels basés sur les repas cochés, sans quota chiffré.</p>',
    '        </article>'
  ].join('\n');
  html = html.replace(historyAnchor, progressCard + '\n' + historyAnchor);
}

const styleLines = [
'<style id="ascension-profile-final-styles">',
'.nutrition-profile-panel{margin-bottom:18px}',
'.nutrition-profile-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px;margin-top:14px}',
'.profile-field{display:grid;gap:6px;color:var(--muted);font-size:11px;font-weight:650}',
'.profile-field .text-input{width:100%;min-width:0}',
'.profile-submit{grid-column:1/-1;margin-top:3px}',
'.nutrition-profile-summary{margin:12px 0 0;padding:10px 12px;border:1px solid var(--line);border-radius:10px;color:var(--text);font-size:12px;line-height:1.55}',
'.nutrition-profile-footnote{margin:9px 0 0;color:var(--muted);font-size:10px;line-height:1.5}',
'.nutrition-checks{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0}',
'.nutrition-checks label{display:flex;align-items:center;gap:8px;padding:10px;border:1px solid var(--line);border-radius:10px;color:var(--muted);font-size:12px}',
'.nutrition-checks input,.nutrition-remember-food input{width:16px;height:16px;accent-color:var(--accent)}',
'.nutrition-remember-food{display:flex;align-items:center;gap:8px;color:var(--muted);font-size:11px;margin:5px 0}',
'.water-total{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin:16px 0}',
'.water-total strong{font-size:clamp(34px,6vw,46px);font-weight:900;line-height:1}',
'.water-total span{font-size:10px;color:var(--muted);text-align:right}',
'.water-actions{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin:12px 0 16px}',
'.water-actions button{padding:10px 3px;font-size:12px;white-space:nowrap}',
'.nutrition-progress-track{height:10px;border-radius:20px;overflow:hidden;background:var(--line);margin:8px 0}',
'.nutrition-progress-track i{display:block;width:0;height:100%;border-radius:20px;background:var(--accent2);transition:width .2s}',
'#nutritionWaterProgress{background:#5b9df5}',
'.nutrition-progress-panel{margin-bottom:18px}.nutrition-progress-item{margin-top:16px}.nutrition-progress-item b{font-size:12px}',
'@media(max-width:600px){.nutrition-profile-form{grid-template-columns:1fr}.profile-submit{grid-column:auto}.nutrition-checks{grid-template-columns:1fr}.water-actions button{font-size:11px}}',
'</style>'
];
const styles = styleLines.join('\n');
if (!html.includes('id="ascension-profile-final-styles"')) html = html.replace('</head>', styles + '\n</head>');

html = html.replace(/<script id="ascension-nutrition-script">[\s\S]*?<\/script>/, '');
html = html.replace('<script src="/ascension-nutrition-final.js"></script>', '');
html = html.replace('<script src="/ascension-profile-final.js"></script>', '');
html = html.replace('</body>', '<script src="/ascension-nutrition-final.js"></script>\n<script src="/ascension-profile-final.js"></script>\n</body>');

const required = [
  'nutritionProfileForm','nutritionAge','nutritionWeight','nutritionHeight','nutritionSex',
  'nutritionActivity','nutritionTrainingGoal','nutritionWaterLitres','nutritionWaterGoal',
  'nutritionWaterMinus25','nutritionWaterPlus25','nutritionWaterPlus50',
  'nutritionProtein','nutritionFiber','nutritionProteinProgress','nutritionFiberProgress',
  'nutritionFoodSuggestions','nutritionRememberFood','nutritionExport','nutritionImport'
];
for (const id of required) if (!html.includes('id="' + id + '"')) throw new Error('Élément manquant : ' + id);
for (const forbidden of ['nutritionCalorieTotal','nutritionCalories','nutritionProfileTarget']) {
  if (html.includes(forbidden)) throw new Error('Un ancien compteur/cible énergétique est encore présent.');
}

const publicDir = path.join(root, 'public');
fs.mkdirSync(publicDir, {recursive:true});
fs.copyFileSync(nutritionScript, path.join(publicDir, 'ascension-nutrition-final.js'));
fs.copyFileSync(profileScript, path.join(publicDir, 'ascension-profile-final.js'));
fs.writeFileSync(htmlPath, html);
console.log('Profil sportif, journal, suggestions et repères hydratation fusionnés.');
