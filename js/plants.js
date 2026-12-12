/**
 * SnoeiGids — Botanische snoeidatabase voor Nederlandse & Belgische tuinen.
 * Bevat snoeistijlen, ideale snoeimaanden, gereedschap, waarschuwingen en
 * visuele kenmerken voor lokale herkenning.
 */

export const MONTHS_SHORT = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
export const MONTHS_FULL = [
  'januari', 'februari', 'maart', 'april', 'mei', 'juni',
  'juli', 'augustus', 'september', 'oktober', 'november', 'december'
];

export const CATEGORIES = [
  { id: 'all', label: 'Alles' },
  { id: 'fruitboom', label: 'Fruitbomen' },
  { id: 'bessen', label: 'Bessenstruiken' },
  { id: 'klimplant', label: 'Klimplanten & kiwi' },
  { id: 'struik', label: 'Bloeiende struiken' },
  { id: 'haag', label: 'Hagen & vorm' },
  { id: 'sierboom', label: 'Sierbomen' },
];

/**
 * Snoeistijlen die bepalen hoe de beeldanalyse de snoeistrepen plaatst:
 * - 'fruit_open'    : Open kroon / vaasvorm (waterloten weg, kruisende takken uitdunnen, stamopslag weg)
 * - 'new_wood_hard' : Terugsnoeien op nieuw hout (duidelijke lage/middelhoge terugsnoeilijn + 45° snedes op hoofdtakken)
 * - 'old_wood_light': Bloei op oud hout (alleen uitgebloeide bloemen toppen + 1/3 oudste takken onderaan verjongen)
 * - 'hedge_trapezoid': Trapeziumvormige haag (boven smaller dan onder, zijkanten en bovenkant strak)
 * - 'subshrub_dome' : Halfheester/kruid (koepelvormig in het groen, NOOIT in het kale hout)
 * - 'ornamental_min': Minimale vorm- & onderhoudssnoei (dood hout, kruisende takken, licht opkronen)
 * - 'climber_spur'  : Klimplant/druif/klimroos (zijscheuten terug op 2-3 ogen, hoofdtakken behouden)
 * - 'berry_cane'    : Bessen/framboos (oude afgedragen stengels tot de grond, jonge scheuten sparen/toppen)
 */

