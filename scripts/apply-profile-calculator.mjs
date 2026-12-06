import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(process.argv[2] || '.');
const htmlPath = path.join(root, 'index.html');
if (!fs.existsSync(htmlPath)) throw new Error('index.html introuvable dans ' + root);
let html = fs.readFileSync(htmlPath, 'utf8');
if (html.includes('id="nutritionProfileForm"')) { console.log('Profil déjà présent.'); process.exit(0); }
const anchor = '<article class="panel nutrition-calorie-card">';
if (!html.includes(anchor)) throw new Error('Module nutrition introuvable.');
const markup = [
'        <article class="panel nutrition-profile-panel">',
'          <div class="panel-head"><div><span class="eyebrow">PROFIL</span><h3>Profil & objectif</h3></div><span class="nutrition-symbol">◎</span></div>',
'          <form id="nutritionProfileForm" class="nutrition-profile-form">',
'            <label class="profile-field"><span>Naissance</span><input class="text-input" name="birthDate" type="date" required></label>',
'            <label class="profile-field"><span>Sexe pour la formule</span><select class="text-input" name="sex" required><option value="">Choisir</option><option value="female">Femme</option><option value="male">Homme</option></select></label>',
'            <label class="profile-field"><span>Poids actuel (kg)</span><input class="text-input" name="weight" type="number" min="25" max="350" step="0.1" placeholder="Ex. 70" required></label>',
'            <label class="profile-field"><span>Taille (cm)</span><input class="text-input" name="height" type="number" min="120" max="230" step="1" placeholder="Ex. 175" required></label>',
'            <label class="profile-field"><span>Activité quotidienne</span><select class="text-input" name="activity" required><option value="">Choisir</option><option value="1.2">Faible · assis la plupart du temps</option><option value="1.375">Légère · 1 à 3 séances/semaine</option><option value="1.55">Modérée · 3 à 5 séances/semaine</option><option value="1.725">Élevée · 6 à 7 séances/semaine</option><option value="1.9">Très élevée · activité physique intense</option></select></label>',
'            <label class="profile-field"><span>Poids objectif (kg, facultatif)</span><input class="text-input" name="targetWeight" type="number" min="25" max="350" step="0.1" placeholder="Vide = maintien"></label>',
'            <button class="primary-btn full profile-submit" type="submit">Calculer mon estimation</button>',
'          </form>',
'          <div id="nutritionProfileResult" class="nutrition-profile-result" role="status" aria-live="polite"><span class="eyebrow">ESTIMATION QUOTIDIENNE</span><p class="nutrition-profile-placeholder">Renseigne ton profil pour afficher l’estimation.</p></div>',
'          <p class="nutrition-profile-footnote">Formule de Mifflin-St Jeor. Résultat indicatif, conservé sur cet appareil.</p>',
'        </article>'
].join('\n');
html = html.replace(anchor, markup + '\n        ' + anchor);
const styles = '<style id="ascension-profile-calculator-styles">' +
'.nutrition-profile-panel{margin-bottom:18px}.nutrition-profile-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:15px}' +
'.profile-field{display:grid;gap:6px;color:var(--muted);font-size:11px;font-weight:650}.profile-field .text-input{width:100%;min-width:0}.profile-submit{grid-column:1/-1;margin-top:3px}' +
'.nutrition-profile-result{margin-top:16px;padding:15px;border:1px solid var(--line);border-radius:12px;background:var(--panel-soft,#ffffff08)}' +
'.nutrition-profile-placeholder,.nutrition-profile-warning{margin:8px 0 0;color:var(--muted);font-size:12px;line-height:1.5}' +
'.nutrition-profile-main{display:flex;align-items:baseline;gap:8px;margin:6px 0 12px}.nutrition-profile-main strong{font-size:clamp(34px,6vw,46px);line-height:1;font-weight:900;font-variant-numeric:tabular-nums}.nutrition-profile-main span{color:var(--muted);font-size:11px}' +
'.nutrition-profile-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.nutrition-profile-stat{padding:10px;border-radius:9px;background:var(--panel,#ffffff08)}.nutrition-profile-stat span{display:block;color:var(--muted);font-size:10px}.nutrition-profile-stat strong{display:block;margin-top:4px;font-size:17px;font-variant-numeric:tabular-nums}' +
'.nutrition-profile-footnote{margin:10px 0 0;color:var(--muted);font-size:10px;line-height:1.55}@media(max-width:600px){.nutrition-profile-form{grid-template-columns:1fr}.profile-submit{grid-column:auto}}' +
'</style>';
html = html.replace('</head>', styles + '\n</head>');
const script = '<script id="ascension-profile-calculator-script">\\n' +
'(() => {\\n' +
'  "use strict";\\n' +
'  const KEY = "ascension.profile.v1";\\n' +
'  const form = document.getElementById("nutritionProfileForm");\\n' +
'  const result = document.getElementById("nutritionProfileResult");\\n' +
'  if (!form || !result || form.dataset.ready === "1") return;\\n' +
'  form.dataset.ready = "1";\\n' +
'  const readProfile = () => { try { return JSON.parse(localStorage.getItem(KEY) || "null") || {}; } catch (_) { return {}; } };\\n' +
'  const initial = readProfile();\\n' +
'  for (const [name, value] of Object.entries(initial)) if (form.elements[name] && value !== null && value !== undefined) form.elements[name].value = String(value);\\n' +
'  const ageFromDate = (birthDate) => {\\n' +
'    const birth = new Date(birthDate + "T00:00:00"); if (!birthDate || Number.isNaN(birth.getTime())) return null;\\n' +
'    const now = new Date(); let age = now.getFullYear() - birth.getFullYear();\\n' +
'    if (now.getMonth() < birth.getMonth() || (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate())) age--; return age;\\n' +
'  };\\n' +
'  const showMessage = (message) => { result.innerHTML = \'<span class="eyebrow">ESTIMATION QUOTIDIENNE</span><p class="nutrition-profile-warning"></p>\'; result.querySelector(".nutrition-profile-warning").textContent = message; };\\n' +
'  const calculate = (p) => {\\n' +
'    const age = ageFromDate(p.birthDate), weight = Number(p.weight), height = Number(p.height), activity = Number(p.activity);\\n' +
'    const targetWeight = p.targetWeight === "" || p.targetWeight === undefined ? null : Number(p.targetWeight);\\n' +
'    if (age === null || age < 18 || age > 100) { showMessage("Cette formule est conçue pour les adultes de 18 ans et plus."); return; }\\n' +
'    if (!Number.isFinite(weight) || weight < 25 || weight > 350 || !Number.isFinite(height) || height < 120 || height > 230 || ![1.2,1.375,1.55,1.725,1.9].includes(activity) || !["female","male"].includes(p.sex)) { showMessage("Vérifie les champs du profil pour obtenir une estimation."); return; }\\n' +
'    if (targetWeight !== null && (!Number.isFinite(targetWeight) || targetWeight < 25 || targetWeight > 350)) { showMessage("Vérifie le poids objectif saisi."); return; }\\n' +
'    const bmr = 10 * weight + 6.25 * height - 5 * age + (p.sex === "male" ? 5 : -161);\\n' +
'    const maintenance = Math.round((bmr * activity) / 10) * 10; let adjustment = 0, label = "Maintien";\\n' +
'    if (targetWeight !== null && targetWeight > weight + 0.2) { adjustment = 200; label = "Prise progressive"; } else if (targetWeight !== null && targetWeight < weight - 0.2) { adjustment = -200; label = "Perte progressive"; }\\n' +
'    const target = Math.round((maintenance + adjustment) / 10) * 10;\\n' +
'    result.innerHTML = \'<span class="eyebrow">ESTIMATION QUOTIDIENNE · \' + label.toUpperCase() + \'</span><div class="nutrition-profile-main"><strong id="nutritionProfileTarget"></strong><span>kcal / jour estimées</span></div><div class="nutrition-profile-stats"><div class="nutrition-profile-stat"><span>Dépense de maintien estimée</span><strong id="nutritionProfileMaintenance"></strong></div><div class="nutrition-profile-stat"><span>Métabolisme au repos estimé</span><strong id="nutritionProfileBmr"></strong></div></div><p class="nutrition-profile-warning">Estimation indicative, à confronter à l’évolution réelle et au ressenti. Ce n’est pas une mesure médicale.</p>\';\\n' +
'    const fmt = n => Math.round(n).toLocaleString("fr-FR") + " kcal";\\n' +
'    document.getElementById("nutritionProfileTarget").textContent = fmt(target); document.getElementById("nutritionProfileMaintenance").textContent = fmt(maintenance); document.getElementById("nutritionProfileBmr").textContent = fmt(bmr);\\n' +
'  };\\n' +
'  form.addEventListener("submit", event => { event.preventDefault(); const p = Object.fromEntries(new FormData(form).entries()); const age = ageFromDate(p.birthDate); if (age === null || age < 18 || age > 100) { showMessage("La formule adulte ne s’applique qu’à partir de 18 ans."); return; } try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (_) { showMessage("Impossible d’enregistrer le profil sur cet appareil."); return; } calculate(p); });\\n' +
'  if (initial.birthDate && initial.weight && initial.height && initial.activity && initial.sex) calculate(initial);\\n' +
'})();\\n' +
'</script>';
html = html.replace('</body>', script + '\n</body>');
fs.writeFileSync(htmlPath, html);
console.log('Profil et estimation énergétique ajoutés au module Nutrition.');
