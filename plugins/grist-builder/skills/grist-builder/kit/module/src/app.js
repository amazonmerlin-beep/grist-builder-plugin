// Formulaire.app : coquille, démarrage, identité, onglets par rôle, rendu, rafraîchissement, veille, historique.
(function (L) {
  'use strict';
  const C = L.core, CONFIG = L.CONFIG;
  const vues = {}, actions = {};
  // Pastilles des onglets, déclarées par les vues : pastilles[vue] = { compter: () => nombre,
  // annonce: (hausse, total) => texte annoncé quand le nombre augmente }
  const pastilles = {};
  const pastille = v => { const p = pastilles[v]; return p && C.etat.moi.connu ? Number(p.compter()) || 0 : 0; };
  const htmlPastille = n => (n ? ` <span class="pastille-onglet" aria-hidden="true">${n > 99 ? '99+' : n}</span><span class="sr-only"> (${n})</span>` : '');
  const libelleRole = r => (CONFIG.roles[r] || {}).libelle || 'Compte non reconnu';
  // Onglets du rôle ; une vue peut se masquer selon la situation (visible() : par exemple l'onglet d'évaluation
  // d'un administrateur, affiché seulement quand il est membre de la séance ouverte)
  const ongletsDuRole = () => ((C.etat.moi && CONFIG.onglets[C.etat.moi.role]) || []).filter(([v]) => !vues[v] || !vues[v].visible || vues[v].visible());
  const vueParDefaut = () => (ongletsDuRole()[0] || ['inconnu'])[0];
  // Onglet surligné : celui de la vue, ou celui dont elle dépend (vue.onglet) : une fiche ouverte depuis une
  // liste garde l'onglet de la liste, sans fil d'Ariane
  const ongletDe = v => (vues[v] && vues[v].onglet) || v;

  function bandeau() {
    const m = C.etat.moi, esc = C.esc;
    return `<header class="bandeau"><h1><span class="bandeau-sur">${esc(C.param('sous_titre', ''))}</span>${esc(C.param('titre', CONFIG.titre))}</h1>
      <div class="qui">${m.anonyme ? '<b>Non connecté</b>' : `<b>${esc(m.nom || m.email)}</b><br>${esc(libelleRole(m.role))}`}</div></header>`;
  }
  // Hauteur de l'en-tête fixe : les colonnes collantes se placent juste dessous ; 0 quand il ne colle pas
  // (petite largeur ou petite hauteur, zoom à 200 % : voir ui.css). Même chose pour l'en-tête d'une fiche
  // (--h-fiche, fiche.js) : rien de focalisé ni de visé ne passe dessous ; 0 sur les autres écrans
  function majHauteurEntete() {
    const r = C.racine(), ent = r.querySelector('.entete'), tete = r.querySelector('.fiche-tete');
    const colle = el => (el && getComputedStyle(el).position === 'sticky' ? el.offsetHeight : 0) + 'px';
    if (ent) document.documentElement.style.setProperty('--h-entete', colle(ent));
    document.documentElement.style.setProperty('--h-fiche', colle(tete));
  }
  // Élément actif avant un redessin du même écran, pour lui rendre le focus ensuite (RGAA 12.8) : repéré par son
  // id, sinon par ses attributs data-* d'action (et la valeur d'un bouton radio ou d'une case)
  const CLES_FOCUS = ['vue', 'action', 'change', 'actionFichier', 'id', 'cle', 'champ', 'col', 'tri'];
  const attr = k => 'data-' + k.replace(/[A-Z]/g, m => '-' + m.toLowerCase());
  function repererFocus() {
    const a = document.activeElement, r = C.racine();
    if (!a || a === document.body || !a.closest || !r.contains(a)) return null;
    const val = /^(radio|checkbox)$/.test(a.type) ? `[value="${CSS.escape(a.value)}"]` : '';
    const sels = [];
    if (a.id) sels.push('#' + CSS.escape(a.id));
    if (a.tagName === 'SUMMARY' && a.parentElement && a.parentElement.id) sels.push('#' + CSS.escape(a.parentElement.id) + ' > summary');
    const data = CLES_FOCUS.filter(k => a.dataset && a.dataset[k] !== undefined).map(k => `[${attr(k)}="${CSS.escape(a.dataset[k])}"]`).join('');
    if (data) sels.push(a.tagName.toLowerCase() + data + val);
    const rang = sels.map(s => [...r.querySelectorAll(s)].indexOf(a));
    return { sels, rang, section: [...r.querySelectorAll('#contenu section')].indexOf(a.closest('section')) };
  }
  function rendreFocus(f) {
    const r = C.racine();
    let el = null;
    f.sels.forEach((s, i) => { if (!el) { const xs = r.querySelectorAll(s); el = xs[f.rang[i]] || xs[0] || null; } });
    // Élément disparu (« Passer à … » remplacé par l'étape suivante) : titre de la section de même rang, puis
    // titre de l'écran ; jamais le document entier
    const sec = !el && f.section >= 0 ? r.querySelectorAll('#contenu section')[f.section] : null;
    if (sec) el = sec.querySelector('h3, h2');
    if (!el) el = r.querySelector('#contenu h2');
    if (!el) return;
    if (!el.matches('a[href], button, input, select, textarea, summary, [tabindex]')) el.tabIndex = -1;
    el.focus({ preventScroll: true });
  }
  let derniereVue = null;
  function rendre() {
    const e = C.etat;
    const vue = vues[e.vue] || vues.inconnu;
    const ong = e.moi.connu ? ongletsDuRole() : [];
    // RGAA 8.3 et 8.5-8.6 : langue de la page, titre qui dit l'écran affiché
    document.documentElement.lang = 'fr';
    const libVue = (ongletsDuRole().find(o => o[0] === ongletDe(e.vue)) || [])[1];
    document.title = [libVue, C.param('titre', CONFIG.titre)].filter(Boolean).join(' · ');
    const memeVue = derniereVue === e.vue + JSON.stringify(e.arg);
    const defil = memeVue ? window.scrollY : 0;
    // Même écran redessiné : les sections dépliées le restent (repérées par leur id, sinon par leur position :
    // donner un id aux <details> d'une liste filtrable), et l'élément actif retrouve le focus.
    // Changement d'écran : aller() place le focus sur le titre.
    const ouverts = memeVue ? new Set([...C.racine().querySelectorAll('#contenu details')].map((d, i) => (d.open ? d.id || 'i' + i : null)).filter(Boolean)) : new Set();
    const focus = memeVue ? repererFocus() : null;
    C.racine().innerHTML = `<div class="entete">${bandeau()}` +
      (ong.length ? `<nav class="onglets" aria-label="Rubriques">${ong.map(([v, l]) => `<button type="button" data-vue="${v}"${v === ongletDe(e.vue) ? ' aria-current="page"' : ''}>${C.libelleOnglet(l)}${htmlPastille(pastille(v))}</button>`).join('')}</nav>` : '') +
      `</div><main class="contenu" id="contenu">${vue.rendre()}</main>`;
    C.signalerNouvellesFenetres(C.racine());
    if (ouverts.size) C.racine().querySelectorAll('#contenu details').forEach((d, i) => { if (ouverts.has(d.id || 'i' + i)) d.open = true; });
    majHauteurEntete();
    if (vue.apres) vue.apres(C.racine());
    derniereVue = e.vue + JSON.stringify(e.arg);
    if (focus) rendreFocus(focus);
    window.scrollTo(0, defil);
  }

  // Un compte accepté (ou désactivé) pendant que la page est ouverte change d'écran sans rechargement.
  // La ligne de connexion suit l'annuaire par ses formules : il suffit de la relire (veille).
  function identiteChangee() {
    const m = C.etat.moi;
    const c = m.ligne && (C.etat.doc.Connexions || []).find(x => x.id === m.ligne);
    if (!c) return false;
    const n = C.moiDepuis(c);
    if (n.connu === m.connu && n.role === m.role && n.compte === m.compte) return false;
    C.etat.moi = n;
    C.charger().then(() => {   // les règles d'accès ont changé : tout relire avant d'afficher
      aller(n.connu ? vueParDefaut() : 'inconnu', {}, { historique: false });
      majPastilles(false);
      C.toast(n.connu ? 'Votre accès est ouvert.' : 'Votre accès a été retiré.');
    });
    return true;
  }
  // Pastilles : mises à jour sans redessiner l'écran ; annonce (toast, lu par les lecteurs d'écran) quand un nombre augmente
  const derniers = {};
  function majPastilles(annoncer) {
    for (const [v] of ongletsDuRole()) {
      if (!pastilles[v]) continue;
      const n = pastille(v);
      if (annoncer && derniers[v] !== undefined && n > derniers[v] && pastilles[v].annonce) C.toast(pastilles[v].annonce(n - derniers[v], n));
      derniers[v] = n;
      const b = C.racine().querySelector(`.onglets [data-vue="${v}"]`);
      if (b) { b.querySelectorAll('.pastille-onglet, .sr-only').forEach(x => x.remove()); b.insertAdjacentHTML('beforeend', htmlPastille(n)); }
    }
  }
  // Veille (CONFIG.veille) : toutes les N secondes, relit les quelques tables du rôle qui font apparaître du
  // nouveau (demandes, dépôts, réponses transmises, sa propre connexion). Redessin seulement si elles ont changé.
  function veiller() {
    const v = CONFIG.veille;
    if (!v || !v.secondes) return;
    setInterval(() => {
      if (document.hidden) return;
      const tables = ((v.tables || {})[C.etat.moi.connu ? C.etat.moi.role : 'inconnu'] || []).filter(x => C.TABLES.includes(x));
      if (tables.length) rafraichir(0, { tables });
    }, v.secondes * 1000);
  }

  // Changement d'écran : focus sur le titre du nouvel écran (annoncé par les lecteurs d'écran).
  // Chaque changement d'écran entre dans l'historique : les boutons « précédent » et « suivant » du navigateur
  // (et le geste retour) parcourent les écrans du module, chacun rendu tel qu'on l'a laissé (filtres, tri,
  // défilement) ; « précédent » ne sort de Grist qu'une fois revenu au premier écran.
  // L'historique est celui du cadre du chargeur (parent, même origine) : le chargeur écrit le module dans un
  // cadre intérieur par document.write, et Chrome recharge ce cadre au retour au lieu d'y revenir.
  const fenHist = (() => { try { return window.parent !== window && window.parent.history && window.parent.location.href ? window.parent : window; } catch (err) { return window; } })();
  // Rang de l'entrée courante (n), et état de chaque entrée noté en la quittant : arguments de l'écran,
  // y compris ceux changés sur place, et défilement
  let rangHist = 0;
  const pages = [];
  const entree = () => ({ module: true, n: rangHist, vue: C.etat.vue, arg: C.etat.arg });
  const noterPage = () => { pages[rangHist] = { vue: C.etat.vue, arg: C.etat.arg, y: window.scrollY }; };
  // Filtre, recherche ou tri d'une liste : l'état de l'écran (etat.arg) est noté dans l'entrée d'historique
  // courante, sans en ajouter une ; un retour depuis une fiche retrouve la liste telle qu'on l'a laissée
  function memoriser() {
    try { fenHist.history.replaceState(entree(), ''); } catch (err) { /* sans historique */ }
  }
  function surHistorique(ev) {
    const st = ev.state;
    if (!st || !st.module || typeof st.n !== 'number' || st.n === rangHist) return;   // retour annulé : ci-dessous
    // Fenêtre ouverte : « précédent » la ferme (comme Échap) et reste sur l'écran ; le déplacement est annulé
    if (document.querySelector('.voile')) {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      try { fenHist.history.go(rangHist - st.n); } catch (err) { /* sans historique */ }
      return;
    }
    noterPage();
    rangHist = st.n;
    const p = pages[st.n] || st;
    aller(p.vue, p.arg || {}, { historique: false });
    if (p.y) window.scrollTo(0, p.y);
  }
  function aller(vue, arg = {}, { historique = true } = {}) {
    if (historique && (vue !== C.etat.vue || JSON.stringify(arg) !== JSON.stringify(C.etat.arg || {}))) {
      noterPage();
      rangHist += 1;
      pages.length = rangHist;
      try { fenHist.history.pushState({ module: true, n: rangHist, vue, arg }, ''); } catch (err) { /* sans historique : sans effet */ }
    }
    const avant = { vue: C.etat.vue, arg: C.etat.arg || {} };
    C.etat.vue = vue; C.etat.arg = arg; rendre(); window.scrollTo(0, 0);
    // Titre focalisé : celui que vise la vue d'après l'écran quitté (vue.titre(avant) → sélecteur ; une fiche vise
    // le titre de sa section quand on change de section, fiche.js titreSection), sinon le titre de l'écran
    const v = vues[vue], vise = v && v.titre && v.titre(avant);
    const h = (vise && C.racine().querySelector(vise)) || C.racine().querySelector('#contenu h2');
    if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
  }

  // Relecture après chaque écriture et quand d'autres écrivent ; pas pendant une saisie ni une fenêtre ouverte
  let minuteur = null, enCours = false;
  // o.tables : tables à relire (toutes par défaut). o.rendre : true = redessiner ; false = relecture silencieuse
  // (l'écran est déjà à jour après sa propre écriture) ; absent = redessiner seulement si les données ont changé
  // (écritures des autres : veille, relecture périodique, onRecords). Les demandes rapprochées sont regroupées.
  let aRelire = null, forcer = false, siChange = false;
  // Nature de l'élément qui a le focus : 'texte' (saisie en cours : jamais de redessin), 'choix' (liste, case,
  // bouton radio, fichier : redessin après sa propre écriture, le focus lui est rendu ; pas pour l'écriture d'un
  // autre, qui refermerait une liste ouverte) ou null. Chrome et Edge donnent le focus à la case ou au bouton
  // radio cliqué : sans cette distinction, l'écran ne se met pas à jour après un choix.
  function natureFocus(a) {
    if (!a || !a.tagName) return null;
    const t = a.tagName.toLowerCase(), type = String(a.type || 'text').toLowerCase();
    if (t === 'textarea') return 'texte';
    if (t === 'select') return 'choix';
    if (t !== 'input') return null;
    if (['radio', 'checkbox', 'file'].includes(type)) return 'choix';
    if (['button', 'submit', 'reset', 'image', 'hidden'].includes(type)) return null;
    return 'texte';
  }
  // force : redessin demandé par sa propre écriture ; change : relecture (écritures des autres) qui a changé les données
  const redessinPermis = ({ nature, force, change, fenetre }) => !!((force || change) && nature !== 'texte' && !(nature === 'choix' && !force) && !fenetre);
  const empreinte = tables => tables.map(t => JSON.stringify(C.etat.doc[t] || [])).join('\u0001');
  function rafraichir(delai = 250, o = {}) {
    const tables = o.tables || C.TABLES;
    aRelire = aRelire === null ? new Set(tables) : new Set([...aRelire, ...tables]);
    if (o.rendre === true) forcer = true;
    else if (o.rendre === undefined) siChange = true;
    clearTimeout(minuteur);
    minuteur = setTimeout(async () => {
      if (enCours) return rafraichir(400);
      enCours = true;
      const liste = [...aRelire], doitRendre = forcer, surChangement = siChange;
      aRelire = null; forcer = false; siChange = false;
      try {
        const avant = empreinte(liste);
        await C.charger(liste);
        const change = empreinte(liste) !== avant;
        if (liste.includes('Connexions') && identiteChangee()) return;
        if (redessinPermis({ nature: natureFocus(document.activeElement), force: doitRendre, change: surChangement && change, fenetre: !!document.querySelector('.voile') })) rendre();
        majPastilles(true);
      } finally { enCours = false; }
    }, delai);
  }
  // Tri d'un tableau (core.enteteTri) : la même colonne inverse le sens. Redessin sur place, sans entrée
  // d'historique (mais noté dans l'entrée courante : memoriser) ; le focus reste sur l'en-tête choisi
  actions.trier = el => {
    const k = el.dataset.tri, a = C.etat.arg || {};
    const sens = k === a.tri ? (a.sens === 'desc' ? 'asc' : 'desc') : (el.dataset.sens || 'asc');
    C.etat.arg = { ...a, tri: k, sens };
    memoriser();
    rendre();
    const b = C.racine().querySelector(`[data-action="trier"][data-tri="${k}"]`);
    if (b) b.focus();
  };
  // Onglet cliqué : depuis une de ses sous-vues (fiche ouverte depuis la liste), la liste revient telle qu'on l'a
  // quittée si sa vue le prévoit (argRetour() : filtres et tri notés à son dernier rendu) ; sinon, et depuis un
  // autre onglet, elle repart à zéro
  function argClicOnglet(cible, courante) {
    const vu = vues[cible];
    const retour = vu && vu.argRetour && courante !== cible && ongletDe(courante) === cible;
    return (retour && vu.argRetour()) || {};
  }
  // Une action qui échoue sans gérer l'erreur elle-même (écriture refusée, connexion perdue) le dit à l'écran au
  // lieu d'échouer en silence (rejet non rattrapé) ; celles qui gèrent leur erreur ne passent pas par ici
  function garder(r) {
    if (!r || typeof r.then !== 'function') return r;
    return r.catch(x => { console.error(x); C.toast(C.messageErreur(x), 'erreur'); });
  }
  function deleguer(racine) {
    racine.addEventListener('click', ev => {
      const v = ev.target.closest('[data-vue]');
      if (v) { ev.preventDefault(); return aller(v.dataset.vue, argClicOnglet(v.dataset.vue, C.etat.vue)); }
      const a = ev.target.closest('[data-action]');
      if (a && actions[a.dataset.action]) { ev.preventDefault(); garder(actions[a.dataset.action](a, ev)); }
    });
    racine.addEventListener('change', ev => {
      const el = ev.target;
      if (el.dataset && el.dataset.actionFichier && actions[el.dataset.actionFichier]) return garder(actions[el.dataset.actionFichier](el, ev));
      if (el.dataset && el.dataset.change && actions[el.dataset.change]) return garder(actions[el.dataset.change](el, ev));
      if (el.dataset && el.dataset.col && actions.saisie) garder(actions.saisie(el));
    });
  }

  vues.inconnu = {
    rendre() {
      const m = C.etat.moi, esc = C.esc;
      // Visiteur sans compte (partage par lien public) : il ne lit que les paramètres publics ; on l'invite à se
      // connecter, sur la page de connexion de Grist qui le ramène au document
      if (m.anonyme) {
        const lien = C.lienConnexion(C.param('lien_document'));
        return `<div class="colonne"><h2>Connectez-vous pour accéder à ${esc(C.param('titre', CONFIG.titre))}</h2>
          <p class="intro">Connectez-vous avec l'adresse à laquelle l'invitation a été envoyée.</p>
          ${lien ? `<p><a class="btn" href="${esc(lien)}" target="_blank" rel="noopener">Se connecter</a></p>` : '<p>Utilisez le bouton « Se connecter » de la page Grist.</p>'}
          <p>Une question : ${esc(C.param('contact_nom', 'l’équipe du projet'))}, <b>${esc(C.param('contact_email', CONFIG.contactEmail))}</b>.</p></div>`;
      }
      // Guides « Informations » (CONFIG.guidesEnFin : confidentialité, CGU) en liens ouverts dans une fenêtre ;
      // les autres guides lisibles par un inconnu s'affichent ici
      const enFin = CONFIG.guidesEnFin || [];
      const guides = L.aide ? L.aide.guides() : [];
      const infos = guides.filter(g => enFin.includes(g.Cle)).sort((a, b) => enFin.indexOf(a.Cle) - enFin.indexOf(b.Cle));
      return `<div class="colonne">
        <h2>Votre compte n'est pas encore enregistré</h2>
        <p class="intro">Vous êtes connecté avec l'adresse <b>${esc(m.email || 'inconnue')}</b>. Elle ne figure pas dans la liste des comptes autorisés, ou le compte a été désactivé.</p>
        <p>Écrivez à ${esc(C.param('contact_nom', 'l’équipe du projet'))} : <b>${esc(C.param('contact_email', CONFIG.contactEmail))}</b>, en indiquant cette adresse exacte. Dès que votre compte est enregistré, cette page s'ouvre d'elle-même.</p>
        ${infos.length ? `<p class="petit">${infos.map(g => `<a href="#" data-action="voir-guide" data-cle="${esc(g.Cle)}">${esc(g.Titre)}</a>`).join(' · ')}</p>` : ''}
        ${guides.filter(g => !enFin.includes(g.Cle)).map(g => `<div class="aide-texte" style="margin-top:28px">${L.aide.rendreGuide(g)}</div>`).join('')}
      </div>`;
    },
  };

  async function demarrer() {
    const racine = C.racine();
    racine.innerHTML = '<main class="contenu"><p class="discret">Chargement…</p></main>';
    // Accès complet : le widget lit et écrit avec les droits de la personne connectée (règles d'accès)
    grist.ready({ requiredAccess: 'full', allowSelectBy: false });
    deleguer(racine);
    try {
      await C.charger(['Parametres']);
      await C.identifier(L.VERSION);
      await C.charger();
    } catch (e) {
      racine.innerHTML = `<main class="contenu"><div class="note erreur">Le module n'a pas pu se charger : ${C.esc(e.message || e)}. Rechargez la page.</div></main>`;
      return;
    }
    C.etat.vue = C.etat.moi.connu ? vueParDefaut() : 'inconnu';
    C.etat.arg = {};
    // Historique : l'écran de départ, puis retour du navigateur (voir aller)
    memoriser();
    fenHist.addEventListener('popstate', surHistorique);
    rendre();
    majPastilles(false);
    // L'en-tête cesse de coller en petite largeur ou petite hauteur (zoom) : la hauteur réservée suit
    let enRedim = null;
    window.addEventListener('resize', () => { clearTimeout(enRedim); enRedim = setTimeout(majHauteurEntete, 150); });
    grist.onRecords(() => rafraichir());
    setInterval(() => { if (!document.hidden) rafraichir(0); }, 90000);
    veiller();
  }

  L.app = { actions, vues, pastilles, aller, rendre, rafraichir, memoriser, demarrer, libelleRole, ongletsDuRole, bandeau,
    // Règles pures, testées sans navigateur (module/test/app.test.js)
    regles: { natureFocus, redessinPermis, argClicOnglet, garder } };
})(globalThis.Formulaire = globalThis.Formulaire || {});
