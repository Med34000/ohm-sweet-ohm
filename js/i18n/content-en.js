// Ohm Sweet Ohm — English version of the teaching content.
// 2026-12-01 ≈21:55 (Europe/Zurich) — Claude (Cowork) — Anthropic, Claude Fable 5.2.
//
// The French text lives in the data modules (story.js, technical-lessons.js, energy-routes.js,
// main.js) and stays the reference. This file mirrors it, keyed by the same identifiers;
// tests/i18n.test.js checks that nothing is missing. No values are added here: every figure
// keeps the wording of the French original ("illustrative", "schematic", and so on).
// 2026-12-02 ≈07:20 (Europe/Zurich) — Claude (Cowork) — Anthropic, Claude Fable 5.2 : intitulés des chapitres en minuscules.

export const MODES_EN = Object.freeze({
  charge: { kicker: '01 / STORE THE ENERGY', title: 'One cable.<br><em>It all begins.</em>', copy: 'Plug the car in. Electricity arrives through the port and the battery keeps that energy for later. The wheels stay still.', action: 'Discover the battery', route: ['Port · AC', 'Charger', 'Battery · DC'] },
  drive: { kicker: '02 / CREATE MOTION', title: 'From energy.<br><em>To motion.</em>', copy: 'Press the accelerator. The battery feeds the motor, which turns electricity into rotation. The gears drive the wheels.', action: 'Step inside the motor', route: ['Battery', 'Inverter', 'Motor', 'Wheels'] },
  regen: { kicker: '03 / RECOVER UNDER BRAKING', title: 'Slow down.<br><em>And recover.</em>', copy: 'The wheels now drive the motor. It becomes a generator and sends part of the energy of motion back to the battery.', action: 'Understand this return', route: ['Wheels', 'Motor', 'Inverter', 'Battery'] },
});

export const STORY_EN = Object.freeze({
  intro: { kicker: '51 seconds to understand', title: 'How does a car recover energy by slowing down?', text: 'Follow the energy from the plug to the wheels… then from the wheels back to the battery.' },
  cable: { kicker: '1. Charging', title: 'It all starts with a cable.', text: 'The station sends current from the grid to the car’s charge port.' },
  chargeur: { kicker: '2. Conversion', title: 'The charger changes the nature of the current.', text: 'The grid supplies alternating current. The on-board charger converts it to direct current to recharge the battery.' },
  batterie: { kicker: '3. Under the bodywork', title: 'One battery, thousands of cells.', text: 'Each cell stores chemical energy, ready to power the motor.' },
  motor: { kicker: '4. At the heart of the motor', title: 'How does copper make the wheels turn?', text: 'Three offset currents create a rotating field. It drives the rotor, then the shaft: the wheels receive the motion.' },
  acceleration: { kicker: '5. You accelerate', title: 'Energy heads for the motor.', text: 'The inverter meters the current, the motor turns it into rotation, and the rear wheels push the car forward.' },
  allure: { kicker: '6. Steady speed', title: 'Less power, still energy.', text: 'At a steady pace, the motor still has to overcome air resistance and rolling resistance.' },
  recuperation: { kicker: '7. You lift off', title: 'The motor becomes a generator.', text: 'The wheels drive the motor. It slows the car and sends part of the energy back to the battery.' },
  fin: { kicker: 'The takeaway', title: 'No energy is created: it circulates.', text: 'Charge, drive, recover. The rest is yours to discover.' },
});

