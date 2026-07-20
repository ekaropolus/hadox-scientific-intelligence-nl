import fs from 'node:fs'
import path from 'node:path'

const appRoot = process.cwd()
const reportRoot = path.join(appRoot, 'public/reports')
const workingRoot = path.resolve(process.env.NL_ENRICHMENT_ROOT || path.join(appRoot, 'working-data'))
const rawOpenAlexDir = path.join(workingRoot, '01_raw/openalex')
const rawNwoDir = path.join(workingRoot, '01_raw/nwo')
const rawRorDir = path.join(workingRoot, '01_raw/ror')
const normalizedDir = path.join(workingRoot, '02_normalized/science_capacity')

const buildDate = new Date().toISOString().slice(0, 10)
const openAlexMailto = process.env.OPENALEX_MAILTO || 'hi@hadox.org'
const openAlexSince = process.env.NL_OPENALEX_FROM_DATE || '2021-01-01'
const nwoMinReportingYear = Number(process.env.NL_NWO_MIN_REPORTING_YEAR || 2016)
const fetchTimeoutMs = Number(process.env.NL_FETCH_TIMEOUT_MS || 20000)

const regions = [
  { slug: 'groningen', prefix: 'nl-gr', code: 'NL-GR', province: 'Groningen', english: 'Groningen' },
  { slug: 'friesland', prefix: 'nl-fr', code: 'NL-FR', province: 'Friesland', english: 'Friesland' },
  { slug: 'drenthe', prefix: 'nl-dr', code: 'NL-DR', province: 'Drenthe', english: 'Drenthe' },
  { slug: 'overijssel', prefix: 'nl-ov', code: 'NL-OV', province: 'Overijssel', english: 'Overijssel' },
  { slug: 'flevoland', prefix: 'nl-fl', code: 'NL-FL', province: 'Flevoland', english: 'Flevoland' },
  { slug: 'gelderland', prefix: 'nl-ge', code: 'NL-GE', province: 'Gelderland', english: 'Gelderland' },
  { slug: 'utrecht', prefix: 'nl-ut', code: 'NL-UT', province: 'Utrecht', english: 'Utrecht' },
  { slug: 'noord-holland', prefix: 'nl-nh', code: 'NL-NH', province: 'Noord-Holland', english: 'North Holland' },
  { slug: 'zuid-holland', prefix: 'nl-zh', code: 'NL-ZH', province: 'Zuid-Holland', english: 'South Holland' },
  { slug: 'zeeland', prefix: 'nl-ze', code: 'NL-ZE', province: 'Zeeland', english: 'Zeeland' },
  { slug: 'noord-brabant', prefix: 'nl-nb', code: 'NL-NB', province: 'Noord-Brabant', english: 'North Brabant' },
  { slug: 'limburg', prefix: 'nl-li', code: 'NL-LI', province: 'Limburg', english: 'Limburg' },
]

const provinceAliases = new Map(regions.flatMap((region) => [
  [region.province.toLowerCase(), region],
  [region.english.toLowerCase(), region],
]))

const sectors = [
  {
    code: 'A',
    label: 'Agriculture and food systems',
    theme: 'agrifood transition',
    line: 'Agrifood and bioeconomy intelligence',
    discipline: 'agrifood systems and bioeconomy',
    query: 'agrifood water technology circular agriculture bioeconomy',
    nwoTerms: ['agriculture', 'water technology'],
    product: 'controlled agrifood intelligence product',
  },
  {
    code: 'C',
    label: 'Manufacturing and high-tech systems',
    theme: 'industrial transformation',
    line: 'AI-enabled industrial operations',
    discipline: 'advanced manufacturing and industrial systems',
    query: 'advanced manufacturing robotics photonics semiconductor materials',
    nwoTerms: ['photonics', 'robotics'],
    product: 'industrial AI and automation proof package',
  },
  {
    code: 'H',
    label: 'Transport and logistics',
    theme: 'logistics systems',
    line: 'Smart logistics and infrastructure',
    discipline: 'transport logistics and infrastructure systems',
    query: 'logistics supply chain transport infrastructure port resilience',
    nwoTerms: ['logistics', 'transport'],
    product: 'smart logistics and infrastructure intelligence product',
  },
  {
    code: 'J',
    label: 'Information and communication',
    theme: 'digital services',
    line: 'Digital decision intelligence',
    discipline: 'data science AI and digital systems',
    query: 'artificial intelligence data science cybersecurity digital platform',
    nwoTerms: ['artificial intelligence', 'data science'],
    product: 'digital decision intelligence product',
  },
  {
    code: 'M',
    label: 'Professional scientific and technical services',
    theme: 'knowledge services',
    line: 'Applied research translation services',
    discipline: 'applied research translation and innovation systems',
    query: 'applied research innovation science technology transfer policy',
    nwoTerms: ['innovation', 'applied research'],
    product: 'applied research translation product',
  },
  {
    code: 'Q',
    label: 'Health and social work',
    theme: 'health innovation',
    line: 'Health analytics and validation',
    discipline: 'health analytics clinical validation and healthy ageing',
    query: 'health data clinical validation biomedical ageing prevention',
    nwoTerms: ['health', 'clinical'],
    product: 'health analytics and validation product',
  },
]

