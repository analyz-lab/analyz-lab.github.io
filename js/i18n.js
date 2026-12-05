// English / German text. The English wording of each face measurement (label and note) lives in
// metrics.js next to the formula; its German version is in METRICS_DE below. A test checks that nothing is missing.
import { AppError } from './errors.js';

export const LANGS = ['en', 'de'];
const STORE_KEY = 'lang';

const TEXT = {
  en: {
    'app.title': 'Face and Anatomy Lab',
    'home.eyebrow': 'Private, in your browser', 'home.title': 'Explore faces and anatomy',
    'home.sub': 'Measure the proportions of a face from one photo, see where it lands on a ranking ladder, and explore the human body layer by layer. Everything runs privately in your browser.',
    'home.analyze': 'Analyze', 'home.anatomy': 'or explore the 3D anatomy',
    'home.chip1': 'Photos never leave your device', 'home.chip2': 'English and Deutsch', 'home.chip3': 'No account, no tracking',
    'how.1.t': 'Add a photo', 'how.1.d': 'A front photo, and a side photo if you like.',
    'how.2.t': 'Explore each area', 'how.2.d': 'Lines, angles and a score for eyes, nose, mouth, jaw and more.',
    'how.3.t': 'Rank and save', 'how.3.d': 'See where the result lands on the ladder and keep photos in your private vault.',
    'upload.choose': 'Choose or drop a photo',
    'nav.face': 'Face analyzer', 'nav.anatomy': '3D anatomy',
    'face.privacy': 'Your photos are processed in this browser tab and never uploaded. Saved photos are encrypted with your passphrase on this device only.',
    'mode.analyze': 'Analyze', 'mode.vault': 'Private photos',
    'badge.locked': 'locked', 'badge.open': 'open',
    'upload.front.title': 'Front photo',
    'upload.front.hint': 'Face straight on, neutral expression, even light, hair off the forehead',
    'upload.profile.title': 'Side photo (optional)',
    'upload.profile.hint': 'Head turned 45° to 75°, looking straight ahead',
    'save.btn': 'Save to private vault',
    'save.done.one': 'Saved 1 photo.', 'save.done.other': 'Saved {n} photos.',
    'tab.overview': 'Overview', 
    'a.symmetry': 'Symmetry', 'a.proportions': 'Proportions', 'a.eyes': 'Eye area', 'a.brows': 'Brows',
    'a.nose': 'Nose', 'a.mouth': 'Mouth & lips', 'a.jaw': 'Jaw & chin', 'a.profile': 'Side profile',
    
    'view.reset': 'Reset view',
    'view.help': 'Drag to spin. Double-click to start or stop auto-spin. Scroll to zoom.',
    
    'scores.note': 'Scores show how close each measurement is to a commonly cited reference range, from 0 to 100. They measure geometry, not attractiveness or health, and the ranges are approximate and not calibrated to any population.',
    'status.analyzing': 'Analyzing...',
    'overview.hint': 'Click an area to see its measurements.',
    'need.profile': 'Add a side photo above to see side-profile measurements.',
    'need.front': 'Add a front photo above.',
    'metric.ref': 'Reference {lo} to {hi}{unit}. Score {score}.',
    'unit.deg': '°', 'unit.pct': '%', 'unit.pct_face_w': '% of face width', 'unit.pct_face_h': '% of face height', 'unit.pct_nose': '% of nose length',
    'warn.turned': 'The head is turned about {deg}° away from the camera. Front-view ratios will be off; retake with your face straight on.',
    'warn.notturned': 'The head is only turned about {deg}°. Use a side photo, turned 45° to 75°; face detection fails on a perfect 90° profile.',
    'vault.setup.title': 'Create your private vault',
    'vault.setup.p1': 'Choose a passphrase of at least 12 characters. It encrypts every photo you save, on this device only.',
    'vault.setup.warn': 'There is no recovery: if you forget it, the photos are gone for good.',
    'vault.pass': 'Passphrase', 'vault.pass2': 'Repeat passphrase', 'vault.create': 'Create vault',
    'vault.restore.p': 'Moving to a new browser or computer? Restore a backup file here instead:',
    'vault.restore.btn': 'Restore from backup',
    'vault.locked.title': 'Vault locked', 'vault.unlock': 'Unlock', 'vault.lock': 'Lock now',
    'vault.export': 'Download encrypted backup', 'vault.wipe': 'Erase everything',
    'vault.idle': 'Locks by itself after 5 minutes without activity.',
    'vault.empty': 'No saved photos yet. Analyze a photo and press "Save to private vault".',
    'vault.how.title': 'How this protects your photos',
    'vault.how.body': 'Photos are encrypted in your browser with AES-256-GCM. The key comes from your passphrase (PBKDF2, 600,000 rounds) and is kept only in memory while the vault is unlocked. The encrypted data lives in this browser\'s own storage, and the site has no server and no account system, so nobody else can read it. Whoever knows your passphrase and uses this browser, or anyone who controls your device while it is unlocked, can still see your photos. Clearing this site\'s browser data erases the vault unless you downloaded a backup.',
    'vault.msg.creating': 'Creating vault...', 'vault.msg.created': 'Vault created and unlocked.',
    'vault.msg.unlocking': 'Unlocking...', 'vault.msg.locked': 'Vault locked.',
    'vault.msg.backup': 'Backup downloaded. It is encrypted, but keep it somewhere safe and remember your passphrase.',
    'vault.msg.restored': 'Backup restored. Enter the passphrase you used when you created it.',
    'vault.msg.erased': 'Vault erased.',
    'vault.msg.needvault': 'Create or unlock your vault first, then go back and press Save again.',
    'card.front': 'Front photo, {date}', 'card.side': 'Side photo, {date}', 'card.open': 'Open', 'card.delete': 'Delete',
    'confirm.delete': 'Delete this photo permanently?',
    'confirm.wipe': 'This permanently erases all saved photos and the vault from this browser. Continue?',
    'err.no_face': 'No face found. Use a clear, well-lit photo with the whole face visible.',
    'err.too_large': 'That image is larger than 25 MB.',
    'err.unreadable': 'Could not read that file as an image.',
    'err.unexpected': 'Something went wrong: {message}',
    'err.mismatch': 'The two passphrases do not match.',
    'err.pass_short': 'Passphrase must be at least {min} characters',
    'err.locked': 'Vault is locked',
    'err.exists': 'A vault already exists on this device',
    'err.no_vault': 'No vault exists on this device',
    'err.wrong_pass': 'Wrong passphrase',
    'err.not_found': 'Photo not found',
    'err.bad_backup': 'Not a vault backup file',
    'err.import_blocked': 'This device already has a vault; import is only allowed into an empty browser',
    'err.blocked': 'Close other tabs of this site, then try again',
    'err.insecure': 'The vault needs HTTPS or localhost. Open this site over https:// or from http://localhost.',
    'anatomy.privacy': 'A generic educational model. It is not made from your photos and is not medically exact.',
    'body.view': 'View', 'body.real': 'Realistic', 'body.xray': 'X-ray', 'body.layers': 'Layers (X-ray)',
    'body.muscles': 'Muscles', 'body.organs': 'Organs', 'body.skeleton': 'Skeleton', 'body.nerves': 'Nerves', 'body.vessels': 'Blood vessels',
    'body.cut': 'Open the front of the torso', 'body.face': 'Face', 'body.face.noah': 'Noah', 'body.face.marcus': 'Marcus', 'body.face.kenji': 'Kenji', 'body.focus': 'Zoom to', 'body.focus.full': 'Whole body', 'body.focus.torso': 'Torso', 'body.focus.head': 'Head',
    'body.help': 'Drag to spin. Double-click to start or stop auto-spin. Scroll to zoom. Hover a part to see its name.',
    
    
    'tier.about': 'About this ranking', 'tier.title': 'Ranking', 'tier.sub3': 'Sub 3', 'tier.sub5': 'Sub 5', 'tier.ltn': 'LTN', 'tier.mtn': 'MTN', 'tier.htn': 'HTN', 'tier.chadlite': 'Chadlite', 'tier.chad': 'Chad', 'tier.adamlite': 'Adamlite', 'tier.trueadam': 'True Adam',
    'tier.note': 'The ranking ladder is a community slang scale (Sub 3, Sub 5, LTN, MTN, HTN, Chadlite, Chad, Adamlite, True Adam). True Adam is a theoretical perfect face that no one can reach, so it stays locked. A weak jaw or eye area also holds the whole ranking back. Here it only shows how closely your measured proportions match the reference ranges. It is not a measure of attractiveness, health or worth, and the claim that looks decide a life is not supported by science.',
    'phase.step': 'Step {i} of {n}', 'phase.scan': 'Finding the face points', 'phase.outline': 'Tracing the outlines ({i}/{n})', 'phase.measure': 'Measuring: {name}', 'phase.score': 'Scoring the measurements',
    'feat.1.t': 'Measure', 'feat.1.d': 'Landmarks are placed on your photo and every proportion is compared with a reference range.',
    'feat.2.t': 'Rank', 'feat.2.d': 'Each area gets a score and a colour, and the overall result lands on a ladder from Sub 3 to Adamlite.',
    'feat.3.t': 'Explore', 'feat.3.d': 'Spin a 3D body and peel back muscles, organs, bones, nerves and blood vessels.',
    'feat.4.t': 'Stay private', 'feat.4.d': 'Photos never leave your device. Saved results are encrypted with your passphrase, and we cannot read them.',
    'trial.left': 'Free analyses left in your trial: {n}', 'trial.over': 'Your free trial is finished',
    'paywall.title': 'Your free trial is finished', 'paywall.text': 'You have used your free analyses. A licence key unlocks unlimited analyses. Everything still runs on your device and your photos are never uploaded.',
    'paywall.buy': 'Get a licence', 'paywall.have': 'Already have a key?', 'paywall.ph': 'Paste your licence key', 'paywall.activate': 'Activate', 'paywall.close': 'Close',
    'license.ok': 'Licence activated.', 'err.license_invalid': 'That licence key is not valid.', 'err.license_expired': 'That licence key has expired.',
    'err.trial_over': 'Your free trial is finished. Unlock with a licence key to continue.', 'skip': 'Skip to content',
    'body.loading': 'Loading the 3D model…',
    'overview.overall': 'Overall balance of the measured proportions. Use the tabs above for the details of each area.',
    'footer.medical': 'Educational and informational only. Not medical advice, and not a measure of attractiveness or health. An independent project.',
    'tab.ascend': 'How to ascend',
    'ascend.intro': 'Ideas for each area, with the weakest first. Changing how you look is slow and optional: start with the simple habits and give them months, not days.',
    'ascend.adult': 'Cosmetic procedures such as fillers or surgery are for adults only and only with a licensed doctor. Never order injectables or medicines online.',
    'ascend.strong': 'This area is already strong. Nothing to change here.',
    'ascend.general': 'For every face',
    'cap.note': 'Your {area} score limits the overall ranking. Improving that area is the fastest way up.',
    'tip.symmetry.1': 'Take the photo straight on, with a neutral face and the head level. Much of the measured asymmetry comes from a tilted head or camera.',
    'tip.symmetry.2': 'Chew on both sides and avoid always sleeping on the same side or resting your chin on one hand.',
    'tip.symmetry.3': 'If your bite feels uneven, ask a dentist or orthodontist. Do not guess.',
    'tip.proportions.1': 'A haircut with the right length on top and sides and a tidy hairline balances the upper, middle and lower thirds of the face.',
    'tip.proportions.2': 'Losing excess body fat changes face width the most. Glasses frames also shift how wide or long a face looks.',
    'tip.eyes.1': 'Dark circles and hollows: sleep 8 to 10 hours, drink water, use sunscreen daily and try a caffeine or vitamin C eye cream. A cold compress helps puffiness.',
    'tip.eyes.2': 'Fillers such as hyaluronic acid can soften under-eye hollows. Adults only, with a licensed doctor.',
    'tip.eyes.3': 'Darker lashes (tinting or mascara) and clean, shaped brows make the eyes look more defined and open.',
    'tip.brows.1': 'Dye or tint the brows one shade darker so they frame the eyes. Keep the natural shape and do not over-pluck.',
    'tip.brows.2': 'Brush brows upward and trim only stray hairs. A small brow gel keeps a clean line.',
    'tip.nose.1': 'Photograph from about 1.5 to 2 metres with zoom. Close-up wide-angle lenses make noses look bigger.',
    'tip.nose.2': 'Nose shape is mostly fixed. Only an adult, with a licensed surgeon, should ever consider changing it.',
    'tip.mouth.1': 'Exfoliate lightly and use a lip balm with sunscreen to keep lips smooth and even in colour.',
    'tip.mouth.2': 'Dental care and whitening make the smile stronger. A dentist can advise on braces or aligners.',
    'tip.mouth.3': 'A relaxed, slightly closed mouth measures better than tense lips or a wide grin.',
    'tip.jaw.1': 'Get lean. Lower body fat shows the jawline and cheekbones more than any other change.',
    'tip.jaw.2': 'Train and strengthen the neck, keep your head level instead of forward, and trim facial hair so it follows the jaw.',
    'tip.jaw.3': 'Real jaw or chin issues need a dentist, orthodontist or surgeon. Online tricks have little evidence.',
    'tip.profile.1': 'Fix posture: a forward head and rounded shoulders flatten the profile.',
    'tip.profile.2': 'Bite and chin position affect the profile. An orthodontist can tell you what is realistic.',
    'tip.gen.1': 'Get lean at a steady, healthy pace with enough protein and strength training. No crash diets.',
    'tip.gen.2': 'Fix your skin: gentle cleanser, moisturiser, sunscreen of SPF 30 or higher every day. See a dermatologist for acne or scars.',
    'tip.gen.3': 'Sleep well, drink water, limit sugar and do not smoke. These show in the face within weeks.',
    'tip.gen.4': 'Get a haircut and grooming that suit your face shape. A good barber is cheap and works at once.',
  },
  de: {
    'app.title': 'Gesichts- und Anatomie-Labor',
    'home.eyebrow': 'Privat, in deinem Browser', 'home.title': 'Gesichter und Anatomie entdecken',
    'home.sub': 'Miss die Proportionen eines Gesichts aus einem Foto, sieh, wo es auf der Rangleiter landet, und erkunde den menschlichen Körper Schicht für Schicht. Alles läuft privat in deinem Browser.',
    'home.analyze': 'Analysieren', 'home.anatomy': 'oder die 3D-Anatomie erkunden',
    'home.chip1': 'Fotos verlassen nie dein Gerät', 'home.chip2': 'Deutsch und English', 'home.chip3': 'Kein Konto, kein Tracking',
    'how.1.t': 'Foto hinzufügen', 'how.1.d': 'Ein Frontfoto und, wenn du magst, ein Seitenfoto.',
    'how.2.t': 'Bereiche erkunden', 'how.2.d': 'Linien, Winkel und eine Bewertung für Augen, Nase, Mund, Kiefer und mehr.',
    'how.3.t': 'Einordnen und speichern', 'how.3.d': 'Sieh, wo das Ergebnis auf der Leiter landet, und bewahre Fotos im privaten Tresor auf.',
    'upload.choose': 'Foto wählen oder hierher ziehen',
    'nav.face': 'Gesichtsanalyse', 'nav.anatomy': '3D-Anatomie',
    'face.privacy': 'Deine Fotos werden in diesem Browser-Tab verarbeitet und nie hochgeladen. Gespeicherte Fotos werden mit deiner Passphrase verschlüsselt und bleiben nur auf diesem Gerät.',
    'mode.analyze': 'Analysieren', 'mode.vault': 'Private Fotos',
    'badge.locked': 'gesperrt', 'badge.open': 'offen',
    'upload.front.title': 'Frontfoto',
    'upload.front.hint': 'Gerade in die Kamera, neutraler Ausdruck, gleichmäßiges Licht, Haare aus der Stirn',
    'upload.profile.title': 'Seitenfoto (optional)',
    'upload.profile.hint': 'Kopf um 45° bis 75° gedreht, Blick geradeaus',
    'save.btn': 'Im privaten Tresor speichern',
    'save.done.one': '1 Foto gespeichert.', 'save.done.other': '{n} Fotos gespeichert.',
    'tab.overview': 'Übersicht', 
    'a.symmetry': 'Symmetrie', 'a.proportions': 'Proportionen', 'a.eyes': 'Augenpartie', 'a.brows': 'Augenbrauen',
    'a.nose': 'Nase', 'a.mouth': 'Mund und Lippen', 'a.jaw': 'Kiefer und Kinn', 'a.profile': 'Seitenprofil',
    
    'view.reset': 'Ansicht zurücksetzen',
    'view.help': 'Ziehen zum Drehen. Doppelklick startet oder stoppt die Auto-Drehung. Scrollen zum Zoomen.',
    
    'scores.note': 'Die Werte zeigen von 0 bis 100, wie nah jede Messung an einem häufig genannten Referenzbereich liegt. Sie messen Geometrie, nicht Attraktivität oder Gesundheit, und die Bereiche sind ungefähr und an keine Bevölkerungsgruppe angepasst.',
    'status.analyzing': 'Analysiere...',
    'overview.hint': 'Klicke auf einen Bereich, um seine Messwerte zu sehen.',
    'need.profile': 'Füge oben ein Seitenfoto hinzu, um Messwerte des Seitenprofils zu sehen.',
    'need.front': 'Füge oben ein Frontfoto hinzu.',
    'metric.ref': 'Referenz {lo} bis {hi}{unit}. Wert {score}.',
    'unit.deg': '°', 'unit.pct': '%', 'unit.pct_face_w': '% der Gesichtsbreite', 'unit.pct_face_h': '% der Gesichtshöhe', 'unit.pct_nose': '% der Nasenlänge',
    'warn.turned': 'Der Kopf ist etwa {deg}° von der Kamera weggedreht. Die Frontverhältnisse stimmen dann nicht; mache das Foto erneut mit geradem Blick.',
    'warn.notturned': 'Der Kopf ist nur etwa {deg}° gedreht. Nutze ein Seitenfoto mit 45° bis 75° Drehung; bei einem perfekten 90°-Profil erkennt die Gesichtserkennung nichts.',
    'vault.setup.title': 'Erstelle deinen privaten Tresor',
    'vault.setup.p1': 'Wähle eine Passphrase mit mindestens 12 Zeichen. Sie verschlüsselt jedes gespeicherte Foto, nur auf diesem Gerät.',
    'vault.setup.warn': 'Es gibt keine Wiederherstellung: Wenn du sie vergisst, sind die Fotos für immer weg.',
    'vault.pass': 'Passphrase', 'vault.pass2': 'Passphrase wiederholen', 'vault.create': 'Tresor erstellen',
    'vault.restore.p': 'Neuer Browser oder Computer? Stelle stattdessen hier eine Sicherungsdatei wieder her:',
    'vault.restore.btn': 'Aus Sicherung wiederherstellen',
    'vault.locked.title': 'Tresor gesperrt', 'vault.unlock': 'Entsperren', 'vault.lock': 'Jetzt sperren',
    'vault.export': 'Verschlüsselte Sicherung herunterladen', 'vault.wipe': 'Alles löschen',
    'vault.idle': 'Sperrt sich nach 5 Minuten ohne Aktivität von selbst.',
    'vault.empty': 'Noch keine gespeicherten Fotos. Analysiere ein Foto und drücke „Im privaten Tresor speichern“.',
    'vault.how.title': 'So werden deine Fotos geschützt',
    'vault.how.body': 'Die Fotos werden in deinem Browser mit AES-256-GCM verschlüsselt. Der Schlüssel entsteht aus deiner Passphrase (PBKDF2, 600.000 Runden) und liegt nur im Arbeitsspeicher, solange der Tresor entsperrt ist. Die verschlüsselten Daten liegen im eigenen Speicher dieses Browsers; die Seite hat keinen Server und keine Benutzerkonten, also kann sie sonst niemand lesen. Wer deine Passphrase kennt und diesen Browser benutzt, oder wer dein Gerät kontrolliert, während der Tresor entsperrt ist, kann die Fotos trotzdem sehen. Wenn du die Browserdaten dieser Seite löschst, ist der Tresor weg, außer du hast eine Sicherung heruntergeladen.',
    'vault.msg.creating': 'Erstelle Tresor...', 'vault.msg.created': 'Tresor erstellt und entsperrt.',
    'vault.msg.unlocking': 'Entsperre...', 'vault.msg.locked': 'Tresor gesperrt.',
    'vault.msg.backup': 'Sicherung heruntergeladen. Sie ist verschlüsselt, bewahre sie aber sicher auf und merke dir deine Passphrase.',
    'vault.msg.restored': 'Sicherung wiederhergestellt. Gib die Passphrase ein, mit der du den Tresor erstellt hast.',
    'vault.msg.erased': 'Tresor gelöscht.',
    'vault.msg.needvault': 'Erstelle oder entsperre zuerst deinen Tresor, geh dann zurück und drücke erneut auf Speichern.',
    'card.front': 'Frontfoto, {date}', 'card.side': 'Seitenfoto, {date}', 'card.open': 'Öffnen', 'card.delete': 'Löschen',
    'confirm.delete': 'Dieses Foto endgültig löschen?',
    'confirm.wipe': 'Das löscht alle gespeicherten Fotos und den Tresor in diesem Browser endgültig. Fortfahren?',
    'err.no_face': 'Kein Gesicht gefunden. Nutze ein klares, gut beleuchtetes Foto, auf dem das ganze Gesicht sichtbar ist.',
    'err.too_large': 'Das Bild ist größer als 25 MB.',
    'err.unreadable': 'Die Datei konnte nicht als Bild gelesen werden.',
    'err.unexpected': 'Etwas ist schiefgelaufen: {message}',
    'err.mismatch': 'Die beiden Passphrasen stimmen nicht überein.',
    'err.pass_short': 'Die Passphrase muss mindestens {min} Zeichen lang sein',
    'err.locked': 'Der Tresor ist gesperrt',
    'err.exists': 'Auf diesem Gerät gibt es schon einen Tresor',
    'err.no_vault': 'Auf diesem Gerät gibt es keinen Tresor',
    'err.wrong_pass': 'Falsche Passphrase',
    'err.not_found': 'Foto nicht gefunden',
    'err.bad_backup': 'Das ist keine Tresor-Sicherungsdatei',
    'err.import_blocked': 'Auf diesem Gerät gibt es schon einen Tresor; Importieren ist nur in einem leeren Browser erlaubt',
    'err.blocked': 'Schließe andere Tabs dieser Seite und versuche es erneut',
    'err.insecure': 'Der Tresor braucht HTTPS oder localhost. Öffne diese Seite über https:// oder http://localhost.',
    'anatomy.privacy': 'Ein allgemeines Lernmodell. Es wird nicht aus deinen Fotos erstellt und ist medizinisch nicht exakt.',
    'body.view': 'Ansicht', 'body.real': 'Realistisch', 'body.xray': 'Röntgen', 'body.layers': 'Ebenen (Röntgen)',
    'body.muscles': 'Muskeln', 'body.organs': 'Organe', 'body.skeleton': 'Skelett', 'body.nerves': 'Nerven', 'body.vessels': 'Blutgefäße',
    'body.cut': 'Vorderseite des Rumpfes öffnen', 'body.face': 'Gesicht', 'body.face.noah': 'Noah', 'body.face.marcus': 'Marcus', 'body.face.kenji': 'Kenji', 'body.focus': 'Zoom auf', 'body.focus.full': 'Ganzer Körper', 'body.focus.torso': 'Rumpf', 'body.focus.head': 'Kopf',
    'body.help': 'Ziehen zum Drehen. Doppelklick startet oder stoppt die Auto-Drehung. Scrollen zum Zoomen. Fahre über ein Teil, um seinen Namen zu sehen.',
    
    
    'tier.about': 'Über diesen Rang', 'tier.title': 'Rang', 'tier.sub3': 'Sub 3', 'tier.sub5': 'Sub 5', 'tier.ltn': 'LTN', 'tier.mtn': 'MTN', 'tier.htn': 'HTN', 'tier.chadlite': 'Chadlite', 'tier.chad': 'Chad', 'tier.adamlite': 'Adamlite', 'tier.trueadam': 'True Adam',
    'tier.note': 'Die Rangleiter ist eine Slang-Skala aus dem Netz (Sub 3, Sub 5, LTN, MTN, HTN, Chadlite, Chad, Adamlite, True Adam). True Adam ist ein theoretisch perfektes Gesicht, das niemand erreichen kann, deshalb bleibt es gesperrt. Ein schwacher Kiefer oder Augenbereich hält außerdem den ganzen Rang zurück. Hier zeigt sie nur, wie nah deine gemessenen Proportionen an den Referenzbereichen liegen. Sie sagt nichts über Attraktivität, Gesundheit oder Wert aus, und die Behauptung, das Aussehen entscheide über ein Leben, ist wissenschaftlich nicht belegt.',
    'phase.step': 'Schritt {i} von {n}', 'phase.scan': 'Gesichtspunkte werden gefunden', 'phase.outline': 'Umrisse werden nachgezeichnet ({i}/{n})', 'phase.measure': 'Messung: {name}', 'phase.score': 'Messwerte werden bewertet',
    'feat.1.t': 'Messen', 'feat.1.d': 'Auf deinem Foto werden Gesichtspunkte gesetzt und jede Proportion wird mit einem Referenzbereich verglichen.',
    'feat.2.t': 'Einordnen', 'feat.2.d': 'Jeder Bereich bekommt eine Punktzahl und eine Farbe, und das Gesamtergebnis landet auf einer Leiter von Sub 3 bis Adamlite.',
    'feat.3.t': 'Entdecken', 'feat.3.d': 'Drehe einen 3D-Körper und blende Muskeln, Organe, Knochen, Nerven und Blutgefäße ein.',
    'feat.4.t': 'Privat bleiben', 'feat.4.d': 'Fotos verlassen nie dein Gerät. Gespeicherte Ergebnisse werden mit deiner Passphrase verschlüsselt, wir können sie nicht lesen.',
    'trial.left': 'Kostenlose Analysen in deiner Testphase: {n}', 'trial.over': 'Deine kostenlose Testphase ist beendet',
    'paywall.title': 'Deine kostenlose Testphase ist beendet', 'paywall.text': 'Du hast deine kostenlosen Analysen verbraucht. Ein Lizenzschlüssel schaltet unbegrenzte Analysen frei. Alles läuft weiter auf deinem Gerät und deine Fotos werden nie hochgeladen.',
    'paywall.buy': 'Lizenz erwerben', 'paywall.have': 'Schon einen Schlüssel?', 'paywall.ph': 'Lizenzschlüssel einfügen', 'paywall.activate': 'Aktivieren', 'paywall.close': 'Schließen',
    'license.ok': 'Lizenz aktiviert.', 'err.license_invalid': 'Dieser Lizenzschlüssel ist ungültig.', 'err.license_expired': 'Dieser Lizenzschlüssel ist abgelaufen.',
    'err.trial_over': 'Deine kostenlose Testphase ist beendet. Schalte mit einem Lizenzschlüssel weiter frei.', 'skip': 'Zum Inhalt springen',
    'body.loading': 'Das 3D-Modell wird geladen…',
    'overview.overall': 'Gesamtbild der gemessenen Proportionen. Die Tabs oben zeigen die Details zu jedem Bereich.',
    'footer.medical': 'Nur zur Information und Bildung. Keine medizinische Beratung und kein Maß für Attraktivität oder Gesundheit. Ein unabhängiges Projekt.',
    'tab.ascend': 'So steigst du auf',
    'ascend.intro': 'Ideen für jeden Bereich, der schwächste zuerst. Das Aussehen zu verändern geht langsam und ist freiwillig: Beginne mit einfachen Gewohnheiten und gib ihnen Monate, nicht Tage.',
    'ascend.adult': 'Kosmetische Eingriffe wie Filler oder Operationen sind nur für Erwachsene und nur bei einer approbierten Ärztin oder einem Arzt. Bestelle nie Spritzen oder Medikamente online.',
    'ascend.strong': 'Dieser Bereich ist schon stark. Hier musst du nichts ändern.',
    'ascend.general': 'Für jedes Gesicht',
    'cap.note': 'Dein Wert bei {area} begrenzt den Gesamtrang. Diesen Bereich zu verbessern ist der schnellste Weg nach oben.',
    'tip.symmetry.1': 'Fotografiere frontal, mit neutralem Gesicht und geradem Kopf. Viel der gemessenen Asymmetrie kommt von einem schiefen Kopf oder einer schiefen Kamera.',
    'tip.symmetry.2': 'Kaue auf beiden Seiten und schlafe nicht immer auf derselben Seite oder stütze das Kinn nicht ständig auf eine Hand.',
    'tip.symmetry.3': 'Fühlt sich dein Biss ungleich an, frage eine Zahnärztin, einen Zahnarzt oder Kieferorthopäden. Rate nicht.',
    'tip.proportions.1': 'Ein Haarschnitt mit passender Länge oben und an den Seiten und ein sauberer Haaransatz gleichen oberes, mittleres und unteres Drittel aus.',
    'tip.proportions.2': 'Überschüssiges Körperfett abzubauen verändert die Gesichtsbreite am stärksten. Auch Brillengestelle verändern, wie breit oder lang ein Gesicht wirkt.',
    'tip.eyes.1': 'Augenringe und Vertiefungen: 8 bis 10 Stunden schlafen, Wasser trinken, täglich Sonnencreme und eine Augencreme mit Koffein oder Vitamin C. Kühlen hilft gegen Schwellungen.',
    'tip.eyes.2': 'Filler wie Hyaluronsäure können Vertiefungen unter den Augen mildern. Nur für Erwachsene, bei einer approbierten Ärztin oder einem Arzt.',
    'tip.eyes.3': 'Dunklere Wimpern (Färben oder Mascara) und gepflegte, geformte Brauen lassen die Augen klarer und offener wirken.',
    'tip.brows.1': 'Färbe die Brauen einen Ton dunkler, damit sie die Augen einrahmen. Behalte die natürliche Form und zupfe nicht zu viel.',
    'tip.brows.2': 'Bürste die Brauen nach oben und schneide nur einzelne lange Haare. Ein kleines Brauengel hält die Linie sauber.',
    'tip.nose.1': 'Fotografiere aus etwa 1,5 bis 2 Metern Abstand mit Zoom. Weitwinkel aus der Nähe lässt Nasen größer wirken.',
    'tip.nose.2': 'Die Nasenform ist größtenteils festgelegt. Nur Erwachsene sollten mit einem approbierten Chirurgen überhaupt über eine Änderung nachdenken.',
    'tip.mouth.1': 'Peele leicht und nutze einen Lippenpflegestift mit Sonnenschutz, damit die Lippen glatt und gleichmäßig gefärbt bleiben.',
    'tip.mouth.2': 'Zahnpflege und Aufhellung stärken das Lächeln. Eine Zahnärztin oder ein Zahnarzt berät zu Spange oder Alignern.',
    'tip.mouth.3': 'Ein entspannter, leicht geschlossener Mund misst sich besser als angespannte Lippen oder ein breites Grinsen.',
    'tip.jaw.1': 'Werde schlank. Weniger Körperfett zeigt Kieferlinie und Wangenknochen stärker als jede andere Veränderung.',
    'tip.jaw.2': 'Trainiere den Nacken, halte den Kopf gerade statt nach vorn und trimme den Bart so, dass er der Kieferlinie folgt.',
    'tip.jaw.3': 'Echte Kiefer- oder Kinnprobleme gehören zu Zahnarzt, Kieferorthopäde oder Chirurg. Für Tricks aus dem Netz gibt es kaum Belege.',
    'tip.profile.1': 'Verbessere die Haltung: Ein vorgeschobener Kopf und runde Schultern flachen das Profil ab.',
    'tip.profile.2': 'Biss und Kinnposition beeinflussen das Profil. Ein Kieferorthopäde sagt dir, was realistisch ist.',
    'tip.gen.1': 'Werde schlank in gleichmäßigem, gesundem Tempo, mit genug Eiweiß und Krafttraining. Keine Crash-Diäten.',
    'tip.gen.2': 'Kümmere dich um deine Haut: milder Reiniger, Feuchtigkeitscreme, jeden Tag Sonnenschutz ab LSF 30. Bei Akne oder Narben geh zur Hautärztin oder zum Hautarzt.',
    'tip.gen.3': 'Schlafe gut, trinke Wasser, iss weniger Zucker und rauche nicht. Das sieht man im Gesicht schon nach Wochen.',
    'tip.gen.4': 'Hol dir einen Haarschnitt und eine Pflege, die zu deiner Gesichtsform passen. Ein guter Barbier ist günstig und wirkt sofort.',
  },
};