export const PARTS_EN = Object.freeze({
  chargePort: {
    name: 'The charge port', label: 'Port',
    simple: 'This is where electricity comes in. A cable connects it to an outside source to recharge the battery.',
    diagram: ['Electricity', 'Conversion', 'Battery'],
    technical: '<p><strong>AC charging.</strong> The grid supplies alternating current. The on-board charger converts it to direct current for the battery.</p><p><strong>DC charging.</strong> During fast charging, this conversion takes place inside the station.</p><p class="tech-note">The AC charging shown here goes through the on-board charger; DC fast charging relies on a conversion inside the station.</p>',
  },
  reduction: {
    name: 'The gears', label: 'Transmission',
    simple: 'The motor spins fast. The gears reduce that speed and increase the turning effort sent to the wheels.',
    diagram: ['Fast motor', 'Reduction', 'Driven wheels'],
    technical: '<p><strong>Speed for torque.</strong> The reduction gear adapts the motor’s rotation to the wheels. In this model, its ratio is about 10.1 to 1.</p><p><strong>And in a bend?</strong> The differential lets the left and right wheels turn at different speeds.</p><p class="tech-note">Educational reduction ratio shared with the animations. The rotations of the motor, gears and wheels stay synchronised.</p>',
  },
  wheel: {
    name: 'The wheels', label: 'Wheels',
    simple: 'The tyres transmit forces to the road. In this rear-wheel-drive model, the motor drives the rear wheels through the transmission.',
    diagram: ['Motor', 'Transmission', 'Rear wheels'],
    technical: '<p><strong>A fixed reference.</strong> Front and rear refer to the position in the car, even when you rotate the view. Left and right are read from the driver’s seat.</p><p>The motor and reduction gear of this model drive the rear axle. The front wheels simply roll as the vehicle moves.</p>',
  },
  battery: {
    name: 'The battery', label: 'Battery',
    simple: 'Under the floor, cells store the energy. Open the pack: you will also see how it is cooled and monitored.',
    diagram: ['Cells', 'Modules', 'Pack'],
    technical: '<p><strong>Series and parallel.</strong> Connecting cells in series adds their voltages; parallel branches increase the available capacity. The pack’s energy depends on its voltage and its capacity.</p><p><strong>Monitor and isolate.</strong> The BMS measures voltages and temperatures, among other things. It adjusts the charge and discharge limits; the contactors can isolate the pack from the outside circuit. A fuse adds protection against overcurrent.</p><p><strong>Keep the right temperature.</strong> Ribbons carrying a liquid run between the rows of cells and take their heat away. Cooling does not carry electrical energy to the motor.</p><p class="tech-note">Architecture inspired by the cylindrical pack of the first-generation Model 3: four long modules and 2170-format cells (21 × 70 mm). The 3,072 cells shown simplify the real density; their number does not determine the 60 kWh simulated.</p>',
  },
  bms: {
    name: 'The BMS and protections', label: 'BMS',
    simple: 'The battery management system measures the state of the cells. It sets the charge and discharge limits and controls the pack’s protections.',
    diagram: ['Measure', 'Decide', 'Protect'],
    technical: '<p><strong>Measure.</strong> Monitoring circuits report cell voltages and temperature readings. The BMS also estimates the state of charge and tracks the pack’s limits.</p><p><strong>Decide.</strong> It tells the charging and traction systems which currents are allowed. Balancing helps limit the differences between cells.</p><p><strong>Act.</strong> The contactors connect the battery to the high-voltage circuit or isolate it. They are separate from the BMS board. The fuse is an additional protection against overcurrent.</p><p class="tech-note">Board and protections brought close together for observation. This sub-assembly is illustrative, not the diagram of a Tesla BMS.</p>',
  },
  motor: {
    name: 'The electric motor', label: 'Motor',
    simple: 'How does motionless copper make the wheels turn? Look at the coils, the field, then the rotor. Under braking, this same motor can produce electricity.',
    diagram: ['Three currents', 'Rotating field', 'Rotor · shaft'],
    technical: '<p><strong>The coils stay fixed.</strong> The inverter drives three offset currents through the copper coils of the stator. Together they create a rotating magnetic field, while the coils themselves do not move.</p><p><strong>The rotor drives the shaft.</strong> Magnets are housed in the rotor, at the centre of the stator. The field acts on the rotor and produces torque. The shaft turns with it; the reduction gear adapts speed and torque before the wheels.</p><p><strong>The same motor can generate.</strong> When the wheels drive it, it becomes a generator. The conversion, controlled by the electronics, opposes the motion and sends part of the energy back to the battery, with losses and within the pack’s limits. The rotor keeps turning the same way.</p><p class="tech-note">The colours and the animated field make an invisible phenomenon visible: they are teaching aids, not a simulation of the real field. The isolated demonstration is slowed down and independent of the car’s speed and energy balance.</p>',
  },
  hv: {
    name: 'The high-voltage links', label: 'HV cables',
    simple: 'The orange cables connect the electrical components. Follow the path: direct current on the battery side, three phases on the motor side.',
    diagram: ['Battery · DC', 'Inverter', 'Motor · AC'],
    technical: '<p><strong>Two different sides.</strong> The positive and negative pair links the battery to the inverter in direct current (DC). Outputs U, V and W feed the motor’s three phases in alternating current (AC). On this integrated architecture, these connections are short and internal to the drive unit; the exploded view spreads them apart to make them visible.</p><p><strong>Energy can come back.</strong> During regenerative braking, the conversion is reversible and the energy transfer reverses. The animated pulses show this transfer, not the speed or instantaneous direction of the electrons.</p><p><strong>The small wires do another job.</strong> Control and monitoring signals are separate from high-voltage power. The coolant follows yet another circuit, shown in blue.</p><p class="tech-note">Schematic routes and connectors. Real high voltage is reserved for qualified professionals; this view is not a service procedure.</p>',
  },
  inverter: {
    name: 'The inverter', label: 'Inverter',
    simple: 'It turns the battery’s direct current into three controlled alternating currents. It is what meters the motor’s effort.',
    diagram: ['DC · direct', 'Conversion', 'AC · 3 phases'],
    technical: '<p><strong>Fast switching.</strong> Electronic power switches control the three phases. Controlling the currents sets the motor’s torque.</p><p><strong>Precise control.</strong> The controller takes into account the rotor position, the current requested and the system’s limits. The electrical frequency depends on the speed and the number of pole pairs.</p><p><strong>A reversible conversion.</strong> During regeneration, the electronics control the current sent back to the battery, within what it can accept.</p><p class="tech-note">The components and their layout are illustrative; real switching is far too fast to be shown at its normal frequency.</p>',
  },
  charger: {
    name: 'The on-board charger', label: 'AC charger',
    simple: 'How does the battery receive electricity from the station? Open this box: AC in, conversion, then DC out to the cells.',
    diagram: ['Port · AC', 'Charger', 'Battery · DC'],
    technical: '<p><strong>Receive and convert.</strong> At the rear of the pack, the charger receives alternating current from the port. Its electronics rectify it, then adapt the voltage and current to the battery. The coils and capacitors help with filtering; the transformer in this architecture provides electrical isolation between the two sides.</p><p><strong>Regulate and cool.</strong> The DC output is controlled together with the charging and battery management systems. The fittings at the back of the box belong to the liquid circuit that removes heat: they carry no current.</p><p><strong>With DC fast charging.</strong> The conversion takes place in the station; that path bypasses the on-board AC charger. This second circuit is not animated in this model.</p><p class="tech-note">Box, components and layout are illustrative and do not reproduce a manufacturer’s charger. The 11 kW AC charging is sped up 120 times; the pulses show a transfer of energy, not the movement of electrons.</p>',
  },
});