function ensureDirs() {
  for (const dir of [rawOpenAlexDir, rawNwoDir, rawRorDir, normalizedDir]) fs.mkdirSync(dir, { recursive: true })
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

async function getJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(fetchTimeoutMs) })
  if (!response.ok) {
    throw new Error(`Fetch failed ${response.status}: ${url}\n${await response.text()}`)
  }
  return response.json()
}

function readCachedJson(file, error) {
  if (!fs.existsSync(file)) throw error
  console.warn(`Fetch failed; using cached science payload ${file}: ${error.message}`)
  return JSON.parse(fs.readFileSync(file, 'utf8'))
}

async function getJsonWithCache(url, cacheFile) {
  try {
    const json = await getJson(url)
    fs.writeFileSync(cacheFile, JSON.stringify(json))
    return json
  } catch (error) {
    return readCachedJson(cacheFile, error)
  }
}

function openAlexUrl(entity, params = {}) {
  const url = new URL(`https://api.openalex.org/${entity}`)
  url.searchParams.set('mailto', openAlexMailto)
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value)
  return url
}

function cleanText(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim()
}

function numberValue(value) {
  const number = Number(value)
  return Number.isFinite(number) ? number : 0
}

function evidenceYear(row) {
  const year = Number(String(row?.output_year ?? '').slice(0, 4))
  return Number.isFinite(year) ? year : 0
}

function projectEvidenceYear(project) {
  return numberValue(project.reporting_year) || numberValue(String(project.start_date ?? '').slice(0, 4))
}

function normalizeRor(value) {
  const text = String(value ?? '').trim()
  if (!text || text === '-') return ''
  return text.startsWith('https://ror.org/') ? text : `https://ror.org/${text.replace(/^ror:/, '')}`
}

function regionFromProvince(value) {
  return provinceAliases.get(String(value ?? '').toLowerCase()) ?? null
}

function abstractText(inverted) {
  if (!inverted || typeof inverted !== 'object') return ''
  const entries = []
  for (const [word, positions] of Object.entries(inverted)) {
    for (const position of positions ?? []) entries[position] = word
  }
  return entries.filter(Boolean).join(' ')
}

async function fetchOpenAlexInstitutions() {
  const cacheFile = path.join(rawOpenAlexDir, 'nl_institutions_top200.json')
  const json = await getJsonWithCache(openAlexUrl('institutions', {
    filter: 'country_code:NL',
    sort: 'works_count:desc',
    'per-page': '200',
  }), cacheFile)
  return json.results ?? []
}

async function fetchRorOrganizations() {
  const cacheFile = path.join(rawRorDir, 'nl_university_organizations.json')
  const json = await getJsonWithCache('https://api.ror.org/v2/organizations?filter=locations.geonames_details.country_code:NL&query=university', cacheFile)
  return json.items ?? []
}

async function fetchOpenAlexWorksBySector() {
  const cacheFile = path.join(rawOpenAlexDir, 'nl_works_by_sector.json')
  const payload = {}
  try {
    for (const sector of sectors) {
      const json = await getJson(openAlexUrl('works', {
        filter: `institutions.country_code:NL,from_publication_date:${openAlexSince}`,
        search: sector.query,
        sort: 'cited_by_count:desc',
        'per-page': '80',
      }))
      payload[sector.code] = {
        sector,
        meta: json.meta,
        results: json.results ?? [],
      }
    }
    fs.writeFileSync(cacheFile, JSON.stringify(payload))
    return payload
  } catch (error) {
    return readCachedJson(cacheFile, error)
  }
}

async function fetchNwoProjectsBySector() {
  const cacheFile = path.join(rawNwoDir, 'nl_projects_by_sector.json')
  const payload = {}
  try {
    for (const sector of sectors) {
      const projects = new Map()
      const meta = []
      for (const term of sector.nwoTerms) {
        for (const field of ['summary', 'title']) {
          const url = new URL('https://nwopen-api.nwo.nl/NWOpen-API/api/Projects')
          url.searchParams.set(field, term)
          const json = await getJson(url)
          meta.push({ term, field, meta: json.meta })
          for (const project of json.projects ?? []) projects.set(project.project_id, project)
        }
      }
      payload[sector.code] = {
        sector,
        meta,
        projects: [...projects.values()],
      }
    }
    fs.writeFileSync(cacheFile, JSON.stringify(payload))
    return payload
  } catch (error) {
    return readCachedJson(cacheFile, error)
  }
}