const METRICS_DE = {
  sym_mean: ['Durchschnittliche Abweichung links/rechts', 'Jeder linke Punkt wird an der Gesichtsmitte gespiegelt und mit seinem rechten Gegenstück verglichen. Mimik und Kopfdrehung erhöhen den Wert.'],
  sym_chin: ['Kinn außermittig', 'Waagerechter Abstand des Kinns von der Mittellinie.'],
  sym_nose: ['Nasenspitze außermittig', 'Waagerechter Abstand der Nasenspitze von der Mittellinie.'],
  thirds: ['Mittleres Drittel : unteres Drittel', 'Augenbrauenlinie bis Nasenansatz im Vergleich zu Nasenansatz bis Kinn. Das obere Drittel wird nicht gemessen, weil der Haaransatz kein Messpunkt ist.'],
  lowsplit: ['Oberlippe : Untergesicht', 'Nasenansatz bis Mundlinie im Vergleich zu Mundlinie bis Kinn. Üblicher Referenzwert ist ein Verhältnis von 1:2.'],
  fwhr: ['Breite zu Obergesichtshöhe', 'Wangenbreite geteilt durch die Höhe von der Augenbrauenlinie bis zur Oberlippe.'],
  wh: ['Gesichtsbreite : Gesichtshöhe', 'Wangenbreite im Vergleich zur Höhe von der Stirnoberkante bis zum Kinn. Punkt 10 liegt unterhalb des Haaransatzes.'],
  ic: ['Augenabstand : Augenbreite', 'Die „Fünftel-Regel“: Der Abstand zwischen den Augen entspricht etwa einer Augenbreite.'],
  outer: ['Äußere Augenspanne : Gesichtsbreite', 'Abstand zwischen den äußeren Augenwinkeln im Vergleich zur Wangenbreite.'],
  tilt: ['Augenwinkelneigung (Durchschnitt beider Augen)', 'Winkel der Linie vom inneren zum äußeren Augenwinkel. Positiv heißt: Der äußere Winkel liegt höher.'],
  open: ['Augenöffnung (Höhe : Breite)', 'Ändert sich stark bei Blinzeln, Zusammenkneifen oder Lächeln.'],
  size: ['Augenbreite : Gesichtsbreite', 'Durchschnittliche Augenbreite im Vergleich zur Wangenbreite.'],
  eyesym: ['Unterschied der Augenbreite links/rechts', 'Wie stark sich die beiden Augenbreiten unterscheiden.'],
  btilt: ['Brauenneigung (Durchschnitt beider Brauen)', 'Winkel vom inneren zum äußeren Ende jeder Braue. Positiv heißt: nach außen ansteigend.'],
  bgap: ['Abstand Braue zu Oberlid : Augenbreite', 'Senkrechter Abstand zwischen dem höchsten Punkt der Braue und dem Oberlid.'],
  bsym: ['Höhenunterschied der Brauen links/rechts', 'Senkrechter Unterschied zwischen den beiden Brauenhöchstpunkten.'],
  nw_ic: ['Nasenbreite : Augenabstand', 'Breite der Nasenflügel im Vergleich zum Abstand zwischen den inneren Augenwinkeln.'],
  nw_face: ['Nasenbreite : Gesichtsbreite', 'Breite der Nasenflügel im Vergleich zur Wangenbreite.'],
  nlen: ['Nasenlänge : Gesichtshöhe', 'Länge von der Nasenwurzel bis zum Nasenansatz im Vergleich zur Gesichtshöhe.'],
  mw_nw: ['Mundbreite : Nasenbreite', 'Mundwinkel zu Mundwinkel im Vergleich zur Breite der Nasenflügel.'],
  mw_face: ['Mundbreite : Gesichtsbreite', 'Mundwinkel zu Mundwinkel im Vergleich zur Wangenbreite.'],
  lips: ['Oberlippe : Unterlippe (Höhe)', 'Höhe des Lippenrots. Am besten bei geschlossenem, entspanntem Mund.'],
  ctilt: ['Neigung der Mundwinkel', 'Positiv heißt: Die Mundwinkel liegen über der Lippenlinie, wie bei einem leichten Lächeln.'],
  phil: ['Philtrum : Kinnhöhe', 'Nasenansatz bis Oberlippe im Vergleich zu Unterlippe bis Kinn.'],
  jangle: ['Kieferwinkel (Durchschnitt beider Seiten)', 'Winkel an der Kieferecke zwischen Wange und Kinn. Nur ungefähr: Er wird aus Konturpunkten abgelesen.'],
  jw: ['Kieferbreite : Wangenbreite', 'Breite an den Kieferecken im Vergleich zur Wangenbreite.'],
  chinw: ['Kinnbreite : Mundbreite', 'Kinnbreite im Vergleich zur Mundbreite.'],
  lowh: ['Höhe des Untergesichts : Gesichtsbreite', 'Nasenansatz bis Kinn im Vergleich zur Wangenbreite.'],
  jsym: ['Längenunterschied der Kieferlinie links/rechts', 'Länge vom Kinn bis zur Kieferecke auf jeder Seite.'],
  nasolab: ['Nasen-Lippen-Winkel', 'Winkel am Nasenansatz zwischen Nasenspitze und Oberlippe. Nur ungefähr: Es wird die Spitze verwendet, nicht die Columella.'],
  convex: ['Konvexitätswinkel des Profils', 'Augenbrauenlinie, Nasenansatz und Kinnpunkt. 180° wäre ein vollkommen gerades Profil.'],
  eup: ['Oberlippe zur Nase-Kinn-Linie', 'Positiv heißt: Die Lippe steht vor der Linie von der Nasenspitze zum Kinn.'],
  elow: ['Unterlippe zur Nase-Kinn-Linie', 'Dieselbe Linie, an der Unterlippe gemessen.'],
  tip: ['Vorstehen der Nasenspitze', 'Wie weit die Spitze vom Nasenansatz absteht, im Vergleich zur Nasenlänge.'],
  sjaw: ['Kieferwinkel (sichtbare Seite)', 'Winkel an der Kieferecke auf der der Kamera zugewandten Seite. Nur ungefähr: Er wird aus Konturpunkten abgelesen.'],
};

