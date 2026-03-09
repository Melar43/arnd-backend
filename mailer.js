// mailer.js — Configuration et templates d'emails
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// ─── EMAIL DE NOTIFICATION INTERNE (vers ARND) ────────────
function emailNotificationARND(demande) {
  const lots = JSON.parse(demande.lots || '[]').map(l => `LOT ${l.num} — ${l.name}`).join('\n    ');
  const pieces = JSON.parse(demande.pieces || '[]').join(', ');

  return {
    from: `"ARND Solutions" <${process.env.SMTP_USER}>`,
    to: process.env.ARND_EMAIL,
    subject: `[ARND] Nouvelle demande DCE — ${demande.projet_nom} (${demande.client_nom})`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8"/>
        <style>
          body { font-family: 'Segoe UI', sans-serif; background: #f4f4f4; margin: 0; padding: 20px; }
          .card { background: #fff; border-radius: 8px; max-width: 620px; margin: auto; overflow: hidden; box-shadow: 0 2px 12px rgba(0,0,0,0.08); }
          .header { background: #0a0a0a; padding: 28px 32px; text-align: center; }
          .header h1 { color: #fff; font-size: 22px; margin: 0; letter-spacing: 2px; }
          .header p { color: rgba(255,255,255,0.5); font-size: 11px; letter-spacing: 3px; margin: 6px 0 0; text-transform: uppercase; }
          .badge { display: inline-block; background: #fff; color: #0a0a0a; font-size: 10px; font-weight: 700; padding: 4px 12px; border-radius: 20px; margin-top: 12px; letter-spacing: 2px; }
          .body { padding: 32px; }
          .section { margin-bottom: 24px; }
          .section-title { font-size: 10px; text-transform: uppercase; letter-spacing: 2px; color: #999; margin-bottom: 10px; border-bottom: 1px solid #eee; padding-bottom: 6px; }
          .row { display: flex; justify-content: space-between; margin-bottom: 6px; }
          .label { font-size: 12px; color: #888; min-width: 160px; }
          .value { font-size: 13px; color: #222; font-weight: 500; text-align: right; }
          .lots { background: #f8f8f8; border-radius: 6px; padding: 12px 16px; font-size: 12px; color: #333; line-height: 1.8; }
          .footer { background: #f8f8f8; padding: 16px 32px; text-align: center; font-size: 11px; color: #aaa; }
          .btn { display: inline-block; background: #0a0a0a; color: #fff; padding: 12px 28px; border-radius: 4px; text-decoration: none; font-size: 12px; letter-spacing: 1px; margin-top: 16px; }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="header">
            <h1>ARND SOLUTIONS</h1>
            <p>Nouvelle demande de DCE reçue</p>
            <span class="badge">ACTION REQUISE</span>
          </div>
          <div class="body">
            <div class="section">
              <div class="section-title">Informations client</div>
              <div class="row"><span class="label">Entreprise</span><span class="value">${demande.client_nom}</span></div>
              <div class="row"><span class="label">Contact</span><span class="value">${demande.contact_nom}</span></div>
              <div class="row"><span class="label">Email</span><span class="value">${demande.contact_email}</span></div>
              ${demande.contact_tel ? `<div class="row"><span class="label">Téléphone</span><span class="value">${demande.contact_tel}</span></div>` : ''}
              <div class="row"><span class="label">Qualité</span><span class="value">${demande.qualite}</span></div>
            </div>
            <div class="section">
              <div class="section-title">Projet</div>
              <div class="row"><span class="label">Nom du projet</span><span class="value">${demande.projet_nom}</span></div>
              <div class="row"><span class="label">Localisation</span><span class="value">${demande.projet_lieu}</span></div>
              <div class="row"><span class="label">Type</span><span class="value">${demande.type_batiment}</span></div>
              <div class="row"><span class="label">Surface</span><span class="value">${demande.surface} m²</span></div>
              <div class="row"><span class="label">Marché</span><span class="value">${demande.marche}</span></div>
              <div class="row"><span class="label">Niveau</span><span class="value">${demande.niveau}</span></div>
              <div class="row"><span class="label">Délai souhaité</span><span class="value">${demande.delai}</span></div>
            </div>
            <div class="section">
              <div class="section-title">Lots sélectionnés</div>
              <div class="lots">${JSON.parse(demande.lots || '[]').map(l => `✓ LOT ${l.num} — ${l.name}`).join('<br/>')}</div>
            </div>
            <div class="section">
              <div class="section-title">Pièces demandées</div>
              <div class="lots">${JSON.parse(demande.pieces || '[]').map(p => `✓ ${p}`).join('<br/>')}</div>
            </div>
            ${demande.projet_notes ? `<div class="section"><div class="section-title">Notes complémentaires</div><div class="lots">${demande.projet_notes}</div></div>` : ''}
          </div>
          <div class="footer">
            Demande reçue le ${new Date().toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
            <br/>ARND Solutions — Système de gestion automatique
          </div>
        </div>
      </body>
      </html>
    `,
  };
}

// ─── EMAIL DE CONFIRMATION CLIENT ─────────────────────────
function emailConfirmationClient(demande) {
  return {
    from: `"ARND Solutions" <${process.env.SMTP_USER}>`,
    to: demande.contact_email,
    subject: `ARND Solutions — Votre demande DCE a bien été reçue`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8"/>
        <style>
          body { font-family: 'Segoe UI', sans-serif; background: #f4f4f4; margin: 0; padding: 20px; }
          .card { background: #fff; border-radius: 8px; max-width: 580px; margin: auto; overflow: hidden; box-shadow: 0 2px 12px rgba(0,0,0,0.08); }
          .header { background: #0a0a0a; padding: 36px 32px; text-align: center; }
          .header h1 { color: #fff; font-size: 22px; margin: 0; letter-spacing: 3px; }
          .header p { color: rgba(255,255,255,0.45); font-size: 11px; letter-spacing: 3px; margin: 8px 0 0; text-transform: uppercase; }
          .body { padding: 36px 32px; }
          .greeting { font-size: 16px; color: #222; margin-bottom: 16px; }
          .highlight { background: #f8f8f8; border-left: 3px solid #0a0a0a; padding: 16px 20px; border-radius: 0 6px 6px 0; margin: 24px 0; }
          .highlight strong { display: block; font-size: 13px; color: #555; margin-bottom: 4px; }
          .highlight span { font-size: 16px; font-weight: 600; color: #0a0a0a; }
          .steps { margin: 24px 0; }
          .step { display: flex; align-items: flex-start; gap: 14px; margin-bottom: 16px; }
          .step-num { background: #0a0a0a; color: #fff; width: 26px; height: 26px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; flex-shrink: 0; margin-top: 1px; }
          .step-text { font-size: 13px; color: #444; line-height: 1.5; }
          .step-text strong { color: #222; }
          .footer { background: #f8f8f8; padding: 20px 32px; text-align: center; font-size: 11px; color: #aaa; border-top: 1px solid #eee; }
          .footer a { color: #0a0a0a; text-decoration: none; }
          p { font-size: 13px; color: #555; line-height: 1.7; }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="header">
            <h1>ARND SOLUTIONS</h1>
            <p>Confirmation de demande</p>
          </div>
          <div class="body">
            <p class="greeting">Bonjour <strong>${demande.contact_nom}</strong>,</p>
            <p>Nous avons bien reçu votre demande de Dossier de Consultation des Entreprises. Notre équipe va l'analyser et vous transmettre un devis personnalisé dans les meilleurs délais.</p>

            <div class="highlight">
              <strong>Projet concerné</strong>
              <span>${demande.projet_nom}</span>
            </div>

            <div class="steps">
              <div class="step">
                <div class="step-num">1</div>
                <div class="step-text"><strong>Analyse de votre demande</strong><br/>Nous étudions les spécificités de votre projet et les lots sélectionnés.</div>
              </div>
              <div class="step">
                <div class="step-num">2</div>
                <div class="step-text"><strong>Envoi du devis sous 2h ouvrées</strong><br/>Un devis détaillé vous sera transmis à cette adresse email.</div>
              </div>
              <div class="step">
                <div class="step-num">3</div>
                <div class="step-text"><strong>Validation et lancement</strong><br/>Après votre accord, nous démarrons la rédaction de vos pièces écrites.</div>
              </div>
            </div>

            <p>Pour toute question, n'hésitez pas à nous contacter directement à <a href="mailto:${process.env.ARND_EMAIL}" style="color:#0a0a0a;">${process.env.ARND_EMAIL}</a>.</p>
            <p>Cordialement,<br/><strong>L'équipe ARND Solutions</strong></p>
          </div>
          <div class="footer">
            © 2025 ARND Solutions · <a href="mailto:${process.env.ARND_EMAIL}">${process.env.ARND_EMAIL}</a>
            <br/>Génération de DCE sur mesure — Tous droits réservés
          </div>
        </div>
      </body>
      </html>
    `,
  };
}

async function sendEmails(demande) {
  const errors = [];

  try {
    await transporter.sendMail(emailNotificationARND(demande));
  } catch (err) {
    console.error('Erreur email ARND:', err.message);
    errors.push('notification_arnd');
  }

  try {
    await transporter.sendMail(emailConfirmationClient(demande));
  } catch (err) {
    console.error('Erreur email client:', err.message);
    errors.push('confirmation_client');
  }

  return errors;
}

module.exports = { sendEmails };
