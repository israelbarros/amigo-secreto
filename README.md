# 🎅 Amigo Secreto

Application web locale de **tirage de cadeaux secret**, destinée à une famille.
Simple, élégante, joyeuse et entièrement en français.

Fonctionnalités :

- Ajout des participants (prénom, nom, e-mail).
- Création/suppression de liens de couple.
- Lancement du tirage avec contraintes (pas d’auto-attribution, pas de couple mutuel).
- Envoi d’un e-mail individuel par participant via **EmailJS**.
- Suivi des statuts d’envoi : en attente, envoyé, échec, à renvoyer.
- Mode simulation intégré.

## Prérequis

- Un navigateur web moderne (Chrome, Firefox, Safari, Edge).
- Python 3 pour servir l’application localement.

## Installation

1. Télécharger / extraire le projet.
2. Copier `config.example.js` vers `config.js`.
3. Éditer `config.js` avec vos identifiants EmailJS (voir ci-dessous).

## Lancement local

```bash
python3 -m http.server 8000
```

Puis ouvrir : <http://localhost:8000>

## Configuration de l’envoi réel (EmailJS)

L’application charge le SDK **EmailJS v4** depuis un CDN : une connexion Internet est nécessaire au moment de l’envoi.

### 1. Créer le service

1. Créer un compte sur [emailjs.com](https://www.emailjs.com).
2. **Email Services** → **Add New Service** → choisir Gmail (ou autre) et connecter le compte.
3. Noter le **Service ID** (ex. `service_abc123`).

### 2. Créer le template

1. **Email Templates** → **New Template**.
2. Nom : `amigo-secreto`.
3. Champ **To Email** : `{{email_destinataire}}`
4. **Subject** : `🎁 Ton ami secret est prêt !`
5. **Body** :

   ```
   Bonjour {{prenom_donneur}},

   Le tirage est terminé ! Cette année, tu offriras un cadeau à :

   🎁 {{prenom_destinataire}} {{nom_destinataire}}

   Garde le secret jusqu’au jour de l’échange et prépare une jolie surprise.

   Joyeux Noël !
   ```

6. Noter le **Template ID** (ex. `template_xyz789`).

### 3. Récupérer la clé publique

**Account** → **General** → **Public Key**.

### 4. Renseigner `config.js`

```js
export const EMAILJS_SERVICE_ID = "service_abc123";
export const EMAILJS_TEMPLATE_ID = "template_xyz789";
export const EMAILJS_PUBLIC_KEY = "votre_cle_publique";
```

`config.js` est ignoré par Git : vos identifiants ne seront jamais publiés.

### 5. Variables du template

| Variable | Contenu |
|---|---|
| `{{email_destinataire}}` | adresse e-mail du participant (champ **To Email**) |
| `{{prenom_donneur}}` | prénom de la personne qui offre le cadeau |
| `{{prenom_destinataire}}` | prénom de la personne à qui elle offre |
| `{{nom_destinataire}}` | nom de la personne à qui elle offre |

### 6. Tester

1. Ajoutez au moins 3 participants avec de vraies adresses (ou des adresses que vous contrôlez).
2. Faites le tirage puis **Envoyer les e-mails** → confirmez.
3. Le bandeau « Mode simulation » doit **disparaître** quand les trois identifiants sont renseignés.
4. Si un statut passe à **Échec** : vérifiez le Service ID, le Template ID, la clé publique, la connexion du service Gmail, l’orthographe exacte des variables du template, et regardez les courriers indésirables.

## Utilisation

1. L’application s’ouvre directement sur l’écran **Participants**.
2. Ajouter les participants (prénom, nom, e-mail).
3. Pour former un couple : **cliquez sur un participant puis sur un autre** — une cordelette colorée les relie. Cliquez sur la cordelette pour supprimer le lien. Les personnes reliées ne pourront pas se tirer mutuellement.
4. **Continuer vers le tirage** puis **Lancer le tirage** → les dés roulent et le message de succès (ou d’impossible) s’affiche.
5. **Passer à l’envoi** → **Envoyer les e-mails** → confirmation demandée.
6. Suivre les statuts (en attente / envoyé / échec / à renvoyer).
7. **Renvoyer uniquement les échecs**.
8. **Effacer définitivement le tirage**.

## Version simple : un seul fichier HTML

Pour une utilisation « clique et ça marche » (par exemple si vous confiez la tablette/l’ordinateur à quelqu’un qui n’a pas Python), le projet propose **`amigo-secreto.html`** :

- Tout le CSS est **intégré** dans une balise `<style>`.
- Tout le JavaScript (algorithme de tirage + envoi EmailJS) est **intégré** dans un seul `<script>` classique (aucun module ES).
- Les identifiants EmailJS sont **pré-configurés** dans le fichier.
- Seuls les polices **Google Fonts** et le **SDK EmailJS** sont chargés depuis un CDN (connexion Internet requise).

**Pour l’utiliser :** double-cliquer sur `amigo-secreto.html` (ou l’ouvrir dans le navigateur). Aucun serveur local n’est nécessaire.

## Mode simulation

Si les identifiants EmailJS (`EMAILJS_PUBLIC_KEY`, `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID`) sont vides ou égaux à `VOTRE_CLE_PUBLIQUE`, l’application passe en **mode simulation** : aucun e-mail réel n’est envoyé, les envois sont simulés et un bandeau l’indique.

Dans la version **`amigo-secreto.html`** (fichier unique), les identifiants réels sont déjà injectés : l’envoi se fait directement via EmailJS.

## Dépannage

- L’application ne se charge pas : utiliser `python3 -m http.server 8000` (les modules ES ne fonctionnent pas via `file://`).
- Port 8000 occupé : changer de port et mettre à jour l’adresse dans le navigateur.

## Confidentialité et limites

Dans une application 100 % front-end, une personne technique ayant accès au navigateur de l’organisateur pourrait techniquement inspecter les données en mémoire ou les requêtes réseau.

Nous recommandons que l’organisateur soit une personne de confiance.
