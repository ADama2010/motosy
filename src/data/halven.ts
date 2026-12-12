export interface HeroSpecs {
  readonly range: string;
  readonly topSpeed: string;
  readonly acceleration: string;
  readonly cooling: string;
  readonly engineLayout: string;
  readonly seatCapacity: string;
}

export interface DossierGroup {
  readonly heading: string;
  readonly rows: ReadonlyArray<readonly [string, string]>;
}

export interface EngineeringHighlight {
  readonly indexLabel: string;
  readonly title: string;
  readonly metric: string;
  readonly description: string;
}

export interface RideModeProfile {
  readonly name: string;
  readonly throttle: string;
  readonly traction: string;
  readonly abs: string;
  readonly suspension: string;
  readonly summary: string;
}

export interface BikeModel {
  readonly index: number;
  readonly slug: string;
  readonly year: string;
  readonly manufacturer: string;
  readonly modelName: string;
  readonly category: string;
  readonly origin: string;
  readonly msrp: string;
  readonly name: string;
  readonly summary: string;
  readonly hex: string;
  readonly rgb: readonly [number, number, number];
  readonly imageUrl: string;
  readonly heroSpecs: HeroSpecs;
  readonly peakOutput: string;
  readonly peakTorque: string;
  readonly wetWeight: string;
  readonly seatHeight: string;
  readonly wheelbase: string;
  readonly engineeringHighlights: ReadonlyArray<EngineeringHighlight>;
  readonly rideModes: ReadonlyArray<RideModeProfile>;
  readonly dossierGroups: ReadonlyArray<DossierGroup>;
}

