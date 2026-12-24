const form = document.querySelector('#formulaire-contact');

if (form) {
  const bouton = form.querySelector('button[type="submit"]');
  const statut = document.querySelector('#statut-formulaire');
  const config = window.PORTFOLIO_CONFIG || {};
  const emailContact = config.CONTACT_EMAIL || 'am.louki@outlook.fr';

  const afficherStatut = (type, message) => {
    statut.className = `form-status visible ${type}`;
    statut.replaceChildren(document.createTextNode(message));
    statut.focus();
  };

  const afficherErreurChamp = (champ, message) => {
    const erreur = document.querySelector(`#erreur-${champ.id.replace('contact-', '')}`);
    champ.setAttribute('aria-invalid', message ? 'true' : 'false');
    if (erreur) erreur.textContent = message;
  };

  const valider = () => {
    let valide = true;
    const nom = form.elements.nom;
    const email = form.elements.email;
    const objet = form.elements.objet;
    const message = form.elements.message;
    const rgpd = form.elements.rgpd;

    const controles = [
      [nom, nom.value.trim().length >= 2 ? '' : 'Indiquez votre nom (2 caractères minimum).'],
      [email, /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value) ? '' : 'Indiquez une adresse email valide.'],
      [objet, objet.value ? '' : 'Sélectionnez l’objet de votre message.'],
      [message, message.value.trim().length >= 20 ? '' : 'Votre message doit contenir au moins 20 caractères.'],
      [rgpd, rgpd.checked ? '' : 'Votre accord est nécessaire pour traiter le message.']
    ];

    controles.forEach(([champ, erreur]) => {
      afficherErreurChamp(champ, erreur);
      if (erreur) valide = false;
    });

    if (!valide) {
      const premierInvalide = form.querySelector('[aria-invalid="true"]');
      premierInvalide?.focus();
    }
    return valide;
  };

  ['nom', 'email', 'objet', 'message', 'rgpd'].forEach((nomChamp) => {
    const champ = form.elements[nomChamp];
    champ.addEventListener('input', () => afficherErreurChamp(champ, ''));
    champ.addEventListener('change', () => afficherErreurChamp(champ, ''));
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    statut.className = 'form-status';
    statut.textContent = '';
    if (!valider()) return;

    if (form.elements.site_web.value) {
      afficherStatut('success', 'Votre message a bien été pris en compte.');
      form.reset();
      return;
    }

    const donnees = {
      nom: form.elements.nom.value.trim(),
      email: form.elements.email.value.trim(),
      objet: form.elements.objet.value,
      message: form.elements.message.value.trim(),
      rgpd: form.elements.rgpd.checked,
      site_web: form.elements.site_web.value
    };

    bouton.disabled = true;
    bouton.setAttribute('aria-busy', 'true');
    bouton.textContent = 'Envoi en cours…';

    try {
      const base = (config.API_BASE || '').replace(/\/+$/, '');
      const reponse = await fetch(`${base}/api/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(donnees),
        signal: AbortSignal.timeout(15000)
      });
      const corps = await reponse.json().catch(() => null);
      if (!reponse.ok || !corps?.ok) {
        throw new Error(corps?.erreur || 'Le service de contact est momentanément indisponible.');
      }

      form.reset();
      afficherStatut('success', 'Merci. Votre message a bien été envoyé ; je vous répondrai dès que possible.');
    } catch (erreur) {
      const sujet = encodeURIComponent(`[Portfolio] ${donnees.objet} — ${donnees.nom}`);
      const corps = encodeURIComponent(`${donnees.message}\n\n—\n${donnees.nom}\n${donnees.email}`);
      afficherStatut('error', `${erreur.message} Vous pouvez aussi `);
      const lien = document.createElement('a');
      lien.href = `mailto:${emailContact}?subject=${sujet}&body=${corps}`;
      lien.textContent = 'envoyer votre message par email';
      statut.append(lien, document.createTextNode('.'));
    } finally {
      bouton.disabled = false;
      bouton.removeAttribute('aria-busy');
      bouton.textContent = 'Envoyer le message';
    }
  });
}