export const PLANTS = [
  {
    id: 'appelboom',
    name: 'Appelboom',
    latin: 'Malus domestica',
    category: 'fruitboom',
    pruningStyle: 'fruit_open',
    cutHeightRatio: 0.25,
    mainMonths: [1, 2, 3], // jan-mrt (wintersnoei)
    lightMonths: [6, 7, 8], // zomersnoei waterloten
    avoidMonths: [10, 11], // bladval / nat najaar (schimmel)
    tools: ['Snoeischaar', 'Takkenschaar', 'Snoeizaag'],
    angleAdvice: 'Snoei schuin (45°) vlak boven een naar buiten wijzend oog of net buiten de takkraag.',
    summary: 'Houd het hart van de kroon open zodat zonlicht bij de vruchten komt. Verwijder steil omhoog groeiende waterloten en kruisende takken.',
    warnings: [
      'Snoei niet bij matige of strenge vorst (onder -3°C).',
      'Laat vruchthout (korte gedrongen twijgen met dikke bloemknoppen) zoveel mogelijk staan.',
      'Snoei nooit meer dan 25–30% van de kroon in één jaar, anders schiet de boom vol waterloten.'
    ],
    visualProfile: { shape: 'tree', foliage: 'deciduous_or_bare', flowerHue: null, density: 'medium' },
    aliases: ['appel', 'malus', 'fruitboom', 'elstar', 'jonagold', 'goudrenet']
  },
  {
    id: 'perenboom',
    name: 'Perenboom',
    latin: 'Pyrus communis',
    category: 'fruitboom',
    pruningStyle: 'fruit_open',
    cutHeightRatio: 0.25,
    mainMonths: [1, 2, 3],
    lightMonths: [6, 7, 8],
    avoidMonths: [10, 11],
    tools: ['Snoeischaar', 'Takkenschaar', 'Snoeizaag'],
    angleAdvice: 'Snoei rechtstreeks terug op de takkraag bij waterloten; kort zijtakken in boven een naar buiten gericht oog.',
    summary: 'Perenbomen groeien vaak steiler omhoog dan appelbomen. Kies één duidelijke harttak en leid gesteltakken naar buiten voor licht en lucht.',
    warnings: [
      'Verwijder steile scheuten die concurreren met de kop (harttak).',
      'Niet snoeien tijdens vorst.'
    ],
    visualProfile: { shape: 'tree', foliage: 'deciduous_or_bare', flowerHue: null, density: 'medium' },
    aliases: ['peer', 'pyrus', 'conference', 'doyenne', 'gieser wildeman']
  },
  {
    id: 'boerenhortensia',
    name: 'Boerenhortensia',
    latin: 'Hydrangea macrophylla',
    category: 'struik',
    pruningStyle: 'old_wood_light',
    cutHeightRatio: 0.72,
    mainMonths: [3, 4],
    lightMonths: [5],
    avoidMonths: [9, 10, 11, 12, 1, 2],
    tools: ['Snoeischaar'],
    angleAdvice: 'Knip alleen de oude, verdorde bloemkop af vlak boven het eerste paar dikke groene knoppen.',
    summary: 'Bloeit op oud hout! Knip in het voorjaar (na kans op nachtvorst) enkel de oude bloemen weg en haal 1 op de 4 oudste, houtige takken tot de grond weg voor verjonging.',
    warnings: [
      'NOOIT de hele struik laag afknippen — dan bloeit hij dit jaar niet!',
      'Laat de oude bloemen in de winter zitten als natuurlijke vorstbescherming voor de nieuwe knoppen.'
    ],
    visualProfile: { shape: 'shrub', foliage: 'leafy', flowerHue: 'pink_blue_dry', density: 'high' },
    aliases: ['hortensia', 'hydrangea', 'boeren hortensia', 'bolhortensia']
  },
  {
    id: 'pluimhortensia',
    name: 'Pluimhortensia',
    latin: 'Hydrangea paniculata',
    category: 'struik',
    pruningStyle: 'new_wood_hard',
    cutHeightRatio: 0.35,
    mainMonths: [3, 4],
    lightMonths: [2],
    avoidMonths: [7, 8, 9, 10],
    tools: ['Snoeischaar', 'Takkenschaar'],
    angleAdvice: 'Knip schuin af op ongeveer 1 cm boven een dik knoppenpaar, op 30–50 cm boven de grond.',
    summary: 'Bloeit op eenjarig (nieuw) hout en mag stevig worden teruggesnoeid voor grote, stevige bloempluimen.',
    warnings: [
      'Hoe dieper je snoeit, hoe groter de bloemen (maar iets minder stevige stengels). Voor een stevige struik laat je een houtig gestel van 40–50 cm staan.'
    ],
    visualProfile: { shape: 'shrub', foliage: 'leafy', flowerHue: 'white_dry', density: 'medium' },
    aliases: ['limelight', 'annabelle', 'paniculata', 'pluim hortensia', 'hydrangea arborescens']
  },
  {
    id: 'struikroos',
    name: 'Rozenstruik (Struikroos)',
    latin: 'Rosa (tros- & grootbloemig)',
    category: 'struik',
    pruningStyle: 'new_wood_hard',
    cutHeightRatio: 0.32,
    mainMonths: [3, 4],
    lightMonths: [6, 7, 8, 9],
    avoidMonths: [11, 12, 1, 2],
    tools: ['Scherpe snoeischaar', 'Tuinhandschoenen'],
    angleAdvice: 'Snoei altijd schuin (45°) weg van een naar buiten wijzend oog, op 3–5 ogen (ca. 15–25 cm) boven de grond.',
    summary: 'Snoeien in maart (wanneer de forsythia bloeit). Behoud 3 tot 5 krachtige, gezonde hoofdtakken en verwijder dood, dun en naar binnen groeiend hout.',
    warnings: [
      'Gebruik een vlijmscherpe bypass-snoeischaar zodat de stengel niet kneust.',
      'Verwijder wilde scheuten (onder de oculatieknobbel) door ze zo diep mogelijk weg te trekken of snijden.'
    ],
    visualProfile: { shape: 'shrub', foliage: 'bare_or_thorny', flowerHue: 'red_pink', density: 'low' },
    aliases: ['roos', 'rozen', 'rosa', 'trosroos', 'theeroos', 'parkroos']
  },
  {
    id: 'klimroos',
    name: 'Klimroos',
    latin: 'Rosa (klimmend)',
    category: 'klimplant',
    pruningStyle: 'climber_spur',
    cutHeightRatio: 0.5,
    mainMonths: [3, 4],
    lightMonths: [6, 7, 8],
    avoidMonths: [11, 12, 1, 2],
    tools: ['Snoeischaar', 'Handschoenen', 'Binddraad'],
    angleAdvice: 'Laat de lange hoofdtakken staan en kort alle zijscheuten in tot op 2–3 ogen (ca. 5–10 cm) van de hoofdtak.',
    summary: 'Leid de lange hoofdtakken zo horizontaal mogelijk (dat geeft veel meer bloemen) en snoei alleen de korte zijtakjes terug.',
    warnings: [
      'Knip niet de lange jonge hoofdtakken kort, anders verlies je de klimhoogte.',
      'Haal elk jaar 1 oude, verhoutte hoofdtak tot onderaan weg als verjonging.'
    ],
    visualProfile: { shape: 'climber', foliage: 'leafy', flowerHue: 'red_pink', density: 'medium' },
    aliases: ['klimrozen', 'rambler', 'leiroos']
  },
  {
    id: 'lavendel',
    name: 'Lavendel',
    latin: 'Lavandula angustifolia',
    category: 'struik',
    pruningStyle: 'subshrub_dome',
    cutHeightRatio: 0.55,
    mainMonths: [3, 4],
    lightMonths: [8, 9],
    avoidMonths: [11, 12, 1, 2],
    tools: ['Snoeischaar', 'Heggenschaar'],
    angleAdvice: 'Knip in een mooie bolle koepelvorm, maar laat altijd minstens 5–10 cm groen blad boven het kale hout staan.',
    summary: 'Hoofdsnoei eind maart / begin april (ca. 1/3 terug in het groene deel). Na de bloei in augustus/september enkel de uitgebloeide bloemaren wegknippen.',
    warnings: [
      'NOOIT tot in het oude, kale grijze hout snoeien — daar loopt lavendel bijna niet meer op uit!'
    ],
    visualProfile: { shape: 'low_shrub', foliage: 'silvery_green', flowerHue: 'purple', density: 'high' },
    aliases: ['lavandula', 'kruid', 'halfheester']
  },
  {
    id: 'vlinderstruik',
    name: 'Vlinderstruik',
    latin: 'Buddleja davidii',
    category: 'struik',
    pruningStyle: 'new_wood_hard',
    cutHeightRatio: 0.30,
    mainMonths: [3, 4],
    lightMonths: [7, 8, 9],
    avoidMonths: [10, 11, 12, 1, 2],
    tools: ['Snoeischaar', 'Takkenschaar'],
    angleAdvice: 'Snoei alle takken stevig terug tot 30–50 cm boven de grond, vlak boven een paar jonge groene scheutjes.',
    summary: 'Een echte zonaanbidder die bloeit op nieuw hout. Zonder stevige voorjaarssnoei wordt de struik hoog, kaal van onderen en geeft hij kleinere bloemen.',
    warnings: [
      'Wacht tot na de ergste wintervorst (eind maart / begin april).',
      'Knip in de zomer uitgebloeide pluimen weg voor een tweede bloei.'
    ],
    visualProfile: { shape: 'shrub', foliage: 'silvery_green', flowerHue: 'purple', density: 'medium' },
    aliases: ['buddleja', 'buddleia', 'vlinder']
  },
  {
    id: 'taxus',
    name: 'Taxushaag',
    latin: 'Taxus baccata',
    category: 'haag',
    pruningStyle: 'hedge_trapezoid',
    cutHeightRatio: 0.85,
    mainMonths: [5, 6, 8, 9],
    lightMonths: [7],
    avoidMonths: [11, 12, 1, 2, 3],
    tools: ['Heggenschaar', 'Snoeischaar'],
    angleAdvice: 'Snoei in een lichte trapeziumvorm: bovenkant 5–10 cm smaller dan de onderkant, zodat onderaan ook zonlicht komt.',
    summary: 'Snoei twee keer per jaar: eind mei/juni (voor de langste dag) en eventueel eind augustus/september voor een strak winterbeeld.',
    warnings: [
      'Taxus is giftig voor mens en dier — ruim snoeiafval direct op.',
      'Snoei bij bewolkt weer om verbranding van vers geknipt blad te voorkomen.'
    ],
    visualProfile: { shape: 'hedge', foliage: 'dark_evergreen', flowerHue: null, density: 'very_high' },
    aliases: ['venijnboom', 'conifeer', 'haag']
  },
  {
    id: 'beukenhaag',
    name: 'Beukenhaag (Groen & Rood)',
    latin: 'Fagus sylvatica',
    category: 'haag',
    pruningStyle: 'hedge_trapezoid',
    cutHeightRatio: 0.85,
    mainMonths: [5, 6, 8, 9],
    lightMonths: [7],
    avoidMonths: [11, 12, 1, 2, 3],
    tools: ['Heggenschaar', 'Snoeischaar'],
    angleAdvice: 'Snoei taps toelopend naar boven (trapezium). Laat de bovenkant pas op gewenste eindhoogte toppen.',
    summary: 'Snoei vlak voor de langste dag (juni) en nogmaals in augustus/september na de St. Janslot. Zo blijft de haag dicht vertakt tot aan de grond.',
    warnings: [
      'Snoei niet in felle zon — jong beukenblad verbrandt snel.',
      'Ook geschikt voor haagbeuk (Carpinus betulus).'
    ],
    visualProfile: { shape: 'hedge', foliage: 'leafy', flowerHue: null, density: 'very_high' },
    aliases: ['beuk', 'haagbeuk', 'carpinus', 'fagus', 'rode beuk']
  },
  {
    id: 'liguster',
    name: 'Ligusterhaag',
    latin: 'Ligustrum ovalifolium',
    category: 'haag',
    pruningStyle: 'hedge_trapezoid',
    cutHeightRatio: 0.82,
    mainMonths: [5, 6, 7, 8, 9],
    lightMonths: [4],
    avoidMonths: [11, 12, 1, 2],
    tools: ['Heggenschaar'],
    angleAdvice: 'Houd de haag iets smaller aan de top (trapeziumvorm) en knip jonge uitstekende scheuten strak terug.',
    summary: 'Snelle groeier die 2 tot 3 keer per seizoen gesnoeid kan worden. Verdraagt zelfs een stevige verjongingssnoei tot in het oude hout.',
    warnings: [
      'Snoei niet te laat in het najaar (na september) zodat jonge scheuten kunnen afharden voor de winter.'
    ],
    visualProfile: { shape: 'hedge', foliage: 'evergreen', flowerHue: null, density: 'very_high' },
    aliases: ['ligustrum', 'haag']
  },
  {
    id: 'laurierkers',
    name: 'Laurierkers (Laurierhaag)',
    latin: 'Prunus laurocerasus',
    category: 'haag',
    pruningStyle: 'hedge_trapezoid',
    cutHeightRatio: 0.82,
    mainMonths: [5, 6, 8, 9],
    lightMonths: [4],
    avoidMonths: [11, 12, 1, 2],
    tools: ['Snoeischaar (voorkeur!)', 'Heggenschaar'],
    angleAdvice: 'Knip bij voorkeur tak voor tak met de snoeischaar om grote bladeren niet doormidden te snijden.',
    summary: 'Snoei in mei/juni na de bloei en licht bijwerken in augustus/september. Houd de basis breder dan de top.',
    warnings: [
      'Een elektrische heggenschaar versnippert het grote blad, wat bruine randen geeft. Met de snoeischaar blijft het blad het mooist.'
    ],
    visualProfile: { shape: 'hedge', foliage: 'dark_evergreen', flowerHue: null, density: 'very_high' },
    aliases: ['laurier', 'prunus', 'portugese laurier']
  },
  {
    id: 'buxus',
    name: 'Buxus / Japanse hulst',
    latin: 'Buxus sempervirens / Ilex crenata',
    category: 'haag',
    pruningStyle: 'hedge_trapezoid',
    cutHeightRatio: 0.86,
    mainMonths: [5, 6, 8, 9],
    lightMonths: [7],
    avoidMonths: [10, 11, 12, 1, 2, 3],
    tools: ['Buxusschaar', 'Scherpe heggenschaar'],
    angleAdvice: 'Knip strak langs de gewenste bol- of haagvorm bij bewolkt weer.',
    summary: 'Snoei tweemaal per jaar: eind mei/juni en eind augustus/september. Zorg voor een vlijmscherpe schaar.',
    warnings: [
      'Nooit snoeien in de volle zon (verbrandingsgevaar).',
      'Maak de schaar tussendoor schoon om schimmelziekten (Cylindrocladium) te voorkomen.'
    ],
    visualProfile: { shape: 'low_shrub', foliage: 'dark_evergreen', flowerHue: null, density: 'very_high' },
    aliases: ['ilex', 'japanse hulst', 'vormsnoei', 'bol']
  },
  {
    id: 'kersenboom',
    name: 'Kersenboom',
    latin: 'Prunus avium',
    category: 'fruitboom',
    pruningStyle: 'fruit_open',
    cutHeightRatio: 0.28,
    mainMonths: [7, 8, 9], // Zomersnoei!
    lightMonths: [6],
    avoidMonths: [11, 12, 1, 2, 3], // Loodglansziekte!
    tools: ['Snoeischaar', 'Takkenschaar', 'Snoeizaag'],
    angleAdvice: 'Snoei na de oogst in de zomer bij droog weer. Zaag alleen echt kruisende, beschadigde of te hoge takken weg.',
    summary: 'Steenvruchten (kers, pruim) snoei je in de ZOMER direct na de pluk, wanneer de boom voldoende sapstroom heeft om wonden snel te dichten.',
    warnings: [
      'NOOIT in de winter snoeien! Dan is de kersenboom zeer vatbaar voor de dodelijke loodglansziekte en bacteriekanker.',
      'Snoei zo min mogelijk — kersenbomen houden niet van zware snoei.'
    ],
    visualProfile: { shape: 'tree', foliage: 'leafy', flowerHue: null, density: 'medium' },
    aliases: ['kers', 'zoete kers', 'zure kers', 'morel', 'steenvrucht']
  },
  {
    id: 'pruimenboom',
    name: 'Pruimenboom',
    latin: 'Prunus domestica',
    category: 'fruitboom',
    pruningStyle: 'fruit_open',
    cutHeightRatio: 0.28,
    mainMonths: [7, 8, 9],
    lightMonths: [5, 6],
    avoidMonths: [11, 12, 1, 2, 3],
    tools: ['Snoeischaar', 'Takkenschaar', 'Snoeizaag'],
    angleAdvice: 'Snoei in de nazomer (augustus/september) bij droog weer. Dun kruisende takken uit voor een luchtige kroon.',
    summary: 'Net als de kers is de pruim een steenvrucht: snoei na de oogst om schimmelinfecties te vermijden en snoei terughoudend.',
    warnings: [
      'Vermijd wintersnoei vanwege kans op loodglansziekte en gomvorming.',
      'Verwijder wortelopslag aan de voet van de stam.'
    ],
    visualProfile: { shape: 'tree', foliage: 'leafy', flowerHue: null, density: 'medium' },
    aliases: ['pruim', 'opal', 'victoria', 'reine claude']
  },
  {
    id: 'druif',
    name: 'Druif (Wijnstok)',
    latin: 'Vitis vinifera',
    category: 'klimplant',
    pruningStyle: 'climber_spur',
    cutHeightRatio: 0.45,
    mainMonths: [12, 1], // Vroege winter!
    lightMonths: [6, 7, 8], // Zomersnoei toppen
    avoidMonths: [2, 3, 4], // Bloeden!
    tools: ['Snoeischaar'],
    angleAdvice: 'Kort in december/januari alle eenjarige zijscheuten in tot 2–3 ogen vanaf de gesteltakken.',
    summary: 'Hoofdsnoei in december of uiterlijk half januari (voor de sapstroom!). In de zomer de scheuten 2 bladeren na elke druiventros toppen.',
    warnings: [
      'NIET snoeien tussen februari en april — de druif gaat dan hevig "bloeden" (sapverlies) wat de plant verzwakt!'
    ],
    visualProfile: { shape: 'climber', foliage: 'leafy', flowerHue: null, density: 'medium' },
    aliases: ['druivenrank', 'wijnstok', 'vitis', 'boskoop glory']
  },
  {
    id: 'vijgenboom',
    name: 'Vijgenboom',
    latin: 'Ficus carica',
    category: 'fruitboom',
    pruningStyle: 'fruit_open',
    cutHeightRatio: 0.35,
    mainMonths: [3, 4],
    lightMonths: [6, 7],
    avoidMonths: [11, 12, 1, 2],
    tools: ['Snoeischaar', 'Takkenschaar', 'Handschoenen'],
    angleAdvice: 'Snoei oude, kale of te lange takken terug boven een jong zijscheutje; spaar takken met kleine overwinterde vijgjes.',
    summary: 'Snoei in het vroege voorjaar zodra strenge vorst voorbij is. Houd de kroon open en top lange zomerscheuten in juni op 5 bladeren.',
    warnings: [
      'Het witte melksap van de vijg kan huidirritatie veroorzaken (vooral in zonlicht) — draag handschoenen!'
    ],
    visualProfile: { shape: 'tree', foliage: 'leafy', flowerHue: null, density: 'medium' },
    aliases: ['vijg', 'ficus', 'mediterraan']
  },
  {
    id: 'olijfboom',
    name: 'Olijfboom',
    latin: 'Olea europaea',
    category: 'sierboom',
    pruningStyle: 'fruit_open',
    cutHeightRatio: 0.30,
    mainMonths: [4, 5],
    lightMonths: [6, 7, 8],
    avoidMonths: [10, 11, 12, 1, 2, 3],
    tools: ['Snoeischaar'],
    angleAdvice: 'Dun de binnenkant van de bolkroon licht uit en knip te ver uitstekende scheuten terug in vorm.',
    summary: 'Snoei in april/mei (na de nachtvorst) om de kroon compact en luchtig te houden. Verwijder stamopslag langs de stam.',
    warnings: [
      'Snoei nooit in het najaar of de winter, dat vermindert de winterhardheid.'
    ],
    visualProfile: { shape: 'tree', foliage: 'silvery_green', flowerHue: null, density: 'high' },
    aliases: ['olijf', 'olea', 'kuipplant']
  },
  {
    id: 'japanse-esdoorn',
    name: 'Japanse esdoorn',
    latin: 'Acer palmatum',
    category: 'sierboom',
    pruningStyle: 'ornamental_min',
    cutHeightRatio: 0.20,
    mainMonths: [7, 8, 9, 10, 11],
    lightMonths: [6, 12],
    avoidMonths: [1, 2, 3, 4], // ABC-boom: bloedt in voorjaar!
    tools: ['Scherpe snoeischaar'],
    angleAdvice: 'Snoei minimaal! Haal alleen dode twijgen, tegen elkaar schurende takken en storende lage scheuten weg.',
    summary: 'Een Japanse esdoorn heeft van nature een prachtige schilderachtige vorm en heeft nauwelijks snoei nodig. Alleen bijsturen in de zomer of late herfst.',
    warnings: [
      'ABC-boom (Acer): NIET snoeien tussen januari en april! De sapstroom komt extreem vroeg op gang waardoor de boom dood kan bloeden.'
    ],
    visualProfile: { shape: 'tree', foliage: 'red_or_leafy', flowerHue: null, density: 'medium' },
    aliases: ['esdoorn', 'acer', 'palmatum', 'rode esdoorn']
  },
  {
    id: 'magnolia',
    name: 'Magnolia (Beverboom)',
    latin: 'Magnolia × soulangeana / stellata',
    category: 'sierboom',
    pruningStyle: 'ornamental_min',
    cutHeightRatio: 0.22,
    mainMonths: [5, 6],
    lightMonths: [7],
    avoidMonths: [10, 11, 12, 1, 2, 3],
    tools: ['Snoeischaar', 'Snoeizaag'],
    angleAdvice: 'Snoei alleen direct na de bloei (mei/juni). Haal dood hout en kruisende takken weg; kort nooit lukraak toppen in.',
    summary: 'Magnolia verdraagt zware snoei slecht (maakt dan lelijke rechtopstaande waterloten). Snoei enkel corrigerend vlak na de bloei.',
    warnings: [
      'Snoei nooit in de winter of het vroege voorjaar: dan knip je alle harige bloemknoppen weg.'
    ],
    visualProfile: { shape: 'tree', foliage: 'leafy', flowerHue: 'pink_white', density: 'medium' },
    aliases: ['beverboom', 'tulpenboom', 'ster-magnolia']
  },
  {
    id: 'forsythia',
    name: 'Forsythia (Chinees klokje)',
    latin: 'Forsythia × intermedia',
    category: 'struik',
    pruningStyle: 'old_wood_light',
    cutHeightRatio: 0.65,
    mainMonths: [4, 5],
    lightMonths: [6],
    avoidMonths: [9, 10, 11, 12, 1, 2, 3],
    tools: ['Snoeischaar', 'Takkenschaar'],
    angleAdvice: 'Direct na de gele bloei (april/mei) de oudste, dikste takken (ca. 1/3) laag bij de grond wegknippen en uitgebloeide scheuten licht inkorten.',
    summary: 'Bloeit in het vroege voorjaar op oud hout. Door direct na de bloei te verjongen, vormt de struik nieuwe takken die volgend voorjaar uitbundig bloeien.',
    warnings: [
      'Knip niet als een strakke haag in de herfst of winter — dan blijft de gele bloei weg!'
    ],
    visualProfile: { shape: 'shrub', foliage: 'leafy', flowerHue: 'yellow', density: 'medium' },
    aliases: ['chinees klokje', 'geel']
  },
  {
    id: 'sering',
    name: 'Sering',
    latin: 'Syringa vulgaris',
    category: 'struik',
    pruningStyle: 'old_wood_light',
    cutHeightRatio: 0.72,
    mainMonths: [5, 6],
    lightMonths: [7],
    avoidMonths: [10, 11, 12, 1, 2, 3, 4],
    tools: ['Snoeischaar', 'Takkenschaar'],
    angleAdvice: 'Knip direct na de bloei de uitgebloeide bloemtrossen weg tot boven het eerste paar knoppen en verwijder wilde wortelopslag.',
    summary: 'Bloeit op overjarig hout. Verwijder na de bloei oude bloemen (zodat energie niet naar zaad gaat) en dun jaarlijks 1–2 zeer oude stammen uit.',
    warnings: [
      'Niet in de winter snoeien, anders verlies je de bloemen van komend jaar.'
    ],
    visualProfile: { shape: 'shrub', foliage: 'leafy', flowerHue: 'purple', density: 'medium' },
    aliases: ['syringa', 'dwergsering']
  },
  {
    id: 'framboos-herfst',
    name: 'Herfstframboos',
    latin: 'Rubus idaeus (herfstdragend)',
    category: 'bessen',
    pruningStyle: 'new_wood_hard',
    cutHeightRatio: 0.12,
    mainMonths: [2, 3],
    lightMonths: [12, 1],
    avoidMonths: [5, 6, 7, 8, 9],
    tools: ['Snoeischaar', 'Handschoenen'],
    angleAdvice: 'Knip in februari/maart ALLE stengels tot ca. 5–10 cm boven de grond af.',
    summary: 'Herfstframbozen (zoals Autumn Bliss / Polka) dragen vrucht op eenjarig hout. Geheel terugsnoeien in de late winter geeft de sterkste nieuwe scheuten.',
    warnings: [
      'Heb je een ZOMERframboos? Kies die in de lijst: daarbij knip je alleen de oude, afgedragen stengels weg en spaar je de jonge groene scheuten!'
    ],
    visualProfile: { shape: 'shrub', foliage: 'bare_or_thorny', flowerHue: null, density: 'low' },
    aliases: ['framboos', 'frambozen', 'rubus', 'bessen', 'autumn bliss', 'polka']
  },
  {
    id: 'framboos-zomer',
    name: 'Zomerframboos',
    latin: 'Rubus idaeus (zomerdragend)',
    category: 'bessen',
    pruningStyle: 'berry_cane',
    cutHeightRatio: 0.15,
    mainMonths: [8, 9],
    lightMonths: [2, 3],
    avoidMonths: [5, 6, 7],
    tools: ['Snoeischaar', 'Handschoenen', 'Binddraad'],
    angleAdvice: 'Knip direct na de oogst alle bruine, afgedragen stengels tot vlak boven de grond weg. Bind 6–8 sterke jonge groene scheuten per strekkende meter aan.',
    summary: 'Zomerframbozen dragen op tweejarig hout. Door na de oogst direct de oude stengels weg te halen krijgen de jonge groene scheuten licht en lucht voor volgend jaar.',
    warnings: [
      'Knip de jonge, gladde groene scheuten NIET weg — daar groeien volgend jaar zomer de frambozen aan!',
      'Top in februari eventueel alleen de bovenste 10–15 cm als de stengels boven het rek uitsteken.'
    ],
    visualProfile: { shape: 'shrub', foliage: 'bare_or_thorny', flowerHue: null, density: 'low' },
    aliases: ['framboos', 'frambozen', 'rubus', 'glen ample', 'malling promise', 'bessen']
  },
  {
    id: 'blauwe-bes',
    name: 'Blauwe bes',
    latin: 'Vaccinium corymbosum',
    category: 'bessen',
    pruningStyle: 'old_wood_light',
    cutHeightRatio: 0.68,
    mainMonths: [2, 3],
    lightMonths: [1],
    avoidMonths: [5, 6, 7, 8, 9],
    tools: ['Snoeischaar'],
    angleAdvice: 'Haal elk jaar de 2 oudste, dikke, grijze takken laag bij de grond weg en verwijder laag hangende of kruisende twijgjes.',
    summary: 'De mooiste bessen groeien op 2- en 3-jarige takken. Door jaarlijks de oudste takken weg te nemen blijft de struik jong en productief.',
    warnings: [
      'Snoei de eerste 3 jaar na aanplant nauwelijks; laat de struik eerst een stevig gestel vormen.',
      'Blauwe bes houdt van zure grond (turf/tuinaarde voor zuurminnende planten).'
    ],
    visualProfile: { shape: 'shrub', foliage: 'leafy', flowerHue: null, density: 'medium' },
    aliases: ['bosbes', 'vaccinium', 'bessenstruik', 'bluecrop', 'duke']
  },
  {
    id: 'rode-witte-bes',
    name: 'Rode & witte bes (Aalbes)',
    latin: 'Ribes rubrum',
    category: 'bessen',
    pruningStyle: 'old_wood_light',
    cutHeightRatio: 0.65,
    mainMonths: [1, 2, 3],
    lightMonths: [6, 7],
    avoidMonths: [4, 5, 9, 10],
    tools: ['Snoeischaar', 'Takkenschaar'],
    angleAdvice: 'Behoud 6–8 open gespreide hoofdtakken. Kort eenjarige zijscheuten in de winter in op 2–3 ogen (korte vruchttakjes) en haal jaarlijks 1–2 oudste zwarte/grijze takken laag weg.',
    summary: 'Rode en witte bessen dragen op korte vruchtspoortjes aan 2- tot 4-jarige takken. In juni/juli kun je lange jonge zijscheuten toppen op 5 bladeren zodat zon bij de trossen komt.',
    warnings: [
      'Snoei niet zo radicaal als een zwarte bes — laat gezonde 2- en 3-jarige hoofdtakken juist staan voor de grootste trossen.',
      'Houd het hart van de struik open tegen schimmels en om makkelijker te plukken.'
    ],
    visualProfile: { shape: 'shrub', foliage: 'leafy', flowerHue: 'red_pink', density: 'medium' },
    aliases: ['aalbes', 'rode bes', 'witte bes', 'roze bes', 'ribes', 'jonkheer van tets', 'bessenstruik']
  },
  {
    id: 'zwarte-bes',
    name: 'Zwarte bes (Cassis)',
    latin: 'Ribes nigrum',
    category: 'bessen',
    pruningStyle: 'berry_cane',
    cutHeightRatio: 0.16,
    mainMonths: [11, 12, 1, 2, 3],
    lightMonths: [8],
    avoidMonths: [4, 5, 6],
    tools: ['Snoeischaar', 'Takkenschaar'],
    angleAdvice: 'Knip elk jaar 1/3 van de oudste, donkerste en dikste takken helemaal tot vlak boven de grond weg. Laat de lichtbruine, eenjarige jonge scheuten volledig heel!',
    summary: 'Anders dan de rode bes draagt de zwarte bes de meeste en grootste bessen op eenjarig hout! Stevige verjongingssnoei onderaan zorgt elk jaar voor een stroom nieuwe vruchttakken.',
    warnings: [
      'Kort de jonge, eenjarige scheuten NIET in aan de toppen — daar zitten juist de meeste bloemknoppen voor komende zomer!',
      'Sterke geur aan de bladeren en knoppen is normaal voor zwarte bes.'
    ],
    visualProfile: { shape: 'shrub', foliage: 'leafy', flowerHue: null, density: 'medium' },
    aliases: ['cassis', 'ribes nigrum', 'zwarte bessen', 'titania', 'ben sarek', 'bessenstruik']
  },
  {
    id: 'kruisbes',
    name: 'Kruisbes (Klapbes)',
    latin: 'Ribes uva-crispa',
    category: 'bessen',
    pruningStyle: 'old_wood_light',
    cutHeightRatio: 0.66,
    mainMonths: [1, 2, 3],
    lightMonths: [6, 7],
    avoidMonths: [4, 5, 9, 10],
    tools: ['Snoeischaar', 'Dikke tuinhandschoenen'],
    angleAdvice: 'Houd een open komvorm met 5–7 hoofdtakken zodat je hand er tussendoor kan bij het plukken. Kort zijscheuten in tot 2–3 ogen boven een omhoog/buiten wijzend oog en verwijder laag hangende takken.',
    summary: 'Kruisbessen dragen op 2- en 3-jarig hout en zijn gevoelig voor meeldauw als de struik te dicht wordt. Een luchtig, open hart en lichte zomersnoei (toppen op 5 blaadjes) houden de struik gezond.',
    warnings: [
      'Draag stevige handschoenen tegen de scherpe doorns.',
      'Snoei laag over de grond hangende takken altijd weg om opspattend schimmelwater (Amerikaanse kruisbessenmeeldauw) te voorkomen.'
    ],
    visualProfile: { shape: 'shrub', foliage: 'bare_or_thorny', flowerHue: null, density: 'medium' },
    aliases: ['klapbes', 'stekelbes', 'ribes', 'hinnonmaki', 'invicta', 'bessenstruik']
  },
  {
    id: 'jostabes',
    name: 'Jostabes',
    latin: 'Ribes × nidigrolaria',
    category: 'bessen',
    pruningStyle: 'berry_cane',
    cutHeightRatio: 0.18,
    mainMonths: [1, 2, 3],
    lightMonths: [7, 8],
    avoidMonths: [4, 5, 6],
    tools: ['Snoeischaar', 'Takkenschaar'],
    angleAdvice: 'Neem jaarlijks 1/3 van de oudste, dikste takken laag bij de basis weg en dun kruisende takken uit. De jostabes is een krachtige groeier en mag gerust wat ruimte krijgen.',
    summary: 'Doornloze kruising tussen zwarte bes en kruisbes. Groeit groot en vitaal uit en draagt het best op 1- tot 3-jarig hout; jaarlijks verjongen houdt de oogst hoog en de struik beheersbaar.',
    warnings: [
      'Zonder regelmatige verjongingssnoei wordt de jostabes al snel 2 meter breed en dicht van binnen.'
    ],
    visualProfile: { shape: 'shrub', foliage: 'leafy', flowerHue: null, density: 'high' },
    aliases: ['josta', 'ribes', 'bessenstruik', 'zwarte bes kruisbes']
  },
  {
    id: 'braam',
    name: 'Braam (Doornloze braam)',
    latin: 'Rubus fruticosus',
    category: 'bessen',
    pruningStyle: 'berry_cane',
    cutHeightRatio: 0.14,
    mainMonths: [8, 9, 10],
    lightMonths: [2, 3],
    avoidMonths: [5, 6, 7],
    tools: ['Snoeischaar', 'Takkenschaar', 'Handschoenen', 'Binddraad'],
    angleAdvice: 'Knip direct na de oogst alle oude takken waar bramen aan zaten helemaal tot vlak bij de grond weg. Bind 4–6 sterke jonge, groene scheuten waaiervormig of horizontaal aan voor volgend jaar.',
    summary: 'Bramen dragen op tweejarige stengels. Houd de oude vruchtdragende stengels aan één kant van het rek en leid de nieuwe scheuten naar de andere kant — dan is snoeien na de oogst een fluitje van een cent.',
    warnings: [
      'Verwijder zwakke of overtollige jonge scheuten zodat er maximaal 5–6 krachtige ranken overblijven.',
      'Kort eventuele lange zijscheuten in het voorjaar in op 2–3 ogen.'
    ],
    visualProfile: { shape: 'climber', foliage: 'leafy', flowerHue: null, density: 'medium' },
    aliases: ['bramen', 'doornloze braam', 'loch ness', 'triple crown', 'thornfree', 'rubus', 'bessen']
  },
  {
    id: 'taybes',
    name: 'Taybes / Loganbes',
    latin: 'Rubus × loganobaccus',
    category: 'bessen',
    pruningStyle: 'berry_cane',
    cutHeightRatio: 0.14,
    mainMonths: [8, 9, 10],
    lightMonths: [2, 3],
    avoidMonths: [5, 6, 7],
    tools: ['Snoeischaar', 'Dikke handschoenen', 'Binddraad'],
    angleAdvice: 'Knip na de oogst alle afgedragen 2-jarige ranken tot aan de grond weg en bind de lange nieuwe scheuten horizontaal langs draden aan.',
    summary: 'Kruising tussen framboos en braam met grote, aromatische langwerpige bessen. Snoeiwijze is gelijk aan de zomerframboos en braam: oud hout eruit, jong hout aanbinden.',
    warnings: [
      'Taybessen hebben fijne doorns — draag stevige handschoenen tijdens het aanbinden en snoeien.'
    ],
    visualProfile: { shape: 'climber', foliage: 'bare_or_thorny', flowerHue: null, density: 'medium' },
    aliases: ['tayberry', 'loganbes', 'loganberry', 'boysenbes', 'rubus', 'bessen']
  },
  {
    id: 'honingbes',
    name: 'Honingbes (Haskap)',
    latin: 'Lonicera caerulea var. kamtschatica',
    category: 'bessen',
    pruningStyle: 'old_wood_light',
    cutHeightRatio: 0.72,
    mainMonths: [2, 3],
    lightMonths: [6, 7],
    avoidMonths: [10, 11],
    tools: ['Snoeischaar'],
    angleAdvice: 'Snoei de eerste 3–4 jaar nauwelijks. Daarna elk jaar in de late winter (of direct na de vroege oogst in juni) 1/4 van de oudste, donkere takken laag wegknippen en kruisende twijgen uitdunnen.',
    summary: 'Extreem winterharde, zeer vroege bessenstruik (oogst al in mei/juni!). Vraagt weinig snoei: alleen het hart open houden en langzaam verjongen.',
    warnings: [
      'Knip jonge takken niet rondom in — honingbes bloeit al heel vroeg in het voorjaar (maart) op overjarig hout!',
      'Voor een rijke oogst zijn meestal 2 verschillende rassen nodig voor kruisbestuiving.'
    ],
    visualProfile: { shape: 'shrub', foliage: 'leafy', flowerHue: null, density: 'medium' },
    aliases: ['haskap', 'meibes', 'lonicera', 'kamperfoeliebes', 'bessenstruik']
  },
  {
    id: 'vlierbes',
    name: 'Vlierbes (Gewone vlier)',
    latin: 'Sambucus nigra',
    category: 'bessen',
    pruningStyle: 'berry_cane',
    cutHeightRatio: 0.22,
    mainMonths: [2, 3],
    lightMonths: [1],
    avoidMonths: [5, 6, 7, 8],
    tools: ['Snoeischaar', 'Takkenschaar', 'Snoeizaag'],
    angleAdvice: 'Neem in februari/maart 1/3 van de oudste, dikste stammen laag bij de grond weg en kort te hoog uitgeschoten takken in boven een zijtak. Jonge takken geven de grootste bloemschermen en bessen.',
    summary: 'Groeikrachtige bessenstruik voor vlierbloesem en donkere vlierbessen. Verdraagt snoei uitstekend en blijft door jaarlijks verjongen mooi bereikbaar om te oogsten.',
    warnings: [
      'Wil je bloemen en bessen oogsten? Knip dan niet de hele struik in één keer kort (dat doe je alleen bij siervlieren voor het blad).'
    ],
    visualProfile: { shape: 'shrub', foliage: 'leafy', flowerHue: 'white_dry', density: 'medium' },
    aliases: ['vlier', 'sambucus', 'black lace', 'vlierbloesem', 'bessenstruik']
  },
  {
    id: 'gojibes',
    name: 'Gojibes (Boksdoorn)',
    latin: 'Lycium barbarum',
    category: 'bessen',
    pruningStyle: 'new_wood_hard',
    cutHeightRatio: 0.42,
    mainMonths: [3, 4],
    lightMonths: [6, 7],
    avoidMonths: [11, 12, 1],
    tools: ['Snoeischaar', 'Handschoenen'],
    angleAdvice: 'Snoei in maart/april lange, slappe uitlopers flink terug (ca. 1/3 tot 1/2) zodat de struik sterk vertakt; top in juni lange zomerscheuten op 40–50 cm voor veel extra bloemen.',
    summary: 'Gojibes bloeit en draagt bessen op nieuw hout. Zonder jaarlijkse terugsnoei vormt hij lange, overhangende slierten met weinig bessen; snoeien verdubbelt de oogst.',
    warnings: [
      'Verwijder ongewenste wortelopslag rond de struik zodat hij niet gaat woekeren.'
    ],
    visualProfile: { shape: 'shrub', foliage: 'silvery_green', flowerHue: 'purple', density: 'medium' },
    aliases: ['goji', 'boksdoorn', 'lycium', 'superfood', 'bessenstruik']
  },
  {
    id: 'appelbes',
    name: 'Appelbes (Aronia)',
    latin: 'Aronia melanocarpa',
    category: 'bessen',
    pruningStyle: 'old_wood_light',
    cutHeightRatio: 0.70,
    mainMonths: [2, 3],
    lightMonths: [1],
    avoidMonths: [5, 6, 7, 8],
    tools: ['Snoeischaar', 'Takkenschaar'],
    angleAdvice: 'Haal in februari/maart 1/4 van de oudste, dikste takken laag bij de basis weg en verwijder dode of schurende takken in het midden.',
    summary: 'Sterke, onderhoudsarme bessenstruik met witte voorjaarsbloesem, gezonde zwarte bessen en schitterende rode herfstkleur. Enkel licht verjongen is genoeg.',
    warnings: [
      'Knip niet rondom alle toppen af in het voorjaar, dan snoei je de bloemtrossen weg.'
    ],
    visualProfile: { shape: 'shrub', foliage: 'leafy', flowerHue: 'white_dry', density: 'medium' },
    aliases: ['aronia', 'zwarte appelbes', 'bessenstruik']
  },
  {
    id: 'duindoorn',
    name: 'Duindoorn',
    latin: 'Hippophae rhamnoides',
    category: 'bessen',
    pruningStyle: 'old_wood_light',
    cutHeightRatio: 0.68,
    mainMonths: [2, 3],
    lightMonths: [8, 9],
    avoidMonths: [10, 11, 12],
    tools: ['Snoeischaar', 'Takkenschaar', 'Dikke handschoenen'],
    angleAdvice: 'Dun in februari/maart het hart licht uit en verwijder dood hout en 1–2 oudste takken onderaan. Tijdens de oogst kun je hele besdragende twijgjes wegknippen (dat vervangt deels de snoei!).',
    summary: 'Zilvergrijze struik vol vitamine-C-rijke oranje bessen. Verdraagt lichte uitdunning goed en houdt van volle zon.',
    warnings: [
      'Pas op voor de lange, vlijmscherpe doorns!',
      'Duindoorn is tweehuizig: voor bessen heb je een vrouwelijke én een mannelijke plant nodig.'
    ],
    visualProfile: { shape: 'shrub', foliage: 'silvery_green', flowerHue: null, density: 'medium' },
    aliases: ['hippophae', 'oranje bes', 'bessenstruik']
  },
  {
    id: 'kiwibes',
    name: 'Kiwibes',
    latin: 'Actinidia arguta',
    category: 'klimplant',
    pruningStyle: 'climber_spur',
    cutHeightRatio: 0.45,
    mainMonths: [12, 1], // Vroege winter!
    lightMonths: [6, 7, 8], // Belangrijke zomersnoei!
    avoidMonths: [2, 3, 4], // Hevige bloeder!
    tools: ['Snoeischaar', 'Takkenschaar', 'Binddraad'],
    angleAdvice: 'Wintersnoei (dec–jan): behoud de vaste gesteltakken en kort eenjarige zijscheuten in op 2–3 ogen voorbij de laatste vrucht (of vervang 3-jarig vruchthout door een sterke jonge zijscheut). Zomersnoei (jun–aug): top lange ranken op 5–7 bladeren na de laatste tros.',
    summary: 'Sterke, winterharde klimmer met gladde eetbare minikiwi’s. Tweemaal per jaar snoeien (vroege winter + zomer) is essentieel om een wirwar te voorkomen en veel zon op de bessen te krijgen.',
    warnings: [
      'NIET snoeien in februari, maart of april! Net als druif en gewone kiwi is de kiwibes een hevige "bloeder" waardoor de plant veel sap verliest.',
      'Voor vruchten heb je een mannelijke + vrouwelijke plant nodig (tenzij je een zelfbestuivend ras zoals "Issai" hebt).'
    ],
    visualProfile: { shape: 'climber', foliage: 'leafy', flowerHue: null, density: 'high' },
    aliases: ['mini kiwi', 'minikiwi', 'actinidia arguta', 'issai', 'weiki', 'geneva', 'kiwi', 'bessen']
  },
  {
    id: 'kiwi',
    name: 'Gewone kiwi',
    latin: 'Actinidia deliciosa',
    category: 'klimplant',
    pruningStyle: 'climber_spur',
    cutHeightRatio: 0.45,
    mainMonths: [12, 1], // Strikt vroege winter!
    lightMonths: [6, 7, 8], // Zomersnoei ranken toppen!
    avoidMonths: [2, 3, 4], // Bloedgevaar!
    tools: ['Snoeischaar', 'Takkenschaar', 'Binddraad'],
    angleAdvice: 'Wintersnoei (dec–jan): laat de stevige horizontale gesteltakken staan, kort afgedragen zijtakken in op 2–4 knoppen en vernieuw oud vruchthout. Zomersnoei (jun–aug): knip lange, woekerende scheuten terug tot 6–8 bladeren voorbij de vruchten.',
    summary: 'Zeer groeikrachtige klimplant die zonder stevige winter- én zomersnoei vooral bladeren maakt en weinig grote vruchten geeft. Leid 2–4 hoofdtakken horizontaal langs draden of een pergola.',
    warnings: [
      'NOOIT snoeien tussen februari en april — de sapstroom komt extreem vroeg op gang waardoor de kiwi hevig gaat bloeden!',
      'Niet-vruchtdragende waterloten in de zomer direct wegnemen zodat alle energie naar de kiwi’s gaat.'
    ],
    visualProfile: { shape: 'climber', foliage: 'leafy', flowerHue: null, density: 'high' },
    aliases: ['actinidia deliciosa', 'hayward', 'jenny', 'boskoop', 'klimplant', 'kiwiplant']
  },
  {
    id: 'clematis',
    name: 'Clematis (Zomerbloeiend)',
    latin: 'Clematis (Snoeiklasse 3)',
    category: 'klimplant',
    pruningStyle: 'new_wood_hard',
    cutHeightRatio: 0.25,
    mainMonths: [2, 3],
    lightMonths: [4],
    avoidMonths: [6, 7, 8, 9],
    tools: ['Snoeischaar'],
    angleAdvice: 'Snoei alle stengels in februari/maart terug tot ca. 25–40 cm boven de grond, vlak boven een paar gezonde knoppen.',
    summary: 'Zomerbloeiende clematissen (zoals Jackmanii, Viticella) bloeien op nieuw hout en blijven door stevige snoei van onder tot boven vol bloemen.',
    warnings: [
      'Let op: Voorjaarsbloeiende clematis (zoals Clematis montana / armandii) NIET zo laag terugsnoeien, alleen licht uitdunnen direct na de bloei!'
    ],
    visualProfile: { shape: 'climber', foliage: 'leafy', flowerHue: 'purple', density: 'medium' },
    aliases: ['bosrank', 'klimplant', 'viticella', 'jackmanii']
  },
  {
    id: 'krentenboompje',
    name: 'Krentenboompje',
    latin: 'Amelanchier lamarckii',
    category: 'sierboom',
    pruningStyle: 'ornamental_min',
    cutHeightRatio: 0.25,
    mainMonths: [2, 3],
    lightMonths: [6, 7, 8],
    avoidMonths: [10, 11],
    tools: ['Snoeischaar', 'Takkenschaar'],
    angleAdvice: 'Haal alleen kruisende takken in het hart en te lage onderste scheuten weg; behoud de natuurlijke meerstammige vorm.',
    summary: 'Prachtige meerstammige sierboom/struik die weinig snoei vereist. Enkel licht uitdunnen om het mooie silhouet te benadrukken.',
    warnings: [
      'Knip niet als een bol of blok — dan verliest het krentenboompje zijn sierlijke groeiwijze.'
    ],
    visualProfile: { shape: 'tree', foliage: 'leafy', flowerHue: 'white_dry', density: 'medium' },
    aliases: ['amelanchier', 'meerstammig']
  },
  {
    id: 'knotwilg',
    name: 'Knotwilg',
    latin: 'Salix alba',
    category: 'sierboom',
    pruningStyle: 'new_wood_hard',
    cutHeightRatio: 0.45,
    mainMonths: [12, 1, 2, 3],
    lightMonths: [11],
    avoidMonths: [4, 5, 6, 7, 8, 9],
    tools: ['Snoeizaag', 'Takkenschaar'],
    angleAdvice: 'Zaag alle takken (tenen) om de 2–3 jaar terug tot vlak boven de knot (laat een stompje van 3–5 cm staan).',
    summary: 'Knotten gebeurt in de rustperiode (november t/m maart). Zo blijft de knot gezond en scheurt de stam niet uit door zware takken.',
    warnings: [
      'Zaag niet diep in de oude knot zelf, maar net erboven.',
      'Controleer op broedende vogels vanaf maart.'
    ],
    visualProfile: { shape: 'tree', foliage: 'bare_or_thorny', flowerHue: null, density: 'medium' },
    aliases: ['wilg', 'salix', 'knotten']
  }
];