// Body part names. Keys are the English names with the side replaced by SIDE.
const PARTS_DE = {
  'Torso': 'Rumpf', 'Neck': 'Hals', 'Shorts': 'Shorts',
  'Head': 'Kopf', 'Arm (SIDE)': 'Arm (SIDE)',
  'Hand (SIDE)': 'Hand (SIDE)', 'Leg (SIDE)': 'Bein (SIDE)',
  'Foot (SIDE)': 'Fuß (SIDE)', 'Pectoralis major (SIDE)': 'Großer Brustmuskel (SIDE)',
  'Deltoid (SIDE)': 'Deltamuskel (SIDE)', 'Biceps (SIDE)': 'Bizeps (SIDE)',
  'Triceps (SIDE)': 'Trizeps (SIDE)', 'Forearm flexors (SIDE)': 'Unterarmbeuger (SIDE)',
  'Forearm extensors (SIDE)': 'Unterarmstrecker (SIDE)', 'Rectus abdominis (SIDE)': 'Gerader Bauchmuskel (SIDE)',
  'External oblique (SIDE)': 'Äußerer schräger Bauchmuskel (SIDE)', 'Serratus anterior (SIDE)': 'Vorderer Sägemuskel (SIDE)',
  'Latissimus dorsi (SIDE)': 'Breiter Rückenmuskel (SIDE)', 'Trapezius (SIDE)': 'Trapezmuskel (SIDE)',
  'Erector spinae (SIDE)': 'Rückenstrecker (SIDE)', 'Sternocleidomastoid (SIDE)': 'Kopfwender (SIDE)',
  'Masseter (SIDE)': 'Kaumuskel (SIDE)', 'Gluteus maximus (SIDE)': 'Großer Gesäßmuskel (SIDE)',
  'Rectus femoris (SIDE)': 'Gerader Oberschenkelmuskel (SIDE)', 'Vastus lateralis (SIDE)': 'Äußerer Oberschenkelmuskel (SIDE)',
  'Vastus medialis (SIDE)': 'Innerer Oberschenkelmuskel (SIDE)', 'Sartorius (SIDE)': 'Schneidermuskel (SIDE)',
  'Adductors (SIDE)': 'Oberschenkelanzieher (SIDE)', 'Biceps femoris (hamstring, SIDE)': 'Zweiköpfiger Oberschenkelmuskel (SIDE)',
  'Semitendinosus (hamstring, SIDE)': 'Halbsehnenmuskel (SIDE)', 'Gastrocnemius (calf, SIDE)': 'Zwillingswadenmuskel (Wade, SIDE)',
  'Soleus (SIDE)': 'Schollenmuskel (SIDE)', 'Tibialis anterior (SIDE)': 'Vorderer Schienbeinmuskel (SIDE)',
  'Skull': 'Schädel', 'Mandible (jaw)': 'Unterkiefer',
  'Cervical vertebrae': 'Halswirbel', 'Thoracic vertebrae': 'Brustwirbel',
  'Lumbar vertebrae': 'Lendenwirbel', 'Sacrum': 'Kreuzbein',
  'Sternum': 'Brustbein', 'Costal cartilage (SIDE)': 'Rippenknorpel (SIDE)',
  'Clavicle (SIDE)': 'Schlüsselbein (SIDE)', 'Scapula (SIDE)': 'Schulterblatt (SIDE)',
  'Humerus (SIDE)': 'Oberarmknochen (SIDE)', 'Ulna (SIDE)': 'Elle (SIDE)',
  'Radius (SIDE)': 'Speiche (SIDE)', 'Hand bones (SIDE)': 'Handknochen (SIDE)',
  'Pelvis (hip bone, SIDE)': 'Becken (Hüftknochen, SIDE)', 'Femur (SIDE)': 'Oberschenkelknochen (SIDE)',
  'Patella (kneecap, SIDE)': 'Kniescheibe (SIDE)', 'Tibia (SIDE)': 'Schienbein (SIDE)',
  'Fibula (SIDE)': 'Wadenbein (SIDE)', 'Foot bones (SIDE)': 'Fußknochen (SIDE)',
  'Brain': 'Gehirn', 'Cerebellum': 'Kleinhirn',
  'Brain stem': 'Hirnstamm', 'Eye (SIDE)': 'Auge (SIDE)',
  'Thyroid (SIDE)': 'Schilddrüse (SIDE)', 'Thyroid (isthmus)': 'Schilddrüse (Mittelstück)',
  'Trachea': 'Luftröhre', 'Bronchi': 'Bronchien',
  'Lung (SIDE)': 'Lunge (SIDE)', 'Heart': 'Herz',
  'Diaphragm (SIDE)': 'Zwerchfell (SIDE)', 'Liver': 'Leber',
  'Gallbladder': 'Gallenblase', 'Stomach': 'Magen',
  'Esophagus': 'Speiseröhre', 'Spleen': 'Milz',
  'Pancreas': 'Bauchspeicheldrüse', 'Small intestine': 'Dünndarm',
  'Large intestine (colon)': 'Dickdarm', 'Appendix': 'Blinddarmanhang',
  'Kidney (SIDE)': 'Niere (SIDE)', 'Adrenal gland (SIDE)': 'Nebenniere (SIDE)',
  'Ureter (SIDE)': 'Harnleiter (SIDE)', 'Bladder': 'Harnblase',
  'Spinal cord': 'Rückenmark', 'Cauda equina': 'Pferdeschweif (Cauda equina)',
  'Intercostal nerves (SIDE)': 'Zwischenrippennerven (SIDE)', 'Lumbar and sacral plexus (SIDE)': 'Lenden- und Kreuzbeingeflecht (SIDE)',
  'Cervical nerves (SIDE)': 'Halsnerven (SIDE)', 'Sympathetic chain (SIDE)': 'Grenzstrang (SIDE)',
  'Brachial plexus (SIDE)': 'Armnervengeflecht (SIDE)', 'Median nerve (SIDE)': 'Mittelarmnerv (SIDE)',
  'Ulnar nerve (SIDE)': 'Ellennerv (SIDE)', 'Radial nerve (SIDE)': 'Speichennerv (SIDE)',
  'Hand nerves (SIDE)': 'Handnerven (SIDE)', 'Sciatic nerve (SIDE)': 'Ischiasnerv (SIDE)',
  'Tibial nerve (SIDE)': 'Schienbeinnerv (SIDE)', 'Common peroneal nerve (SIDE)': 'Gemeinsamer Wadenbeinnerv (SIDE)',
  'Femoral nerve (SIDE)': 'Oberschenkelnerv (SIDE)', 'Foot nerves (SIDE)': 'Fußnerven (SIDE)',
  'Vagus nerve (SIDE)': 'Vagusnerv (SIDE)', 'Optic nerve (SIDE)': 'Sehnerv (SIDE)',
  'Trigeminal nerve (SIDE)': 'Trigeminusnerv (SIDE)', 'Facial nerve (SIDE)': 'Gesichtsnerv (SIDE)',
  'Aorta': 'Hauptschlagader (Aorta)', 'Superior vena cava': 'Obere Hohlvene',
  'Inferior vena cava': 'Untere Hohlvene', 'Pulmonary artery': 'Lungenschlagader',
  'Pulmonary artery (SIDE)': 'Lungenschlagader (SIDE)', 'Pulmonary vein (SIDE)': 'Lungenvene (SIDE)',
  'Carotid artery (SIDE)': 'Halsschlagader (SIDE)', 'Jugular vein (SIDE)': 'Halsvene (SIDE)',
  'Subclavian artery (SIDE)': 'Schlüsselbeinarterie (SIDE)', 'Brachial artery (SIDE)': 'Oberarmarterie (SIDE)',
  'Radial artery (SIDE)': 'Speichenarterie (SIDE)', 'Ulnar artery (SIDE)': 'Ellenarterie (SIDE)',
  'Brachial vein (SIDE)': 'Oberarmvene (SIDE)', 'Common iliac artery (SIDE)': 'Gemeinsame Beckenarterie (SIDE)',
  'Common iliac vein (SIDE)': 'Gemeinsame Beckenvene (SIDE)', 'Femoral artery (SIDE)': 'Oberschenkelarterie (SIDE)',
  'Femoral vein (SIDE)': 'Oberschenkelvene (SIDE)', 'Tibial artery (SIDE)': 'Schienbeinarterie (SIDE)',
  'Tibial vein (SIDE)': 'Schienbeinvene (SIDE)', 'Renal artery (SIDE)': 'Nierenarterie (SIDE)',
  'Renal vein (SIDE)': 'Nierenvene (SIDE)', 'Mesenteric arteries': 'Darmarterien',
  'Rib 1 (SIDE)': 'Rippe 1 (SIDE)', 'Rib 2 (SIDE)': 'Rippe 2 (SIDE)',
  'Rib 3 (SIDE)': 'Rippe 3 (SIDE)', 'Rib 4 (SIDE)': 'Rippe 4 (SIDE)',
  'Rib 5 (SIDE)': 'Rippe 5 (SIDE)', 'Rib 6 (SIDE)': 'Rippe 6 (SIDE)',
  'Rib 7 (SIDE)': 'Rippe 7 (SIDE)', 'Rib 8 (SIDE)': 'Rippe 8 (SIDE)',
  'Rib 9 (SIDE)': 'Rippe 9 (SIDE)', 'Rib 10 (SIDE)': 'Rippe 10 (SIDE)',
  'Rib 11 (SIDE)': 'Rippe 11 (SIDE)', 'Rib 12 (SIDE)': 'Rippe 12 (SIDE)',
};
const SIDE_DE = { right: 'rechts', left: 'links' };

