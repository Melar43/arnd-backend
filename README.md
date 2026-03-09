# ARND Solutions — Backend

Backend complet pour la gestion des demandes DCE.
**Stack** : Node.js · Express · SQLite · Nodemailer

---

## 🚀 Déploiement sur Railway (gratuit)

### Étape 1 — Préparer le projet

1. Crée un compte sur [railway.app](https://railway.app)
2. Installe Git sur ton ordinateur si ce n'est pas fait
3. Place tous les fichiers de ce dossier dans un nouveau dossier sur ton ordinateur

### Étape 2 — Créer le dépôt GitHub

```bash
# Dans le dossier du projet
git init
git add .
git commit -m "Initial commit ARND backend"
```

Crée un nouveau dépôt sur [github.com](https://github.com) et pousse ton code :

```bash
git remote add origin https://github.com/TON_COMPTE/arnd-backend.git
git push -u origin main
```

### Étape 3 — Déployer sur Railway

1. Sur Railway, clique **New Project → Deploy from GitHub repo**
2. Sélectionne ton dépôt `arnd-backend`
3. Railway détecte automatiquement le projet Node.js et le déploie

### Étape 4 — Configurer les variables d'environnement

Dans Railway → ton projet → onglet **Variables**, ajoute :

| Variable       | Valeur                          |
|----------------|---------------------------------|
| `SMTP_HOST`    | `smtp.gmail.com`                |
| `SMTP_PORT`    | `587`                           |
| `SMTP_USER`    | `ton.email@gmail.com`           |
| `SMTP_PASS`    | `xxxx xxxx xxxx xxxx` (mot de passe d'application Google) |
| `ARND_EMAIL`   | `contact@arnd-solutions.fr`     |
| `ADMIN_USER`   | `admin`                         |
| `ADMIN_PASS`   | `un-mot-de-passe-solide`        |
| `FRONTEND_URL` | `*` (ou l'URL de ton frontend)  |

### Étape 5 — Récupérer l'URL de ton backend

Railway te donne une URL du type :
`https://arnd-backend-production.up.railway.app`

**Note cette URL** — tu en auras besoin pour connecter le frontend.

---

## 📧 Configurer Gmail

1. Va sur [myaccount.google.com](https://myaccount.google.com)
2. **Sécurité → Connexion à Google → Mots de passe des applications**
3. Génère un mot de passe pour "Mail"
4. Utilise ce mot de passe (16 caractères) comme `SMTP_PASS`

---

## 🔧 Utilisation en local (développement)

```bash
# Installer les dépendances
npm install

# Copier le fichier d'environnement
cp .env.example .env
# Remplir les valeurs dans .env

# Démarrer en mode développement
npm run dev

# Accéder à l'admin
# http://localhost:3000/admin
```

---

## 📡 Endpoints API

| Méthode | Route                        | Description                        | Auth     |
|---------|------------------------------|------------------------------------|----------|
| `POST`  | `/api/demande`               | Soumettre une nouvelle demande     | Public   |
| `GET`   | `/api/health`                | Vérifier que le serveur fonctionne | Public   |
| `GET`   | `/admin`                     | Interface admin                    | ✅ Admin |
| `GET`   | `/api/admin/demandes`        | Lister toutes les demandes         | ✅ Admin |
| `GET`   | `/api/admin/demandes/:id`    | Détail d'une demande               | ✅ Admin |
| `PATCH` | `/api/admin/demandes/:id`    | Mettre à jour statut/devis/notes   | ✅ Admin |
| `DELETE`| `/api/admin/demandes/:id`    | Supprimer une demande              | ✅ Admin |
| `GET`   | `/api/admin/stats`           | Statistiques globales              | ✅ Admin |

---

## 🗂️ Structure du projet

```
arnd-backend/
├── server.js        ← Serveur principal Express
├── database.js      ← Base de données SQLite
├── mailer.js        ← Envoi d'emails (Nodemailer)
├── package.json     ← Dépendances
├── .env.example     ← Variables d'environnement (modèle)
├── data/            ← Créé automatiquement au démarrage
│   ├── arnd.db      ← Base de données SQLite
│   └── uploads/     ← Fichiers joints par les clients
└── public/
    └── admin.html   ← Interface d'administration
```

---

## 🔒 Persistance des données sur Railway

Railway propose un **volume persistant** pour conserver la base SQLite entre les redémarrages.

Dans Railway → ton service → **Volumes** :
- Mount path : `/app/data`
- Cela assure que `data/arnd.db` n'est pas effacé à chaque déploiement

---

## 🌐 Connecter le frontend

Dans le fichier `arnd-formulaire.html`, remplace :
```js
const API_URL = 'https://arnd-backend-production.up.railway.app';
```
par l'URL réelle de ton déploiement Railway.
