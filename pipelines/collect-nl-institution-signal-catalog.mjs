import fs from 'node:fs'
import path from 'node:path'

const appRoot = process.cwd()
const reportRoot = path.join(appRoot, 'public/reports')
const workingRoot = path.resolve(process.env.NL_ENRICHMENT_ROOT || path.join(appRoot, 'working-data'))
const rawDir = path.join(workingRoot, '01_raw/institutions')
const normalizedDir = path.join(workingRoot, '02_normalized/institutions')
const enrichedDir = path.join(workingRoot, '03_enriched/institution_signals')
const scienceSummaryFile = path.join(workingRoot, '02_normalized/science_capacity/nl_science_capacity_by_province_sector.csv')

const buildDate = new Date().toISOString().slice(0, 10)

const regions = [
  { slug: 'groningen', prefix: 'nl-gr', code: 'NL-GR', province: 'Groningen' },
  { slug: 'friesland', prefix: 'nl-fr', code: 'NL-FR', province: 'Friesland' },
  { slug: 'drenthe', prefix: 'nl-dr', code: 'NL-DR', province: 'Drenthe' },
  { slug: 'overijssel', prefix: 'nl-ov', code: 'NL-OV', province: 'Overijssel' },
  { slug: 'flevoland', prefix: 'nl-fl', code: 'NL-FL', province: 'Flevoland' },
  { slug: 'gelderland', prefix: 'nl-ge', code: 'NL-GE', province: 'Gelderland' },
  { slug: 'utrecht', prefix: 'nl-ut', code: 'NL-UT', province: 'Utrecht' },
  { slug: 'noord-holland', prefix: 'nl-nh', code: 'NL-NH', province: 'Noord-Holland' },
  { slug: 'zuid-holland', prefix: 'nl-zh', code: 'NL-ZH', province: 'Zuid-Holland' },
  { slug: 'zeeland', prefix: 'nl-ze', code: 'NL-ZE', province: 'Zeeland' },
  { slug: 'noord-brabant', prefix: 'nl-nb', code: 'NL-NB', province: 'Noord-Brabant' },
  { slug: 'limburg', prefix: 'nl-li', code: 'NL-LI', province: 'Limburg' },
]

const sectors = [
  {
    code: 'A',
    line: 'Agrifood and bioeconomy intelligence',
    label: 'Agriculture and food systems',
    themes: ['agrifood', 'bioeconomy', 'water technology', 'circular agriculture'],
  },
  {
    code: 'C',
    line: 'AI-enabled industrial operations',
    label: 'Manufacturing and high-tech systems',
    themes: ['high tech', 'advanced manufacturing', 'photonics', 'robotics', 'materials'],
  },
  {
    code: 'H',
    line: 'Smart logistics and infrastructure',
    label: 'Transport and logistics',
    themes: ['logistics', 'port systems', 'infrastructure', 'water infrastructure'],
  },
  {
    code: 'J',
    line: 'Digital decision intelligence',
    label: 'Information and communication',
    themes: ['digital technology', 'AI', 'data science', 'cybersecurity'],
  },
  {
    code: 'M',
    line: 'Applied research translation services',
    label: 'Professional scientific and technical services',
    themes: ['technology transfer', 'valorisation', 'applied research', 'innovation support'],
  },
  {
    code: 'Q',
    line: 'Health analytics and validation',
    label: 'Health and social work',
    themes: ['clinical validation', 'health innovation', 'medical technology', 'healthy ageing'],
  },
]

const sectorByCode = new Map(sectors.map((sector) => [sector.code, sector]))
const lineByLabel = new Map(sectors.map((sector) => [sector.line, sector]))

function ensureDirs() {
  for (const dir of [rawDir, normalizedDir, enrichedDir]) fs.mkdirSync(dir, { recursive: true })
}

function cleanText(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim()
}

function csvEscape(value) {
  const text = String(value ?? '')
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

function writeCsv(file, headers, rows) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const body = [
    headers.join(','),
    ...rows.map((row) => headers.map((header) => csvEscape(row[header])).join(',')),
  ].join('\n')
  fs.writeFileSync(file, `${body}\n`)
}

function parseCsv(text) {
  const rows = []
  let row = []
  let field = ''
  let inQuotes = false
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index]
    const next = text[index + 1]
    if (char === '"' && inQuotes && next === '"') {
      field += '"'
      index += 1
      continue
    }
    if (char === '"') {
      inQuotes = !inQuotes
      continue
    }
    if (char === ',' && !inQuotes) {
      row.push(field)
      field = ''
      continue
    }
    if ((char === '\n' || char === '\r') && !inQuotes) {
      if (char === '\r' && next === '\n') index += 1
      row.push(field)
      if (row.some((value) => value !== '')) rows.push(row)
      row = []
      field = ''
      continue
    }
    field += char
  }
  if (field || row.length) {
    row.push(field)
    if (row.some((value) => value !== '')) rows.push(row)
  }
  if (!rows.length) return { headers: [], records: [] }
  const headers = rows[0]
  const records = rows.slice(1).map((values) => Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ''])))
  return { headers, records }
}

function readCsv(file) {
  return parseCsv(fs.readFileSync(file, 'utf8'))
}

function writeParsedCsv(file, headers, records) {
  writeCsv(file, headers, records)
}

function numberValue(value) {
  const number = Number(value)
  return Number.isFinite(number) ? number : 0
}

function unique(values) {
  return [...new Set(values.map((value) => cleanText(value)).filter(Boolean))]
}