export const SLIDES: ReadonlyArray<BikeModel> = [
  {
    index: 0,
    slug: 'ducati-panigale-v4-s',
    year: '2025',
    manufacturer: 'Ducati',
    modelName: 'Ducati Panigale V4 S',
    category: 'Superbike',
    origin: 'Borgo Panigale, Italy',
    msrp: 'From $33,895 MSRP',
    name: 'Ducati Red',
    summary:
      'Borgo Panigale flagship superbike built around the 1,103 cc Desmosedici Stradale 90° V4, Öhlins Smart EC 3.0 electronic suspension, and double-sided hollow swingarm.',
    hex: '#9e1b24',
    rgb: [158, 27, 36],
    imageUrl: '/src/assets/images/real_ducati_panigale_v4s_1797113348381.jpg',
    heroSpecs: {
      range: '270 km',
      topSpeed: '299 km/h',
      acceleration: '2.9 seconds',
      cooling: 'Liquid',
      engineLayout: '1103 cc V4',
      seatCapacity: '2 seats',
    },
    peakOutput: '216 hp',
    peakTorque: '120.9 Nm',
    wetWeight: '187 kg',
    seatHeight: '850 mm',
    wheelbase: '1,485 mm',
    engineeringHighlights: [
      {
        indexLabel: '01',
        title: 'Desmosedici Stradale 90° V4',
        metric: '216 hp @ 13,500 rpm',
        description:
          'Counter-rotating crankshaft neutralizes gyroscopic wheel inertia while MotoGP-derived desmodromic valvetrain sustains crisp over-rev above 14,000 rpm.',
      },
      {
        indexLabel: '02',
        title: 'Hollow Symmetrical Swingarm',
        metric: '−37% lateral stiffness',
        description:
          'Engineered alongside a tuned-flex Front Frame to give maximum mid-corner mechanical grip under extreme lean angles and high-load exit acceleration.',
      },
      {
        indexLabel: '03',
        title: 'Öhlins Smart EC 3.0 & Race eCBS',
        metric: '6-axis DVO telemetry',
        description:
          'Spool-valve semi-active dampers adapt instantaneously to brake pressure, lean angle, and rear-wheel load while Race eCBS automatically balances rear deceleration.',
      },
    ],
    rideModes: [
      {
        name: 'Race A',
        throttle: 'Full 216 hp · Direct linear',
        traction: 'DTC Level 2 · Track slick bias',
        abs: 'Level 1 · Front-only Race eCBS',
        suspension: 'Track Firm · Dynamic support',
        summary: 'Unrestricted MotoGP-derived throttle calibration for dry circuits and warmed Pirelli Diablo Supercorsa tyres.',
      },
      {
        name: 'Race B',
        throttle: 'Full 216 hp · Smooth gears 1–3',
        traction: 'DTC Level 3 · Corner exit assist',
        abs: 'Level 2 · Rear slide stabilization',
        suspension: 'Track Balanced · Mid-corner compliance',
        summary: 'Tempers low-gear torque spikes on technical or bumpy circuits without sacrificing top-end drive.',
      },
      {
        name: 'Sport',
        throttle: 'Full 216 hp · Progressive initial',
        traction: 'DTC Level 4 · Fast road safety',
        abs: 'Level 3 · Cornering + Lift Control',
        suspension: 'Dynamic Road · Bump absorption',
        summary: 'Ideal balance for fast canyon roads with full IMU lean-sensitive ABS and active wheelie mitigation.',
      },
      {
        name: 'Wet',
        throttle: '160 hp cap · Ultra-gentle curve',
        traction: 'DTC Level 6 · Maximum slip guard',
        abs: 'Level 3 · Combined wet braking',
        suspension: 'Soft Comfort · Maximum feedback',
        summary: 'Limits peak power and softens compression damping to keep maximum tyre contact patch on damp tarmac.',
      },
    ],
    dossierGroups: [
      {
        heading: '01. Powertrain & Cooling',
        rows: [
          ['Engine Layout', '1,103 cc Desmosedici Stradale 90° V4, Desmodromic 4-valve'],
          ['Peak Power', '216 hp (158.9 kW) @ 13,500 rpm'],
          ['Peak Torque', '120.9 Nm @ 11,250 rpm'],
          ['Bore × Stroke / Compression', '81.0 × 53.5 mm · 14.0 : 1'],
          ['Cooling System', 'Liquid, twin-fan racing radiator & oil cooler'],
          ['Transmission', '6-speed Ducati Quick Shift up/down 2.0'],
          ['Fuel Tank / Range', '17.0 L aluminium · ~270 km'],
        ],
      },
      {
        heading: '02. Chassis & Suspension',
        rows: [
          ['Main Frame', 'Front Frame aluminium alloy with hollow symmetrical swingarm'],
          ['Front Suspension', '43 mm Öhlins NPX 25/30 Smart EC 3.0 pressurized USD fork'],
          ['Rear Suspension', 'Öhlins TTX36 Smart EC 3.0 monoshock, 130 mm travel'],
          ['Wheels', 'Forged aluminium 5-spoke Y-design'],
          ['Wheelbase', '1,485 mm'],
          ['Rake / Trail', '24.0° / 98 mm'],
          ['Seat Height', '850 mm (optional passenger kit)'],
        ],
      },
      {
        heading: '03. Braking & Electronics',
        rows: [
          ['Front Brakes', 'Dual 330 mm semi-floating discs, Brembo Hypure / Stylema monobloc'],
          ['Rear Brake', '245 mm disc, 2-piston caliper, Race eCBS'],
          ['Electronic Suite', '6-axis IMU, Ducati Vehicle Observer, Slide & Wheelie Control'],
          ['Ride Modes', 'Race A · Race B · Sport · Road · Wet'],
          ['Exhaust', 'Under-engine 4-2-1-2 twin stainless & titanium silencers'],
          ['Instrumentation', '6.9 in optical-bonded wide TFT cockpit'],
        ],
      },
      {
        heading: '04. Dimensions & Edition',
        rows: [
          ['Wet Weight (no fuel)', '187 kg'],
          ['Front Tyre', '120/70 ZR17 Pirelli Diablo Supercorsa SP-V4'],
          ['Rear Tyre', '200/60 ZR17 Pirelli Diablo Supercorsa SP-V4'],
          ['Acceleration (0–100 km/h)', '2.9 seconds'],
          ['Top Speed', '299 km/h (electronically limited)'],
          ['Factory Finish', '2025 Ducati Panigale V4 S · Ducati Red'],
        ],
      },
    ],
  },
  {
    index: 1,
    slug: 'yamaha-mt-09-sp',
    year: '2025',
    manufacturer: 'Yamaha',
    modelName: 'Yamaha MT-09 SP',
    category: 'Hyper Naked',
    origin: 'Iwata, Japan',
    msrp: 'From $12,499 MSRP',
    name: 'Liquid Metal / Raven',
    summary:
      'Sharp three-cylinder streetfighter pairing Yamaha’s 890 cc CP3 crossplane triple with DLC-coated KYB forks, an Öhlins rear shock, and Brembo Stylema calipers.',
    hex: '#193b72',
    rgb: [25, 59, 114],
    imageUrl: '/src/assets/images/real_yamaha_mt09_sp_1797113348612.jpg',
    heroSpecs: {
      range: '280 km',
      topSpeed: '230 km/h',
      acceleration: '3.2 seconds',
      cooling: 'Liquid',
      engineLayout: '890 cc I3',
      seatCapacity: '2 seats',
    },
    peakOutput: '119 hp',
    peakTorque: '93.0 Nm',
    wetWeight: '194 kg',
    seatHeight: '825 mm',
    wheelbase: '1,430 mm',
    engineeringHighlights: [
      {
        indexLabel: '01',
        title: 'CP3 890 cc Crossplane Triple',
        metric: '93.0 Nm @ 7,000 rpm',
        description:
          'Acoustically tuned intake ducts channel three-cylinder induction roar directly to the rider while uneven firing intervals deliver muscular midrange punch.',
      },
      {
        indexLabel: '02',
        title: 'KYB DLC Fork & Öhlins Monoshock',
        metric: '41 mm gold DLC + remote preload',
        description:
          'SP-exclusive Diamond-Like Carbon slider coating cuts stiction under hard trail braking while the fully adjustable Öhlins rear damper stabilizes chassis pitch.',
      },
      {
        indexLabel: '03',
        title: 'SpinForged Wheels & Brembo Stylema',
        metric: 'Dual 298 mm radial monobloc',
        description:
          'Flow-formed light-alloy rims shed rotational inertia for flickable direction changes paired with R1-grade Stylema four-piston braking power.',
      },
    ],
    rideModes: [
      {
        name: 'Track 1',
        throttle: 'PWR 1 · Immediate CP3 snap',
        traction: 'TCS 1 · Minimal slip threshold',
        abs: 'Rear ABS Off · Track brake bias',
        suspension: 'High-speed damping preload',
        summary: 'SP-exclusive circuit profile disabling rear ABS for controlled corner-entry backing-in and crisp apex exits.',
      },
      {
        name: 'Sport',
        throttle: 'PWR 1 · Crisp street response',
        traction: 'TCS 2 · Slide Control active',
        abs: 'BC 2 · Lean-sensitive Cornering',
        suspension: 'Balanced sporty road setting',
        summary: 'Full 119 hp triple performance tuned for spirited mountain passes with full 6-axis IMU intervention.',
      },
      {
        name: 'Street',
        throttle: 'PWR 2 · Linear urban fueling',
        traction: 'TCS 3 · Lift & Back-Slip Guard',
        abs: 'BC 2 · Full cornering protection',
        suspension: 'Supple mid-stroke compliance',
        summary: 'Everyday urban versatility with smooth off-idle roll-on and automatic Back Slip Regulator on wet paint lines.',
      },
      {
        name: 'Rain',
        throttle: 'PWR 4 · Softened torque map',
        traction: 'TCS 3 · Maximum stability bias',
        abs: 'BC 2 · Early front/rear modulation',
        suspension: 'Compliant wet-weather setup',
        summary: 'Tames low-rpm triple torque and engages early traction intervention for confident grip in heavy rain.',
      },
    ],
    dossierGroups: [
      {
        heading: '01. Powertrain & Cooling',
        rows: [
          ['Engine Layout', '890 cc liquid-cooled DOHC inline 3-cylinder (CP3)'],
          ['Peak Power', '119 hp (87.5 kW) @ 10,000 rpm'],
          ['Peak Torque', '93.0 Nm @ 7,000 rpm'],
          ['Bore × Stroke / Compression', '78.0 × 62.1 mm · 11.5 : 1'],
          ['Cooling System', 'Liquid, high-efficiency curved radiator'],
          ['Transmission', '6-speed assist & slipper clutch, 3rd-gen quickshifter'],
          ['Fuel Tank / Range', '14.0 L sculpted steel · ~280 km'],
        ],
      },
      {
        heading: '02. Chassis & Suspension',
        rows: [
          ['Main Frame', 'CF die-cast aluminium Deltabox diamond frame'],
          ['Front Suspension', '41 mm KYB gold DLC-coated USD fork, 130 mm travel'],
          ['Rear Suspension', 'Öhlins remote-preload monoshock, 117 mm travel'],
          ['Wheels', 'Yamaha SpinForged 10-spoke light-alloy'],
          ['Wheelbase', '1,430 mm'],
          ['Rake / Trail', '24.7° / 108 mm'],
          ['Seat Height', '825 mm split two-piece saddle'],
        ],
      },
      {
        heading: '03. Braking & Electronics',
        rows: [
          ['Front Brakes', 'Dual 298 mm hydraulic discs, Brembo Stylema radial monobloc'],
          ['Rear Brake', '245 mm hydraulic disc, selectable rear ABS off (Track)'],
          ['Electronic Suite', '6-axis IMU, Back Slip Regulator, Lift & Slide Control'],
          ['Ride Modes', 'Sport · Street · Rain · Custom · 4 Track Themes'],
          ['Exhaust', '3-into-1 underbelly acoustic-tuned collector'],
          ['Instrumentation', '5.0 in full-colour TFT with Smart Key & navigation'],
        ],
      },
      {
        heading: '04. Dimensions & Edition',
        rows: [
          ['Wet Weight (ready to ride)', '194 kg'],
          ['Front Tyre', '120/70 ZR17 Bridgestone Battlax Hypersport S23'],
          ['Rear Tyre', '180/55 ZR17 Bridgestone Battlax Hypersport S23'],
          ['Acceleration (0–100 km/h)', '3.2 seconds'],
          ['Top Speed', '230 km/h'],
          ['Factory Finish', '2025 Yamaha MT-09 SP · Liquid Metal / Raven'],
        ],
      },
    ],
  },
  {
    index: 2,
    slug: 'triumph-scrambler-1200-xe',
    year: '2025',
    manufacturer: 'Triumph',
    modelName: 'Triumph Scrambler 1200 XE',
    category: 'Modern Classic Scrambler',
    origin: 'Hinckley, United Kingdom',
    msrp: 'From $15,295 MSRP',
    name: 'Phantom / Copper',
    summary:
      'Long-travel all-road twin combining a torque-rich 1,200 cc 270° Bonneville engine with 250 mm Marzocchi suspension, tubeless wire spokes, and twin high-mount exhausts.',
    hex: '#6d3c28',
    rgb: [109, 60, 40],
    imageUrl: '/src/assets/images/real_triumph_scrambler_1200xe_1797113349541.jpg',
    heroSpecs: {
      range: '300 km',
      topSpeed: '195 km/h',
      acceleration: '3.7 seconds',
      cooling: 'Liquid',
      engineLayout: '1200 cc Twin',
      seatCapacity: '2 seats',
    },
    peakOutput: '89 hp',
    peakTorque: '110.0 Nm',
    wetWeight: '230 kg',
    seatHeight: '870 mm',
    wheelbase: '1,570 mm',
    engineeringHighlights: [
      {
        indexLabel: '01',
        title: '1,200 cc 270° High-Torque Twin',
        metric: '110.0 Nm @ 4,250 rpm',
        description:
          'Low-inertia Bonneville twin peaks just above idle for effortless trail tractability and unmistakable twin high-mount stainless exhaust cadence.',
      },
      {
        indexLabel: '02',
        title: '250 mm Marzocchi Long-Travel Chassis',
        metric: '45 mm USD fork + twin RSUs',
        description:
          'Nearly ten inches of fully adjustable front and rear wheel travel soak up rocky fire roads while maintaining composed cornering poise on tarmac.',
      },
      {
        indexLabel: '03',
        title: 'Side-Laced Tubeless Wire Spokes',
        metric: '21-inch front · Stylema radial brakes',
        description:
          'Authentic spoked desert-sled silhouette runs modern tubeless tyres alongside 320 mm twin discs clamped by Brembo Stylema M4.30 calipers.',
      },
    ],
    rideModes: [
      {
        name: 'Sport',
        throttle: 'Crisp full-torque response',
        traction: 'Road-sport slip tolerance',
        abs: 'Optimised Cornering ABS active',
        suspension: 'Firm tarmac pitch control',
        summary: 'Unlocks immediate midrange pull from the 1200 cc parallel-twin for winding asphalt with full lean-angle ABS.',
      },
      {
        name: 'Road',
        throttle: 'Balanced touring progression',
        traction: 'Standard road traction guard',
        abs: 'Optimised Cornering ABS active',
        suspension: 'All-day damped compliance',
        summary: 'Calibrated for effortless two-up cruising, smooth low-speed fueling, and consistent wet/dry road grip.',
      },
      {
        name: 'Off-Road',
        throttle: 'Linear gravel modulation',
        traction: 'Allows controlled dirt drift',
        abs: 'Rear ABS off · Front dirt tuned',
        suspension: 'Full 250 mm travel absorption',
        summary: 'Disengages rear ABS so riders can steer with the rear brake on loose gravel while preserving front safety.',
      },
      {
        name: 'Off-Road Pro',
        throttle: 'Direct raw trail torque',
        traction: 'Traction Control Off',
        abs: 'Front & Rear ABS Off',
        suspension: 'Unrestricted trail articulation',
        summary: 'Places total throttle and brake control in experienced off-road riders’ hands for steep technical climbs.',
      },
    ],
    dossierGroups: [
      {
        heading: '01. Powertrain & Cooling',
        rows: [
          ['Engine Layout', '1,200 cc liquid-cooled 8-valve SOHC 270° parallel-twin'],
          ['Peak Power', '89 hp (90 PS / 66.2 kW) @ 7,000 rpm'],
          ['Peak Torque', '110.0 Nm @ 4,250 rpm'],
          ['Bore × Stroke / Compression', '97.6 × 80.0 mm · 11.0 : 1'],
          ['Cooling System', 'Liquid, disguised radiator with vintage finning'],
          ['Transmission', '6-speed torque-assist wet multi-plate clutch'],
          ['Fuel Tank / Range', '15.0 L brushed & painted steel · ~300 km'],
        ],
      },
      {
        heading: '02. Chassis & Suspension',
        rows: [
          ['Main Frame', 'Tubular steel cradle with aluminium long-travel swingarm'],
          ['Front Suspension', '45 mm Marzocchi gold USD forks, 250 mm travel'],
          ['Rear Suspension', 'Twin piggyback Marzocchi RSUs, 250 mm travel'],
          ['Wheels', 'Side-laced tubeless wire-spoked aluminium rims'],
          ['Wheelbase', '1,570 mm'],
          ['Rake / Trail', '26.9° / 129 mm'],
          ['Seat Height', '870 mm ribbed stitched saddle'],
        ],
      },
      {
        heading: '03. Braking & Electronics',
        rows: [
          ['Front Brakes', 'Dual 320 mm floating discs, Brembo Stylema M4.30 calipers'],
          ['Rear Brake', '255 mm disc, Nissin floating caliper, cornering ABS'],
          ['Electronic Suite', '6-axis IMU with Optimised Cornering ABS & Traction'],
          ['Ride Modes', 'Road · Rain · Sport · Off-Road · Off-Road Pro · Rider'],
          ['Exhaust', 'High-level twin brushed stainless headers & heat shields'],
          ['Instrumentation', 'Multi-function colour TFT with switchable themes'],
        ],
      },
      {
        heading: '04. Dimensions & Edition',
        rows: [
          ['Wet Weight (ready to ride)', '230 kg'],
          ['Front Tyre', '90/90-21 Metzeler Tourance dual-sport'],
          ['Rear Tyre', '150/70 R17 Metzeler Tourance dual-sport'],
          ['Acceleration (0–100 km/h)', '3.7 seconds'],
          ['Top Speed', '195 km/h'],
          ['Factory Finish', '2025 Triumph Scrambler 1200 XE · Phantom / Copper'],
        ],
      },
    ],
  },
  {
    index: 3,
    slug: 'bmw-r-1300-gs',
    year: '2025',
    manufacturer: 'BMW Motorrad',
    modelName: 'BMW R 1300 GS',
    category: 'Adventure Tourer',
    origin: 'Berlin-Spandau, Germany',
    msrp: 'From $19,945 MSRP',
    name: 'Aurelius Green',
    summary:
      'Next-generation Bavarian adventure flagship powered by BMW’s 1,300 cc ShiftCam boxer twin inside a compact sheet-metal frame with EVO Telelever and cross-spoke wheels.',
    hex: '#214835',
    rgb: [33, 72, 53],
    imageUrl: '/src/assets/images/real_bmw_r1300gs_1797113350289.jpg',
    heroSpecs: {
      range: '400 km',
      topSpeed: '225 km/h',
      acceleration: '3.3 seconds',
      cooling: 'Air / Liquid',
      engineLayout: '1300 cc Boxer',
      seatCapacity: '2 seats',
    },
    peakOutput: '145 hp',
    peakTorque: '149.0 Nm',
    wetWeight: '237 kg',
    seatHeight: '850 mm',
    wheelbase: '1,518 mm',
    engineeringHighlights: [
      {
        indexLabel: '01',
        title: '1,300 cc BMW ShiftCam Boxer',
        metric: '145 hp · 149.0 Nm torque',
        description:
          'Underneath-mounted 6-speed gearbox compacts overall engine length while variable intake cam timing yields smooth low-rpm pull and 145 hp top-end surge.',
      },
      {
        indexLabel: '02',
        title: 'Sheet-Metal Shell Frame & EVO Telelever',
        metric: '12 kg lighter than R 1250 GS',
        description:
          'Precision-stamped steel main shell merges directly with a cast aluminium rear frame and anti-dive EVO Telelever front geometry for telepathic stability.',
      },
      {
        indexLabel: '03',
        title: 'Matrix LED & Gold Cross-Spoke Wheels',
        metric: '400 km transcontinental range',
        description:
          'Signature X-shaped Matrix LED headlamp illuminates corners dynamically while tubeless gold cross-spoked rims handle loaded touring and backcountry trails.',
      },
    ],
    rideModes: [
      {
        name: 'Road',
        throttle: 'Optimal all-around ShiftCam curve',
        traction: 'DTC balanced asphalt grip',
        abs: 'Full Integral ABS Pro · Linked',
        suspension: 'DSA Dynamic Automatic leveling',
        summary: 'Default grand-touring calibration pairing effortless passing torque with automatic load leveling and linked cornering braking.',
      },
      {
        name: 'Enduro',
        throttle: 'Gentle off-road torque build',
        traction: 'Controlled rear wheelspin',
        abs: 'Off-Road ABS · Rear slide free',
        suspension: 'Higher damping · Trail clearance',
        summary: 'Adapts boxer delivery and chassis damping for loose dirt tracks, water crossings, and standing-up trail ergonomics.',
      },
      {
        name: 'Dynamic',
        throttle: 'Direct sport boxer response',
        traction: 'Minimal sport intervention',
        abs: 'Late intervention tarmac tuning',
        suspension: 'Taut cornering support',
        summary: 'Sharpens throttle pickup and firms EVO Telelever/Paralever damping for rapid alpine switchbacks.',
      },
      {
        name: 'Eco',
        throttle: 'Fuel-optimized lean mapping',
        traction: 'Early safety intervention',
        abs: 'Full Integral ABS Pro',
        suspension: 'Plush highway cruising',
        summary: 'Maximizes the 19-liter tank range past 400 km on long-distance motorway and remote overland legs.',
      },
    ],
    dossierGroups: [
      {
        heading: '01. Powertrain & Cooling',
        rows: [
          ['Engine Layout', '1,300 cc BMW ShiftCam 2-cylinder 4-stroke boxer'],
          ['Peak Power', '145 hp (107 kW) @ 7,750 rpm'],
          ['Peak Torque', '149.0 Nm @ 6,500 rpm'],
          ['Bore × Stroke / Compression', '106.5 × 73.0 mm · 13.3 : 1'],
          ['Cooling System', 'Air / precision liquid-cooled cylinder heads'],
          ['Transmission', '6-speed helical gearbox, shaft drive & ASA option'],
          ['Fuel Tank / Range', '19.0 L · ~400 km'],
        ],
      },
      {
        heading: '02. Chassis & Suspension',
        rows: [
          ['Main Frame', 'Sheet-metal shell main frame & die-cast aluminium rear'],
          ['Front Suspension', 'BMW EVO Telelever, 37 mm flex element, 190 mm travel'],
          ['Rear Suspension', 'BMW EVO Paralever single-sided shaft swingarm, 200 mm'],
          ['Wheels', 'Gold anodised cross-spoke tubeless adventure wheels'],
          ['Wheelbase', '1,518 mm'],
          ['Steering Angle / Trail', '63.8° / 112 mm'],
          ['Seat Height', '850 mm (adaptive ride height optional)'],
        ],
      },
      {
        heading: '03. Braking & Electronics',
        rows: [
          ['Front Brakes', 'Dual 310 mm semi-floating discs, 4-piston radial calipers'],
          ['Rear Brake', '285 mm single disc, 2-piston floating caliper'],
          ['Electronic Suite', 'BMW Motorrad Full Integral ABS Pro, DTC & MSR'],
          ['Ride Modes', 'Eco · Rain · Road · Enduro · Dynamic Pro'],
          ['Exhaust', 'Upswept brushed stainless Akrapovič-profile silencer'],
          ['Instrumentation', '6.5 in full-colour TFT with Connectivity & Matrix LED'],
        ],
      },
      {
        heading: '04. Dimensions & Edition',
        rows: [
          ['Wet Weight (road ready)', '237 kg'],
          ['Front Tyre', '120/70 R19'],
          ['Rear Tyre', '170/60 R17'],
          ['Acceleration (0–100 km/h)', '3.3 seconds'],
          ['Top Speed', '225 km/h'],
          ['Factory Finish', '2025 BMW R 1300 GS · Aurelius Green'],
        ],
      },
    ],
  },
];

