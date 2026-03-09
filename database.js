// database.js — Initialisation et accès à la base SQLite
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

// Dossier data pour persister la DB sur Railway
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir);

const db = new Database(path.join(dataDir, 'arnd.db'));

// Activer les foreign keys et WAL pour les performances
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ─── CRÉATION DES TABLES ─────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS demandes (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at  DATETIME DEFAULT (datetime('now', 'localtime')),

    -- Informations client
    client_nom      TEXT NOT NULL,
    contact_nom     TEXT NOT NULL,
    contact_email   TEXT NOT NULL,
    contact_tel     TEXT,
    qualite         TEXT,

    -- Projet
    projet_nom      TEXT NOT NULL,
    projet_lieu     TEXT NOT NULL,
    type_batiment   TEXT,
    marche          TEXT,
    surface         REAL,
    niveaux         INTEGER,
    projet_notes    TEXT,

    -- Exigences
    req_re2020  INTEGER DEFAULT 0,
    req_pmr     INTEGER DEFAULT 0,
    req_hqe     INTEGER DEFAULT 0,
    req_acou    INTEGER DEFAULT 0,
    req_secu    INTEGER DEFAULT 0,

    -- Configuration DCE
    niveau          TEXT,
    delai           TEXT,
    lots            TEXT,   -- JSON array
    pieces          TEXT,   -- JSON array

    -- Fichiers joints
    fichiers        TEXT,   -- JSON array des noms de fichiers

    -- Gestion interne
    statut          TEXT DEFAULT 'Nouveau',  -- Nouveau / En cours / Devisé / Clôturé
    notes_internes  TEXT,
    devis_montant   REAL
  );
`);

// ─── REQUÊTES PRÉPARÉES ───────────────────────────────────

const insertDemande = db.prepare(`
  INSERT INTO demandes (
    client_nom, contact_nom, contact_email, contact_tel, qualite,
    projet_nom, projet_lieu, type_batiment, marche, surface, niveaux, projet_notes,
    req_re2020, req_pmr, req_hqe, req_acou, req_secu,
    niveau, delai, lots, pieces, fichiers
  ) VALUES (
    @client_nom, @contact_nom, @contact_email, @contact_tel, @qualite,
    @projet_nom, @projet_lieu, @type_batiment, @marche, @surface, @niveaux, @projet_notes,
    @req_re2020, @req_pmr, @req_hqe, @req_acou, @req_secu,
    @niveau, @delai, @lots, @pieces, @fichiers
  )
`);

const getAllDemandes = db.prepare(`
  SELECT * FROM demandes ORDER BY created_at DESC
`);

const getDemandeById = db.prepare(`
  SELECT * FROM demandes WHERE id = ?
`);

const updateStatut = db.prepare(`
  UPDATE demandes SET statut = @statut, notes_internes = @notes_internes, devis_montant = @devis_montant
  WHERE id = @id
`);

const deleteDemande = db.prepare(`
  DELETE FROM demandes WHERE id = ?
`);

const getStats = db.prepare(`
  SELECT
    COUNT(*) as total,
    SUM(CASE WHEN statut = 'Nouveau' THEN 1 ELSE 0 END) as nouveaux,
    SUM(CASE WHEN statut = 'En cours' THEN 1 ELSE 0 END) as en_cours,
    SUM(CASE WHEN statut = 'Devisé' THEN 1 ELSE 0 END) as devises,
    SUM(CASE WHEN statut = 'Clôturé' THEN 1 ELSE 0 END) as clotures,
    SUM(devis_montant) as chiffre_affaires
  FROM demandes
`);

module.exports = {
  insertDemande,
  getAllDemandes,
  getDemandeById,
  updateStatut,
  deleteDemande,
  getStats
};