const UNIT_KEYS = {
  '°': 'unit.deg', '%': 'unit.pct', '% of face width': 'unit.pct_face_w',
  '% of face height': 'unit.pct_face_h', '% of nose length': 'unit.pct_nose',
};

function initialLang() {
  try {
    const stored = localStorage.getItem(STORE_KEY);
    if (LANGS.includes(stored)) return stored;
  } catch { /* storage unavailable: use the browser language */ }
  return navigator.language?.toLowerCase().startsWith('de') ? 'de' : 'en';
}

let lang = initialLang();

export const getLang = () => lang;

export function t(key, params = {}) {
  const text = TEXT[lang][key];
  if (text === undefined) throw new Error(`Missing ${lang} text: ${key}`);
  return text.replace(/\{(\w+)\}/g, (_, name) => {
    if (!(name in params)) throw new Error(`Missing parameter ${name} for ${key}`);
    return params[name];
  });
}

export function metricText(m) {
  if (lang === 'en') return { label: m.label, note: m.note };
  const entry = METRICS_DE[m.id];
  if (!entry) throw new Error(`Missing de text for metric ${m.id}`);
  return { label: entry[0], note: entry[1] };
}

// Unit as shown after a number. Ratios have no unit.
export function unitText(unit) {
  if (unit === 'ratio') return '';
  const key = UNIT_KEYS[unit];
  if (!key) throw new Error(`Unknown unit ${unit}`);
  return ' ' + t(key);
}