/**
 * Custom fallback templates voor wanneer de gebruiker een eigen plantnaam intypt.
 */
export const CUSTOM_STYLES = [
  {
    id: 'fruit_open',
    label: 'Fruitboom (open kroon)',
    desc: 'Waterloten weg, kruisende takken uitdunnen, licht in de kroon',
    mainMonths: [1, 2, 3],
    lightMonths: [6, 7, 8],
    avoidMonths: [10, 11],
    tools: ['Snoeischaar', 'Takkenschaar', 'Snoeizaag'],
    angleAdvice: 'Snoei schuin (45°) boven een naar buiten wijzend oog of net buiten de takkraag.',
    summary: 'Houd de kroon luchtig en open. Verwijder steile waterloten, kruisende takken en dood hout.',
    warnings: ['Snoei bij voorkeur niet tijdens vorst. Voor steenvruchten (kers/pruim) kies je zomersnoei.'],
    cutHeightRatio: 0.26
  },
  {
    id: 'new_wood_hard',
    label: 'Struik (bloei op nieuw hout)',
    desc: 'Stevig terugsnoeien in het voorjaar voor sterke bloei',
    mainMonths: [3, 4],
    lightMonths: [7, 8],
    avoidMonths: [11, 12, 1, 2],
    tools: ['Snoeischaar', 'Takkenschaar'],
    angleAdvice: 'Snoei alle hoofdtakken terug op 30–50 cm hoogte, vlak boven een gezond knoppenpaar.',
    summary: 'Struiken die in de zomer op nieuw hout bloeien worden in het voorjaar (maart/april) stevig teruggesnoeid.',
    warnings: ['Wacht tot de kans op strenge vorst voorbij is.'],
    cutHeightRatio: 0.34
  },
  {
    id: 'old_wood_light',
    label: 'Struik (bloei op oud hout)',
    desc: 'Voorzichtig: alleen oude bloemen & 1/3 oudste takken',
    mainMonths: [4, 5],
    lightMonths: [6],
    avoidMonths: [10, 11, 12, 1, 2, 3],
    tools: ['Snoeischaar'],
    angleAdvice: 'Knip uitgebloeide bloemen af vlak boven jonge knoppen en neem 20–30% oudste takken laag weg.',
    summary: 'Struiken die op oud hout bloeien worden direct na de bloei (of bij hortensia in het voorjaar) licht gesnoeid.',
    warnings: ['Nooit helemaal kort afknippen, anders verlies je de bloei!'],
    cutHeightRatio: 0.72
  },
  {
    id: 'hedge_trapezoid',
    label: 'Haag / Vormsnoei',
    desc: 'Strakke trapeziumvorm (boven smaller dan onder)',
    mainMonths: [5, 6, 8, 9],
    lightMonths: [7],
    avoidMonths: [11, 12, 1, 2, 3],
    tools: ['Heggenschaar', 'Snoeischaar'],
    angleAdvice: 'Snoei de haag iets taps toelopend naar boven zodat ook de onderkant voldoende zonlicht krijgt.',
    summary: 'Snoei tweemaal per jaar (mei/juni en augustus/september) bij bewolkt weer.',
    warnings: ['Snoei niet in felle zon om bladverbranding te voorkomen.'],
    cutHeightRatio: 0.85
  },
  {
    id: 'subshrub_dome',
    label: 'Halfheester / Kruid (zoals lavendel)',
    desc: 'Koepelvormig snoeien in het groen, niet in kaal hout',
    mainMonths: [3, 4],
    lightMonths: [8, 9],
    avoidMonths: [11, 12, 1, 2],
    tools: ['Snoeischaar', 'Heggenschaar'],
    angleAdvice: 'Knip ca. 1/3 van het groene deel koepelvormig terug en blijf boven het kale hout.',
    summary: 'Houd de plant compact door jaarlijks in het voorjaar in het groene deel te snoeien.',
    warnings: ['Snoei niet tot in het oude, kale hout.'],
    cutHeightRatio: 0.56
  },
  {
    id: 'berry_cane',
    label: 'Bessenstruik (oud hout onderaan weg)',
    desc: 'Afgedragen/oudste stengels tot de grond weg, jonge scheuten sparen',
    mainMonths: [1, 2, 3],
    lightMonths: [8, 9],
    avoidMonths: [5, 6],
    tools: ['Snoeischaar', 'Takkenschaar', 'Handschoenen'],
    angleAdvice: 'Knip oude, donkere of afgedragen stengels helemaal vlak boven de grond weg en spaar de jonge, gezonde scheuten.',
    summary: 'Bessenstruiken zoals zwarte bes, zomerframboos en braam blijven het meest productief door jaarlijks de oudste stengels bij de grond weg te halen.',
    warnings: ['Laat de jonge, frisse eenjarige scheuten heel — daarop groeit de volgende oogst!'],
    cutHeightRatio: 0.16
  },
  {
    id: 'ornamental_min',
    label: 'Sierboom (minimale snoei)',
    desc: 'Natuurlijke vorm behouden, alleen dood/kruisend hout',
    mainMonths: [6, 7, 8, 9],
    lightMonths: [5, 10],
    avoidMonths: [1, 2, 3],
    tools: ['Snoeischaar', 'Snoeizaag'],
    angleAdvice: 'Snoei spaarzaam en verwijder alleen dode, schurende of te laag hangende takken.',
    summary: 'Behoud de natuurlijke kroonvorm en grijp alleen corrigerend in.',
    warnings: ['Let op bij bloeders (esdoorn, berk, notenboom): nooit in het vroege voorjaar snoeien.'],
    cutHeightRatio: 0.22
  }
];