export const GRADIENT_STOPS: ReadonlyArray<readonly [number, number]> = [
  [0, -0.34],
  [70, -0.26],
  [120, -0.20],
  [200, -0.08],
  [248, 0],
  [300, 0.08],
  [380, 0.21],
  [450, 0.36],
  [530, 0.53],
  [610, 0.66],
  [700, 0.755],
  [810, 0.82],
];

export const LETTERS: ReadonlyArray<{ readonly ch: string; readonly left: number; readonly right: number }> = [
  { ch: 'R', left: 22.5, right: 185 },
  { ch: 'I', left: 214.5, right: 245.5 },
  { ch: 'D', left: 282.5, right: 464 },
  { ch: 'E', left: 495, right: 640 },
  { ch: 'O', left: 760, right: 978 },
  { ch: 'U', left: 1010, right: 1187 },
  { ch: 'T', left: 1212, right: 1379.5 },
];

export const SIDE_SCALE = 740 / 1240;
export const MOVE_DURATION = 1400;

export const TEX_W = 2048;
export const TEX_H = 1024;
export const BIKE_TEX_W = 1780;
export const BIKE_TEX_LEFT = 134;
export const BIKE_TEX_GROUND = 960;
export const TEX_ANCHOR_Y = BIKE_TEX_GROUND - ((628 - 427) * BIKE_TEX_W) / 762;
