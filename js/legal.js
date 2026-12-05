// Privacy policy, cookie policy and terms (EN/DE), plus the entrance notice.
// Facts stated here must match what the code does: no cookies, no analytics, no third-party requests,
// localStorage for the language and this consent only, IndexedDB only for the optional encrypted vault.
import { getLang } from './i18n.js';

const CONSENT_KEY = 'consent-v1';
const OPERATOR_EN = '[Operator name and postal address: to be completed by the site owner before publication]';
const OPERATOR_DE = '[Name und Anschrift des Betreibers: vom Seiteninhaber vor der Veröffentlichung zu ergänzen]';

const DOCS = {
  en: {
    ui: { privacy: 'Privacy policy', cookies: 'Cookie policy', terms: 'Terms of use', close: 'Close', accept: 'I understand and agree',
      gateTitle: 'Before you start', gateText: 'This site analyses face photos entirely inside your browser. Nothing is uploaded, no cookies are set and nothing is tracked. By continuing you confirm that you have read the documents below, that the photos you use show you or someone who agreed, and that you are at least 16 years old or have a parent or guardian\'s permission.',
      gateLinks: 'Read:', gateNo: 'You need to agree to use the site.' },
    privacy: [
      ['Provider', OPERATOR_EN + ' This is a private, non-commercial hobby project.'],
      ['What this site does', 'It measures proportions in a face photo and shows an educational 3D body model. All of this runs in your browser on your own device.'],
      ['Data we process', 'Photos you choose, the face landmarks and measurements calculated from them, and the 3D head built from them stay in your browser\'s memory and are discarded when you close or reload the page. They are never sent to a server of this project. Face landmarks can count as biometric data; we use them only to show you your own results, only on your device, and only because you chose to load a photo and agreed here.'],
      ['Optional private vault', 'If you create a vault, photos and results are encrypted with AES-GCM using a key derived from your passphrase and stored in your browser\'s IndexedDB. We cannot read them and cannot recover a forgotten passphrase. You can delete them at any time in the vault or by clearing site data in your browser.'],
      ['Hosting', 'The site is served by GitHub Pages (GitHub Inc., USA). Like any web host, GitHub receives technical request data such as your IP address when your browser loads the page; see GitHub\'s privacy statement. This project has no access to those logs and loads no other external resources (no fonts, analytics, advertising or social media).'],
      ['Legal basis', 'Art. 6(1)(a) GDPR (your consent, given at the entrance notice) for the local processing described above; Art. 6(1)(f) for the technical delivery of the page by the host.'],
      ['Your rights', 'You have the right to access, rectification, erasure, restriction, portability and objection, and to withdraw consent at any time (clear the site data in your browser to remove everything stored here). You may complain to your data protection authority.'],
      ['Children and young people', 'Under 16 you need the permission of a parent or guardian to use this site.'],
    ],
    cookies: [
      ['No cookies', 'This site sets no cookies and uses no tracking or advertising technologies.'],
      ['What is stored in your browser', 'Strictly necessary storage only: (1) "lang": your language choice; (2) "consent-v1": that you accepted the entrance notice; (3) an IndexedDB database for the vault, created only if you create a vault. None of it leaves your device. Because this storage is needed for the function you request, it does not need a separate cookie banner under § 25(2) TDDDG.'],
      ['Deleting it', 'Clear the site data for this address in your browser settings.'],
    ],
    terms: [
      ['Purpose', 'The site is for education and entertainment. It is not a medical device and gives no diagnosis, treatment advice or judgement of attractiveness, health or worth.'],
      ['Estimates and limits', 'Measurements come from automatic landmark detection on a single photo and are estimates. They change with camera angle, lens, lighting, expression and pose. The 3D head is estimated from the photo; its depth and back are inferred. The anatomy model is a simplified procedural illustration, not a licensed or clinically accurate atlas.'],
      ['Your photos', 'Only use photos of yourself or of people who agreed. Do not use photos of children without a guardian\'s consent. Do not use the site to harass, identify or profile people.'],
      ['No warranty and liability', 'The site is provided as is, free of charge, without any warranty. Liability is excluded except for intent and gross negligence, injury to life, body or health, and where the law requires otherwise.'],
      ['Changes and law', 'These documents may change; the version in force is the one shown here. German law applies, subject to mandatory consumer protection rules of your country of residence.'],
    ],
  },
  de: {
    ui: { privacy: 'Datenschutzerklärung', cookies: 'Cookie-Richtlinie', terms: 'Nutzungsbedingungen', close: 'Schließen', accept: 'Verstanden und einverstanden',
      gateTitle: 'Bevor es losgeht', gateText: 'Diese Seite analysiert Gesichtsfotos vollständig in deinem Browser. Es wird nichts hochgeladen, es werden keine Cookies gesetzt und nichts wird verfolgt. Mit „Weiter“ bestätigst du, dass du die folgenden Dokumente gelesen hast, dass die Fotos dich oder eine einverstandene Person zeigen und dass du mindestens 16 Jahre alt bist oder die Erlaubnis eines Elternteils oder Vormunds hast.',
      gateLinks: 'Lesen:', gateNo: 'Du musst zustimmen, um die Seite zu nutzen.' },
    privacy: [
      ['Anbieter', OPERATOR_DE + ' Dies ist ein privates, nicht kommerzielles Hobbyprojekt.'],
      ['Was die Seite macht', 'Sie misst Proportionen in einem Gesichtsfoto und zeigt ein lehrreiches 3D-Körpermodell. Alles läuft in deinem Browser auf deinem eigenen Gerät.'],
      ['Verarbeitete Daten', 'Fotos, die du auswählst, die daraus berechneten Gesichtspunkte und Messwerte sowie der daraus gebaute 3D-Kopf bleiben im Arbeitsspeicher deines Browsers und werden beim Schließen oder Neuladen der Seite verworfen. Sie werden nie an einen Server dieses Projekts gesendet. Gesichtspunkte können biometrische Daten sein; wir nutzen sie nur, um dir deine eigenen Ergebnisse zu zeigen, nur auf deinem Gerät und nur, weil du ein Foto geladen und hier zugestimmt hast.'],
      ['Optionaler privater Tresor', 'Wenn du einen Tresor anlegst, werden Fotos und Ergebnisse mit AES-GCM verschlüsselt (Schlüssel aus deiner Passphrase) und in der IndexedDB deines Browsers gespeichert. Wir können sie nicht lesen und eine vergessene Passphrase nicht wiederherstellen. Du kannst sie jederzeit im Tresor oder durch Löschen der Websitedaten im Browser entfernen.'],
      ['Hosting', 'Die Seite wird über GitHub Pages (GitHub Inc., USA) ausgeliefert. Wie jeder Webhoster erhält GitHub beim Laden der Seite technische Anfragedaten wie deine IP-Adresse; siehe die Datenschutzerklärung von GitHub. Dieses Projekt hat keinen Zugriff auf diese Protokolle und lädt keine weiteren externen Ressourcen (keine Schriften, keine Analyse, Werbung oder soziale Netzwerke).'],
      ['Rechtsgrundlage', 'Art. 6 Abs. 1 lit. a DSGVO (deine Einwilligung am Eingang) für die oben beschriebene lokale Verarbeitung; Art. 6 Abs. 1 lit. f DSGVO für die technische Auslieferung durch den Hoster.'],
      ['Deine Rechte', 'Du hast Rechte auf Auskunft, Berichtigung, Löschung, Einschränkung, Datenübertragbarkeit und Widerspruch und kannst deine Einwilligung jederzeit widerrufen (lösche dafür die Websitedaten im Browser). Du kannst dich bei deiner Datenschutzbehörde beschweren.'],
      ['Kinder und Jugendliche', 'Unter 16 Jahren brauchst du die Erlaubnis eines Elternteils oder Vormunds, um diese Seite zu nutzen.'],
    ],
    cookies: [
      ['Keine Cookies', 'Diese Seite setzt keine Cookies und nutzt keine Tracking- oder Werbetechnik.'],
      ['Was in deinem Browser gespeichert wird', 'Nur unbedingt erforderlicher Speicher: (1) „lang“: deine Sprachwahl; (2) „consent-v1“: dass du den Hinweis am Eingang bestätigt hast; (3) eine IndexedDB-Datenbank für den Tresor, nur wenn du einen Tresor anlegst. Nichts davon verlässt dein Gerät. Da dieser Speicher für die von dir gewünschte Funktion erforderlich ist, braucht er nach § 25 Abs. 2 TDDDG kein gesondertes Cookie-Banner.'],
      ['Löschen', 'Lösche die Websitedaten für diese Adresse in den Browsereinstellungen.'],
    ],
    terms: [
      ['Zweck', 'Die Seite dient der Bildung und Unterhaltung. Sie ist kein Medizinprodukt und gibt keine Diagnose, keine Behandlungshinweise und kein Urteil über Attraktivität, Gesundheit oder Wert.'],
      ['Schätzungen und Grenzen', 'Messwerte stammen aus automatischer Punkterkennung auf einem einzelnen Foto und sind Schätzungen. Sie ändern sich mit Kamerawinkel, Objektiv, Licht, Ausdruck und Haltung. Der 3D-Kopf wird aus dem Foto geschätzt; Tiefe und Hinterkopf sind abgeleitet. Das Anatomiemodell ist eine vereinfachte, prozedurale Darstellung und kein lizenzierter oder klinisch genauer Atlas.'],
      ['Deine Fotos', 'Nutze nur Fotos von dir oder von Personen, die einverstanden sind. Nutze keine Fotos von Kindern ohne Einwilligung der Sorgeberechtigten. Nutze die Seite nicht, um Menschen zu belästigen, zu identifizieren oder zu profilieren.'],
      ['Keine Gewähr und Haftung', 'Die Seite wird unentgeltlich und ohne Gewähr bereitgestellt. Die Haftung ist ausgeschlossen, außer bei Vorsatz und grober Fahrlässigkeit, bei Verletzung von Leben, Körper oder Gesundheit und soweit das Gesetz zwingend anderes vorschreibt.'],
      ['Änderungen und Recht', 'Diese Dokumente können sich ändern; es gilt die hier angezeigte Fassung. Es gilt deutsches Recht, soweit nicht zwingende Verbraucherschutzvorschriften deines Wohnsitzlandes entgegenstehen.'],
    ],
  },
};