export const PRUNING_GUIDES = {
  fruit_open: {
    heading: 'Stap-voor-stap: Open vruchtkroon snoeien',
    intro: 'Bij een fruitboom draait alles om licht en lucht in de kroon. Zon op de bladeren en vruchten geeft zoeter fruit en veel minder kans op schimmel.',
    steps: [
      {
        title: '1. Begin met de 3 D’s (Dood, Beschadigd, Dwars)',
        text: 'Gebruik een schone, scherpe schaar. Haal eerst alle dode, zieke en tegen elkaar aan schurende takken weg. Kijk daarna in het midden: takken die naar binnen groeien gaan eruit.'
      },
      {
        title: '2. Haal steile waterloten weg',
        text: 'Waterloten herken je als kaarsrechte, gladde scheuten die recht omhoog groeien. Ze kosten veel energie en geven geen fruit. Knip ze vlak bij de hoofdtak weg (net buiten de verdikte takkraag).'
      },
      {
        title: '3. Spaar het vruchthout',
        text: 'Korte, kronkelige twijgjes met dikke, ronde knoppen zijn vruchthout — laat deze juist zitten! Kort te lange zijtakken eventueel in boven een naar buiten wijzend oog.'
      },
      {
        title: '4. Houd maat & nazorg',
        text: 'Haal nooit meer dan 25–30% van de kroon in één jaar weg. Geef in het voorjaar een laagje compost rond de boomspiegel (niet direct tegen de stam).'
      }
    ]
  },
  new_wood_hard: {
    heading: 'Stap-voor-stap: Terugsnoeien op nieuw hout',
    intro: 'Deze plant maakt bloemen op scheuten die dit voorjaar en deze zomer pas groeien. Door nu stevig terug te snoeien wordt de struik voller, steviger en krijgt hij grotere bloemen.',
    steps: [
      {
        title: '1. Verwijder dood en heel dun hout',
        text: 'Begin onderaan: knip zwarte, ingedroogde takken en flinterdunne sprieten helemaal bij de basis weg. Laat 3 tot 6 krachtige, gezonde hoofdtakken staan.'
      },
      {
        title: '2. Zoek een naar buiten wijzend oog',
        text: 'Kijk langs elke hoofdtak op de hoogte van de rode snoeilijn naar een gezwollen knopje (oog) dat naar de buitenkant van de struik wijst. Daar groeit straks de nieuwe tak naartoe.'
      },
      {
        title: '3. Knip schuin (45°) vlak boven de knop',
        text: 'Zet de schaar ca. 0,5 tot 1 cm boven de knop en knip schuin aflopend van de knop weg. Zo blijft er geen dood stompje achter en loopt regenwater niet in de knop.'
      },
      {
        title: '4. Voeding voor een sterke herstart',
        text: 'Geef na de voorjaarssnoei wat organische mest of compost rond de voet en water bij aanhoudende droogte in april/mei.'
      }
    ]
  },
  old_wood_light: {
    heading: 'Stap-voor-stap: Voorzichtig snoeien op oud hout',
    intro: 'De bloemknoppen voor dit jaar zijn vorig jaar al gevormd! Snoei daarom terughoudend: je wilt de oude bloemen opruimen en de struik jong houden zonder de nieuwe knoppen weg te knippen.',
    steps: [
      {
        title: '1. Herken de nieuwe bloemknoppen',
        text: 'Zoom in op de toppen: vlak onder de verdorde bruine bloemkop zie je dikke, vaak groene of roodachtige knoppen. Dáár komen de nieuwe bloemen uit.'
      },
      {
        title: '2. Knip alleen de oude bloemkop weg',
        text: 'Zet de snoeischaar vlak boven het eerste (of tweede) gezonde knoppenpaar onder de oude bloem. Laat alle jonge takken met dikke eindknoppen verder met rust.'
      },
      {
        title: '3. Verjong 1 op de 4 oudste takken',
        text: 'Kies onderaan 1 à 2 heel dikke, grijze/oude takken die weinig nieuwe knoppen dragen en knip die helemaal laag bij de grond weg. Dat geeft ruimte aan frisse jonge scheuten.'
      },
      {
        title: '4. Nazorg & voeding',
        text: 'Strooi na het snoeien organische tuinmest of compost (bij hortensia eventueel speciale hortensiamest) en geef bij droog weer voldoende water.'
      }
    ]
  },
  hedge_trapezoid: {
    heading: 'Stap-voor-stap: Strakke, gezonde haag snoeien',
    intro: 'Het geheim van een haag die van onder tot boven dicht groen blijft, is de trapeziumvorm: aan de bovenkant 5 tot 10 cm smaller dan aan de grond.',
    steps: [
      {
        title: '1. Kies bewolkt weer',
        text: 'Snoei bij voorkeur op een bewolkte dag of aan het eind van de middag. Vers aangesneden blad verbrandt snel in de felle middagzon.'
      },
      {
        title: '2. Snoei eerst de zijkanten schuin naar boven',
        text: 'Werk rustig van beneden naar boven en houd het mes licht schuin naar binnen. Zo krijgen de onderste takken genoeg zonlicht en wordt de haag onderaan niet kaal.'
      },
      {
        title: '3. Top daarna de bovenkant waterpas',
        text: 'Span bij een lange haag een touwtje tussen twee stokken voor een kaarsrechte bovenlijn. Snoei pas op eindhoogte als de haag hoog genoeg is.'
      },
      {
        title: '4. Ruim snoeiafval direct op',
        text: 'Schud losse blaadjes uit de haag (en ruim taxus-snoeisel altijd direct op vanwege giftigheid). Geef bij droog weer extra water.'
      }
    ]
  },
  subshrub_dome: {
    heading: 'Stap-voor-stap: Compacte koepelsnoei (boven het kale hout)',
    intro: 'Halfheesters zoals lavendel verhouten van onderen. Door jaarlijks op tijd in het groene deel te knippen blijven ze jarenlang vol en vallen ze niet open.',
    steps: [
      {
        title: '1. Zoek de grens tussen groen en kaal hout',
        text: 'Duw de takjes iets opzij: onderaan zie je grijsbruin, kaal hout; daarboven zitten groene blaadjes en jonge scheutjes. Onthoud die grens goed.'
      },
      {
        title: '2. Knip ca. 1/3 weg in een bolle koepel',
        text: 'Knip de uitgebloeide stengels en ongeveer een derde van het groene blad weg in een mooie ronde boog. Laat altijd minstens 5–10 cm groen staan!'
      },
      {
        title: '3. Blijf boven de oranje STOP-lijn',
        text: 'Snoei nooit diep tot in het oude, bladloze hout — daar zitten nauwelijks slapende knoppen meer, waardoor kale gaten ontstaan.'
      },
      {
        title: '4. Lichte zomersnoei na de bloei',
        text: 'Knip in augustus/september enkel de uitgebloeide bloemaren af met een klein puntje groen; de hoofdsnoei doe je pas weer in maart/april.'
      }
    ]
  },
  climber_spur: {
    heading: 'Stap-voor-stap: Klimplant op gesteltakken snoeien',
    intro: 'Bij klimrozen en druiven vormen de lange hoofdtakken het blijvende geraamte. De bloemen en vruchten ontstaan vooral op de korte zijscheuten.',
    steps: [
      {
        title: '1. Behoud het hoofdgerecht (gesteltakken)',
        text: 'Zoek de dikke, lange hoofdtakken die langs de muur, pergola of draad lopen. Knip deze niet kort, maar bind ze indien mogelijk horizontaal of waaiervormig aan.'
      },
      {
        title: '2. Kort alle zijscheuten in op 2–3 ogen',
        text: 'Alle eenjarige zijtakjes die op de hoofdtakken groeien knip je kort terug tot 2 à 3 gezonde knoppen (ongeveer 5–10 cm vanaf de hoofdtak).'
      },
      {
        title: '3. Verjong alleen bij drukte',
        text: 'Wordt de plant na enkele jaren te vol of verhout? Haal dan één heel oude hoofdtak onderaan weg en leid een jonge, sterke scheut in zijn plaats.'
      },
      {
        title: '4. Controleer binddraad',
        text: 'Kijk of oude draden niet in de groeiende schors snijden en bind takken losjes in een 8-vorm vast.'
      }
    ]
  },
  berry_cane: {
    heading: 'Stap-voor-stap: Bessenstengels verjongen (oud weg, jong sparen)',
    intro: 'Bij bessenstruiken zoals zwarte bes, zomerframboos, braam en taybes draait snoeien om vernieuwing: de oude, afgedragen stengels gaan helemaal weg bij de grond zodat jonge scheuten volop licht en voeding krijgen.',
    steps: [
      {
        title: '1. Onderscheid oud hout van jonge scheuten',
        text: 'Oude stengels zijn dikker, donkerder bruin/grijs, hebben vertakkingen of oude vruchtsteeltjes. Jonge eenjarige scheuten zijn gladder, lichter (groen of lichtbruin) en groeien recht uit de voet.'
      },
      {
        title: '2. Knip oude/afgedragen stengels vlak boven de grond weg',
        text: 'Volg elke oude of afgedragen tak tot ca. 5 cm boven de aarde en knip hem daar helemaal weg (volg de rode snedes onderaan de foto). Laat geen lange stompjes staan.'
      },
      {
        title: '3. Spaar en verdeel de sterkste jonge scheuten',
        text: 'Kies de 5 tot 8 krachtigste jonge scheuten uit en knip heel zwakke, dunne sprieten weg. Bij framboos, braam en taybes bind je de jonge scheuten mooi gespreid aan draden vast.'
      },
      {
        title: '4. Mulchen & voeden voor grote bessen',
        text: 'Leg na het snoeien een laagje compost rond de voet van de struik (bessen wortelen oppervlakkig!) en geef bij droog weer in het voorjaar voldoende water.'
      }
    ]
  },
  ornamental_min: {
    heading: 'Stap-voor-stap: Respectvolle onderhoudssnoei',
    intro: 'Sierbomen zoals de Japanse esdoorn, magnolia en het krentenboompje zijn op hun mooist in hun natuurlijke vorm. Snoei daarom zo weinig mogelijk.',
    steps: [
      {
        title: '1. Kies het juiste moment (let op bloeders!)',
        text: 'Controleer de snoeikalender hierboven. Bomen zoals esdoorn (Acer) mogen nooit in de late winter/vroege voorjaar gesnoeid worden omdat de sapstroom dan hevig bloedt.'
      },
      {
        title: '2. Alleen dood, ziek en schurend hout weg',
        text: 'Loop rondom de boom en knip eerst alle dode twijgjes en takken weg die tegen een andere tak aan schuren en wondjes veroorzaken.'
      },
      {
        title: '3. Corrigeer een enkele uitschieter bij een vertakking',
        text: 'Steekt één tak echt storend uit? Volg die tak terug naar een mooie zijtak en knip hem dáár weg — zo ontstaan er geen lelijke stompjes of bezemgroei.'
      },
      {
        title: '4. Maximaal 10–15% per jaar',
        text: 'Doe een stapje achteruit na elke 2–3 snedes om het natuurlijke silhouet te bewaken.'
      }
    ]
  }
};

