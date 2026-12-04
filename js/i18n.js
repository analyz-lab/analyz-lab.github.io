// English / German text. The English wording of each face measurement (label and note) lives in
// metrics.js next to the formula; its German version is in METRICS_DE below. A test checks that nothing is missing.
import { AppError } from './errors.js';

export const LANGS = ['en', 'de'];
const STORE_KEY = 'lang';

const TEXT = {
  en: {
    'app.title': 'Face and Anatomy Lab',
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
    'tab.overview': 'Overview', 'tab.mesh': '3D face',
    'a.symmetry': 'Symmetry', 'a.proportions': 'Proportions', 'a.eyes': 'Eye area', 'a.brows': 'Brows',
    'a.nose': 'Nose', 'a.mouth': 'Mouth & lips', 'a.jaw': 'Jaw & chin', 'a.profile': 'Side profile',
    'mesh.photo': 'Photo surface', 'mesh.wire': 'Wireframe',
    'view.reset': 'Reset view',
    'view.help': 'Drag to spin. Double-click to start or stop auto-spin. Scroll to zoom.',
    'mesh.note': 'Depth is estimated from one photo, so treat the shape as approximate. Only the front of the face is modelled.',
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
    'anatomy.privacy': 'A generic, stylized educational model. It is not built from your photos and is not medically exact.',
    'body.view': 'View', 'body.real': 'Realistic', 'body.xray': 'X-ray', 'body.layers': 'Layers (X-ray)',
    'body.muscles': 'Muscles', 'body.organs': 'Organs', 'body.skeleton': 'Skeleton',
    'body.help': 'Drag to spin. Double-click to start or stop auto-spin. Scroll to zoom. Hover a part to see its name.',
    'footer.medical': 'Educational and informational only. Not medical advice, and not a measure of attractiveness or health. A private, non-commercial hobby project.',
    'footer.privacy.title': 'Privacy',
    'footer.privacy.p1': 'Face analysis happens inside your browser. Photos, measurements and the 3D models are never sent to a server.',
    'footer.privacy.p2': 'Saved photos are encrypted with your passphrase and stored only in this browser. This site has no accounts and no database.',
    'footer.privacy.p3': 'The site sets no cookies. It remembers only your language choice and the encrypted vault in this browser\'s storage. Clearing the site data removes both.',
    'footer.privacy.p4': 'Like any website, the hosting provider (GitHub Pages) may log technical data such as your IP address when the page is loaded. The site itself does not collect or see it.',
  },
  de: {
    'app.title': 'Gesichts- und Anatomie-Labor',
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
    'tab.overview': 'Übersicht', 'tab.mesh': '3D-Gesicht',
    'a.symmetry': 'Symmetrie', 'a.proportions': 'Proportionen', 'a.eyes': 'Augenpartie', 'a.brows': 'Augenbrauen',
    'a.nose': 'Nase', 'a.mouth': 'Mund und Lippen', 'a.jaw': 'Kiefer und Kinn', 'a.profile': 'Seitenprofil',
    'mesh.photo': 'Foto-Oberfläche', 'mesh.wire': 'Drahtgitter',
    'view.reset': 'Ansicht zurücksetzen',
    'view.help': 'Ziehen zum Drehen. Doppelklick startet oder stoppt die Auto-Drehung. Scrollen zum Zoomen.',
    'mesh.note': 'Die Tiefe wird aus einem Foto geschätzt, die Form ist also nur ungefähr. Nur die Vorderseite des Gesichts ist modelliert.',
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
    'anatomy.privacy': 'Ein allgemeines, stilisiertes Lernmodell. Es wird nicht aus deinen Fotos erstellt und ist medizinisch nicht exakt.',
    'body.view': 'Ansicht', 'body.real': 'Realistisch', 'body.xray': 'Röntgen', 'body.layers': 'Ebenen (Röntgen)',
    'body.muscles': 'Muskeln', 'body.organs': 'Organe', 'body.skeleton': 'Skelett',
    'body.help': 'Ziehen zum Drehen. Doppelklick startet oder stoppt die Auto-Drehung. Scrollen zum Zoomen. Fahre über ein Teil, um seinen Namen zu sehen.',
    'footer.medical': 'Nur zur Information und Bildung. Keine medizinische Beratung und kein Maß für Attraktivität oder Gesundheit. Ein privates, nicht kommerzielles Hobbyprojekt.',
    'footer.privacy.title': 'Datenschutz',
    'footer.privacy.p1': 'Die Gesichtsanalyse läuft in deinem Browser. Fotos, Messwerte und die 3D-Modelle werden nie an einen Server geschickt.',
    'footer.privacy.p2': 'Gespeicherte Fotos werden mit deiner Passphrase verschlüsselt und nur in diesem Browser gespeichert. Die Seite hat keine Konten und keine Datenbank.',
    'footer.privacy.p3': 'Die Seite setzt keine Cookies. Sie merkt sich nur deine Sprachwahl und den verschlüsselten Tresor im Speicher dieses Browsers. Wenn du die Seitendaten löschst, verschwinden beide.',
    'footer.privacy.p4': 'Wie bei jeder Website kann der Hosting-Anbieter (GitHub Pages) technische Daten wie deine IP-Adresse protokollieren, wenn die Seite geladen wird. Die Seite selbst erhebt oder sieht sie nicht.',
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
  'Torso': 'Rumpf', 'Pelvis': 'Becken', 'Shoulder line': 'Schulterlinie', 'Neck': 'Hals', 'Head': 'Kopf', 'Nose': 'Nase',
  'Upper arm (SIDE)': 'Oberarm (SIDE)', 'Forearm (SIDE)': 'Unterarm (SIDE)', 'Hand (SIDE)': 'Hand (SIDE)',
  'Thigh (SIDE)': 'Oberschenkel (SIDE)', 'Lower leg (SIDE)': 'Unterschenkel (SIDE)', 'Foot (SIDE)': 'Fuß (SIDE)',
  'Pectoralis major (SIDE)': 'Großer Brustmuskel (SIDE)', 'Deltoid (SIDE)': 'Deltamuskel (SIDE)', 'Biceps (SIDE)': 'Bizeps (SIDE)',
  'Triceps (SIDE)': 'Trizeps (SIDE)', 'Forearm muscles (SIDE)': 'Unterarmmuskeln (SIDE)',
  'Latissimus dorsi (SIDE)': 'Breiter Rückenmuskel (SIDE)', 'External oblique (SIDE)': 'Äußerer schräger Bauchmuskel (SIDE)',
  'Erector spinae (SIDE)': 'Rückenstrecker (SIDE)', 'Gluteus maximus (SIDE)': 'Großer Gesäßmuskel (SIDE)',
  'Quadriceps (SIDE)': 'Quadrizeps (SIDE)', 'Hamstrings (SIDE)': 'Hintere Oberschenkelmuskeln (SIDE)',
  'Gastrocnemius (calf, SIDE)': 'Zwillingswadenmuskel (Wade, SIDE)', 'Tibialis anterior (SIDE)': 'Vorderer Schienbeinmuskel (SIDE)',
  'Rectus abdominis, upper (SIDE)': 'Gerader Bauchmuskel, oben (SIDE)', 'Rectus abdominis, middle (SIDE)': 'Gerader Bauchmuskel, Mitte (SIDE)',
  'Rectus abdominis, lower (SIDE)': 'Gerader Bauchmuskel, unten (SIDE)', 'Sternocleidomastoid (SIDE)': 'Kopfwender (SIDE)',
  'Trapezius': 'Trapezmuskel',
  'Skull': 'Schädel', 'Mandible (jaw)': 'Unterkiefer', 'Vertebra': 'Wirbel', 'Rib': 'Rippe', 'Sternum': 'Brustbein',
  'Pelvis (hip bones)': 'Becken (Hüftknochen)', 'Clavicle (SIDE)': 'Schlüsselbein (SIDE)', 'Humerus (SIDE)': 'Oberarmknochen (SIDE)',
  'Radius and ulna (SIDE)': 'Speiche und Elle (SIDE)', 'Femur (SIDE)': 'Oberschenkelknochen (SIDE)', 'Tibia (SIDE)': 'Schienbein (SIDE)',
  'Kneecap (SIDE)': 'Kniescheibe (SIDE)',
  'Brain': 'Gehirn', 'Trachea': 'Luftröhre', 'Lung (SIDE)': 'Lunge (SIDE)', 'Kidney (SIDE)': 'Niere (SIDE)', 'Heart': 'Herz',
  'Liver': 'Leber', 'Stomach': 'Magen', 'Intestines': 'Darm', 'Bladder': 'Harnblase',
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