function buildInstitutionIndex(openAlexInstitutions, rorOrganizations) {
  const rorById = new Map()
  for (const org of rorOrganizations) rorById.set(normalizeRor(org.id), org)

  const institutions = []
  for (const institution of openAlexInstitutions) {
    const ror = normalizeRor(institution.ror)
    const rorOrg = rorById.get(ror)
    const openAlexRegion = regionFromProvince(institution.geo?.region)
    const rorLocation = rorOrg?.locations?.[0]?.geonames_details
    const rorRegion = regionFromProvince(rorLocation?.country_subdivision_name)
    const region = openAlexRegion ?? rorRegion
    if (!region) continue
    institutions.push({
      openalex_institution_id: institution.id,
      ror,
      institution_name: institution.display_name,
      state_code: region.code,
      state_name: region.province,
      city: institution.geo?.city || rorLocation?.name || '',
      type: institution.type ?? '',
      works_count: numberValue(institution.works_count),
      cited_by_count: numberValue(institution.cited_by_count),
      h_index: numberValue(institution.summary_stats?.h_index),
      i10_index: numberValue(institution.summary_stats?.i10_index),
      homepage_url: institution.homepage_url ?? rorOrg?.links?.find((link) => link.type === 'website')?.value ?? '',
      source_urls: [institution.id, ror].filter(Boolean).join('; '),
    })
  }

  const byOpenAlexId = new Map(institutions.map((item) => [item.openalex_institution_id, item]))
  const byRor = new Map(institutions.filter((item) => item.ror).map((item) => [item.ror, item]))
  return { institutions, byOpenAlexId, byRor }
}

function extractOpenAlexEvidence(worksBySector, institutionIndex) {
  const evidence = []
  for (const [sectorCode, payload] of Object.entries(worksBySector)) {
    const sector = sectors.find((item) => item.code === sectorCode)
    for (const work of payload.results ?? []) {
      const matchedInstitutions = new Map()
      for (const authorship of work.authorships ?? []) {
        for (const institutionRef of authorship.institutions ?? []) {
          const institution = institutionIndex.byOpenAlexId.get(institutionRef.id)
          if (institution) matchedInstitutions.set(institution.openalex_institution_id, institution)
        }
      }
      for (const institution of matchedInstitutions.values()) {
        evidence.push({
          evidence_type: 'openalex_work',
          sector2: sector.code,
          sector2_label: sector.label,
          theme: sector.theme,
          state_code: institution.state_code,
          state_name: institution.state_name,
          institution_name: institution.institution_name,
          institution_ror: institution.ror,
          title: cleanText(work.display_name),
          output_year: work.publication_year ?? '',
          cited_by_count: numberValue(work.cited_by_count),
          primary_topic: cleanText(work.primary_topic?.display_name),
          topic_field: cleanText(work.primary_topic?.field?.display_name),
          topic_domain: cleanText(work.primary_topic?.domain?.display_name),
          source_url: work.id,
          doi: work.doi ?? '',
          abstract_excerpt: cleanText(abstractText(work.abstract_inverted_index)).slice(0, 420),
        })
      }
    }
  }
  return evidence
}

function extractNwoEvidence(projectsBySector, institutionIndex) {
  const evidence = []
  for (const [sectorCode, payload] of Object.entries(projectsBySector)) {
    const sector = sectors.find((item) => item.code === sectorCode)
    for (const project of payload.projects ?? []) {
      const outputYear = projectEvidenceYear(project)
      if (!outputYear || outputYear < nwoMinReportingYear) continue
      const matchedInstitutions = new Map()
      for (const member of project.project_members ?? []) {
        const institution = institutionIndex.byRor.get(normalizeRor(member.ror))
        if (institution) matchedInstitutions.set(institution.ror, institution)
      }
      for (const institution of matchedInstitutions.values()) {
        evidence.push({
          evidence_type: 'nwo_project',
          sector2: sector.code,
          sector2_label: sector.label,
          theme: sector.theme,
          state_code: institution.state_code,
          state_name: institution.state_name,
          institution_name: institution.institution_name,
          institution_ror: institution.ror,
          title: cleanText(project.title),
          output_year: outputYear,
          cited_by_count: '',
          primary_topic: cleanText(project.funding_scheme),
          topic_field: cleanText(project.department),
          topic_domain: cleanText(project.sub_department),
          source_url: `https://nwopen-api.nwo.nl/NWOpen-API/api/Projects?project_id=${encodeURIComponent(project.project_id)}`,
          doi: '',
          abstract_excerpt: cleanText(project.summary_en || project.summary_nl).slice(0, 420),
        })
      }
    }
  }
  return evidence
}

function topByScore(rows, limit = 5) {
  return [...rows]
    .sort((left, right) => {
      const score = (row) => {
        const year = evidenceYear(row)
        const recency = year >= 2023 ? 45 : year >= 2021 ? 32 : year >= 2016 ? 16 : 0
        const sourceSignal = row.evidence_type === 'nwo_project' ? 35 : 0
        return numberValue(row.cited_by_count) + sourceSignal + recency
      }
      const scoreLeft = score(left)
      const scoreRight = score(right)
      return scoreRight - scoreLeft
    })
    .slice(0, limit)
}

