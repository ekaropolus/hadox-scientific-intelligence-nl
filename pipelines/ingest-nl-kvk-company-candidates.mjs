import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

const appRoot = process.cwd()
const reportRoot = path.join(appRoot, 'public/reports')
const workingRoot = path.resolve(process.env.NL_ENRICHMENT_ROOT || path.join(appRoot, 'working-data'))
const inputDir = path.join(workingRoot, '00_inputs/kvk')
const rawDir = path.join(workingRoot, '01_raw/kvk')
const normalizedDir = path.join(workingRoot, '02_normalized/company_evidence')
const enrichedDir = path.join(workingRoot, '03_enriched/company_candidates')
const publicSafeDir = path.join(workingRoot, '04_public_safe/company_candidates')
const privateCrosswalkDir = path.join(workingRoot, '07_private_crosswalks/company_candidates')

const seedFile = process.env.NL_KVK_SEED_FILE || path.join(inputDir, 'nl_kvk_seed_numbers.csv')
const hvdsBaseUrl = 'https://opendata.kvk.nl/api/v1/hvds/basisbedrijfsgegevens/kvknummer'
const accessDate = new Date().toISOString().slice(0, 10)

const sectorDefinitions = [
  { code: 'A', label: 'Agriculture and food systems', sbiPrefixes: ['01', '02', '03'] },
  { code: 'C', label: 'Manufacturing and high-tech systems', sbiPrefixes: ['10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20', '21', '22', '23', '24', '25', '26', '27', '28', '29', '30', '31', '32', '33'] },
  { code: 'H', label: 'Transport and logistics', sbiPrefixes: ['49', '50', '51', '52', '53'] },
  { code: 'J', label: 'Information and communication', sbiPrefixes: ['58', '59', '60', '61', '62', '63'] },
  { code: 'M', label: 'Professional scientific and technical services', sbiPrefixes: ['69', '70', '71', '72', '73', '74', '75'] },
  { code: 'Q', label: 'Health and social work', sbiPrefixes: ['86', '87', '88'] },
]

const publicPilotHeaders = [
  'package_id',
  'package_label',
  'client_rank',
  'establishment_name',
  'legal_name',
  'municipality_name',
  'scian_name',
  'sector2',
  'sector2_label',
  'size_label',
  'website',
  'phone',
  'email',
  'street',
  'score',
  'public_company_id',
  'company_evidence_status',
  'public_identity_status',
  'kvk_workflow_status',
  'privacy_boundary',
  'source_urls',
]