function splitList(value) {
  return String(value ?? '')
    .split(';')
    .map((item) => cleanText(item))
    .filter(Boolean)
}

function mergeLists(...values) {
  return unique(values.flatMap((value) => Array.isArray(value) ? value : splitList(value))).join('; ')
}

function appendBoundary(existing, addition) {
  const text = cleanText(existing)
  if (!text) return addition
  if (text.includes(addition)) return text
  return `${text} ${addition}`
}

function signal({
  state,
  municipality,
  institution,
  type,
  category,
  label,
  url,
  sectors: sectorCodes,
  strength,
  commercialization = 'partial',
  service = 'partial',
  notes,
}) {
  const region = regions.find((item) => item.code === state)
  if (!region) throw new Error(`Unknown state code ${state}`)
  const codes = sectorCodes.split(';').map((item) => item.trim()).filter(Boolean)
  const lines = unique(codes.map((code) => sectorByCode.get(code)?.line))
  return {
    signal_id: `${state}-${institution}-${category}-${label}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
    state_code: state,
    state_name: region.province,
    municipality_name: municipality,
    institution_name: institution,
    institution_type: type,
    signal_category: category,
    signal_label: label,
    signal_url: url,
    source_owner: new URL(url).hostname.replace(/^www\./, ''),
    sector2: codes.join('; '),
    product_line_match: lines.join('; '),
    commercialization_ready: commercialization,
    service_ready: service,
    evidence_strength: strength,
    notes,
  }
}

function buildSignalCatalog() {
  return [
    signal({
      state: 'NL-GR',
      municipality: 'Groningen',
      institution: 'University of Groningen',
      type: 'university',
      category: 'technology transfer',
      label: 'Society and business collaboration portal',
      url: 'https://www.rug.nl/society-business/',
      sectors: 'M;J;Q;A',
      strength: 78,
      commercialization: 'partial',
      service: 'active',
      notes: 'Official university interface for society and business collaboration.',
    }),
    signal({
      state: 'NL-GR',
      municipality: 'Groningen',
      institution: 'Hanze University of Applied Sciences',
      type: 'university of applied sciences',
      category: 'lab/testbed',
      label: 'Applied research portfolio',
      url: 'https://www.hanze.nl/en/research',
      sectors: 'M;J;C;Q',
      strength: 75,
      commercialization: 'partial',
      service: 'active',
      notes: 'Applied research page used as service-capability signal for Northern Netherlands.',
    }),
    signal({
      state: 'NL-GR',
      municipality: 'Groningen',
      institution: 'NOM',
      type: 'regional development agency',
      category: 'regional development agency',
      label: 'Northern Netherlands development agency',
      url: 'https://www.nom.nl/',
      sectors: 'A;C;J;M;Q',
      strength: 82,
      commercialization: 'active',
      service: 'active',
      notes: 'Regional economic development route for northern investment and innovation support.',
    }),
    signal({
      state: 'NL-FR',
      municipality: 'Leeuwarden',
      institution: 'Wetsus',
      type: 'research institute',
      category: 'lab/testbed',
      label: 'Sustainable water technology research and patents',
      url: 'https://www.wetsus.nl/about-wetsus/',
      sectors: 'A;H;M',
      strength: 94,
      commercialization: 'active',
      service: 'active',
      notes: 'Official page reports patents, company partners, facilities, and commercialization support.',
    }),
    signal({
      state: 'NL-FR',
      municipality: 'Leeuwarden',
      institution: 'WaterCampus Leeuwarden',
      type: 'field lab',
      category: 'clinical/field validation site',
      label: 'Water technology campus and sector meeting point',
      url: 'https://www.watercampus.nl/',
      sectors: 'A;H;M',
      strength: 88,
      commercialization: 'active',
      service: 'active',
      notes: 'Official campus signal for water-technology testing, entrepreneurship, and sector collaboration.',
    }),
    signal({
      state: 'NL-FR',
      municipality: 'Leeuwarden',
      institution: 'NOM',
      type: 'regional development agency',
      category: 'regional development agency',
      label: 'Northern Netherlands development agency',
      url: 'https://www.nom.nl/',
      sectors: 'A;C;J;M;Q',
      strength: 82,
      commercialization: 'active',
      service: 'active',
      notes: 'Regional economic development route for Friesland investment and innovation support.',
    }),
    signal({
      state: 'NL-DR',
      municipality: 'Emmen',
      institution: 'Greenwise Campus',
      type: 'field lab',
      category: 'lab/testbed',
      label: 'Regional transition campus',
      url: 'https://www.greenwisecampus.nl/',
      sectors: 'A;C;M',
      strength: 75,
      commercialization: 'partial',
      service: 'active',
      notes: 'Official campus signal for applied transition projects in Drenthe.',
    }),
    signal({
      state: 'NL-DR',
      municipality: 'Drenthe',
      institution: 'NOM',
      type: 'regional development agency',
      category: 'regional development agency',
      label: 'Northern Netherlands development agency',
      url: 'https://www.nom.nl/',
      sectors: 'A;C;J;M;Q',
      strength: 80,
      commercialization: 'active',
      service: 'active',
      notes: 'Regional economic development route for Drenthe investment and innovation support.',
    }),
    signal({
      state: 'NL-DR',
      municipality: 'Groningen',
      institution: 'Hanze University of Applied Sciences',
      type: 'university of applied sciences',
      category: 'lab/testbed',
      label: 'Northern applied research coverage',
      url: 'https://www.hanze.nl/en/research',
      sectors: 'M;J;C;Q',
      strength: 66,
      commercialization: 'needs validation',
      service: 'partial',
      notes: 'Cross-province applied-research fallback; local Drenthe owner validation still required.',
    }),
    signal({
      state: 'NL-OV',
      municipality: 'Enschede',
      institution: 'University of Twente MESA+ Institute',
      type: 'university lab',
      category: 'technology transfer',
      label: 'MESA+ tech transfer office',
      url: 'https://www.utwente.nl/en/mesaplus/innovation/tech-transfer/',
      sectors: 'C;J;M',
      strength: 88,
      commercialization: 'active',
      service: 'active',
      notes: 'Official MESA+ page for technology transfer and innovation collaboration.',
    }),
    signal({
      state: 'NL-OV',
      municipality: 'Enschede',
      institution: 'Novel-T',
      type: 'incubator',
      category: 'incubator/accelerator',
      label: 'Startup validation and innovation support',
      url: 'https://novelt.com/en/',
      sectors: 'C;J;M;Q',
      strength: 86,
      commercialization: 'active',
      service: 'active',
      notes: 'Official innovation support organization for entrepreneurship and startup validation.',
    }),
    signal({
      state: 'NL-OV',
      municipality: 'Enschede',
      institution: 'Saxion University of Applied Sciences',
      type: 'university of applied sciences',
      category: 'lab/testbed',
      label: 'Smart Industry applied research',
      url: 'https://www.saxion.edu/business-and-research/research/smart-industry',
      sectors: 'C;J;M',
      strength: 80,
      commercialization: 'partial',
      service: 'active',
      notes: 'Official applied-research page for smart-industry services.',
    }),
    signal({
      state: 'NL-OV',
      municipality: 'Overijssel',
      institution: 'Oost NL',
      type: 'regional development agency',
      category: 'regional development agency',
      label: 'Eastern Netherlands investment and innovation agency',
      url: 'https://www.oostnl.nl/en',
      sectors: 'A;C;J;M;Q',
      strength: 84,
      commercialization: 'active',
      service: 'active',
      notes: 'Regional development agency for investment and business development in Eastern Netherlands.',
    }),
    signal({
      state: 'NL-FL',
      municipality: 'Flevoland',
      institution: 'Horizon Flevoland',
      type: 'regional development agency',
      category: 'regional development agency',
      label: 'Flevoland innovation and development agency',
      url: 'https://horizonflevoland.nl/',
      sectors: 'A;C;J;M;H',
      strength: 82,
      commercialization: 'active',
      service: 'active',
      notes: 'Official regional development route for Flevoland investment and innovation.',
    }),
    signal({
      state: 'NL-FL',
      municipality: 'Almere',
      institution: 'Flevo Campus',
      type: 'field lab',
      category: 'lab/testbed',
      label: 'Food transition campus',
      url: 'https://flevocampus.nl/',
      sectors: 'A;M;J',
      strength: 74,
      commercialization: 'partial',
      service: 'active',
      notes: 'Official campus signal for food systems and applied transition work.',
    }),
    signal({
      state: 'NL-GE',
      municipality: 'Wageningen',
      institution: 'Foodvalley',
      type: 'cluster organization',
      category: 'international partnership',
      label: 'Food innovation ecosystem',
      url: 'https://foodvalley.nl/en/',
      sectors: 'A;M;J',
      strength: 88,
      commercialization: 'active',
      service: 'active',
      notes: 'Official food innovation ecosystem with international partnership orientation.',
    }),
    signal({
      state: 'NL-GE',
      municipality: 'Wageningen',
      institution: 'OnePlanet Research',
      type: 'research institute',
      category: 'lab/testbed',
      label: 'Digital and sustainable innovation program',
      url: 'https://www.oneplanetresearch.nl/',
      sectors: 'A;J;Q;M',
      strength: 84,
      commercialization: 'partial',
      service: 'active',
      notes: 'Official research program for sensing, data, health, and sustainability applications.',
    }),
    signal({
      state: 'NL-GE',
      municipality: 'Nijmegen',
      institution: 'Radboudumc',
      type: 'university medical center',
      category: 'clinical/field validation site',
      label: 'Medical research validation environment',
      url: 'https://www.radboudumc.nl/en/research',
      sectors: 'Q;J;M',
      strength: 84,
      commercialization: 'partial',
      service: 'active',
      notes: 'Official university medical center research page used as clinical validation signal.',
    }),
    signal({
      state: 'NL-GE',
      municipality: 'Gelderland',
      institution: 'Oost NL',
      type: 'regional development agency',
      category: 'regional development agency',
      label: 'Eastern Netherlands investment and innovation agency',
      url: 'https://www.oostnl.nl/en',
      sectors: 'A;C;J;M;Q',
      strength: 84,
      commercialization: 'active',
      service: 'active',
      notes: 'Regional development agency for investment and business development in Gelderland.',
    }),
    signal({
      state: 'NL-UT',
      municipality: 'Utrecht',
      institution: 'Utrecht Holdings',
      type: 'technology transfer office',
      category: 'technology transfer',
      label: 'University commercialization and holdings route',
      url: 'https://utrechtholdings.nl/',
      sectors: 'M;J;Q;C',
      strength: 88,
      commercialization: 'active',
      service: 'active',
      notes: 'Official commercialization route connected to Utrecht knowledge institutions.',
    }),
    signal({
      state: 'NL-UT',
      municipality: 'Utrecht',
      institution: 'UtrechtInc',
      type: 'incubator',
      category: 'incubator/accelerator',
      label: 'Startup incubator',
      url: 'https://utrechtinc.nl/',
      sectors: 'J;M;Q;C',
      strength: 82,
      commercialization: 'active',
      service: 'active',
      notes: 'Official incubator signal for startup validation and venture formation.',
    }),
    signal({
      state: 'NL-UT',
      municipality: 'Utrecht',
      institution: 'UMC Utrecht',
      type: 'university medical center',
      category: 'clinical/field validation site',
      label: 'Clinical research and validation environment',
      url: 'https://research.umcutrecht.nl/',
      sectors: 'Q;J;M',
      strength: 85,
      commercialization: 'partial',
      service: 'active',
      notes: 'Official UMC Utrecht research portal used as clinical validation signal.',
    }),
    signal({
      state: 'NL-UT',
      municipality: 'Utrecht',
      institution: 'ROM Utrecht Region',
      type: 'regional development agency',
      category: 'regional development agency',
      label: 'Regional growth, innovation, and investment support',
      url: 'https://romutrechtregion.nl/',
      sectors: 'A;C;J;M;Q',
      strength: 81,
      commercialization: 'active',
      service: 'active',
      notes: 'Official regional economic development organization for Utrecht.',
    }),
    signal({
      state: 'NL-NH',
      municipality: 'Amsterdam',
      institution: 'IXA',
      type: 'technology transfer office',
      category: 'technology transfer',
      label: 'Amsterdam knowledge transfer office',
      url: 'https://www.ixa.nl/',
      sectors: 'M;J;Q;C;A',
      strength: 90,
      commercialization: 'active',
      service: 'active',
      notes: 'Official KTO for Amsterdam UMC, HvA, UvA, and VU knowledge transfer.',
    }),
    signal({
      state: 'NL-NH',
      municipality: 'Amsterdam',
      institution: 'Amsterdam UMC',
      type: 'university medical center',
      category: 'clinical/field validation site',
      label: 'Academic medical research environment',
      url: 'https://www.amsterdamumc.org/en/research',
      sectors: 'Q;J;M',
      strength: 85,
      commercialization: 'partial',
      service: 'active',
      notes: 'Official academic medical center research environment for health validation.',
    }),
    signal({
      state: 'NL-NH',
      municipality: 'Amsterdam',
      institution: 'Amsterdam Science Park',
      type: 'science park',
      category: 'lab/testbed',
      label: 'Talent, research, and entrepreneurship campus',
      url: 'https://www.amsterdamsciencepark.nl/',
      sectors: 'C;J;M',
      strength: 82,
      commercialization: 'active',
      service: 'active',
      notes: 'Official science park signal for research, entrepreneurship, and deep-tech ecosystem activity.',
    }),
    signal({
      state: 'NL-NH',
      municipality: 'Noord-Holland',
      institution: 'ROM InWest',
      type: 'regional development agency',
      category: 'regional development agency',
      label: 'North Holland regional development agency',
      url: 'https://rominwest.nl/en/',
      sectors: 'A;C;J;M;Q;H',
      strength: 84,
      commercialization: 'active',
      service: 'active',
      notes: 'Official regional development route for North Holland investment and innovation support.',
    }),
    signal({
      state: 'NL-ZH',
      municipality: 'Delft',
      institution: 'TU Delft',
      type: 'technical university',
      category: 'technology transfer',
      label: 'Innovation and impact office',
      url: 'https://www.tudelft.nl/en/innovation-impact',
      sectors: 'C;H;J;M;A',
      strength: 88,
      commercialization: 'active',
      service: 'active',
      notes: 'Official TU Delft innovation and impact route for collaboration and commercialization.',
    }),
    signal({
      state: 'NL-ZH',
      municipality: 'Leiden',
      institution: 'Luris',
      type: 'technology transfer office',
      category: 'technology transfer',
      label: 'Leiden and LUMC research commercialization office',
      url: 'https://www.luris.nl/',
      sectors: 'M;Q;J;A',
      strength: 88,
      commercialization: 'active',
      service: 'active',
      notes: 'Official Leiden University and LUMC office for market and society collaboration.',
    }),
    signal({
      state: 'NL-ZH',
      municipality: 'Delft',
      institution: 'YES!Delft',
      type: 'incubator',
      category: 'incubator/accelerator',
      label: 'Tech startup incubator',
      url: 'https://yesdelft.com/',
      sectors: 'C;J;M;Q;H',
      strength: 88,
      commercialization: 'active',
      service: 'active',
      notes: 'Official incubator for validating and accelerating tech startups.',
    }),
    signal({
      state: 'NL-ZH',
      municipality: 'Zuid-Holland',
      institution: 'InnovationQuarter',
      type: 'regional development agency',
      category: 'regional development agency',
      label: 'Greater Rotterdam-The Hague investment and innovation agency',
      url: 'https://www.innovationquarter.nl/en/',
      sectors: 'A;C;H;J;M;Q',
      strength: 90,
      commercialization: 'active',
      service: 'active',
      notes: 'Official regional economic development agency with internationalization, investing, and innovation activities.',
    }),
    signal({
      state: 'NL-ZH',
      municipality: 'Zuid-Holland',
      institution: 'Medical Delta',
      type: 'field lab',
      category: 'clinical/field validation site',
      label: 'Health programs and living labs',
      url: 'https://www.medicaldelta.nl/en',
      sectors: 'Q;J;M',
      strength: 90,
      commercialization: 'active',
      service: 'active',
      notes: 'Official health innovation network with programs, living labs, participants, and professors.',
    }),
    signal({
      state: 'NL-ZH',
      municipality: 'Leiden',
      institution: 'Leiden Bio Science Park',
      type: 'science park',
      category: 'lab/testbed',
      label: 'Life-science park ecosystem',
      url: 'https://leidenbiosciencepark.nl/',
      sectors: 'Q;M;J',
      strength: 84,
      commercialization: 'active',
      service: 'active',
      notes: 'Official life-science park signal for bioscience investment and collaboration.',
    }),
    signal({
      state: 'NL-ZH',
      municipality: 'Rotterdam',
      institution: 'Erasmus MC',
      type: 'university medical center',
      category: 'clinical/field validation site',
      label: 'Academic medical research environment',
      url: 'https://www.erasmusmc.nl/en/research',
      sectors: 'Q;J;M',
      strength: 84,
      commercialization: 'partial',
      service: 'active',
      notes: 'Official Erasmus MC research environment for health validation.',
    }),
    signal({
      state: 'NL-ZH',
      municipality: 'Leiden',
      institution: 'LUMC',
      type: 'university medical center',
      category: 'clinical/field validation site',
      label: 'Medical research environment',
      url: 'https://www.lumc.nl/en/research/',
      sectors: 'Q;J;M',
      strength: 84,
      commercialization: 'partial',
      service: 'active',
      notes: 'Official LUMC research environment for health validation.',
    }),
    signal({
      state: 'NL-ZE',
      municipality: 'Zeeland',
      institution: 'Impuls Zeeland',
      type: 'regional development agency',
      category: 'regional development agency',
      label: 'Zeeland innovation and investment agency',
      url: 'https://www.impulszeeland.nl/',
      sectors: 'A;H;C;J;M',
      strength: 82,
      commercialization: 'active',
      service: 'active',
      notes: 'Official regional development route for Zeeland investment and innovation.',
    }),
    signal({
      state: 'NL-ZE',
      municipality: 'Vlissingen',
      institution: 'HZ University of Applied Sciences',
      type: 'university of applied sciences',
      category: 'lab/testbed',
      label: 'Applied research university',
      url: 'https://hz.nl/en',
      sectors: 'A;H;M;J',
      strength: 76,
      commercialization: 'partial',
      service: 'active',
      notes: 'Official applied-university site used as applied research and service signal.',
    }),
    signal({
      state: 'NL-ZE',
      municipality: 'Vlissingen',
      institution: 'Delta Climate Center',
      type: 'field lab',
      category: 'international partnership',
      label: 'Delta climate knowledge center',
      url: 'https://delta-climate-center.nl/en/',
      sectors: 'A;H;M;J',
      strength: 80,
      commercialization: 'partial',
      service: 'active',
      notes: 'Official delta-climate knowledge center signal for applied climate and water transition work.',
    }),
    signal({
      state: 'NL-ZE',
      municipality: 'Vlissingen',
      institution: 'Dockwize',
      type: 'incubator',
      category: 'incubator/accelerator',
      label: 'Zeeland innovation hub',
      url: 'https://www.dockwize.nl/',
      sectors: 'A;H;C;J;M',
      strength: 80,
      commercialization: 'active',
      service: 'active',
      notes: 'Official innovation hub for business validation and startup support in Zeeland.',
    }),
    signal({
      state: 'NL-NB',
      municipality: 'Eindhoven',
      institution: 'High Tech Campus Eindhoven',
      type: 'science park',
      category: 'lab/testbed',
      label: 'High-tech ecosystem campus',
      url: 'https://hightechcampus.com/',
      sectors: 'C;J;M;Q',
      strength: 90,
      commercialization: 'active',
      service: 'active',
      notes: 'Official high-tech campus signal for deep-tech ecosystem and company collaboration.',
    }),
    signal({
      state: 'NL-NB',
      municipality: 'Eindhoven',
      institution: 'Holst Centre',
      type: 'research institute',
      category: 'lab/testbed',
      label: 'Applied electronics and sensor research',
      url: 'https://holstcentre.com/',
      sectors: 'C;J;Q;M',
      strength: 88,
      commercialization: 'active',
      service: 'active',
      notes: 'Official applied research center for wireless sensor technologies and flexible electronics.',
    }),
    signal({
      state: 'NL-NB',
      municipality: 'Eindhoven',
      institution: 'Eindhoven University of Technology',
      type: 'technical university',
      category: 'lab/testbed',
      label: 'Technical research groups',
      url: 'https://www.tue.nl/en/research/research-groups',
      sectors: 'C;J;Q;M',
      strength: 82,
      commercialization: 'partial',
      service: 'active',
      notes: 'Official TU/e research group page used as technical capability signal.',
    }),
    signal({
      state: 'NL-NB',
      municipality: 'Noord-Brabant',
      institution: 'BOM',
      type: 'regional development agency',
      category: 'regional development agency',
      label: 'Brabant development agency',
      url: 'https://www.bom.nl/en',
      sectors: 'A;C;H;J;M;Q',
      strength: 88,
      commercialization: 'active',
      service: 'active',
      notes: 'Official regional development agency for Brabant investment and innovation support.',
    }),
    signal({
      state: 'NL-LI',
      municipality: 'Limburg',
      institution: 'LIOF',
      type: 'regional development agency',
      category: 'regional development agency',
      label: 'Limburg innovation and business agency',
      url: 'https://liof.nl/en',
      sectors: 'A;C;J;M;Q',
      strength: 86,
      commercialization: 'active',
      service: 'active',
      notes: 'Official regional development agency for innovation and business in Limburg.',
    }),
    signal({
      state: 'NL-LI',
      municipality: 'Maastricht',
      institution: 'Maastricht University',
      type: 'university',
      category: 'lab/testbed',
      label: 'Research portfolio',
      url: 'https://www.maastrichtuniversity.nl/research',
      sectors: 'Q;J;M;A',
      strength: 78,
      commercialization: 'partial',
      service: 'active',
      notes: 'Official research page used as institutional capability signal.',
    }),
    signal({
      state: 'NL-LI',
      municipality: 'Limburg',
      institution: 'Brightlands',
      type: 'science park',
      category: 'lab/testbed',
      label: 'Campus innovation ecosystem',
      url: 'https://www.brightlands.com/en',
      sectors: 'A;C;J;M;Q',
      strength: 88,
      commercialization: 'active',
      service: 'active',
      notes: 'Official campus ecosystem signal for chemistry, health, data, and sustainability innovation.',
    }),
    signal({
      state: 'NL-LI',
      municipality: 'Sittard-Geleen',
      institution: 'Chemelot',
      type: 'science park',
      category: 'lab/testbed',
      label: 'Chemical industry and materials campus',
      url: 'https://www.chemelot.nl/',
      sectors: 'C;A;M',
      strength: 86,
      commercialization: 'active',
      service: 'active',
      notes: 'Official industrial and materials campus signal for chemistry and circular materials.',
    }),
    signal({
      state: 'NL-LI',
      municipality: 'Limburg',
      institution: 'Zuyd University of Applied Sciences',
      type: 'university of applied sciences',
      category: 'lab/testbed',
      label: 'Applied research portfolio',
      url: 'https://www.zuyd.nl/en/research',
      sectors: 'M;Q;J;C',
      strength: 74,
      commercialization: 'partial',
      service: 'active',
      notes: 'Official applied-research page used as service-capability signal.',
    }),
  ]
}

async function fetchWithTimeout(url, timeoutMs = 14000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(url, {
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'user-agent': 'Hadox NL institution signal workflow; contact hi@hadox.org',
        accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
    })
    const body = await response.text()
    const title = cleanText(body.match(/<title[^>]*>([^<]+)/i)?.[1])
    return {
      url,
      final_url: response.url,
      http_status: response.status,
      source_access_status: response.status >= 200 && response.status < 400 ? 'verified' : 'needs review',
      title,
      checked_at: new Date().toISOString(),
    }
  } catch (error) {
    return {
      url,
      final_url: '',
      http_status: '',
      source_access_status: error.name === 'AbortError' ? 'timeout' : 'fetch error',
      title: '',
      checked_at: new Date().toISOString(),
      error: error.message,
    }
  } finally {
    clearTimeout(timer)
  }
}

async function validateSources(rows) {
  const urls = unique(rows.map((row) => row.signal_url))
  const checks = []
  const concurrency = 6
  let nextIndex = 0

  async function worker() {
    while (nextIndex < urls.length) {
      const index = nextIndex
      nextIndex += 1
      checks[index] = await fetchWithTimeout(urls[index])
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()))
  const checkByUrl = new Map(checks.map((check) => [check.url, check]))
  return rows.map((row) => {
    const check = checkByUrl.get(row.signal_url) ?? {}
    return {
      ...row,
      source_access_status: check.source_access_status ?? 'not checked',
      http_status: check.http_status ?? '',
      final_url: check.final_url ?? '',
      page_title: check.title ?? '',
      checked_at: check.checked_at ?? '',
    }
  })
}

function signalCountByCategory(rows, category) {
  return rows.filter((row) => row.signal_category === category).length
}

function readinessFor(rows, field) {
  const active = rows.filter((row) => row[field] === 'active').length
  const partial = rows.filter((row) => row[field] === 'partial').length
  const verified = rows.filter((row) => row.source_access_status === 'verified').length
  if (active >= 2 && verified >= 2) return 'active'
  if (active >= 1 || partial >= 2) return 'partial'
  return 'needs validation'
}

function buildSignalSummaries(rows) {
  const summaries = []
  for (const region of regions) {
    for (const sector of sectors) {
      const matched = rows.filter((row) => row.state_code === region.code && splitList(row.product_line_match).includes(sector.line))
      const strengthAverage = matched.length
        ? Math.round(matched.reduce((sum, row) => sum + numberValue(row.evidence_strength), 0) / matched.length)
        : 0
      summaries.push({
        state_code: region.code,
        state_name: region.province,
        sector2: sector.code,
        sector2_label: sector.label,
        refined_line_label: sector.line,
        signal_count: matched.length,
        verified_signal_count: matched.filter((row) => row.source_access_status === 'verified').length,
        technology_transfer_count: signalCountByCategory(matched, 'technology transfer'),
        incubator_count: signalCountByCategory(matched, 'incubator/accelerator'),
        regional_development_count: signalCountByCategory(matched, 'regional development agency'),
        lab_testbed_count: signalCountByCategory(matched, 'lab/testbed'),
        field_validation_count: signalCountByCategory(matched, 'clinical/field validation site'),
        international_partnership_count: signalCountByCategory(matched, 'international partnership'),
        commercialization_ready: readinessFor(matched, 'commercialization_ready'),
        service_ready: readinessFor(matched, 'service_ready'),
        evidence_strength_avg: strengthAverage,
        top_institutions: unique(matched.sort((left, right) => numberValue(right.evidence_strength) - numberValue(left.evidence_strength)).map((row) => row.institution_name)).slice(0, 6).join('; '),
        signal_categories: unique(matched.map((row) => row.signal_category)).join('; '),
        top_signal_urls: unique(matched.sort((left, right) => numberValue(right.evidence_strength) - numberValue(left.evidence_strength)).map((row) => row.signal_url)).slice(0, 8).join('; '),
        next_actions: matched.length
          ? 'Use official signal URLs to confirm owner, pilot route, and product-line match; add KVK named buyer evidence when licensed.'
          : 'Find official university, TTO, lab, incubator, ROM, or field-validation source before treating this line as investable.',
        evidence_boundary: 'Official public pages prove institution and ecosystem signals; they do not replace contracts, KVK named-company validation, patents, procurement, or owner interviews.',
      })
    }
  }
  return summaries
}

function summaryFor(summaries, regionCode, lineLabel) {
  return summaries.find((summary) => summary.state_code === regionCode && summary.refined_line_label === lineLabel)
}

function sectorFromLine(lineLabel) {
  return lineByLabel.get(lineLabel) ?? sectors.find((sector) => lineLabel?.includes(sector.line))
}

function loadScienceSummaryMap() {
  if (!fs.existsSync(scienceSummaryFile)) return new Map()
  const parsed = readCsv(scienceSummaryFile)
  return new Map(parsed.records.map((record) => [`${record.state_code}|${record.line}`, record]))
}

function scienceSummaryFor(scienceMap, regionCode, lineLabel) {
  return scienceMap.get(`${regionCode}|${lineLabel}`) ?? null
}

function scienceCountFor(record, summary, scienceSummary) {
  const normalizedCount = numberValue(scienceSummary?.openalex_works) + numberValue(scienceSummary?.nwo_projects)
  if (normalizedCount) return normalizedCount
  const existingCount = numberValue(record.official_signal_count)
  const layeredText = [
    record.official_evidence_label,
    record.official_category_mix,
    record.signal_categories,
  ].join(' ')
  const wasAlreadyLayered = [
    'official institution commercialization signals',
    'technology transfer',
    'incubator/accelerator',
    'regional development agency',
    'lab/testbed',
    'clinical/field validation site',
    'international partnership',
  ].some((needle) => layeredText.includes(needle))
  return wasAlreadyLayered ? Math.max(0, existingCount - summary.signal_count) : existingCount
}

function updatePackageFile(file, summaries, updater) {
  if (!fs.existsSync(file)) return 0
  const parsed = readCsv(file)
  const records = parsed.records.map((record) => updater(record, summaries) ?? record)
  writeParsedCsv(file, parsed.headers, records)
  return records.length
}

function updateManifest(region) {
  const file = path.join(reportRoot, region.slug, '00_overview/manifest.csv')
  if (!fs.existsSync(file)) return
  const parsed = readCsv(file)
  const entry = {
    artifact: 'Official institution and commercialization signal catalog',
    path: 'working-data/02_normalized/institutions/nl_institution_signal_catalog.csv',
    source_status: `official public pages validated ${buildDate}`,
    notes: 'TTO, lab, incubator, regional agency, field-validation, science-park, and cluster signals mapped to product lines with source URLs.',
  }
  if (!parsed.records.some((record) => record.artifact === entry.artifact)) parsed.records.push(entry)
  writeParsedCsv(file, parsed.headers, parsed.records)
}

function updatePublicReports(summaries, scienceMap) {
  const updates = []
  for (const region of regions) {
    const base = path.join(reportRoot, region.slug)
    const coreDir = path.join(base, '03_csv_core')
    const detailDir = path.join(base, '04_csv_detail')
    const prefix = region.prefix
    let touched = 0

    touched += updatePackageFile(path.join(detailDir, `${prefix}_official_signal_assessment.csv`), summaries, (record) => {
      const sector = sectorFromLine(record.refined_line_label)
      const summary = sector ? summaryFor(summaries, region.code, sector.line) : null
      if (!summary || !summary.signal_count) return record
      const scienceSummary = scienceSummaryFor(scienceMap, region.code, sector.line)
      const scienceCount = scienceCountFor(record, summary, scienceSummary)
      const scienceScore = numberValue(scienceSummary?.confidence_score) || numberValue(record.official_signal_score)
      const combinedScore = Math.min(99, Math.round(scienceScore * 0.68 + summary.evidence_strength_avg * 0.32 + Math.min(6, summary.signal_count)))
      record.institution_name = splitList(summary.top_institutions)[0] || record.institution_name
      record.official_signal_count = scienceCount + summary.signal_count
      record.official_signal_score = combinedScore
      record.official_evidence_label = 'OpenAlex/NWO/ROR plus official institution commercialization signals'
      record.signal_categories = mergeLists(record.signal_categories, summary.signal_categories)
      record.commercialization_ready = summary.commercialization_ready
      record.service_ready = summary.service_ready
      record.missing_signal_types = 'KVK named buyer evidence, patent/procurement evidence, and owner-level validation still pending'
      record.next_actions = summary.next_actions
      record.top_official_urls = mergeLists(summary.top_signal_urls, record.top_official_urls)
      return record
    })

    touched += updatePackageFile(path.join(detailDir, `${prefix}_refined_line_match_enriched.csv`), summaries, (record) => {
      const summary = summaryFor(summaries, region.code, record.refined_line_label)
      if (!summary || !summary.signal_count) return record
      const scienceSummary = scienceSummaryFor(scienceMap, region.code, record.refined_line_label)
      const scienceCount = scienceCountFor(record, summary, scienceSummary)
      const topInstitutions = splitList(summary.top_institutions)
      record.top_institutions = mergeLists(record.top_institutions, topInstitutions)
      record.official_signal_count = scienceCount + summary.signal_count
      record.enriched_institution_count = Math.max(numberValue(record.enriched_institution_count), unique([...splitList(record.top_institutions), ...topInstitutions]).length)
      record.commercialization_institution_count = summary.technology_transfer_count + summary.incubator_count + summary.regional_development_count
      record.infrastructure_institution_count = summary.lab_testbed_count + summary.field_validation_count + summary.international_partnership_count
      record.official_category_mix = mergeLists(record.official_category_mix, summary.signal_categories)
      const currentStrength = numberValue(scienceSummary?.confidence_score) ? numberValue(scienceSummary.confidence_score) / 100 : numberValue(record.evidence_strength_avg)
      const institutionStrength = summary.evidence_strength_avg / 100
      record.evidence_strength_avg = Math.min(0.99, (currentStrength * 0.65 + institutionStrength * 0.35)).toFixed(2)
      record.top_official_urls = mergeLists(summary.top_signal_urls, record.top_official_urls)
      return record
    })

    touched += updatePackageFile(path.join(coreDir, `${prefix}_grounded_capability_packages.csv`), summaries, (record) => {
      const summary = summaryFor(summaries, region.code, record.refined_line_label)
      if (!summary || !summary.signal_count) return record
      record.anchor_institutions = mergeLists(record.anchor_institutions, summary.top_institutions)
      record.evidence_boundary = appendBoundary(record.evidence_boundary, 'Official institution and commercialization signal layer active; KVK named buyers, patents, procurement, and owner interviews remain separate validation gates.')
      record.line_evidence_status = summary.commercialization_ready === 'active'
        ? 'science plus institution commercialization evidence active'
        : 'science evidence active with partial institution commercialization'
      return record
    })

    touched += updatePackageFile(path.join(detailDir, `${prefix}_grounded_package_portfolio.csv`), summaries, (record) => {
      const summary = summaryFor(summaries, region.code, record.refined_line_label)
      if (!summary || !summary.signal_count) return record
      record.anchor_institutions = mergeLists(record.anchor_institutions, summary.top_institutions)
      record.evidence_boundary = appendBoundary(record.evidence_boundary, 'Official institution and commercialization signal layer active; named-company and owner-level validation remain pending.')
      return record
    })

    updateManifest(region)
    updates.push({ region: region.slug, touched })
  }
  return updates
}

function writeOutputs(rows, summaries) {
  const headers = [
    'signal_id', 'state_code', 'state_name', 'municipality_name', 'institution_name', 'institution_type',
    'signal_category', 'signal_label', 'signal_url', 'source_owner', 'sector2', 'product_line_match',
    'commercialization_ready', 'service_ready', 'evidence_strength', 'notes', 'source_access_status',
    'http_status', 'final_url', 'page_title', 'checked_at',
  ]
  const summaryHeaders = [
    'state_code', 'state_name', 'sector2', 'sector2_label', 'refined_line_label', 'signal_count',
    'verified_signal_count', 'technology_transfer_count', 'incubator_count', 'regional_development_count',
    'lab_testbed_count', 'field_validation_count', 'international_partnership_count', 'commercialization_ready',
    'service_ready', 'evidence_strength_avg', 'top_institutions', 'signal_categories', 'top_signal_urls',
    'next_actions', 'evidence_boundary',
  ]
  fs.writeFileSync(path.join(rawDir, `nl_institution_signal_catalog_${buildDate}.json`), JSON.stringify({
    build_date: buildDate,
    source_count: unique(rows.map((row) => row.signal_url)).length,
    signal_count: rows.length,
    rows,
  }, null, 2))
  writeCsv(path.join(normalizedDir, 'nl_institution_signal_catalog.csv'), headers, rows)
  writeCsv(path.join(enrichedDir, 'nl_institution_signal_assessment.csv'), summaryHeaders, summaries)
}

async function main() {
  ensureDirs()
  const catalog = buildSignalCatalog()
  const validatedRows = await validateSources(catalog)
  const summaries = buildSignalSummaries(validatedRows)
  writeOutputs(validatedRows, summaries)
  const scienceMap = loadScienceSummaryMap()
  const updates = updatePublicReports(summaries, scienceMap)

  const verifiedSources = unique(validatedRows.filter((row) => row.source_access_status === 'verified').map((row) => row.signal_url)).length
  console.log(`Validated ${unique(validatedRows.map((row) => row.signal_url)).length} official institution URLs; ${verifiedSources} currently returned 2xx/3xx`)
  console.log(`Prepared ${validatedRows.length} institution and commercialization signal rows`)
  console.log(`Prepared ${summaries.length} province-product-line signal summaries`)
  console.log(`Loaded ${scienceMap.size} Workflow 3 science summaries for idempotent score layering`)
  for (const update of updates) console.log(`Updated ${update.region}: ${update.touched} public report records inspected`)
  console.log(`Workflow 4 institution signal catalog generated on ${buildDate}`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