function publicRef(region, sector, rank) {
  return `${region.prefix}-public-capability-${sector.code}-${String(rank).padStart(2, '0')}`
}

function publicRefLabel(region, sector, rank) {
  return `Public capability ref ${region.prefix.toUpperCase()}-${sector.code}-${String(rank).padStart(2, '0')}`
}

function summarizeEvidence(region, sector, rows, institutions) {
  const stateInstitutions = institutions.filter((item) => item.state_code === region.code)
  const openAlexWorks = rows.filter((row) => row.evidence_type === 'openalex_work')
  const nwoProjects = rows.filter((row) => row.evidence_type === 'nwo_project')
  const topInstitutionRows = topByScore(rows, 8)
  const topTopicRows = topByScore(openAlexWorks, 8)
  const institutionNames = [...new Set(topInstitutionRows.map((row) => row.institution_name).filter(Boolean))]
  const fallbackInstitutions = stateInstitutions.slice(0, 4).map((item) => item.institution_name)
  const finalInstitutions = institutionNames.length ? institutionNames : fallbackInstitutions
  const citations = openAlexWorks.reduce((sum, row) => sum + numberValue(row.cited_by_count), 0)
  const confidence = Math.min(98, Math.round(45 + Math.min(25, openAlexWorks.length * 3) + Math.min(20, nwoProjects.length * 5) + Math.min(8, finalInstitutions.length * 2)))
  const readiness = Math.min(98, Math.round(confidence * 0.72 + Math.min(26, Math.log10(citations + 10) * 8)))
  return {
    region,
    sector,
    rows,
    topRows: topInstitutionRows,
    institutions: finalInstitutions,
    topics: [...new Set(topTopicRows.map((row) => row.primary_topic).filter(Boolean))].slice(0, 6),
    works: openAlexWorks,
    projects: nwoProjects,
    citations,
    confidence,
    readiness,
    researcherCount: Math.max(1, Math.min(8, finalInstitutions.length + nwoProjects.length)),
  }
}

function buildScienceSummaries(evidenceRows, institutions) {
  const summaries = []
  for (const region of regions) {
    for (const sector of sectors) {
      const rows = evidenceRows.filter((row) => row.state_code === region.code && row.sector2 === sector.code)
      summaries.push(summarizeEvidence(region, sector, rows, institutions))
    }
  }
  return summaries
}

function summaryFor(summaries, regionCode, sectorLine) {
  return summaries.find((summary) => summary.region.code === regionCode && summary.sector.line === sectorLine)
}

function sectorByLine(line) {
  return sectors.find((sector) => sector.line === line || line?.includes(sector.line))
}

function firstNonEmpty(values) {
  return values.find((value) => cleanText(value)) ?? ''
}

function updatePackageFile(file, summaries, updater) {
  if (!fs.existsSync(file)) return
  const parsed = readCsv(file)
  const records = parsed.records.map((record) => updater(record, summaries) ?? record)
  writeParsedCsv(file, parsed.headers, records)
}

function updateManifest(reportDir) {
  const file = path.join(reportRoot, reportDir.slug, '00_overview/manifest.csv')
  if (!fs.existsSync(file)) return
  const parsed = readCsv(file)
  const entries = [
    {
      artifact: 'OpenAlex science capacity evidence',
      path: 'https://api.openalex.org',
      source_status: `official OpenAlex API from ${openAlexSince}`,
      notes: 'Public works, topics, institutions, and citation signals used for anonymized science-capacity refs.',
    },
    {
      artifact: 'NWO project evidence',
      path: 'https://nwopen-api.nwo.nl/NWOpen-API/api/Projects',
      source_status: 'official NWO Projects API CC0 metadata',
      notes: 'Project titles, summaries, schemes, institutions, and ROR identifiers used without publishing personal member names.',
    },
    {
      artifact: 'ROR institution identifiers',
      path: 'https://api.ror.org/v2/organizations',
      source_status: 'official ROR API',
      notes: 'Institution identifiers and locations used to validate province assignment.',
    },
  ]
  for (const entry of entries) {
    if (!parsed.records.some((record) => record.artifact === entry.artifact)) parsed.records.push(entry)
  }
  writeParsedCsv(file, parsed.headers, parsed.records)
}