export function ui() { return DOCS[getLang()].ui; }

function fill(box, kind) {
  const doc = DOCS[getLang()];
  box.replaceChildren();
  const h = document.createElement('h2'); h.textContent = doc.ui[kind]; box.append(h);
  for (const [title, text] of doc[kind]) {
    const h3 = document.createElement('h3'); h3.textContent = title;
    const p = document.createElement('p'); p.textContent = text;
    box.append(h3, p);
  }
}

export function initLegal() {
  const dlg = document.getElementById('legal');
  const body = document.getElementById('legal-body');
  const gate = document.getElementById('consent');
  let open = null;

  const labels = () => {
    const u = ui();
    document.querySelectorAll('[data-legal]').forEach((b) => { b.textContent = u[b.dataset.legal]; });
    document.getElementById('legal-close').textContent = u.close;
    document.getElementById('consent-title').textContent = u.gateTitle;
    document.getElementById('consent-text').textContent = u.gateText;
    document.getElementById('consent-links-label').textContent = u.gateLinks;
    document.getElementById('consent-yes').textContent = u.accept;
    document.getElementById('consent-no').textContent = u.gateNo;
  };
  const show = (kind) => { open = kind; fill(body, kind); if (!dlg.open) dlg.showModal(); };

  document.addEventListener('click', (e) => { const k = e.target.closest('[data-legal]')?.dataset.legal; if (k) show(k); });
  document.getElementById('legal-close').addEventListener('click', () => dlg.close());
  document.addEventListener('languagechange', () => { labels(); if (dlg.open) fill(body, open); });
  labels();

  let given = false;
  try { given = localStorage.getItem(CONSENT_KEY) === 'yes'; } catch { given = false; }
  if (given) return;
  // No consent yet: the gate stays up, cannot be dismissed with Escape, and has no way around it.
  gate.addEventListener('cancel', (e) => e.preventDefault());
  document.getElementById('consent-yes').addEventListener('click', () => {
    try { localStorage.setItem(CONSENT_KEY, 'yes'); } catch { /* not persisted; the notice returns on the next visit */ }
    gate.close();
  });
  gate.showModal();
}