// Same order and same anchors as LESSONS in js/data/technical-lessons.js.
export const LESSONS_EN = Object.freeze({
  battery: [
    { title: 'Where is the energy?', text: 'These small cylinders are cells: each one stores energy in chemical form. Grouped into modules, they power the car.', labels: [['Cells', 'A reserve of chemical energy'], ['Modules', 'Cells grouped together']] },
    { title: 'What is the ribbon for?', text: 'The serpentine runs between the cells. A liquid inside carries their heat away to keep a suitable temperature; it does not carry the current.', labels: [['Cooling serpentine', 'The liquid carries heat away']] },
    { title: 'Who watches the pack?', text: 'The small wires report voltages and temperatures to the BMS. It sets the battery’s limits; the contactors can isolate it from the circuit.', labels: [['BMS', 'Measure and set the limits'], ['Contactors', 'Connect or isolate the pack']] },
  ],
  bms: [
    { title: 'Measure', text: 'The small sensing wires report the state of the cells to the BMS. They are for monitoring, not for powering the motor.', labels: [['BMS board', 'Voltages and temperatures']] },
    { title: 'Isolate', text: 'The BMS manages the pack’s safety. The contactors open or close the high-voltage link with the rest of the car.', labels: [['Contactors', 'Connect or isolate the pack']] },
    { title: 'Protect', text: 'The fuse is a separate protection: if the overcurrent is large enough, it breaks the power circuit.', labels: [['HV fuse', 'Protection against overcurrent']] },
  ],
  motor: [
    { title: 'Why 3 currents?', text: 'The inverter sends three offset currents through the copper coils. Their effects combine to create a rotating magnetic field.', labels: [['Copper coils', 'Three offset currents']] },
    { title: 'What is turning?', text: 'The coils do not move; it is their magnetic field that rotates. The animation makes it visible: it acts on the rotor’s magnets.', labels: [['Stator', 'The copper stays still'], ['Rotating field', 'A phenomenon made visible']] },
    { title: 'How does it move?', text: 'The rotor’s magnets follow the field. The rotor drives the shaft, then the gears pass the motion on to the wheels.', labels: [['Magnet rotor', 'It turns at the centre'], ['Output shaft', 'To the gears, then the wheels']] },
    { title: 'And if you slow down?', text: 'When the wheels drive the motor, it becomes a generator. Energy returns to the battery; the rotor keeps turning the same way.', labels: [['Driven rotor', 'Same direction of rotation'], ['Coils', 'From motion to electricity']] },
  ],
  hv: [
    { title: 'Battery → inverter', text: 'A pair of cables, + and −, carries the power as direct current between the battery and the inverter.', labels: [['DC link', 'Two conductors: + and −']] },
    { title: 'Inverter → motor', text: 'Three internal connections, U, V and W, link the inverter to the motor. Their offset currents create the rotating field; the exploded view spreads the parts to show these connections.', labels: [['Inverter', 'DC becomes three-phase AC']] },
    { title: 'Port → battery', text: 'With AC charging, the energy first goes through the on-board charger. It then reaches the battery as direct current.', labels: [['On-board charger', 'Convert AC to DC']] },
  ],
  inverter: [
    { title: 'Receive', text: 'The battery supplies a direct voltage to the inverter’s input.', labels: [['DC input', 'From the battery']] },
    { title: 'Control', text: 'The electronics control the motor’s three phases. The current is metered to produce the torque requested.', labels: [['Power electronics', 'Three controlled phases']] },
  ],
  charger: [
    { title: 'What does it receive?', text: 'The cable brings alternating current from the station. The charger’s AC input receives it: the battery needs direct current.', labels: [['AC input', 'From the charge port']] },
    { title: 'What is inside the box?', text: 'The electronics convert and adapt the electricity. The copper coils and capacitors help filter it; the transformer provides electrical isolation.', labels: [['Conversion and isolation', 'Electricity is adapted to the battery']] },
    { title: 'Where does the energy go?', text: 'The output delivers controlled direct current. The + and − terminals lead to the battery; charging stops when it is full.', labels: [['DC output · + / −', 'To the battery']] },
  ],
});