function buildPublicRows(summary) {
  const topRows = summary.topRows.length ? summary.topRows : [{ institution_name: summary.institutions[0] ?? 'No matched institution yet' }]
  return topRows.slice(0, 3).map((row, index) => {
    const rank = index + 1
    const researcherId = publicRef(summary.region, summary.sector, rank)
    const fullName = publicRefLabel(summary.region, summary.sector, rank)
    const topics = summary.topics.join('; ') || summary.sector.theme
    const works = summary.works.length
    const projects = summary.projects.length
    return {
      rank,
      researcherId,
      fullName,
      institutionName: row.institution_name || summary.institutions[index] || summary.institutions[0] || 'Institution match pending',
      sourceUrl: row.source_url || '',
      evidenceTitle: row.title || '',
      topics,
      works,
      projects,
      confidence: Math.max(50, summary.confidence - index * 4),
      matchScore: Math.max(45, summary.readiness - index * 5),
    }
  })
}

function writeRegionScienceTables(region, summaries) {
  const base = path.join(reportRoot, region.slug)
  const coreDir = path.join(base, '03_csv_core')
  const detailDir = path.join(base, '04_csv_detail')
  const prefix = region.prefix
  const regionSummaries = summaries.filter((summary) => summary.region.code === region.code)

  const sectorCandidateRows = []
  const productRows = []
  const externalRows = []
  const resolutionRows = []
  const matrixRows = []
  const memberRows = []
  const portfolioRows = []

  for (const summary of regionSummaries) {
    const refs = buildPublicRows(summary)
    for (const ref of refs) {
      sectorCandidateRows.push({
        country: 'Netherlands',
        state_code: region.code,
        state_name: region.province,
        sector2: summary.sector.code,
        sector_label: summary.sector.label,
        theme: summary.sector.theme,
        candidate_rank: ref.rank,
        researcher_id: ref.researcherId,
        full_name: ref.fullName,
        institution_name: ref.institutionName,
        discipline: summary.sector.discipline,
        area: summary.topics.join('; ') || summary.sector.theme,
        fit: summary.confidence >= 75 ? 'high' : summary.confidence >= 60 ? 'medium' : 'evidence gap',
        top_domain: summary.sector.theme,
        top_domain_label: summary.sector.product,
        has_orcid: 'not published',
      })
      productRows.push({
        researcher_id: ref.researcherId,
        full_name: ref.fullName,
        institution_name: ref.institutionName,
        discipline: summary.sector.discipline,
        area: summary.topics.join('; ') || summary.sector.theme,
        state_code: region.code,
        state_name: region.province,
        profile_source: 'OpenAlex works; NWO projects; ROR institution evidence',
        match_status: summary.rows.length ? 'matched public evidence' : 'documented science gap',
        match_score: ref.matchScore,
        match_query: summary.sector.query,
        openalex_author_id: '',
        openalex_display_name: '',
        openalex_orcid: '',
        openalex_last_institution: ref.institutionName,
        works_count: summary.works.length,
        cited_by_count: summary.citations,
        h_index_approx: '',
        i10_index_approx: '',
        datasets_count: '',
        software_count: '',
        top_topics: summary.topics.join('; '),
        top_keywords: summary.sector.query,
        top_methods: 'public bibliometric and grant evidence; person names anonymized',
        top_application_domains: summary.sector.label,
        orcid_keywords: 'not published',
        orcid_affiliations: 'not published',
        notable_works: summary.topRows.slice(0, 3).map((row) => row.title).join('; '),
        product_hypotheses: `${summary.sector.product} for ${region.province}`,
        product_evidence: `${summary.works.length} OpenAlex works; ${summary.projects.length} NWO projects; ${summary.institutions.length} institutions`,
        confidence_score: ref.confidence,
        source_urls: [...new Set(summary.topRows.slice(0, 5).map((row) => row.source_url).filter(Boolean))].join('; '),
      })
      resolutionRows.push({
        researcher_id: ref.researcherId,
        full_name: ref.fullName,
        public_identity_status: 'anonymized public capability reference',
        private_crosswalk_status: 'not created',
        state_code: region.code,
        state_name: region.province,
        sector2: summary.sector.code,
        sector_label: summary.sector.label,
        openalex_work_count: summary.works.length,
        nwo_project_count: summary.projects.length,
        top_institutions: summary.institutions.join('; '),
        confidence_score: ref.confidence,
        source_boundary: 'Names from NWO/OpenAlex are not published in public CSVs.',
      })
      matrixRows.push({
        refined_line_label: summary.sector.line,
        researcher_rank_in_line: ref.rank,
        researcher_id: ref.researcherId,
        full_name: ref.fullName,
        institution_name: ref.institutionName,
        discipline: summary.sector.discipline,
        match_score: ref.matchScore,
        confidence_score: ref.confidence,
        grounded_hypothesis: `${summary.sector.theme} can be packaged in ${region.province} when market demand is matched with ${ref.institutionName} and related public evidence.`,
        product_hypotheses_raw: `${summary.sector.product} for international science-investment diligence`,
        product_evidence: `${summary.works.length} OpenAlex works; ${summary.projects.length} NWO projects`,
        investigation_focus: summary.topics.join('; ') || summary.sector.query,
        notable_works: ref.evidenceTitle,
        grounded_service_direction: summary.sector.product,
        grounded_product_direction: `${summary.sector.theme} investor diligence product`,
        source_urls: ref.sourceUrl,
        inference_boundary: 'Public evidence supports institution-level capability; individual researcher names are anonymized.',
      })
      memberRows.push({
        package_id: '',
        refined_line_label: summary.sector.line,
        package_label: `${region.province} ${summary.sector.theme} package`,
        member_rank: ref.rank,
        full_name: ref.fullName,
        institution_name: ref.institutionName,
        discipline: summary.sector.discipline,
        confidence_score: ref.confidence,
        product_evidence: `${summary.works.length} OpenAlex works; ${summary.projects.length} NWO projects`,
        investigation_focus: summary.topics.join('; ') || summary.sector.query,
        notable_works: ref.evidenceTitle,
        source_urls: ref.sourceUrl,
      })
    }
    const topRefLabels = refs.map((ref) => ref.fullName).join('; ')
    portfolioRows.push({
      package_id: '',
      refined_line_label: summary.sector.line,
      package_label: `${region.province} ${summary.sector.theme} package`,
      researcher_count: summary.researcherCount,
      anchor_institutions: summary.institutions.join('; '),
      anchor_disciplines: summary.sector.discipline,
      anchor_researchers: topRefLabels,
      grounded_product_direction: `${summary.sector.theme} investor diligence product`,
      evidence_boundary: 'OpenAlex/NWO/ROR evidence active; researcher names anonymized in public export.',
    })
  }

  writeCsv(path.join(detailDir, `${prefix}_sector_candidates.csv`), [
    'country', 'state_code', 'state_name', 'sector2', 'sector_label', 'theme', 'candidate_rank', 'researcher_id', 'full_name', 'institution_name', 'discipline', 'area', 'fit', 'top_domain', 'top_domain_label', 'has_orcid',
  ], sectorCandidateRows)
  writeCsv(path.join(detailDir, `${prefix}_researcher_product_intelligence_clean.csv`), [
    'researcher_id', 'full_name', 'institution_name', 'discipline', 'area', 'state_code', 'state_name', 'profile_source', 'match_status', 'match_score', 'match_query', 'openalex_author_id', 'openalex_display_name', 'openalex_orcid', 'openalex_last_institution', 'works_count', 'cited_by_count', 'h_index_approx', 'i10_index_approx', 'datasets_count', 'software_count', 'top_topics', 'top_keywords', 'top_methods', 'top_application_domains', 'orcid_keywords', 'orcid_affiliations', 'notable_works', 'product_hypotheses', 'product_evidence', 'confidence_score', 'source_urls',
  ], productRows)
  writeCsv(path.join(detailDir, `${prefix}_researcher_external_outputs_clean.csv`), [
    'researcher_id', 'full_name', 'match_status', 'match_score', 'openalex_author_id', 'output_type', 'title', 'publication_year', 'doi', 'cited_by_count', 'primary_topic', 'top_topics', 'abstract_excerpt', 'source_url',
  ], regionSummaries.flatMap((summary) => {
    const refs = buildPublicRows(summary)
    const outputs = topByScore(summary.rows, 8)
    return outputs.map((row, index) => {
      const ref = refs[index % refs.length]
      return {
        researcher_id: ref?.researcherId ?? publicRef(region, summary.sector, 1),
        full_name: ref?.fullName ?? publicRefLabel(region, summary.sector, 1),
        match_status: 'public evidence output',
        match_score: ref?.matchScore ?? summary.readiness,
        openalex_author_id: '',
        output_type: row.evidence_type,
        title: row.title,
        publication_year: row.output_year,
        doi: row.doi,
        cited_by_count: row.cited_by_count,
        primary_topic: row.primary_topic,
        top_topics: [row.topic_field, row.topic_domain].filter(Boolean).join('; '),
        abstract_excerpt: row.abstract_excerpt,
        source_url: row.source_url,
      }
    })
  }))
  writeCsv(path.join(detailDir, `${prefix}_researcher_resolution_status.csv`), [
    'researcher_id', 'full_name', 'public_identity_status', 'private_crosswalk_status', 'state_code', 'state_name', 'sector2', 'sector_label', 'openalex_work_count', 'nwo_project_count', 'top_institutions', 'confidence_score', 'source_boundary',
  ], resolutionRows)
  writeCsv(path.join(detailDir, `${prefix}_grounded_capability_matrix.csv`), [
    'refined_line_label', 'researcher_rank_in_line', 'researcher_id', 'full_name', 'institution_name', 'discipline', 'match_score', 'confidence_score', 'grounded_hypothesis', 'product_hypotheses_raw', 'product_evidence', 'investigation_focus', 'notable_works', 'grounded_service_direction', 'grounded_product_direction', 'source_urls', 'inference_boundary',
  ], matrixRows)
  writeCsv(path.join(detailDir, `${prefix}_grounded_capability_package_members.csv`), [
    'package_id', 'refined_line_label', 'package_label', 'member_rank', 'full_name', 'institution_name', 'discipline', 'confidence_score', 'product_evidence', 'investigation_focus', 'notable_works', 'source_urls',
  ], memberRows)
  writeCsv(path.join(detailDir, `${prefix}_grounded_package_portfolio.csv`), [
    'package_id', 'refined_line_label', 'package_label', 'researcher_count', 'anchor_institutions', 'anchor_disciplines', 'anchor_researchers', 'grounded_product_direction', 'evidence_boundary',
  ], portfolioRows)

  updatePackageFile(path.join(coreDir, `${prefix}_grounded_capability_packages.csv`), summaries, (record) => {
    const summary = summaryFor(summaries, region.code, record.refined_line_label)
    if (!summary) return record
    const refs = buildPublicRows(summary)
    record.researcher_count = summary.researcherCount
    record.anchor_institutions = summary.institutions.join('; ')
    record.anchor_disciplines = summary.sector.discipline
    record.anchor_topics = summary.topics.join('; ') || summary.sector.query
    record.anchor_researchers = refs.map((ref) => ref.fullName).join('; ')
    record.anchor_works = summary.topRows.slice(0, 3).map((row) => row.title).join('; ')
    record.evidence_boundary = 'OpenAlex/NWO/ROR evidence active; researcher names anonymized in public export.'
    record.line_evidence_status = summary.rows.length ? 'science evidence active' : 'science evidence gap'
    return record
  })
  updatePackageFile(path.join(coreDir, `${prefix}_grounded_package_priority_top4.csv`), summaries, (record) => {
    const summary = summaryFor(summaries, region.code, record.refined_line_label)
    if (!summary) return record
    const refs = buildPublicRows(summary)
    record.researcher_count = summary.researcherCount
    record.anchor_institutions = summary.institutions.join('; ')
    record.anchor_disciplines = summary.sector.discipline
    record.anchor_researchers = refs.map((ref) => ref.fullName).join('; ')
    record.anchor_topics = summary.topics.join('; ') || summary.sector.query
    record.anchor_works = summary.topRows.slice(0, 3).map((row) => row.title).join('; ')
    record.evidence_boundary = 'OpenAlex/NWO/ROR evidence active; researcher names anonymized in public export.'
    return record
  })
  updatePackageFile(path.join(coreDir, `${prefix}_grounded_package_90d_plans.csv`), summaries, (record) => {
    const summary = summaryFor(summaries, region.code, record.refined_line_label)
    if (!summary) return record
    const refs = buildPublicRows(summary)
    record.researcher_count = summary.researcherCount
    record.lead_institution = summary.institutions[0] ?? record.lead_institution
    record.support_institutions = summary.institutions.slice(1, 4).join('; ')
    record.anchor_researchers = refs.map((ref) => ref.fullName).join('; ')
    record.anchor_disciplines = summary.sector.discipline
    record.anchor_works = summary.topRows.slice(0, 3).map((row) => row.title).join('; ')
    record.member_urls_sample = firstNonEmpty([summary.topRows.slice(0, 4).map((row) => row.source_url).join('; '), record.member_urls_sample])
    record.evidence_boundary = 'OpenAlex/NWO/ROR evidence active; researcher names anonymized in public export.'
    return record
  })
  updatePackageFile(path.join(detailDir, `${prefix}_refined_line_match_enriched.csv`), summaries, (record) => {
    const summary = summaryFor(summaries, region.code, record.refined_line_label)
    if (!summary) return record
    const refs = buildPublicRows(summary)
    record.matched_researchers = summary.researcherCount
    record.top_institutions = summary.institutions.join('; ')
    record.top_disciplines = summary.sector.discipline
    record.resolution_status_mix = 'OpenAlex/NWO/ROR matched; names anonymized'
    record.top_researchers = refs.map((ref) => ref.fullName).join('; ')
    record.official_signal_count = summary.rows.length
    record.enriched_institution_count = summary.institutions.length
    record.official_category_mix = 'OpenAlex works; NWO projects; ROR institutions'
    record.evidence_strength_avg = (summary.confidence / 100).toFixed(2)
    record.top_official_urls = summary.topRows.slice(0, 5).map((row) => row.source_url).join('; ')
    return record
  })
  updatePackageFile(path.join(detailDir, `${prefix}_official_signal_assessment.csv`), summaries, (record) => {
    const sector = sectorByLine(record.refined_line_label)
    const summary = sector ? summaries.find((item) => item.region.code === region.code && item.sector.code === sector.code) : null
    if (!summary) return record
    record.institution_name = summary.institutions[0] ?? record.institution_name
    record.official_signal_count = summary.rows.length
    record.official_signal_score = summary.confidence
    record.official_evidence_label = 'OpenAlex/NWO/ROR science signal'
    record.signal_categories = 'OpenAlex works; NWO projects; ROR institutions'
    record.commercialization_ready = summary.confidence >= 75 ? 'partial' : 'needs validation'
    record.service_ready = summary.confidence >= 70 ? 'partial' : 'needs validation'
    record.missing_signal_types = 'TTO, lab, field-lab, patent, procurement, and KVK buyer evidence still pending'
    record.next_actions = 'Run institution commercialization workflow and KVK named-company workflow.'
    record.top_official_urls = summary.topRows.slice(0, 5).map((row) => row.source_url).join('; ')
    return record
  })
  updateManifest(region)

  return {
    region: region.slug,
    productRows: productRows.length,
    outputRows: regionSummaries.reduce((sum, summary) => sum + topByScore(summary.rows, 8).length, 0),
    matrixRows: matrixRows.length,
  }
}

