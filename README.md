# Ascension — APK Android + cloud

Le dépôt contient le prototype Android d'Ascension et la compilation automatisée de l'APK.

## État du projet
- Projet Supabase existant : actif en région Europe.
- Tables, fonctions et règles RLS Ascension : déployées.
- L'application n'envoie au cloud que le pseudo, le rang global, les points hebdomadaires et l'appartenance aux groupes.
- Les charges, répétitions, chronos, mensurations et historiques détaillés restent sur le téléphone.
- La clé utilisée dans le workflow est une clé **Publishable** publique, prévue pour être embarquée dans une application cliente. Aucune clé `secret` ou `service_role` n'est utilisée.

## Une activation à faire dans Supabase
L'authentification anonyme doit être activée pour que l'application crée automatiquement un compte sur chaque téléphone :
1. Ouvre le tableau de bord Supabase du projet.
2. Va dans **Authentication → Sign In / Providers**.
3. Active **Anonymous Sign-Ins**.

Je ne peux pas modifier ce réglage d'authentification avec les actions de gestion de base de données disponibles. Le schéma SQL et les règles de sécurité sont déjà déployés.

## Télécharger l'APK
1. Ouvre l'onglet **Actions** du dépôt.
2. Sélectionne **Build Ascension Android APK**.
3. Attends que le workflow termine.
4. Dans la page de l'exécution, télécharge l'artefact **Ascension-Android-debug**.
5. Décompresse l'artefact : il contient `app-debug.apk`.

La compilation est relancée automatiquement après chaque push sur `main`. Il s'agit d'un APK debug installable pour test, pas d'une version signée pour le Play Store.

## Projet source
Le dossier Android complet se trouve dans `Ascension-2.0-Android-Cloud-source.zip`. Le schéma SQL de référence est également visible dans `supabase/schema.sql`.

## Confidentialité et compte anonyme
Les données d'entraînement détaillées restent locales. Les comptes anonymes sont liés à leur appareil : une désinstallation ou un changement de téléphone peut faire perdre l'accès au compte cloud. Une méthode de récupération/liaison de compte sera nécessaire avant un usage durable.


## Module Alimentation & récupération
La compilation complète ajoute un journal local des repas, un suivi souple de l'hydratation, un ressenti quotidien et une sauvegarde JSON dédiée. Ces notes restent sur l'appareil et ne sont pas envoyées à Supabase. Le module ne calcule pas de calories, de macronutriments ni d'objectif de poids.