export const QUESTIONS_EN = Object.freeze([
  { text: 'You plug the car in. Where does the energy go?', options: ['Straight to the wheels', 'Into the battery, to be stored', 'Into the motor to make it turn'], explanation: 'The battery stores the energy it receives. The motor and the wheels stay still while charging.' },
  { text: 'What makes the motor turn?', options: ['The heat of the battery', 'The pressure of electricity', 'The interaction of magnetic fields'], explanation: 'The currents in the coils create a rotating magnetic field. Its interaction with the rotor produces the rotation.' },
  { text: 'Under braking, where does the recovered energy come from?', options: ['From the motion the car already had', 'From new energy created by the motor', 'From the charging cable'], explanation: 'The motor, now a generator, recovers part of the energy of motion. The car slows down; no new energy is created.' },
]);

// Numbered stops of the Current view (js/data/energy-routes.js), by route then stop id.
export const STOPS_EN = Object.freeze({
  charge: { station: ['Station', 'grid AC'], port: ['Port', 'AC in'], obc: ['On-board charger', 'AC → DC'], battery: ['Battery', 'chemical energy'] },
  drive: { battery: ['Battery', 'supplies DC'], inverter: ['Inverter', 'DC → three-phase'], motor: ['Motor', 'current → rotation'], wheels: ['Rear wheels', 'propulsion'] },
  regen: { wheels: ['Rear wheels', 'momentum drives the motor'], motor: ['Motor = generator', 'it produces current'], inverter: ['Inverter', 'three-phase → DC'], battery: ['Battery', 'recharges'] },
});