function writeNormalizedScienceOutputs(institutions, openAlexEvidence, nwoEvidence, summaries) {
  writeCsv(path.join(normalizedDir, 'nl_science_institutions.csv'), [
    'openalex_institution_id', 'ror', 'institution_name', 'state_code', 'state_name', 'city', 'type', 'works_count', 'cited_by_count', 'h_index', 'i10_index', 'homepage_url', 'source_urls',
  ], institutions)
  writeCsv(path.join(normalizedDir, 'nl_openalex_work_refs.csv'), [
    'evidence_type', 'sector2', 'sector2_label', 'theme', 'state_code', 'state_name', 'institution_name', 'institution_ror', 'title', 'output_year', 'cited_by_count', 'primary_topic', 'topic_field', 'topic_domain', 'source_url', 'doi', 'abstract_excerpt',
  ], openAlexEvidence)
  writeCsv(path.join(normalizedDir, 'nl_nwo_project_refs.csv'), [
    'evidence_type', 'sector2', 'sector2_label', 'theme', 'state_code', 'state_name', 'institution_name', 'institution_ror', 'title', 'output_year', 'cited_by_count', 'primary_topic', 'topic_field', 'topic_domain', 'source_url', 'doi', 'abstract_excerpt',
  ], nwoEvidence)
  writeCsv(path.join(normalizedDir, 'nl_science_capacity_by_province_sector.csv'), [
    'state_code', 'state_name', 'sector2', 'sector2_label', 'line', 'openalex_works', 'nwo_projects', 'institutions', 'citation_signal', 'confidence_score', 'readiness_score', 'top_institutions', 'top_topics', 'evidence_boundary',
  ], summaries.map((summary) => ({
    state_code: summary.region.code,
    state_name: summary.region.province,
    sector2: summary.sector.code,
    sector2_label: summary.sector.label,
    line: summary.sector.line,
    openalex_works: summary.works.length,
    nwo_projects: summary.projects.length,
    institutions: summary.institutions.length,
    citation_signal: summary.citations,
    confidence_score: summary.confidence,
    readiness_score: summary.readiness,
    top_institutions: summary.institutions.join('; '),
    top_topics: summary.topics.join('; '),
    evidence_boundary: 'Public capability refs are anonymized; evidence is institution/work/project level.',
  })))
}

