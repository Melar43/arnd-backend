// server.js — Serveur principal ARND Solutions
require('dotenv').config();

const express    = require('express');
const cors       = require('cors');
const helmet     = require('helmet');
const rateLimit  = require('express-rate-limit');
const multer     = require('multer');
const path       = require('path');
const fs         = require('fs');
const basicAuth  = require('express-basic-auth');

const db     = require('./database');
const mailer = require('./mailer');

const app  = express();
const PORT = process.env.PORT || 3000;

// ─── DOSSIER UPLOADS ─────────────────────────────────────
const uploadsDir = path.join(__dirname, 'data', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: uploadsDir,
  filename: (req, file, cb) => {
    const safeName = `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    cb(null, safeName);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 Mo
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.dwg', '.ifc', '.docx', '.xlsx', '.png', '.jpg', '.jpeg'];
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, allowed.includes(ext));
  }
});

// ─── MIDDLEWARES ─────────────────────────────────────────
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL || '*' }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rate limiting — 10 demandes/heure par IP
const demandeLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Trop de demandes. Réessayez dans une heure.' },
});

// Fichiers statiques publics
app.use(express.static(path.join(__dirname, 'public')));

// ─── MIDDLEWARE AUTH ADMIN ────────────────────────────────
const adminAuth = basicAuth({
  users: { [process.env.ADMIN_USER || 'admin']: process.env.ADMIN_PASS || 'arnd2025' },
  challenge: true,
  realm: 'ARND Admin',
});

// ─── ROUTES API ───────────────────────────────────────────

// POST /api/demande — Réception d'une nouvelle demande
app.post('/api/demande', demandeLimit, upload.array('fichiers', 10), async (req, res) => {
  try {
    const body = req.body;

    // Validation des champs obligatoires
    const required = ['client_nom', 'contact_nom', 'contact_email', 'projet_nom', 'projet_lieu'];
    for (const field of required) {
      if (!body[field]?.trim()) {
        return res.status(400).json({ success: false, error: `Champ requis manquant : ${field}` });
      }
    }

    // Validation email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(body.contact_email)) {
      return res.status(400).json({ success: false, error: 'Email invalide' });
    }

    // Noms des fichiers uploadés
    const fichiers = req.files ? req.files.map(f => f.originalname) : [];

    // Lots et pièces (envoyés en JSON depuis le frontend)
    let lots   = [];
    let pieces = [];
    try { lots   = JSON.parse(body.lots   || '[]'); } catch (_) {}
    try { pieces = JSON.parse(body.pieces || '[]'); } catch (_) {}

    if (lots.length === 0) {
      return res.status(400).json({ success: false, error: 'Sélectionnez au moins un lot' });
    }

    // Construction de l'objet demande
    const demande = {
      client_nom:     body.client_nom.trim(),
      contact_nom:    body.contact_nom.trim(),
      contact_email:  body.contact_email.trim().toLowerCase(),
      contact_tel:    body.contact_tel?.trim() || null,
      qualite:        body.qualite || null,
      projet_nom:     body.projet_nom.trim(),
      projet_lieu:    body.projet_lieu.trim(),
      type_batiment:  body.type_batiment || null,
      marche:         body.marche || null,
      surface:        parseFloat(body.surface) || null,
      niveaux:        parseInt(body.niveaux) || null,
      projet_notes:   body.projet_notes?.trim() || null,
      req_re2020:     body.req_re2020 === 'true' ? 1 : 0,
      req_pmr:        body.req_pmr    === 'true' ? 1 : 0,
      req_hqe:        body.req_hqe    === 'true' ? 1 : 0,
      req_acou:       body.req_acou   === 'true' ? 1 : 0,
      req_secu:       body.req_secu   === 'true' ? 1 : 0,
      niveau:         body.niveau  || 'Standard',
      delai:          body.delai   || 'Standard (5 jours ouvrés)',
      lots:           JSON.stringify(lots),
      pieces:         JSON.stringify(pieces),
      fichiers:       JSON.stringify(fichiers),
    };

    // Insertion en base
    const result = db.insertDemande.run(demande);
    demande.id = result.lastInsertRowid;

    // Envoi des emails (non bloquant pour la réponse)
    mailer.sendEmails(demande).then(errors => {
      if (errors.length > 0) console.warn('Emails non envoyés:', errors);
    });

    console.log(`✓ Nouvelle demande #${demande.id} — ${demande.client_nom} / ${demande.projet_nom}`);

    res.json({
      success: true,
      id: demande.id,
      message: 'Demande enregistrée. Vous recevrez un devis sous 2h ouvrées.'
    });

  } catch (err) {
    console.error('Erreur POST /api/demande:', err);
    res.status(500).json({ success: false, error: 'Erreur serveur. Veuillez réessayer.' });
  }
});

// GET /api/health — Vérification que le serveur tourne
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ─── ROUTES ADMIN (protégées) ─────────────────────────────

// GET /admin — Interface admin
app.get('/admin', adminAuth, (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// GET /api/admin/demandes — Liste toutes les demandes
app.get('/api/admin/demandes', adminAuth, (req, res) => {
  try {
    const demandes = db.getAllDemandes.all().map(d => ({
      ...d,
      lots:    JSON.parse(d.lots    || '[]'),
      pieces:  JSON.parse(d.pieces  || '[]'),
      fichiers: JSON.parse(d.fichiers || '[]'),
    }));
    res.json({ success: true, demandes });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/admin/demandes/:id — Détail d'une demande
app.get('/api/admin/demandes/:id', adminAuth, (req, res) => {
  try {
    const d = db.getDemandeById.get(req.params.id);
    if (!d) return res.status(404).json({ success: false, error: 'Demande introuvable' });
    res.json({
      success: true,
      demande: {
        ...d,
        lots:     JSON.parse(d.lots    || '[]'),
        pieces:   JSON.parse(d.pieces  || '[]'),
        fichiers: JSON.parse(d.fichiers || '[]'),
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PATCH /api/admin/demandes/:id — Mettre à jour statut / notes / devis
app.patch('/api/admin/demandes/:id', adminAuth, (req, res) => {
  try {
    const { statut, notes_internes, devis_montant } = req.body;
    const d = db.getDemandeById.get(req.params.id);
    if (!d) return res.status(404).json({ success: false, error: 'Demande introuvable' });

    db.updateStatut.run({
      id: req.params.id,
      statut:          statut          ?? d.statut,
      notes_internes:  notes_internes  ?? d.notes_internes,
      devis_montant:   devis_montant   ?? d.devis_montant,
    });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE /api/admin/demandes/:id — Supprimer une demande
app.delete('/api/admin/demandes/:id', adminAuth, (req, res) => {
  try {
    db.deleteDemande.run(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/admin/stats — Statistiques générales
app.get('/api/admin/stats', adminAuth, (req, res) => {
  try {
    const stats = db.getStats.get();
    res.json({ success: true, stats });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── DÉMARRAGE ────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`
  ┌──────────────────────────────────────────┐
  │        ARND Solutions — Backend          │
  │  Serveur démarré sur le port ${PORT}        │
  │  Admin : http://localhost:${PORT}/admin    │
  └──────────────────────────────────────────┘
  `);
});

module.exports = app;