export function createCustomPlant(name, styleId = 'new_wood_hard') {
  const tpl = CUSTOM_STYLES.find(s => s.id === styleId) || CUSTOM_STYLES[1];
  return {
    id: `custom_${styleId}`,
    name: name.trim() || 'Eigen plant',
    latin: `Aangepaste invoer · ${tpl.label}`,
    category: 'custom',
    pruningStyle: tpl.id,
    cutHeightRatio: tpl.cutHeightRatio,
    mainMonths: tpl.mainMonths,
    lightMonths: tpl.lightMonths,
    avoidMonths: tpl.avoidMonths,
    tools: tpl.tools,
    angleAdvice: tpl.angleAdvice,
    summary: tpl.summary,
    warnings: tpl.warnings,
    visualProfile: { shape: 'shrub', foliage: 'leafy', flowerHue: null, density: 'medium' },
    aliases: []
  };
}

/**
 * Evalueer of een gekozen maand geschikt is om deze plant te snoeien.
 * @param {object} plant
 * @param {number} month 1..12
 */
export function evaluateSeasonStatus(plant, month) {
  if (plant.mainMonths.includes(month)) {
    return {
      level: 'ideal',
      badge: 'Ideale snoeitijd',
      message: `${capitalize(MONTHS_FULL[month - 1])} is een perfecte maand voor de hoofdsnoei van de ${plant.name.toLowerCase()}.`
    };
  }
  if (plant.lightMonths.includes(month)) {
    return {
      level: 'light',
      badge: 'Lichte onderhoudssnoei',
      message: `In ${MONTHS_FULL[month - 1]} kun je licht bijsturen (bijv. uitgebloeide toppen of waterloten). Voor de hoofdsnoei wacht je tot ${formatMonthList(plant.mainMonths)}.`
    };
  }
  if (plant.avoidMonths.includes(month)) {
    return {
      level: 'avoid',
      badge: 'Liever wachten',
      message: `${capitalize(MONTHS_FULL[month - 1])} wordt afgeraden voor de ${plant.name.toLowerCase()}. Beste hoofdsnoei: ${formatMonthList(plant.mainMonths)}. (De strepen tonen alvast hoe je straks snoeit.)`
    };
  }
  return {
    level: 'neutral',
    badge: 'Beperkt geschikt',
    message: `Alleen dood of beschadigd hout wegnemen in ${MONTHS_FULL[month - 1]}. Beste snoeiperiode: ${formatMonthList(plant.mainMonths)}.`
  };
}

export function formatMonthList(months) {
  if (!months || !months.length) return '';
  const names = months.map(m => MONTHS_FULL[m - 1]);
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} en ${names[1]}`;
  return `${names.slice(0, -1).join(', ')} en ${names[names.length - 1]}`;
}

export function searchPlants(query, category = 'all') {
  const q = (query || '').trim().toLowerCase();
  return PLANTS.filter(p => {
    if (category !== 'all' && p.category !== category) return false;
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.latin.toLowerCase().includes(q) ||
      p.aliases.some(a => a.toLowerCase().includes(q))
    );
  });
}

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
