// Privacy policy, cookie policy, terms and legal notice (EN/DE), plus the entrance notice.
// Facts stated here must match what the code does: no cookies, no analytics, no third-party requests,
// localStorage for the language, consent, free-trial counter and licence key only, IndexedDB only for the optional encrypted vault.
import { getLang } from './i18n.js';

const CONSENT_KEY = 'consent-v1';
const OPERATOR_EN = '[Operator name and postal address: to be completed by the site owner before publication]';
const OPERATOR_DE = '[Name und Anschrift des Betreibers: vom Seiteninhaber vor der Veröffentlichung zu ergänzen]';
const CONTACT_EN = '[Contact email: to be completed by the site owner]';
const CONTACT_DE = '[Kontakt-E-Mail: vom Seiteninhaber zu ergänzen]';

const DOCS = {
  en: {
    ui: { privacy: 'Privacy policy', cookies: 'Cookie policy', terms: 'Terms of use', imprint: 'Legal notice', close: 'Close', accept: 'I understand and agree',
      gateTitle: 'Before you start', gateText: 'This site analyses face photos entirely inside your browser. Nothing is uploaded, no cookies are set and nothing is tracked. By continuing you confirm that you have read the documents below, that the photos you use show you or someone who agreed, and that you are at least 16 years old or have a parent or guardian\'s permission.',
      gateLinks: 'Read:', gateNo: 'You need to agree to use the site.' },
    privacy: [
      ['Provider', OPERATOR_EN + ' ' + CONTACT_EN],
      ['What this site does', 'It measures proportions in a face photo, ranks the result on a ladder and shows an educational 3D body model. All of this runs in your browser on your own device.'],
      ['Data minimisation', 'The site has no accounts and asks for no name, email address, location or phone number. It has no analytics, no advertising and no server of its own that receives your data. The operator therefore has no access to your photos, your results or your vault.'],
      ['Data we process', 'Photos you choose and the face landmarks and measurements calculated from them stay in your browser\'s memory and are discarded when you close or reload the page. They are never sent to a server of this project. Face landmarks can count as biometric data; we use them only to show you your own results, only on your device, and only because you chose to load a photo and agreed here.'],
      ['Optional private vault', 'If you create a vault, photos and results are encrypted with AES-256-GCM using a key derived from your passphrase (PBKDF2, 600,000 rounds) and stored in your browser\'s IndexedDB. We cannot read them and cannot recover a forgotten passphrase. You can delete them at any time in the vault or by clearing site data in your browser.'],
      ['Free trial and licence', 'To count free analyses the site stores a number in your browser. A licence key that you enter is checked on your device against a public key and is stored in your browser. Neither is sent anywhere by this site.'],
      ['Payments', 'If paid access is offered, the purchase is handled by an external payment provider on its own page under its own privacy policy. The operator receives only what the provider passes on to issue your licence key (for example your email address and the payment confirmation), keeps it only as long as the contract and legal retention duties require, and never receives card details or photos.'],
      ['Security', 'Photos are processed locally. The site restricts itself to loading its own files (content security policy), uses encrypted connections, and keeps the vault key only in memory while the vault is open. No system is perfectly secure; keep your device and browser up to date and choose a long passphrase.'],
      ['Hosting', 'The site is served by a hosting provider (currently GitHub Pages, GitHub Inc., USA). Like any web host, it receives technical request data such as your IP address when your browser loads the page; see its privacy statement. This project has no access to those logs and loads no other external resources (no fonts, analytics, advertising or social media).'],
      ['Legal basis', 'Art. 6(1)(a) GDPR (your consent, given at the entrance notice) for the local processing described above; Art. 6(1)(b) and (c) for licence purchases and the related legal duties; Art. 6(1)(f) for the technical delivery of the page by the host.'],
      ['Your rights', 'You have the right to access, rectification, erasure, restriction, portability and objection, and to withdraw consent at any time (clear the site data in your browser to remove everything stored on your device). You may complain to your data protection authority.'],
      ['Children and young people', 'Under 16 you need the permission of a parent or guardian to use this site. Licences can only be bought by adults or with a guardian\'s consent.'],
    ],
    cookies: [
      ['No cookies', 'This site sets no cookies and uses no tracking or advertising technologies.'],
      ['What is stored in your browser', 'Strictly necessary storage only: (1) "lang": your language choice; (2) "consent-v1": that you accepted the entrance notice; (3) "scans-v1": how many free analyses you used today; (4) "license-v1": your licence key, only if you activate one; (5) "admin-v1": admin access, only if the owner unlocks it; (6) "face-ranking-v1": the scores, a small thumbnail and the name of each analysed front photo for the ranking tab, not encrypted and never uploaded; (7) "settings-v1": your display settings; (8) an IndexedDB database for the vault, created only if you create a vault. None of it leaves your device. Because this storage is needed for the functions you request, it does not need a separate cookie banner under § 25(2) TDDDG.'],
      ['Deleting it', 'Clear the site data for this address in your browser settings. This also resets the free trial counter.'],
    ],
    terms: [
      ['Purpose', 'The site is for education and entertainment. It is not a medical device and gives no diagnosis, treatment advice or judgement of attractiveness, health or worth.'],
      ['Estimates and limits', 'Measurements come from automatic landmark detection on a single photo and are estimates. They change with camera angle, lens, lighting, expression and pose.'],
      ['Ranking ladder', 'The ranking ladder (Sub 3 to Adamlite) borrows community slang and only shows how closely measured proportions match reference ranges. It is not a scientific rating of a person, and the top rung, True Adam, is a theoretical ideal that cannot be reached.'],
      ['Your photos', 'Only use photos of yourself or of people who agreed. Do not use photos of children without a guardian\'s consent. Do not use the site to harass, identify or profile people.'],
      ['Free trial and paid access', 'A number of analyses is free. Further analyses may require a licence key, whose price, duration and payment terms are shown before you buy. Licence keys are personal and may not be resold. If you are a consumer in the EU you may have a 14-day right of withdrawal for digital content, which ends early once you ask for immediate access and acknowledge this; the details are shown at purchase.'],
      ['No warranty and liability', 'The free part is provided as is and without warranty. For paid access, statutory warranty rights remain unaffected. Liability is excluded except for intent and gross negligence, injury to life, body or health, breach of essential contractual duties (limited to foreseeable damage), and where the law requires otherwise.'],
      ['Changes and law', 'These documents may change; the version in force is the one shown here. German law applies, subject to mandatory consumer protection rules of your country of residence.'],
    ],
    imprint: [
      ['Provider', OPERATOR_EN],
      ['Contact', CONTACT_EN],
      ['Further details', '[If the site is run commercially: VAT ID and trade register details, to be completed by the site owner]'],
    ],
  },
  de: {
    ui: { privacy: 'Datenschutzerklärung', cookies: 'Cookie-Richtlinie', terms: 'Nutzungsbedingungen', imprint: 'Impressum', close: 'Schließen', accept: 'Verstanden und einverstanden',
      gateTitle: 'Bevor es losgeht', gateText: 'Diese Seite analysiert Gesichtsfotos vollständig in deinem Browser. Es wird nichts hochgeladen, es werden keine Cookies gesetzt und nichts wird verfolgt. Mit „Weiter“ bestätigst du, dass du die folgenden Dokumente gelesen hast, dass die Fotos dich oder eine einverstandene Person zeigen und dass du mindestens 16 Jahre alt bist oder die Erlaubnis eines Elternteils oder Vormunds hast.',
      gateLinks: 'Lesen:', gateNo: 'Du musst zustimmen, um die Seite zu nutzen.' },
    privacy: [
      ['Anbieter', OPERATOR_DE + ' ' + CONTACT_DE],
      ['Was die Seite macht', 'Sie misst Proportionen in einem Gesichtsfoto, ordnet das Ergebnis auf einer Leiter ein und zeigt ein lehrreiches 3D-Körpermodell. Alles läuft in deinem Browser auf deinem eigenen Gerät.'],
      ['Datensparsamkeit', 'Die Seite hat keine Konten und fragt nicht nach Name, E-Mail-Adresse, Standort oder Telefonnummer. Sie hat keine Analyse, keine Werbung und keinen eigenen Server, der deine Daten empfängt. Der Betreiber hat deshalb keinen Zugriff auf deine Fotos, deine Ergebnisse oder deinen Tresor.'],
      ['Verarbeitete Daten', 'Fotos, die du auswählst, sowie die daraus berechneten Gesichtspunkte und Messwerte bleiben im Arbeitsspeicher deines Browsers und werden beim Schließen oder Neuladen der Seite verworfen. Sie werden nie an einen Server dieses Projekts gesendet. Gesichtspunkte können biometrische Daten sein; wir nutzen sie nur, um dir deine eigenen Ergebnisse zu zeigen, nur auf deinem Gerät und nur, weil du ein Foto geladen und hier zugestimmt hast.'],
      ['Optionaler privater Tresor', 'Wenn du einen Tresor anlegst, werden Fotos und Ergebnisse mit AES-256-GCM verschlüsselt (Schlüssel aus deiner Passphrase, PBKDF2, 600.000 Runden) und in der IndexedDB deines Browsers gespeichert. Wir können sie nicht lesen und eine vergessene Passphrase nicht wiederherstellen. Du kannst sie jederzeit im Tresor oder durch Löschen der Websitedaten im Browser entfernen.'],
      ['Testphase und Lizenz', 'Um die kostenlosen Analysen zu zählen, speichert die Seite eine Zahl in deinem Browser. Ein Lizenzschlüssel, den du eingibst, wird auf deinem Gerät gegen einen öffentlichen Schlüssel geprüft und in deinem Browser gespeichert. Nichts davon sendet diese Seite irgendwohin.'],
      ['Zahlungen', 'Wenn ein kostenpflichtiger Zugang angeboten wird, wickelt ein externer Zahlungsdienstleister den Kauf auf seiner eigenen Seite nach seiner eigenen Datenschutzerklärung ab. Der Betreiber erhält nur, was der Dienstleister zur Ausstellung deines Lizenzschlüssels weitergibt (zum Beispiel deine E-Mail-Adresse und die Zahlungsbestätigung), speichert es nur so lange, wie Vertrag und gesetzliche Aufbewahrungspflichten es verlangen, und erhält nie Kartendaten oder Fotos.'],
      ['Sicherheit', 'Fotos werden lokal verarbeitet. Die Seite lädt nur ihre eigenen Dateien (Content Security Policy), nutzt verschlüsselte Verbindungen und hält den Tresorschlüssel nur im Arbeitsspeicher, solange der Tresor offen ist. Kein System ist perfekt sicher; halte Gerät und Browser aktuell und wähle eine lange Passphrase.'],
      ['Hosting', 'Die Seite wird von einem Hosting-Anbieter ausgeliefert (derzeit GitHub Pages, GitHub Inc., USA). Wie jeder Webhoster erhält er beim Laden der Seite technische Anfragedaten wie deine IP-Adresse; siehe seine Datenschutzerklärung. Dieses Projekt hat keinen Zugriff auf diese Protokolle und lädt keine weiteren externen Ressourcen (keine Schriften, keine Analyse, Werbung oder soziale Netzwerke).'],
      ['Rechtsgrundlage', 'Art. 6 Abs. 1 lit. a DSGVO (deine Einwilligung am Eingang) für die oben beschriebene lokale Verarbeitung; Art. 6 Abs. 1 lit. b und c DSGVO für Lizenzkäufe und damit verbundene gesetzliche Pflichten; Art. 6 Abs. 1 lit. f DSGVO für die technische Auslieferung durch den Hoster.'],
      ['Deine Rechte', 'Du hast Rechte auf Auskunft, Berichtigung, Löschung, Einschränkung, Datenübertragbarkeit und Widerspruch und kannst deine Einwilligung jederzeit widerrufen (lösche dafür die Websitedaten im Browser, um alles auf deinem Gerät zu entfernen). Du kannst dich bei deiner Datenschutzbehörde beschweren.'],
      ['Kinder und Jugendliche', 'Unter 16 Jahren brauchst du die Erlaubnis eines Elternteils oder Vormunds, um diese Seite zu nutzen. Lizenzen können nur Erwachsene oder mit Einwilligung der Sorgeberechtigten kaufen.'],
    ],
    cookies: [
      ['Keine Cookies', 'Diese Seite setzt keine Cookies und nutzt keine Tracking- oder Werbetechnik.'],
      ['Was in deinem Browser gespeichert wird', 'Nur unbedingt erforderlicher Speicher: (1) „lang“: deine Sprachwahl; (2) „consent-v1“: dass du den Hinweis am Eingang bestätigt hast; (3) „scans-v1“: wie viele kostenlose Analysen du heute genutzt hast; (4) „license-v1“: dein Lizenzschlüssel, nur wenn du einen aktivierst; (5) „admin-v1“: Admin-Zugang, nur wenn der Betreiber ihn freischaltet; (6) „face-ranking-v1“: die Werte, ein kleines Vorschaubild und der Name jedes analysierten Frontfotos für die Ranglisten-Seite, unverschlüsselt und nie hochgeladen; (7) „settings-v1“: deine Anzeige-Einstellungen; (8) eine IndexedDB-Datenbank für den Tresor, nur wenn du einen Tresor anlegst. Nichts davon verlässt dein Gerät. Da dieser Speicher für die von dir gewünschten Funktionen erforderlich ist, braucht er nach § 25 Abs. 2 TDDDG kein gesondertes Cookie-Banner.'],
      ['Löschen', 'Lösche die Websitedaten für diese Adresse in den Browsereinstellungen. Dadurch wird auch der Zähler der kostenlosen Analysen zurückgesetzt.'],
    ],
    terms: [
      ['Zweck', 'Die Seite dient der Bildung und Unterhaltung. Sie ist kein Medizinprodukt und gibt keine Diagnose, keine Behandlungshinweise und kein Urteil über Attraktivität, Gesundheit oder Wert.'],
      ['Schätzungen und Grenzen', 'Messwerte stammen aus automatischer Punkterkennung auf einem einzelnen Foto und sind Schätzungen. Sie ändern sich mit Kamerawinkel, Objektiv, Licht, Ausdruck und Haltung.'],
      ['Rangleiter', 'Die Rangleiter (Sub 3 bis Adamlite) greift Slang aus dem Netz auf und zeigt nur, wie nah gemessene Proportionen an Referenzbereichen liegen. Sie ist keine wissenschaftliche Bewertung eines Menschen, und die oberste Stufe, True Adam, ist ein theoretisches Ideal, das nicht erreicht werden kann.'],
      ['Deine Fotos', 'Nutze nur Fotos von dir oder von Personen, die einverstanden sind. Nutze keine Fotos von Kindern ohne Einwilligung der Sorgeberechtigten. Nutze die Seite nicht, um Menschen zu belästigen, zu identifizieren oder zu profilieren.'],
      ['Testphase und kostenpflichtiger Zugang', 'Eine Anzahl von Analysen ist kostenlos. Weitere Analysen können einen Lizenzschlüssel erfordern; Preis, Laufzeit und Zahlungsbedingungen werden vor dem Kauf angezeigt. Lizenzschlüssel sind persönlich und dürfen nicht weiterverkauft werden. Als Verbraucher in der EU hast du bei digitalen Inhalten möglicherweise ein 14-tägiges Widerrufsrecht, das vorzeitig erlischt, wenn du die sofortige Bereitstellung verlangst und dies bestätigst; die Einzelheiten werden beim Kauf angezeigt.'],
      ['Keine Gewähr und Haftung', 'Der kostenlose Teil wird ohne Gewähr bereitgestellt. Beim kostenpflichtigen Zugang bleiben gesetzliche Gewährleistungsrechte unberührt. Die Haftung ist ausgeschlossen, außer bei Vorsatz und grober Fahrlässigkeit, bei Verletzung von Leben, Körper oder Gesundheit, bei Verletzung wesentlicher Vertragspflichten (begrenzt auf den vorhersehbaren Schaden) und soweit das Gesetz zwingend anderes vorschreibt.'],
      ['Änderungen und Recht', 'Diese Dokumente können sich ändern; es gilt die hier angezeigte Fassung. Es gilt deutsches Recht, soweit nicht zwingende Verbraucherschutzvorschriften deines Wohnsitzlandes entgegenstehen.'],
    ],
    imprint: [
      ['Anbieter', OPERATOR_DE],
      ['Kontakt', CONTACT_DE],
      ['Weitere Angaben', '[Bei gewerblichem Betrieb: USt-IdNr. und Handelsregisterangaben, vom Seiteninhaber zu ergänzen]'],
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
  const show = (kind) => { open = kind; fill(body, kind); if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; };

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