async function main() {
  ensureDirs()
  const openAlexInstitutions = await fetchOpenAlexInstitutions()
  const rorOrganizations = await fetchRorOrganizations()
  const institutionIndex = buildInstitutionIndex(openAlexInstitutions, rorOrganizations)
  const openAlexWorksBySector = await fetchOpenAlexWorksBySector()
  const nwoProjectsBySector = await fetchNwoProjectsBySector()
  const openAlexEvidence = extractOpenAlexEvidence(openAlexWorksBySector, institutionIndex)
  const nwoEvidence = extractNwoEvidence(nwoProjectsBySector, institutionIndex)
  const allEvidence = [...openAlexEvidence, ...nwoEvidence]
  const summaries = buildScienceSummaries(allEvidence, institutionIndex.institutions)

  writeNormalizedScienceOutputs(institutionIndex.institutions, openAlexEvidence, nwoEvidence, summaries)
  const reportUpdates = regions.map((region) => writeRegionScienceTables(region, summaries))

  console.log(`Fetched ${openAlexInstitutions.length} OpenAlex NL institutions`)
  console.log(`Fetched ${rorOrganizations.length} ROR NL organization records from university query`)
  console.log(`Matched ${institutionIndex.institutions.length} institutions to NL provinces`)
  console.log(`Prepared ${openAlexEvidence.length} OpenAlex work evidence rows`)
  console.log(`Prepared ${nwoEvidence.length} NWO project evidence rows from ${nwoMinReportingYear}+`)
  for (const update of reportUpdates) {
    console.log(`Updated ${update.region}: ${update.productRows} product refs, ${update.outputRows} outputs, ${update.matrixRows} matrix rows`)
  }
  console.log(`Science capacity workflow generated ${summaries.length} province-sector summaries on ${buildDate}`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