export function formatNumber(value, decimals) {
  return value.toLocaleString(lang, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

export function partLabel(name) {
  if (lang === 'en') return name;
  const side = /\b(right|left)\)$/.exec(name)?.[1];
  const key = side ? name.replace(/(right|left)\)$/, 'SIDE)') : name;
  const text = PARTS_DE[key];
  if (!text) throw new Error(`Missing de text for body part ${name}`);
  return side ? text.replace('SIDE', SIDE_DE[side]) : text;
}

export function errorText(e) {
  if (e instanceof AppError) return t(`err.${e.code}`, e.params);
  return t('err.unexpected', { message: e.message });
}

export function applyStatic() {
  document.documentElement.lang = lang;
  document.title = t('app.title');
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of document.querySelectorAll('[data-i18n-ph]')) el.placeholder = t(el.dataset.i18nPh);
  for (const b of document.querySelectorAll('#lang button')) b.classList.toggle('active', b.dataset.lang === lang);
}

export function setLang(next) {
  if (!LANGS.includes(next)) throw new Error(`Unsupported language ${next}`);
  lang = next;
  try { localStorage.setItem(STORE_KEY, next); } catch { /* not persisted; still applies for this visit */ }
  applyStatic();
  document.dispatchEvent(new CustomEvent('languagechange'));
}

// For tests: every translation table must cover the same keys, and every measurement must have German text.
export const _tables = { TEXT, METRICS_DE, PARTS_DE, UNIT_KEYS };