function ensureDirs() {
  for (const dir of [inputDir, rawDir, normalizedDir, enrichedDir, publicSafeDir, privateCrosswalkDir]) fs.mkdirSync(dir, { recursive: true })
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

function hashId(value, prefix = 'nl-kvk') {
  return `${prefix}-${crypto.createHash('sha256').update(String(value)).digest('hex').slice(0, 14)}`
}

function numberValue(value) {
  const number = Number(value)
  return Number.isFinite(number) ? number : 0
}

function normalizeKvkNumber(value) {
  const digits = String(value ?? '').replace(/\D/g, '')
  return digits.length === 8 ? digits : ''
}

function sectorByLabel(label) {
  const normalized = cleanText(label).toLowerCase()
  return sectorDefinitions.find((sector) => sector.label.toLowerCase() === normalized) ?? null
}

function sectorBySbi(sbiCode) {
  const code = String(sbiCode ?? '').padStart(2, '0')
  return sectorDefinitions.find((sector) => sector.sbiPrefixes.some((prefix) => code.startsWith(prefix))) ?? null
}

function createSeedTemplateIfMissing() {
  if (fs.existsSync(seedFile)) return false
  writeCsv(seedFile, [
    'kvk_number',
    'private_company_label',
    'state_code',
    'state_name',
    'municipality_name',
    'sector2',
    'sector2_label',
    'package_id',
    'source_url',
    'public_release_approved',
    'notes',
  ], [])
  return true
}

async function fetchHvdsRecord(kvkNumber) {
  const url = `${hvdsBaseUrl}/${kvkNumber}`
  const response = await fetch(url, { headers: { accept: 'application/json' } })
  const text = await response.text()
  let json = null
  try {
    json = text ? JSON.parse(text) : null
  } catch {
    json = { raw: text }
  }
  if (!response.ok) {
    return {
      ok: false,
      status: response.status,
      url,
      json,
    }
  }
  return {
    ok: true,
    status: response.status,
    url,
    json,
  }
}

function readSeedRows() {
  if (!fs.existsSync(seedFile)) return []
  return readCsv(seedFile).records
    .map((row) => ({ ...row, kvk_number: normalizeKvkNumber(row.kvk_number || row.kvkNummer || row.kvk) }))
    .filter((row) => row.kvk_number)
}

function normalizeHvds(seed, result) {
  const data = result.json ?? {}
  const activities = Array.isArray(data.activiteiten) ? data.activiteiten : []
  const mainActivity = activities.find((activity) => cleanText(activity.soortActiviteit).toLowerCase() === 'hoofdactiviteit') ?? activities[0] ?? {}
  const inferredSector = sectorBySbi(mainActivity.sbiCode)
  const seededSector = seed.sector2 ? sectorDefinitions.find((sector) => sector.code === seed.sector2) : sectorByLabel(seed.sector2_label)
  const sector = seededSector ?? inferredSector
  const publicCompanyId = hashId(seed.kvk_number)
  return {
    public_company_id: publicCompanyId,
    active_status: data.actief ?? '',
    legal_form_code: data.rechtsvormCode ?? '',
    start_date: data.datumAanvang ?? '',
    insolvency_code: data.insolventieCode ?? '',
    postcode_region: data.postcodeRegio ?? '',
    member_state: data.lidstaat ?? '',
    main_sbi_code: mainActivity.sbiCode ?? '',
    main_activity_type: mainActivity.soortActiviteit ?? '',
    all_sbi_codes: activities.map((activity) => activity.sbiCode).filter(Boolean).join('; '),
    sector2: sector?.code ?? seed.sector2 ?? '',
    sector2_label: sector?.label ?? seed.sector2_label ?? '',
    state_code: seed.state_code ?? '',
    state_name: seed.state_name ?? '',
    municipality_name: seed.municipality_name ?? '',
    package_id: seed.package_id ?? '',
    source_url: result.url,
    source_status: result.ok ? 'kvk_hvds_validated' : `kvk_hvds_error_${result.status}`,
    public_release_approved: cleanText(seed.public_release_approved).toLowerCase() === 'yes' ? 'yes' : 'no',
    privacy_boundary: 'HVDS omits company name and KVK number in public reuse. Public export keeps only anonymized company IDs and non-personal fields.',
  }
}

async function fetchSeededHvdsRows(seedRows) {
  const rawResults = []
  const normalizedRows = []
  const privateRows = []
  for (const seed of seedRows) {
    const result = await fetchHvdsRecord(seed.kvk_number)
    rawResults.push({
      kvk_hash: hashId(seed.kvk_number),
      status: result.status,
      ok: result.ok,
      url: result.url,
      response: result.json,
    })
    const normalized = normalizeHvds(seed, result)
    normalizedRows.push(normalized)
    privateRows.push({
      public_company_id: normalized.public_company_id,
      kvk_number: seed.kvk_number,
      private_company_label: seed.private_company_label ?? '',
      source_url: seed.source_url ?? '',
      public_release_approved: normalized.public_release_approved,
      notes: seed.notes ?? '',
    })
  }
  fs.writeFileSync(path.join(rawDir, `kvk_hvds_seed_fetch_${accessDate}.json`), JSON.stringify({ access_date: accessDate, results: rawResults }, null, 2))
  return { normalizedRows, privateRows }
}

function reportDirs() {
  return fs.readdirSync(reportRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()
}

function readStateContext(coreDir) {
  const sectorFile = fs.readdirSync(coreDir).find((name) => name.endsWith('_sector_summary.csv'))
  if (!sectorFile) return { prefix: '', state_code: '', state_name: '', sectorByLabel: new Map() }
  const prefix = sectorFile.replace('_sector_summary.csv', '')
  const rows = readCsv(path.join(coreDir, sectorFile)).records
  return {
    prefix,
    state_code: rows[0]?.state_code ?? '',
    state_name: rows[0]?.state_name ?? '',
    sectorByLabel: new Map(rows.map((row) => [row.sector2_label, { sector2: row.sector2, sector2_label: row.sector2_label }])),
  }
}

function candidateFromPilotRow(row, context, sourceFile) {
  const sector = context.sectorByLabel.get(row.sector2_label) ?? sectorByLabel(row.sector2_label) ?? {}
  const candidateId = hashId([
    context.state_code,
    row.package_id,
    row.client_rank,
    row.municipality_name,
    row.sector2_label,
  ].join('|'), 'nl-kvk-candidate')
  const sectorDefinition = sectorDefinitions.find((item) => item.code === sector.sector2)
  return {
    candidate_id: candidateId,
    state_code: context.state_code,
    state_name: context.state_name,
    package_id: row.package_id,
    package_label: row.package_label,
    client_rank: row.client_rank,
    municipality_name: row.municipality_name,
    sector2: sector.sector2 ?? '',
    sector2_label: row.sector2_label,
    target_profile: `Active BV/NV or approved legal entity in ${row.municipality_name} with ${row.sector2_label} activity evidence`,
    suggested_kvk_search_query: `${row.sector2_label} ${row.municipality_name}`,
    expected_sbi_prefixes: (sectorDefinition?.sbiPrefixes ?? []).join('; '),
    current_public_status: 'public-safe aggregate target profile',
    required_private_source: 'KVK Zoeken/Basisprofiel subscription, KVK bulk HVDS delivery, or approved manually supplied KVK numbers',
    hvds_validation_status: 'pending seed KVK number or bulk file',
    public_release_status: 'not a named company; safe for public profile-level reporting only',
    score: row.score,
    source_public_file: sourceFile,
    source_urls: 'https://developers.kvk.nl/documentation/open-dataset-basis-bedrijfsgegevens-api; https://developers.kvk.nl/documentation/zoeken-api; https://developers.kvk.nl/documentation/basisprofiel-api',
    privacy_boundary: 'Do not publish KVK number, company name, full address, phone, email, or website unless source terms and privacy review approve it.',
    next_action: 'Acquire approved KVK number/source evidence, validate through HVDS or subscription API, then review before public release.',
  }
}

function updatePilotFile(file, context) {
  if (!fs.existsSync(file)) return []
  const parsed = readCsv(file)
  const rows = parsed.records.map((row) => {
    const sector = context.sectorByLabel.get(row.sector2_label) ?? sectorByLabel(row.sector2_label) ?? {}
    const candidate = candidateFromPilotRow(row, context, file)
    return {
      ...row,
      establishment_name: `${row.municipality_name} ${row.sector2_label} public-safe pilot target`,
      legal_name: 'Public anonymized KVK target profile',
      scian_name: row.scian_name || row.sector2_label,
      sector2_label: row.sector2_label,
      website: '',
      phone: '',
      email: '',
      street: '',
      public_company_id: candidate.candidate_id,
      company_evidence_status: 'KVK candidate queue created; no public named company yet',
      public_identity_status: 'aggregate target profile, not a legal entity',
      kvk_workflow_status: 'requires approved KVK number, Zoeken/Basisprofiel subscription result, or bulk HVDS match',
      privacy_boundary: 'No company name, KVK number, full address, phone, email, or website is published from the KVK branch.',
      source_urls: candidate.source_urls,
      sector2: sector.sector2 ?? '',
    }
  })
  const headers = [...publicPilotHeaders]
  writeCsv(file, headers, rows)
  return parsed.records.map((row) => candidateFromPilotRow(row, context, file))
}

function updatePriorityFile(file) {
  if (!fs.existsSync(file)) return 0
  const parsed = readCsv(file)
  const rows = parsed.records.map((row) => ({
    ...row,
    first_90d_move: 'Use the private KVK candidate queue to validate approved BV/NV or legal-entity prospects, then run buyer interviews only after source/privacy review.',
    commercial_gate: 'At least one KVK-reviewed target profile has approved company identity evidence and a plausible sponsor route.',
    risk_focus: 'KVK source boundary, non-personal public export, buyer validation, and no unapproved contact publication',
  }))
  writeCsv(file, parsed.headers, rows)
  return rows.length
}

function updateNamedSummaryFile(file) {
  if (!fs.existsSync(file)) return 0
  const parsed = readCsv(file)
  const rows = parsed.records.map((row) => ({
    ...row,
    pilot_client_1: cleanText(row.pilot_client_1).replace(/aggregate account/gi, 'public-safe target profile'),
    pilot_client_2: cleanText(row.pilot_client_2).replace(/aggregate account/gi, 'public-safe target profile'),
    pilot_client_3: cleanText(row.pilot_client_3).replace(/aggregate account/gi, 'public-safe target profile'),
    assignment_note: 'People are anonymized; pilot clients are KVK public-safe target profiles until approved company identity evidence exists.',
  }))
  writeCsv(file, parsed.headers, rows)
  return rows.length
}

function updateRoadmapFile(file) {
  if (!fs.existsSync(file)) return 0
  const parsed = readCsv(file)
  const rows = parsed.records.map((row) => ({
    ...row,
    risk_focus: cleanText(row.risk_focus)
      .replace(/weak named-account fit/gi, 'weak approved-company fit')
      .replace(/named-account/gi, 'approved-company identity'),
  }))
  writeCsv(file, parsed.headers, rows)
  return rows.length
}

function updateOperatingProspectiveFile(file) {
  if (!fs.existsSync(file)) return 0
  const parsed = readCsv(file)
  const rows = parsed.records.map((row) => ({
    ...row,
    main_gap_pressure: cleanText(row.main_gap_pressure)
      .replace(/named companies/gi, 'approved company identities'),
    roadmap_risk_focus: cleanText(row.roadmap_risk_focus)
      .replace(/named-account/gi, 'approved-company identity'),
  }))
  writeCsv(file, parsed.headers, rows)
  return rows.length
}

function updatePriorityFichasFile(file) {
  if (!fs.existsSync(file)) return 0
  const parsed = readCsv(file)
  const rows = parsed.records.map((row) => ({
    ...row,
    solution: cleanText(row.solution)
      .replace(/enrich named companies/gi, 'validate approved company identities'),
  }))
  writeCsv(file, parsed.headers, rows)
  return rows.length
}

function updateNinetyDayPlanFile(file) {
  if (!fs.existsSync(file)) return 0
  const parsed = readCsv(file)
  const rows = parsed.records.map((row) => ({
    ...row,
    week_3_4_goal: cleanText(row.week_3_4_goal)
      .replace(/Enrich lawful named companies and validate top municipalities\./gi, 'Validate approved company target profiles and top municipalities.'),
    evidence_boundary: cleanText(row.evidence_boundary)
      .replace(/named entities pending/gi, 'public-safe target profiles active; named entities pending approval'),
  }))
  writeCsv(file, parsed.headers, rows)
  return rows.length
}

function updateWeeklySummaryFile(file) {
  if (!fs.existsSync(file)) return 0
  const parsed = readCsv(file)
  const rows = parsed.records.map((row) => ({
    ...row,
    day_45_checkpoint: cleanText(row.day_45_checkpoint)
      .replace(/named-account shortlist validated/gi, 'approved target-profile shortlist validated'),
    main_risk: cleanText(row.main_risk)
      .replace(/insufficient named-company/gi, 'insufficient approved-company'),
  }))
  writeCsv(file, parsed.headers, rows)
  return rows.length
}

function appendManifestEntry(manifestFile) {
  if (!fs.existsSync(manifestFile)) return
  const parsed = readCsv(manifestFile)
  const entries = [
    {
      artifact: 'KVK public-safe company candidate workflow',
      path: 'https://developers.kvk.nl/documentation/open-dataset-basis-bedrijfsgegevens-api',
      source_status: 'official KVK HVDS API; public names and KVK numbers omitted by source design',
      notes: 'Workflow 2 KVK branch creates private candidate queues and public-safe anonymized target profiles. Named public clients require separate legal/privacy approval.',
    },
    {
      artifact: 'KVK subscription API route for named validation',
      path: 'https://developers.kvk.nl/documentation/zoeken-api',
      source_status: 'candidate subscription source',
      notes: 'Zoeken/Basisprofiel can support named-company validation when an API subscription and privacy review are available.',
    },
  ]
  for (const entry of entries) {
    if (!parsed.records.some((record) => record.artifact === entry.artifact)) parsed.records.push(entry)
  }
  writeCsv(manifestFile, parsed.headers, parsed.records)
}

function buildCandidateQueueAndPublicTables() {
  const queueRows = []
  const reportUpdates = []
  for (const slug of reportDirs()) {
    const coreDir = path.join(reportRoot, slug, '03_csv_core')
    if (!fs.existsSync(coreDir)) continue
    const context = readStateContext(coreDir)
    if (!context.prefix) continue
    const pilotFile = path.join(coreDir, `${context.prefix}_grounded_package_pilot_clients_concrete.csv`)
    const priorityFile = path.join(coreDir, `${context.prefix}_priority_line_execution_portfolio.csv`)
    const namedSummaryFile = path.join(coreDir, `${context.prefix}_grounded_package_named_summary.csv`)
    const roadmapFile = path.join(coreDir, `${context.prefix}_line_financial_roadmap.csv`)
    const operatingFile = path.join(coreDir, `${context.prefix}_line_operating_prospective.csv`)
    const priorityFichasFile = path.join(coreDir, `${context.prefix}_priority_line_execution_fichas.csv`)
    const ninetyDayPlanFile = path.join(coreDir, `${context.prefix}_grounded_package_90d_plans.csv`)
    const weeklySummaryFile = path.join(coreDir, `${context.prefix}_grounded_package_weekly_board_summary.csv`)
    const candidates = updatePilotFile(pilotFile, context)
    const priorityRows = updatePriorityFile(priorityFile)
    const namedSummaryRows = updateNamedSummaryFile(namedSummaryFile)
    const roadmapRows = updateRoadmapFile(roadmapFile)
    const operatingRows = updateOperatingProspectiveFile(operatingFile)
    const priorityFichasRows = updatePriorityFichasFile(priorityFichasFile)
    const ninetyDayPlanRows = updateNinetyDayPlanFile(ninetyDayPlanFile)
    const weeklySummaryRows = updateWeeklySummaryFile(weeklySummaryFile)
    appendManifestEntry(path.join(reportRoot, slug, '00_overview/manifest.csv'))
    queueRows.push(...candidates)
    reportUpdates.push({
      slug,
      candidates: candidates.length,
      priorityRows,
      namedSummaryRows,
      roadmapRows,
      operatingRows,
      priorityFichasRows,
      ninetyDayPlanRows,
      weeklySummaryRows,
    })
  }
  return { queueRows, reportUpdates }
}

function buildScoredRows(candidateQueue, hvdsRows) {
  if (!hvdsRows.length) return []
  return hvdsRows.map((candidate) => {
    const matchingQueueRows = candidateQueue.filter((row) => {
      const sectorMatch = !candidate.sector2 || row.sector2 === candidate.sector2
      const stateMatch = !candidate.state_code || row.state_code === candidate.state_code
      const packageMatch = !candidate.package_id || row.package_id === candidate.package_id
      return sectorMatch && stateMatch && packageMatch
    })
    const topQueue = matchingQueueRows.sort((left, right) => numberValue(right.score) - numberValue(left.score))[0] ?? {}
    const activeScore = candidate.active_status === 'J' ? 35 : 0
    const sectorScore = topQueue.sector2 === candidate.sector2 ? 30 : 12
    const packageScore = topQueue.package_id && topQueue.package_id === candidate.package_id ? 15 : 0
    const legalFormScore = ['BV', 'NV'].includes(candidate.legal_form_code) ? 15 : 0
    const score = activeScore + sectorScore + packageScore + legalFormScore
    return {
      public_company_id: candidate.public_company_id,
      state_code: candidate.state_code || topQueue.state_code || '',
      state_name: candidate.state_name || topQueue.state_name || '',
      package_id: candidate.package_id || topQueue.package_id || '',
      package_label: topQueue.package_label || '',
      municipality_name: candidate.municipality_name || topQueue.municipality_name || '',
      sector2: candidate.sector2,
      sector2_label: candidate.sector2_label,
      legal_form_code: candidate.legal_form_code,
      active_status: candidate.active_status,
      postcode_region: candidate.postcode_region,
      main_sbi_code: candidate.main_sbi_code,
      score,
      evidence_status: 'seeded KVK HVDS candidate; public identity remains anonymized',
      source_url: candidate.source_url,
      privacy_boundary: candidate.privacy_boundary,
    }
  })
}

async function main() {
  ensureDirs()
  const templateCreated = createSeedTemplateIfMissing()
  const seedRows = readSeedRows()
  const { normalizedRows, privateRows } = seedRows.length
    ? await fetchSeededHvdsRows(seedRows)
    : { normalizedRows: [], privateRows: [] }
  const { queueRows, reportUpdates } = buildCandidateQueueAndPublicTables()
  const scoredRows = buildScoredRows(queueRows, normalizedRows)

  writeCsv(path.join(enrichedDir, 'nl_kvk_pilot_candidate_queue.csv'), [
    'candidate_id',
    'state_code',
    'state_name',
    'package_id',
    'package_label',
    'client_rank',
    'municipality_name',
    'sector2',
    'sector2_label',
    'target_profile',
    'suggested_kvk_search_query',
    'expected_sbi_prefixes',
    'current_public_status',
    'required_private_source',
    'hvds_validation_status',
    'public_release_status',
    'score',
    'source_public_file',
    'source_urls',
    'privacy_boundary',
    'next_action',
  ], queueRows)

  writeCsv(path.join(normalizedDir, 'nl_kvk_hvds_company_candidates.csv'), [
    'public_company_id',
    'active_status',
    'legal_form_code',
    'start_date',
    'insolvency_code',
    'postcode_region',
    'member_state',
    'main_sbi_code',
    'main_activity_type',
    'all_sbi_codes',
    'sector2',
    'sector2_label',
    'state_code',
    'state_name',
    'municipality_name',
    'package_id',
    'source_url',
    'source_status',
    'public_release_approved',
    'privacy_boundary',
  ], normalizedRows)

  writeCsv(path.join(enrichedDir, 'nl_kvk_pilot_client_candidates_scored.csv'), [
    'public_company_id',
    'state_code',
    'state_name',
    'package_id',
    'package_label',
    'municipality_name',
    'sector2',
    'sector2_label',
    'legal_form_code',
    'active_status',
    'postcode_region',
    'main_sbi_code',
    'score',
    'evidence_status',
    'source_url',
    'privacy_boundary',
  ], scoredRows)

  writeCsv(path.join(publicSafeDir, 'nl_public_pilot_client_candidates.csv'), [
    'public_company_id',
    'state_code',
    'state_name',
    'package_id',
    'package_label',
    'municipality_name',
    'sector2',
    'sector2_label',
    'legal_form_code',
    'active_status',
    'postcode_region',
    'main_sbi_code',
    'score',
    'evidence_status',
    'source_url',
    'privacy_boundary',
  ], scoredRows.filter((row) => row.public_company_id))

  writeCsv(path.join(privateCrosswalkDir, 'nl_kvk_seed_private_crosswalk.csv'), [
    'public_company_id',
    'kvk_number',
    'private_company_label',
    'source_url',
    'public_release_approved',
    'notes',
  ], privateRows)

  fs.writeFileSync(path.join(rawDir, `kvk_branch_status_${accessDate}.json`), JSON.stringify({
    access_date: accessDate,
    seed_file: seedFile,
    seed_template_created: templateCreated,
    seed_rows: seedRows.length,
    candidate_queue_rows: queueRows.length,
    hvds_validated_rows: normalizedRows.filter((row) => row.source_status === 'kvk_hvds_validated').length,
    public_safe_rows: scoredRows.length,
    public_boundary: 'No named company, KVK number, full address, phone, email, or website is published by this workflow.',
    source_urls: [
      'https://developers.kvk.nl/documentation/open-dataset-basis-bedrijfsgegevens-api',
      'https://developers.kvk.nl/documentation/zoeken-api',
      'https://developers.kvk.nl/documentation/basisprofiel-api',
    ],
  }, null, 2))

  console.log(`KVK seed template ${templateCreated ? 'created' : 'available'} at ${seedFile}`)
  console.log(`Loaded ${seedRows.length} private KVK seed rows`)
  console.log(`Created ${queueRows.length} private candidate queue rows`)
  console.log(`Validated ${normalizedRows.length} seeded KVK HVDS rows`)
  console.log(`Prepared ${scoredRows.length} public-safe candidate rows`)
  for (const update of reportUpdates) {
    console.log(`Updated ${update.slug}: ${update.candidates} public-safe pilot profiles, ${update.priorityRows} priority rows, ${update.namedSummaryRows} named-summary rows, ${update.roadmapRows + update.operatingRows + update.priorityFichasRows + update.ninetyDayPlanRows + update.weeklySummaryRows} supporting rows`)
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
