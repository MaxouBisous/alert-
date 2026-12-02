# Alerte Lycée

Système d'alerte pour établissement scolaire : seul le proviseur (mot de passe) déclenche ; tous les appareils (PC, mobiles, projecteurs) passent en alerte en temps réel. Nombre d'appareils illimité.

## Lancer
    PROVISEUR_PASSWORD="UnMotDePasseLong" node server.js      # http://localhost:3000
Variables : `PORT`, `PROVISEUR_PASSWORD` (obligatoire, 8+ car.), `SECRET` (optionnel, fixe les sessions), `DATA_FILE`.

## Mettre en ligne
- **Docker** : `docker build -t alerte . && docker run -p 3000:3000 -e PROVISEUR_PASSWORD=... -v alerte-data:/data alerte`
- **Render / Railway / Fly.io / VPS** : service Node, commande `node server.js`, disque persistant pour `DATA_FILE`.
- Servir **en HTTPS** (obligatoire pour l'installation en appli et l'écran toujours allumé). Prévoir un nom de domaine (ex. alerte.lycee-xxx.fr).

## Utilisation
1. Chaque PC/téléphone/projecteur ouvre l'adresse ; « Renommer » (ex. Salle 102) ; sur mobile : *Ajouter à l'écran d'accueil*.
2. Projecteurs : « Mode projecteur » (ou `https://…/#projecteur`).
3. Proviseur : « Espace proviseur » → mot de passe → choisir le type → maintenir 2 s.
4. Utiliser « Exercice » pour les simulations.

## Limites à connaître (importantes pour la vente)
- Les appareils reçoivent l'alerte tant que la page est ouverte et connectée ; pas de push appli fermée (nécessite une appli native).
- Si le serveur ou le réseau tombe, un bandeau l'indique : conserver sirène/téléphone comme moyen principal.
- Outil complémentaire au PPMS, pas un remplacement des dispositifs officiels. Faire valider par le chef d'établissement/la collectivité, tester régulièrement, prévoir RGPD (aucune donnée personnelle collectée ici, seulement des noms d'appareils).