// Names shown when hovering or selecting a 3D part. Keys are the French labels carried by the meshes.
export const PIECES_EN = Object.freeze({
  'Prise de charge': 'Charge port', 'Transmission': 'Transmission',
  'Roue avant gauche': 'Front left wheel', 'Roue avant droite': 'Front right wheel', 'Roue arrière gauche': 'Rear left wheel', 'Roue arrière droite': 'Rear right wheel',
  'Pneu arrière': 'Rear tyre', 'Pneu avant': 'Front tyre', 'Sculptures du pneu instanciées': 'Tyre tread', 'Jante aluminium 17 pouces': '17-inch alloy wheel', 'Rebord de jante': 'Wheel rim edge',
  'Moyeu de roue': 'Wheel hub', 'Branches de jante instanciées': 'Wheel spokes', 'Disque de frein': 'Brake disc', 'Écrous de roue instanciés': 'Wheel nuts', 'Étrier de frein': 'Brake caliper', 'Jante et pneu': 'Wheel and tyre',
  // Batterie
  'Plateau inférieur embouti en aluminium': 'Pressed aluminium lower tray', 'Longerons de protection extrudés': 'Extruded protective side rails', 'Traverses de fermeture du plateau': 'Tray closing cross-members',
  'Bride horizontale de fermeture': 'Horizontal closing flange', 'Joint périphérique continu': 'Continuous perimeter seal', 'Emboutissages de rigidité du fond': 'Stiffening ribs pressed into the floor',
  'Pattes de fixation de la batterie au châssis': 'Battery-to-chassis mounting lugs', 'Vis hexagonales de fermeture': 'Hex closing bolts', 'Plancher surélevé de la baie électronique arrière': 'Raised floor of the rear electronics bay',
  'Faisceau basse tension du module 1 — trajet illustratif': 'Low-voltage harness of module 1 — illustrative route', 'Faisceau basse tension du module 2 — trajet illustratif': 'Low-voltage harness of module 2 — illustrative route',
  'Faisceau basse tension du module 3 — trajet illustratif': 'Low-voltage harness of module 3 — illustrative route', 'Faisceau basse tension du module 4 — trajet illustratif': 'Low-voltage harness of module 4 — illustrative route',
  'Sorties haute tension orange vers l’onduleur': 'Orange high-voltage outputs to the inverter', 'Contacts haute tension protégés': 'Shielded high-voltage contacts', 'Raccordements intérieurs séparés des deux sorties HT': 'Separate internal connections of the two HV outputs',
  'Entrées de courant continu depuis le chargeur embarqué': 'Direct-current inputs from the on-board charger', 'Contacts du circuit de recharge': 'Charging circuit contacts', 'Plaques thermiques des quatre modules': 'Thermal plates of the four modules',
  'Rubans ondulés entre les rangées de cellules': 'Corrugated ribbons between the rows of cells', 'Retours du serpentin de chaque module': 'Serpentine return of each module', 'Raccords du liquide de refroidissement': 'Coolant fittings',
  'Quatre supports isolants de modules': 'Four insulating module supports', 'Rails fins des modules longitudinaux': 'Slim rails of the longitudinal modules', 'Flasques de maintien des modules': 'Module retaining end plates',
  '3 072 cellules 2170 — nombre illustratif, proportions 21 × 70 mm': '3,072 2170 cells — illustrative number, 21 × 70 mm proportions', 'Joints isolants des cellules': 'Cell insulating gaskets', 'Capsules nickel des cellules cylindriques': 'Nickel caps of the cylindrical cells',
  'Bornes positives des cellules': 'Cell positive terminals', 'Fils de liaison fusibles au-dessus des cellules — schématisés': 'Fusible bond wires above the cells — schematic', 'Bandes collectrices et prises de mesure — schématisées': 'Collector strips and sensing taps — schematic',
  'Couvercle embouti des modules': 'Pressed module cover', 'Nervures embouties du couvercle': 'Pressed ribs of the cover', 'Capot surélevé de baie électronique': 'Raised electronics bay cover', 'Flancs du capot de baie arrière': 'Sides of the rear bay cover',
  'Faces du capot de baie arrière': 'Faces of the rear bay cover', 'Étiquette haute tension de la maquette': 'High-voltage label of the model', 'Symbole haute tension': 'High-voltage symbol', 'Jauge pédagogique ajoutée — niveau de charge': 'Added teaching gauge — state of charge',
  // BMS et protections
  'Support de carte dans la baie arrière': 'Board mount in the rear bay', 'BMS : carte de mesure et de surveillance': 'BMS: measurement and monitoring board', 'Entretoises métalliques de la carte BMS': 'Metal standoffs of the BMS board',
  'Microcontrôleur, interfaces de mesure et circuits isolés': 'Microcontroller, measurement interfaces and isolated circuits', 'Pattes soudées et terminaisons des composants': 'Soldered leads and component terminations', 'Réseaux de résistances et composants de mesure': 'Resistor networks and measurement components',
  'Pistes fines du circuit imprimé': 'Fine tracks of the printed circuit board', 'Repérage sérigraphié du circuit imprimé': 'Silk-screened markings of the circuit board', 'Condensateurs de filtrage du BMS': 'BMS filter capacitors',
  'Connecteurs de mesures basse tension': 'Low-voltage sensing connectors', 'Alvéoles des connecteurs de mesure': 'Sensing connector cavities', 'Support isolant des protections de puissance': 'Insulating mount of the power protections',
  'Deux contacteurs : enveloppes métalliques de coupure HT': 'Two contactors: metal HV switching enclosures', 'Socles isolants des contacteurs': 'Contactor insulating bases', 'Traversées céramiques des contacteurs': 'Contactor ceramic feedthroughs',
  'Bornes filetées de puissance des contacteurs': 'Threaded power terminals of the contactors', 'Écrous de fixation des barres de puissance': 'Power bar fixing nuts', 'Fusible haute tension : corps céramique de protection': 'High-voltage fuse: protective ceramic body',
  'Embouts métalliques du fusible': 'Fuse metal end caps', 'Barre positive : du contacteur au fusible': 'Positive bar: from contactor to fuse', 'Lames de cuivre pliées : positif protégé et retour négatif distinct': 'Folded copper bars: protected positive and separate negative return',
  // Moteur
  'Acier zingué — visserie': 'Zinc-plated steel — fasteners', 'Aluminium moulé — grain satiné': 'Cast aluminium — satin grain', 'Aluminium usiné — plans de joint': 'Machined aluminium — mating faces', 'Plaque aluminium gravée': 'Engraved aluminium plate',
  'Élastomère — joints et raccords': 'Elastomer — seals and fittings', 'Culasse feuilletée du stator': 'Laminated stator yoke', 'Stries du paquet de tôles': 'Lines of the lamination stack', '54 dents en acier feuilleté': '54 laminated steel teeth',
  'Isolants de fond d’encoche': 'Slot liner insulation', 'Cuivre verni — phase U': 'Enamelled copper — phase U', 'Cuivre verni — phase V': 'Enamelled copper — phase V', 'Cuivre verni — phase W': 'Enamelled copper — phase W',
  'Paquet de tôles du rotor': 'Rotor lamination stack', 'Fines stries du rotor': 'Fine rotor lamination lines', 'Logements des aimants enterrés en V': 'Pockets of the V-shaped buried magnets', 'Douze sections d’aimants enterrés — six pôles': 'Twelve buried magnet sections — six poles',
  'Rondelle de retenue du rotor': 'Rotor retaining washer', 'Arbre moteur usiné': 'Machined motor shaft', 'Portées de roulement': 'Bearing seats', 'Cannelures de sortie': 'Output splines',
  'Repères des pôles Nord': 'North pole markers', 'Pôles N — Nord du rotor': 'N poles — rotor North', 'Repères des pôles Sud': 'South pole markers', 'Pôles S — Sud du rotor': 'S poles — rotor South',
  'Transfert mécanique — rotation et énergie sur l’arbre': 'Mechanical transfer — rotation and energy on the shaft', 'Bague extérieure du roulement': 'Bearing outer ring', 'Bague intérieure du roulement': 'Bearing inner ring', 'Billes du roulement': 'Bearing balls',
  'Support isolant du bornier triphasé': 'Insulating mount of the three-phase terminal block', 'Contacts cuivre U, V et W': 'Copper contacts U, V and W', 'Isolants des trois bornes': 'Insulators of the three terminals',
  'Lignes courbes — champ magnétique tournant illustratif': 'Curved lines — illustrative rotating magnetic field', 'Halo cyan — champ tournant à six pôles': 'Cyan glow — six-pole rotating field',
  'Courant U — déphasage électrique de 0°': 'Current U — electrical phase shift of 0°', 'Courant V — déphasage électrique de 120°': 'Current V — electrical phase shift of 120°', 'Courant W — déphasage électrique de 240°': 'Current W — electrical phase shift of 240°',
  'Trois phases — énergie vers ou depuis le moteur': 'Three phases — energy to or from the motor',
  // Onduleur et chargeur
  'Nervures verticales de fonderie': 'Vertical casting ribs', 'Bossages taraudés de fixation': 'Threaded mounting bosses', 'INVERTER': 'INVERTER', 'Vis hexagonales de fixation': 'Hex mounting bolts', 'Rondelles du couvercle': 'Cover washers',
  'Assemblage détaillé · onduleur': 'Detailed assembly · inverter', 'Témoin de diagnostic': 'Diagnostic indicator', 'Condensateurs CMS': 'SMD capacitors', 'Soudures des composants': 'Component solder joints',
  'Circuits intégrés de commande': 'Control integrated circuits', 'Broches des circuits intégrés': 'Integrated circuit pins', 'Connecteurs basse tension': 'Low-voltage connectors',
  'Modules de puissance · six groupes de commutation': 'Power modules · six switching groups', 'Languettes des modules de puissance': 'Power module tabs', 'Jeu de barres laminées en cuivre': 'Laminated copper busbars',
  'Sorties triphasées internes U V W': 'Internal three-phase outputs U V W', 'Nervures et rainures du couvercle moulé': 'Ribs and grooves of the cast cover', 'CHARGEUR': 'CHARGER', 'Assemblage détaillé · chargeur': 'Detailed assembly · charger',
  'Condensateurs de filtrage': 'Filter capacitors', 'Opercules métalliques des condensateurs': 'Capacitor metal caps', 'Bandes isolantes des condensateurs de filtrage': 'Insulating sleeves of the filter capacitors',
  'Enroulement du transformateur': 'Transformer winding', 'Entrée AC du chargeur': 'Charger AC input', 'Sortie DC du chargeur': 'Charger DC output',
  'Raccord du refroidissement liquide': 'Liquid cooling fitting', 'Enroulements de cuivre verni': 'Enamelled copper windings', 'Liaisons de cuivre du transformateur au filtrage DC': 'Copper links from the transformer to the DC filtering',
  // Liaisons haute tension
  'Gaines orange · haute tension DC et AC': 'Orange sheaths · DC and AC high voltage', 'Trois connexions internes · cuivre U V W': 'Three internal connections · copper U V W', 'Connecteurs étanches et fixations de faisceaux': 'Sealed connectors and harness fixings',
  'Verrouillages des connecteurs haute tension': 'High-voltage connector locks', 'U  V  W': 'U  V  W', 'DC + −': 'DC + −', 'Sens du transfert d’énergie': 'Direction of the energy transfer',
  'Faisceau de recharge AC': 'AC charging harness', 'Recharge DC · borne +': 'DC charging · + terminal', 'Recharge DC · borne −': 'DC charging · − terminal',
  'Batterie → onduleur · DC +': 'Battery → inverter · DC +', 'Batterie → onduleur · DC −': 'Battery → inverter · DC −',
  'Phase U · courant alternatif': 'Phase U · alternating current', 'Phase V · courant alternatif': 'Phase V · alternating current', 'Phase W · courant alternatif': 'Phase W · alternating current',
  // Transmission
  'Corps de pignon': 'Pinion body', 'Dents d’engrenage instanciées': 'Gear teeth', 'Moyeu d’engrenage': 'Gear hub', 'Arbre de sortie du réducteur': 'Reduction gear output shaft',
  'Carter du différentiel en coupe': 'Cutaway differential housing', 'Couronne du différentiel': 'Differential ring gear', 'Dents de couronne instanciées': 'Ring gear teeth', 'Planétaire conique': 'Bevel side gear', 'Satellite conique': 'Bevel pinion gear',
  'Demi-arbre de transmission': 'Drive half-shaft', 'Soufflets de joint homocinétique instanciés': 'CV joint boots', 'Berceau arrière': 'Rear subframe', 'Traverse du berceau arrière': 'Rear subframe cross-member',
});
