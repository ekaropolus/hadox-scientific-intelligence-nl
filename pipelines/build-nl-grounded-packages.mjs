import fs from 'node:fs'
import path from 'node:path'

const appRoot = process.cwd()
const reportRoot = path.join(appRoot, 'public/reports')
const workingRoot = path.resolve(process.env.NL_ENRICHMENT_ROOT || path.join(appRoot, 'working-data'))
const scoringDir = path.join(workingRoot, '04_scoring')

const productScoresFile = path.join(scoringDir, 'product_line_scores.csv')
const packageScoresFile = path.join(scoringDir, 'package_scores.csv')
const pilotScoresFile = path.join(scoringDir, 'pilot_feasibility_scores.csv')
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

const sectorProfiles = {
  A: {
    shortName: 'agrifood transition',
    serviceDirection: 'Controlled agrifood intelligence line',
    productDirection: 'agrifood transition evidence and pilot package',
    firstDeliverable: 'field-lab opportunity memo with crop, chain, or bioeconomy validation scope',
    commercialDeliverable: 'public-safe buyer route and first field validation proposal',
    technicalGate: 'validated field or lab partner, traceable data scope, and reproducible evidence table',
    commercialGate: 'one approved agrifood buyer route and one field-lab sponsor path',
    risk: 'field validation, farmer or chain-owner access, and named buyer approval remain open gates',
  },
  C: {
    shortName: 'industrial transformation',
    serviceDirection: 'Industrial AI and automation package',
    productDirection: 'industrial automation proof and investment package',
    firstDeliverable: 'industrial proof brief with use case, data scope, and capability anchors',
    commercialDeliverable: 'factory or supplier pilot proposal with public-safe target profiles',
    technicalGate: 'validated integration scope, test environment, and engineering owner route',
    commercialGate: 'one approved industrial buyer route and a sponsor interview',
    risk: 'integration complexity, plant access, and named buyer validation remain open gates',
  },
  H: {
    shortName: 'logistics systems',
    serviceDirection: 'Smart logistics and resilience analytics',
    productDirection: 'logistics resilience proof and investment package',
    firstDeliverable: 'corridor or port-adjacent opportunity memo with municipal demand evidence',
    commercialDeliverable: 'operator validation plan and first route-to-pilot proposal',
    technicalGate: 'validated data availability, operating corridor, and resilience use case',
    commercialGate: 'one approved logistics operator route and sponsor interview',
    risk: 'operator access, route data, procurement timing, and named buyer validation remain open gates',
  },
  J: {
    shortName: 'digital services',
    serviceDirection: 'Data platform and decision intelligence',
    productDirection: 'decision intelligence software proof package',
    firstDeliverable: 'productized analytics memo with data model, user workflow, and evidence boundaries',
    commercialDeliverable: 'software pilot proposal with target-account profile and adoption metric',
    technicalGate: 'validated data model, security boundary, and minimum workflow prototype',
    commercialGate: 'one approved software buyer route and a sponsor interview',
    risk: 'enterprise adoption, data access, and named buyer validation remain open gates',
  },
  M: {
    shortName: 'knowledge services',
    serviceDirection: 'Applied research translation office',
    productDirection: 'applied research translation and diligence package',
    firstDeliverable: 'investor diligence memo with capability refs, institutions, and market entry route',
    commercialDeliverable: 'translation-service pilot proposal and first evidence subscription offer',
    technicalGate: 'validated evidence model, institution basis, and repeatable assessment method',
    commercialGate: 'one approved knowledge-service buyer route and a recurring-service sponsor path',
    risk: 'service repeatability, pricing, and named buyer validation remain open gates',
  },
  Q: {
    shortName: 'health innovation',
    serviceDirection: 'Health analytics and validation service',
    productDirection: 'health analytics and validation proof package',
    firstDeliverable: 'clinical or health-service validation memo with pathway and evidence limits',
    commercialDeliverable: 'health validation pilot proposal with target profile and governance gate',
    technicalGate: 'validated data governance, clinical or service partner path, and evidence protocol',
    commercialGate: 'one approved health-sector buyer route and a sponsor interview',
    risk: 'data governance, ethics, clinical access, and named buyer validation remain open gates',
  },
}

const packageHeaders = [
  'package_id',
  'refined_line_label',
  'package_label',
  'grounded_service_direction',
  'grounded_product_direction',
  'researcher_count',
  'anchor_institutions',
  'anchor_disciplines',
  'anchor_topics',
  'anchor_researchers',
  'anchor_works',
  'evidence_boundary',
  'line_evidence_status',
  'package_score',
  'execution_score',
  'pilot_feasibility_score',
  'priority_bucket',
  'package_maturity',
  'institution_basis',
  'buyer_route',
  'go_no_go_gate',
  'score_notes',
  'source_urls',
  'generated_at',
]

const priorityHeaders = [
  'priority_tier',
  'priority_rank',
  'priority_bucket',
  'package_id',
  'refined_line_label',
  'package_label',
  'researcher_count',
  'selection_rationale',
  'pilot_client_profile',
  'pilot_municipalities',
  'anchor_institutions',
  'anchor_disciplines',
  'anchor_researchers',
  'anchor_topics',
  'anchor_works',
  'grounded_service_direction',
  'grounded_product_direction',
  'evidence_boundary',
  'package_score',
  'execution_score',
  'pilot_feasibility_score',
]

const planHeaders = [
  'priority_bucket',
  'package_id',
  'refined_line_label',
  'package_label',
  'researcher_count',
  'lead_institution',
  'support_institutions',
  'anchor_researchers',
  'anchor_disciplines',
  'anchor_works',
  'member_urls_sample',
  'pilot_client_profile',
  'pilot_municipalities',
  'budget_band_90d_mxn',
  'vehicle_hint',
  'week_1_2_goal',
  'week_3_4_goal',
  'week_5_8_goal',
  'week_9_13_goal',
  'first_deliverable',
  'commercial_deliverable',
  'technical_gate',
  'commercial_gate',
  'go_no_go_criterion',
  'meeting_cadence',
  'main_risk',
  'grounded_product_direction',
  'evidence_boundary',
  'package_score',
  'pilot_feasibility_score',
  'evidence_gate',
  'source_boundary',
]

const boardSummaryHeaders = [
  'priority_bucket',
  'package_id',
  'package_label',
  'refined_line_label',
  'package_owner',
  'technical_owner',
  'commercial_owner',
  'operations_owner',
  'qa_owner',
  'client_owner',
  'pmo_owner',
  'pilot_client_profile',
  'pilot_municipalities',
  'day_45_checkpoint',
  'day_90_deliverable',
  'day_90_decision',
  'main_risk',
  'meeting_cadence',
  'package_score',
  'pilot_feasibility_score',
]

const namedSummaryHeaders = [
  'priority_bucket',
  'package_id',
  'package_label',
  'refined_line_label',
  'package_owner_name',
  'technical_owner_name',
  'commercial_owner_name',
  'operations_owner_name',
  'qa_owner_name',
  'lead_institution',
  'support_institutions',
  'pilot_client_1',
  'pilot_client_2',
  'pilot_client_3',
  'pilot_municipalities',
  'assignment_note',
  'day_90_decision',
  'package_score',
  'pilot_feasibility_score',
]

const weeklyHeaders = [
  'package_id',
  'package_label',
  'week',
  'stage',
  'weekly_goal',
  'owner_role',
  'required_meeting',
  'exit_criteria',
  'technical_owner',
  'commercial_owner',
  'operations_owner',
  'qa_owner',
  'client_owner',
  'pmo_owner',
  'priority_bucket',
  'package_score',
]

const namedWeeklyHeaders = [
  ...weeklyHeaders,
  'package_owner_name',
  'technical_owner_name',
  'commercial_owner_name',
  'operations_owner_name',
  'qa_owner_name',
]

const portfolioHeaders = [
  'package_id',
  'refined_line_label',
  'package_label',
  'researcher_count',
  'anchor_institutions',
  'anchor_disciplines',
  'anchor_researchers',
  'grounded_product_direction',
  'evidence_boundary',
  'package_score',
  'execution_score',
  'priority_bucket',
  'package_maturity',
]

const packageScoreHeaders = [
  'country',
  'state_code',
  'state_name',
  'package_id',
  'package_label',
  'sector2',
  'sector2_label',
  'refined_line_label',
  'package_score',
  'execution_score',
  'pilot_feasibility_score',
  'priority_rank',
  'priority_bucket',
  'package_maturity',
  'market_entry_score',
  'science_readiness_score',
  'institution_signal_score',
  'company_candidate_score',
  'geodata_quality_score',
  'investment_readiness_score',
  'proof_feasibility_score',
  'international_investment_fit',
  'confidence_score',
  'public_safe_candidate_count',
  'member_count',
  'source_url_count',
  'institution_count',
  'go_no_go_gate',
  'evidence_boundary',
  'source_urls',
  'generated_at',
]

const pilotScoreHeaders = [
  'country',
  'state_code',
  'state_name',
  'package_id',
  'package_label',
  'refined_line_label',
  'sector2',
  'sector2_label',
  'pilot_feasibility_score',
  'buyer_route_score',
  'institution_basis_score',
  'evidence_depth_score',
  'execution_gate_score',
  'public_safe_candidate_count',
  'published_target_profile_count',
  'top_municipalities',
  'pilot_decision',
  'buyer_route',
  'privacy_boundary',
  'generated_at',
]

function cleanText(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim()
}

function csvEscape(value) {
  const text = String(value ?? '')
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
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
  return {
    headers,
    records: rows.slice(1).map((values) => Object.fromEntries(headers.map((header, index) => [header, values[index] ?? '']))),
  }
}

function readCsv(file) {
  if (!fs.existsSync(file)) return { headers: [], records: [] }
  return parseCsv(fs.readFileSync(file, 'utf8'))
}

function writeCsv(file, headers, rows) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const body = [
    headers.join(','),
    ...rows.map((row) => headers.map((header) => csvEscape(row[header])).join(',')),
  ].join('\n')
  fs.writeFileSync(file, `${body}\n`)
}

function numberValue(value) {
  const number = Number(String(value ?? '').replace(/[^0-9.-]/g, ''))
  return Number.isFinite(number) ? number : 0
}

function clamp(value, min = 0, max = 100) {
  return Math.max(min, Math.min(max, value))
}

function round(value) {
  return Math.round(clamp(value))
}

function splitList(value) {
  return String(value ?? '')
    .split(';')
    .map((item) => cleanText(item))
    .filter(Boolean)
}

function unique(values) {
  return [...new Set(values.map((value) => cleanText(value)).filter(Boolean))]
}

function mergeLists(...values) {
  return unique(values.flatMap((value) => Array.isArray(value) ? value : splitList(value))).join('; ')
}

function normalizeKey(value) {
  return cleanText(value).toLowerCase()
}

function regionFile(region, section, name) {
  return path.join(reportRoot, region.slug, section, `${region.prefix}_${name}.csv`)
}

function byLine(records) {
  return new Map(records.map((row) => [normalizeKey(row.refined_line_label), row]))
}

function recordsBy(records, field) {
  const grouped = new Map()
  records.forEach((row) => {
    const key = row[field]
    if (!key) return
    grouped.set(key, [...(grouped.get(key) ?? []), row])
  })
  return grouped
}

function packageScore(row) {
  return round(
    numberValue(row.investment_readiness_score) * 0.26 +
    numberValue(row.proof_feasibility_score) * 0.22 +
    numberValue(row.science_readiness_score) * 0.16 +
    numberValue(row.institution_signal_score) * 0.14 +
    numberValue(row.company_candidate_score) * 0.1 +
    numberValue(row.international_investment_fit) * 0.06 +
    numberValue(row.confidence_score) * 0.06,
  )
}

function executionScore(row) {
  return round(
    numberValue(row.proof_feasibility_score) * 0.28 +
    numberValue(row.investment_readiness_score) * 0.24 +
    numberValue(row.company_candidate_score) * 0.18 +
    numberValue(row.confidence_score) * 0.14 +
    numberValue(row.geodata_quality_score) * 0.08 +
    numberValue(row.market_entry_score) * 0.08,
  )
}

function pilotFeasibilityScore(row, clientRows = []) {
  const publishedProfiles = Math.min(3, clientRows.length)
  return round(
    numberValue(row.proof_feasibility_score) * 0.3 +
    numberValue(row.company_candidate_score) * 0.2 +
    numberValue(row.institution_signal_score) * 0.17 +
    numberValue(row.science_readiness_score) * 0.12 +
    numberValue(row.confidence_score) * 0.11 +
    numberValue(row.geodata_quality_score) * 0.05 +
    publishedProfiles * 1.7,
  )
}

function priorityBucket(score, pilotScore) {
  if (score >= 72 && pilotScore >= 62) return 'A'
  if (score >= 58 && pilotScore >= 50) return 'B'
  return 'C'
}

function maturity(row, score, pilotScore) {
  if (score >= 76 && pilotScore >= 68 && numberValue(row.company_candidate_score) >= 55) return 'Pilot-ready package'
  if (score >= 64) return 'Investor validation package'
  if (score >= 50) return 'Evidence curation package'
  return 'Do-not-lead package'
}

function evidenceGate(row, score, pilotScore) {
  if (score >= 76 && pilotScore >= 68) return 'Advance only after named buyer, owner, and IP/procurement review.'
  if (score >= 62) return 'Validate buyer route, owner route, and package economics before investor promotion.'
  if (score >= 48) return 'Curate science, institution, or company evidence before public investor use.'
  return 'Hold for enrichment; do not lead international investor outreach.'
}

function buyerRoute(row, clientRows = []) {
  const count = Math.max(numberValue(row.public_safe_candidate_count), clientRows.length)
  if (count > 0) {
    const municipalities = splitList(row.top_candidate_municipalities || row.top_municipalities).slice(0, 3).join('; ')
    return `${count} public-safe target profiles for ${row.sector2_label} in ${municipalities || row.state_name}; legal identities remain private until KVK approval.`
  }
  return `No approved named buyer evidence yet; start with ${row.sector2_label} targets in ${splitList(row.top_municipalities).slice(0, 3).join('; ') || row.state_name}.`
}

function institutionBasis(row, packageRow = {}) {
  const institutions = mergeLists(row.top_institutions, packageRow.anchor_institutions)
  if (institutions) return institutions
  return 'Institution basis needs stronger OpenAlex/NWO/ROR or official ecosystem evidence.'
}

function sourceUrls(row, memberRows = []) {
  return mergeLists(
    row.market_source_urls,
    row.science_source_urls,
    row.institution_source_urls,
    row.top_signal_urls,
    memberRows.flatMap((member) => splitList(member.source_urls)),
  )
}

function sourceUrlCount(urls) {
  return splitList(urls).filter((url) => /^https?:\/\//.test(url)).length
}

function budgetBand(row, factorMin = 0.22, factorMax = 0.35) {
  const parts = String(row.capex_band_mxn ?? '').match(/\d+(?:\.\d+)?/g)?.map(Number) ?? []
  const min = parts[0] || 3000000
  const max = parts[1] || min * 1.8
  const low = Math.max(0.6, (min * factorMin) / 1000000)
  const high = Math.max(low + 0.4, (max * factorMax) / 1000000)
  return `${low.toFixed(1)}-${high.toFixed(1)}`
}

function topClientProfiles(clientRows = []) {
  return [...clientRows]
    .sort((a, b) => numberValue(a.client_rank) - numberValue(b.client_rank))
    .slice(0, 3)
    .map((row) => row.establishment_name || `${row.municipality_name} public-safe target profile`)
}

function ownerRef(region, packageRank, role) {
  return `Public ref ${region.prefix.toUpperCase()}-${role}-${String(packageRank).padStart(2, '0')}`
}

function weeklyStage(week) {
  if (week <= 2) return 'scope'
  if (week <= 4) return 'design'
  if (week <= 8) return 'build'
  if (week <= 11) return 'pilot'
  return 'decision'
}

function weeklyGoal(stage, packageRow, profile) {
  const line = packageRow.refined_line_label
  const map = {
    scope: `Lock the evidence boundary for ${line} and freeze the downloadable source pack.`,
    design: `Design the package claim, buyer route, and institution validation path for ${line}.`,
    build: `Build the investor proof asset, scorecard, and target-profile shortlist for ${line}.`,
    pilot: `Run sponsor validation and decide whether the ${profile.shortName} package can enter a controlled pilot.`,
    decision: `Issue the go/no-go memo with evidence gaps, pilot economics, and owner route.`,
  }
  return map[stage]
}

function ownerRole(stage) {
  return {
    scope: 'Evidence lead',
    design: 'Package lead',
    build: 'Data and product lead',
    pilot: 'Commercial validation lead',
    decision: 'Investment board',
  }[stage] ?? 'PMO'
}

function updateManifest(region) {
  const file = path.join(reportRoot, region.slug, '00_overview/manifest.csv')
  const parsed = readCsv(file)
  const headers = parsed.headers.length ? parsed.headers : ['artifact', 'path', 'source_status', 'notes']
  const rows = parsed.records.filter((row) => row.artifact !== 'Workflow 6 grounded package scoring')
  rows.push({
    artifact: 'Workflow 6 grounded package scoring',
    path: 'working-data/04_scoring/package_scores.csv',
    source_status: `derived package and execution scoring ${buildDate}`,
    notes: 'Builds package scores, pilot feasibility scores, priority execution, 90-day plans, and weekly boards from Workflow 5 product-line evidence.',
  })
  writeCsv(file, headers, rows)
}

function buildPackageRows(region, scoreRows, existingPackages, existingMembers, existingPortfolio, clientRows) {
  const packageByLine = byLine(existingPackages)
  const portfolioByLine = byLine(existingPortfolio)
  const membersByLine = recordsBy(existingMembers, 'refined_line_label')
  const clientsByPackage = recordsBy(clientRows, 'package_id')

  const ranked = [...scoreRows].sort((a, b) => packageScore(b) - packageScore(a))
  const nextIdByLine = new Map()
  ranked.forEach((row, index) => {
    const current = packageByLine.get(normalizeKey(row.refined_line_label))
    nextIdByLine.set(normalizeKey(row.refined_line_label), current?.package_id || `${region.prefix}-pkg-${String(index + 1).padStart(2, '0')}`)
  })

  const packageRows = ranked.map((row, index) => {
    const key = normalizeKey(row.refined_line_label)
    const existing = packageByLine.get(key) ?? portfolioByLine.get(key) ?? {}
    const id = nextIdByLine.get(key)
    const members = membersByLine.get(row.refined_line_label) ?? []
    const clients = clientsByPackage.get(id) ?? []
    const profile = sectorProfiles[row.sector2] ?? sectorProfiles.M
    const pScore = packageScore(row)
    const eScore = executionScore(row)
    const pilotScore = pilotFeasibilityScore(row, clients)
    const bucket = priorityBucket(pScore, pilotScore)
    const maturityLabel = maturity(row, pScore, pilotScore)
    const urls = sourceUrls(row, members)
    const institutions = institutionBasis(row, existing)
    const boundary = [
      `Workflow 6 first-layer package built from CBS/KVK public-safe market evidence, OpenAlex/NWO/ROR capability refs, official institution signals, and PDOK/CBS geodata.`,
      `Public researcher refs are anonymized and company identities are not published.`,
      pScore < 64 || pilotScore < 58 ? 'This remains a partial validation claim until buyer, owner, IP/procurement, and interview gates are cleared.' : 'Investor use still requires named buyer, owner, IP/procurement, and interview validation.',
    ].join(' ')
    const researcherCount = numberValue(existing.researcher_count) || members.length || numberValue(row.science_evidence_count)

    return {
      ...existing,
      package_id: id,
      refined_line_label: row.refined_line_label,
      package_label: existing.package_label || `${region.province} ${profile.shortName} package`,
      grounded_service_direction: existing.grounded_service_direction || row.offer_line || profile.serviceDirection,
      grounded_product_direction: `${profile.productDirection}; ${row.international_investment_fit}/100 international fit; ${row.proof_feasibility_score}/100 proof feasibility.`,
      researcher_count: researcherCount,
      anchor_institutions: institutions,
      anchor_disciplines: existing.anchor_disciplines || row.official_category_mix || profile.shortName,
      anchor_topics: existing.anchor_topics || row.sector2_label,
      anchor_researchers: existing.anchor_researchers || members.slice(0, 3).map((member) => member.full_name).filter(Boolean).join('; '),
      anchor_works: existing.anchor_works || members.slice(0, 3).map((member) => member.notable_works).filter(Boolean).join('; '),
      evidence_boundary: boundary,
      line_evidence_status: `${row.score_tier} product line; ${maturityLabel}`,
      package_score: pScore,
      execution_score: eScore,
      pilot_feasibility_score: pilotScore,
      priority_bucket: bucket,
      package_maturity: maturityLabel,
      institution_basis: institutions,
      buyer_route: buyerRoute(row, clients),
      go_no_go_gate: evidenceGate(row, pScore, pilotScore),
      score_notes: `${row.score_notes} Workflow 6 package score is ${pScore}/100 and pilot feasibility is ${pilotScore}/100.`,
      source_urls: urls,
      generated_at: buildDate,
      priority_rank: index + 1,
      source_url_count: sourceUrlCount(urls),
      institution_count: splitList(institutions).length,
      member_count: members.length,
      clientRows: clients,
      sourceScore: row,
      profile,
    }
  })

  return { packageRows, nextIdByLine }
}

function updateMembers(region, members, packageRows) {
  const byLineMap = byLine(packageRows)
  const rows = members.map((member) => {
    const pack = byLineMap.get(normalizeKey(member.refined_line_label))
    return {
      ...member,
      package_id: member.package_id || pack?.package_id || '',
      package_label: member.package_label || pack?.package_label || '',
    }
  })
  writeCsv(regionFile(region, '04_csv_detail', 'grounded_capability_package_members'), [
    'package_id', 'refined_line_label', 'package_label', 'member_rank', 'full_name', 'institution_name', 'discipline', 'confidence_score', 'product_evidence', 'investigation_focus', 'notable_works', 'source_urls',
  ], rows)
}

function buildPriorityRows(packageRows) {
  return packageRows.slice(0, 4).map((pack, index) => {
    const row = pack.sourceScore
    return {
      priority_tier: `Top ${index + 1}`,
      priority_rank: index + 1,
      priority_bucket: pack.priority_bucket,
      package_id: pack.package_id,
      refined_line_label: pack.refined_line_label,
      package_label: pack.package_label,
      researcher_count: pack.researcher_count,
      selection_rationale: `${pack.package_score}/100 package score from ${row.investment_readiness_score}/100 investment readiness, ${row.proof_feasibility_score}/100 proof feasibility, ${row.company_candidate_score}/100 public-safe buyer route, and ${row.confidence_score}/100 confidence.`,
      pilot_client_profile: `${row.sector2_label}; ${row.public_safe_candidate_count || 0} public-safe target profiles; named entities pending KVK approval.`,
      pilot_municipalities: splitList(row.top_municipalities).slice(0, 5).join('; '),
      anchor_institutions: pack.anchor_institutions,
      anchor_disciplines: pack.anchor_disciplines,
      anchor_researchers: pack.anchor_researchers,
      anchor_topics: pack.anchor_topics,
      anchor_works: pack.anchor_works,
      grounded_service_direction: pack.grounded_service_direction,
      grounded_product_direction: pack.grounded_product_direction,
      evidence_boundary: pack.evidence_boundary,
      package_score: pack.package_score,
      execution_score: pack.execution_score,
      pilot_feasibility_score: pack.pilot_feasibility_score,
    }
  })
}

function buildPlanRows(packageRows) {
  return packageRows.map((pack) => {
    const row = pack.sourceScore
    const profile = pack.profile
    const institutions = splitList(pack.anchor_institutions)
    const clients = topClientProfiles(pack.clientRows)
    return {
      priority_bucket: pack.priority_bucket,
      package_id: pack.package_id,
      refined_line_label: pack.refined_line_label,
      package_label: pack.package_label,
      researcher_count: pack.researcher_count,
      lead_institution: institutions[0] || 'Lead institution to validate',
      support_institutions: institutions.slice(1, 4).join('; ') || 'Support institutions to validate',
      anchor_researchers: pack.anchor_researchers,
      anchor_disciplines: pack.anchor_disciplines,
      anchor_works: pack.anchor_works,
      member_urls_sample: splitList(pack.source_urls).slice(0, 4).join('; '),
      pilot_client_profile: clients.length ? clients.join('; ') : `${row.sector2_label} public-safe target profiles`,
      pilot_municipalities: splitList(row.top_municipalities).slice(0, 5).join('; '),
      budget_band_90d_mxn: budgetBand(row),
      vehicle_hint: row.strategic_vehicle,
      week_1_2_goal: `Freeze ${row.state_name} source table pack, package claim, and privacy boundary.`,
      week_3_4_goal: `Validate institution basis and public-safe buyer route for ${row.sector2_label}.`,
      week_5_8_goal: `Build the proof asset, investor memo, and evidence download for ${pack.refined_line_label}.`,
      week_9_13_goal: `Run sponsor validation and issue the package go/no-go decision.`,
      first_deliverable: profile.firstDeliverable,
      commercial_deliverable: profile.commercialDeliverable,
      technical_gate: profile.technicalGate,
      commercial_gate: profile.commercialGate,
      go_no_go_criterion: pack.go_no_go_gate,
      meeting_cadence: 'weekly investment board plus biweekly evidence review',
      main_risk: profile.risk,
      grounded_product_direction: pack.grounded_product_direction,
      evidence_boundary: pack.evidence_boundary,
      package_score: pack.package_score,
      pilot_feasibility_score: pack.pilot_feasibility_score,
      evidence_gate: evidenceGate(row, pack.package_score, pack.pilot_feasibility_score),
      source_boundary: row.source_boundary,
    }
  })
}

function buildBoardSummaries(packageRows) {
  return packageRows.map((pack) => {
    const row = pack.sourceScore
    const profiles = topClientProfiles(pack.clientRows)
    return {
      priority_bucket: pack.priority_bucket,
      package_id: pack.package_id,
      package_label: pack.package_label,
      refined_line_label: pack.refined_line_label,
      package_owner: 'investment lead',
      technical_owner: 'data and science lead',
      commercial_owner: 'buyer validation lead',
      operations_owner: 'program lead',
      qa_owner: 'evidence QA lead',
      client_owner: 'public-safe target-profile lead',
      pmo_owner: 'PMO',
      pilot_client_profile: profiles.join('; ') || `${row.sector2_label} public-safe target profiles`,
      pilot_municipalities: splitList(row.top_municipalities).slice(0, 5).join('; '),
      day_45_checkpoint: 'source pack, institution basis, and buyer-route hypothesis validated',
      day_90_deliverable: 'pilot-ready investor memo, evidence table, and go/no-go recommendation',
      day_90_decision: pack.priority_bucket === 'A' ? 'advance if validation gates clear' : pack.priority_bucket === 'B' ? 'validate or rescope' : 'curate before investor promotion',
      main_risk: pack.profile.risk,
      meeting_cadence: 'weekly',
      package_score: pack.package_score,
      pilot_feasibility_score: pack.pilot_feasibility_score,
    }
  })
}

function buildNamedSummaries(region, packageRows) {
  return packageRows.map((pack, index) => {
    const institutions = splitList(pack.anchor_institutions)
    const clients = topClientProfiles(pack.clientRows)
    return {
      priority_bucket: pack.priority_bucket,
      package_id: pack.package_id,
      package_label: pack.package_label,
      refined_line_label: pack.refined_line_label,
      package_owner_name: ownerRef(region, index + 1, 'PKG'),
      technical_owner_name: ownerRef(region, index + 1, 'DATA'),
      commercial_owner_name: ownerRef(region, index + 1, 'COM'),
      operations_owner_name: ownerRef(region, index + 1, 'OPS'),
      qa_owner_name: ownerRef(region, index + 1, 'QA'),
      lead_institution: institutions[0] || 'Institution to validate',
      support_institutions: institutions.slice(1, 4).join('; ') || 'Support institutions to validate',
      pilot_client_1: clients[0] || 'Public-safe target profile to validate',
      pilot_client_2: clients[1] || 'Public-safe target profile to validate',
      pilot_client_3: clients[2] || 'Public-safe target profile to validate',
      pilot_municipalities: splitList(pack.sourceScore.top_municipalities).slice(0, 5).join('; '),
      assignment_note: 'Owner refs and pilot clients are anonymized public-safe placeholders; no personal names, KVK numbers, addresses, phones, emails, or websites are published.',
      day_90_decision: pack.go_no_go_gate,
      package_score: pack.package_score,
      pilot_feasibility_score: pack.pilot_feasibility_score,
    }
  })
}

function buildWeeklyRows(region, packageRows) {
  const weekly = []
  const named = []
  packageRows.forEach((pack, packageIndex) => {
    for (let week = 1; week <= 13; week += 1) {
      const stage = weeklyStage(week)
      const row = {
        package_id: pack.package_id,
        package_label: pack.package_label,
        week,
        stage,
        weekly_goal: weeklyGoal(stage, pack, pack.profile),
        owner_role: ownerRole(stage),
        required_meeting: stage === 'pilot' ? 'weekly board plus sponsor validation' : 'weekly investment board',
        exit_criteria: stage === 'decision' ? pack.go_no_go_gate : 'evidence owner, buyer route, and next gate are explicit',
        technical_owner: 'data and science lead',
        commercial_owner: 'buyer validation lead',
        operations_owner: 'program lead',
        qa_owner: 'evidence QA lead',
        client_owner: 'public-safe target-profile lead',
        pmo_owner: 'PMO',
        priority_bucket: pack.priority_bucket,
        package_score: pack.package_score,
      }
      weekly.push(row)
      named.push({
        ...row,
        package_owner_name: ownerRef(region, packageIndex + 1, 'PKG'),
        technical_owner_name: ownerRef(region, packageIndex + 1, 'DATA'),
        commercial_owner_name: ownerRef(region, packageIndex + 1, 'COM'),
        operations_owner_name: ownerRef(region, packageIndex + 1, 'OPS'),
        qa_owner_name: ownerRef(region, packageIndex + 1, 'QA'),
      })
    }
  })
  return { weekly, named }
}

function buildPriorityExecutionRows(packageRows) {
  return packageRows.map((pack, index) => {
    const row = pack.sourceScore
    return {
      priority_tier: `Tier ${index + 1}`,
      refined_line_label: pack.refined_line_label,
      execution_thesis: `${pack.package_label} has a ${pack.package_score}/100 package score and ${pack.pilot_feasibility_score}/100 pilot feasibility. It should be operated as a gated science-investment package, not a generic sector dashboard.`,
      recommended_vehicle: row.strategic_vehicle,
      lead_institution: splitList(pack.anchor_institutions)[0] || 'Lead institution to validate',
      target_clients: buyerRoute(row, pack.clientRows),
      budget_band_mxn: row.capex_band_mxn,
      first_90d_move: `Run the Workflow 6 board: source freeze, institution validation, buyer-route validation, proof asset, and go/no-go memo.`,
      commercial_gate: pack.profile.commercialGate,
      technical_gate: pack.profile.technicalGate,
      risk_focus: pack.profile.risk,
      score: pack.execution_score,
      priority_rank: index + 1,
      priority_bucket: pack.priority_bucket,
      package_id: pack.package_id,
      package_score: pack.package_score,
      pilot_feasibility_score: pack.pilot_feasibility_score,
      prospective_readiness: row.investment_readiness_score,
      capex_band_mxn: row.capex_band_mxn,
      opex_annual_band_mxn: row.opex_annual_band_mxn,
      pilot_municipalities: splitList(row.top_municipalities).slice(0, 5).join('; '),
      main_gap_pressure: row.lowest_scoring_component,
      official_evidence_mix: row.official_category_mix,
      source_boundary: row.source_boundary,
    }
  })
}

function buildFichas(packageRows) {
  return packageRows.map((pack, index) => {
    const row = pack.sourceScore
    const qGoals = {
      q1_goal: 'Freeze source tables, claim boundary, and owner map.',
      q2_goal: 'Validate institution basis and public-safe target profiles.',
      q3_goal: 'Build proof asset, data appendix, and package economics.',
      q4_goal: 'Run sponsor interviews and update go/no-go gate.',
      q5_goal: 'Prepare controlled pilot scope and data-governance checklist.',
      q6_goal: 'Decide whether the package can enter named-company validation.',
      q7_goal: 'Prepare investor memo and public evidence download.',
      q8_goal: 'Advance, rescope, or hold based on validation evidence.',
      q1_budget_share: 0.12,
      q2_budget_share: 0.12,
      q3_budget_share: 0.16,
      q4_budget_share: 0.16,
      q5_budget_share: 0.12,
      q6_budget_share: 0.12,
      q7_budget_share: 0.1,
      q8_budget_share: 0.1,
    }
    return {
      priority_tier: `Tier ${index + 1}`,
      refined_line_label: pack.refined_line_label,
      ficha_title: `${pack.package_label} execution card`,
      problem: `International investors need proof that ${row.state_name} ${row.sector2_label} demand can be converted into a grounded science package.`,
      solution: `Operate a 90-day evidence board with institution basis, public-safe buyer route, source downloads, and explicit go/no-go gates.`,
      buyer: row.sector2_label,
      proof_asset: 'downloadable package score table, pilot feasibility table, evidence memo, and 13-week board',
      first_meeting: `evidence and buyer-route validation workshop in ${splitList(row.top_municipalities)[0] || row.state_name}`,
      first_deliverable: pack.profile.firstDeliverable,
      go_no_go_criterion: pack.go_no_go_gate,
      lead_institution: splitList(pack.anchor_institutions)[0] || 'Lead institution to validate',
      support_institutions: splitList(pack.anchor_institutions).slice(1, 4).join('; '),
      target_clients: buyerRoute(row, pack.clientRows),
      pilot_municipalities: splitList(row.top_municipalities).slice(0, 5).join('; '),
      package_id: pack.package_id,
      package_score: pack.package_score,
      pilot_feasibility_score: pack.pilot_feasibility_score,
      ...qGoals,
    }
  })
}

function buildPublicTables(region, packageRows, members) {
  const publicRows = packageRows.map((pack) => {
    const { clientRows: _clientRows, sourceScore: _sourceScore, profile: _profile, priority_rank: _priorityRank, source_url_count: _sourceUrlCount, institution_count: _institutionCount, member_count: _memberCount, ...row } = pack
    return row
  })
  writeCsv(regionFile(region, '03_csv_core', 'grounded_capability_packages'), packageHeaders, publicRows)
  writeCsv(regionFile(region, '03_csv_core', 'grounded_package_priority_top4'), priorityHeaders, buildPriorityRows(packageRows))
  writeCsv(regionFile(region, '03_csv_core', 'grounded_package_90d_plans'), planHeaders, buildPlanRows(packageRows))
  writeCsv(regionFile(region, '03_csv_core', 'grounded_package_weekly_board_summary'), boardSummaryHeaders, buildBoardSummaries(packageRows))
  writeCsv(regionFile(region, '03_csv_core', 'grounded_package_named_summary'), namedSummaryHeaders, buildNamedSummaries(region, packageRows))

  const { weekly, named } = buildWeeklyRows(region, packageRows)
  writeCsv(regionFile(region, '04_csv_detail', 'grounded_package_weekly_board'), weeklyHeaders, weekly)
  writeCsv(regionFile(region, '04_csv_detail', 'grounded_package_named_weekly_board'), namedWeeklyHeaders, named)

  const portfolioRows = packageRows.map((pack) => ({
    package_id: pack.package_id,
    refined_line_label: pack.refined_line_label,
    package_label: pack.package_label,
    researcher_count: pack.researcher_count,
    anchor_institutions: pack.anchor_institutions,
    anchor_disciplines: pack.anchor_disciplines,
    anchor_researchers: pack.anchor_researchers,
    grounded_product_direction: pack.grounded_product_direction,
    evidence_boundary: pack.evidence_boundary,
    package_score: pack.package_score,
    execution_score: pack.execution_score,
    priority_bucket: pack.priority_bucket,
    package_maturity: pack.package_maturity,
  }))
  writeCsv(regionFile(region, '04_csv_detail', 'grounded_package_portfolio'), portfolioHeaders, portfolioRows)
  updateMembers(region, members, packageRows)
  writeCsv(regionFile(region, '03_csv_core', 'priority_line_execution_portfolio'), [
    'priority_tier', 'refined_line_label', 'execution_thesis', 'recommended_vehicle', 'lead_institution', 'target_clients', 'budget_band_mxn', 'first_90d_move', 'commercial_gate', 'technical_gate', 'risk_focus', 'score', 'priority_rank', 'priority_bucket', 'package_id', 'package_score', 'pilot_feasibility_score', 'prospective_readiness', 'capex_band_mxn', 'opex_annual_band_mxn', 'pilot_municipalities', 'main_gap_pressure', 'official_evidence_mix', 'source_boundary',
  ], buildPriorityExecutionRows(packageRows))
  writeCsv(regionFile(region, '03_csv_core', 'priority_line_execution_fichas'), [
    'priority_tier', 'refined_line_label', 'ficha_title', 'problem', 'solution', 'buyer', 'proof_asset', 'first_meeting', 'first_deliverable', 'go_no_go_criterion', 'lead_institution', 'support_institutions', 'target_clients', 'pilot_municipalities', 'package_id', 'package_score', 'pilot_feasibility_score', 'q1_goal', 'q1_budget_share', 'q2_goal', 'q2_budget_share', 'q3_goal', 'q3_budget_share', 'q4_goal', 'q4_budget_share', 'q5_goal', 'q5_budget_share', 'q6_goal', 'q6_budget_share', 'q7_goal', 'q7_budget_share', 'q8_goal', 'q8_budget_share',
  ], buildFichas(packageRows))
  updateManifest(region)
}

function buildScoringRows(packageRows) {
  return packageRows.map((pack) => {
    const row = pack.sourceScore
    return {
      country: row.country || 'Netherlands',
      state_code: row.state_code,
      state_name: row.state_name,
      package_id: pack.package_id,
      package_label: pack.package_label,
      sector2: row.sector2,
      sector2_label: row.sector2_label,
      refined_line_label: row.refined_line_label,
      package_score: pack.package_score,
      execution_score: pack.execution_score,
      pilot_feasibility_score: pack.pilot_feasibility_score,
      priority_rank: pack.priority_rank,
      priority_bucket: pack.priority_bucket,
      package_maturity: pack.package_maturity,
      market_entry_score: row.market_entry_score,
      science_readiness_score: row.science_readiness_score,
      institution_signal_score: row.institution_signal_score,
      company_candidate_score: row.company_candidate_score,
      geodata_quality_score: row.geodata_quality_score,
      investment_readiness_score: row.investment_readiness_score,
      proof_feasibility_score: row.proof_feasibility_score,
      international_investment_fit: row.international_investment_fit,
      confidence_score: row.confidence_score,
      public_safe_candidate_count: row.public_safe_candidate_count,
      member_count: pack.member_count,
      source_url_count: pack.source_url_count,
      institution_count: pack.institution_count,
      go_no_go_gate: pack.go_no_go_gate,
      evidence_boundary: pack.evidence_boundary,
      source_urls: pack.source_urls,
      generated_at: buildDate,
    }
  })
}

function buildPilotScoreRows(packageRows) {
  return packageRows.map((pack) => {
    const row = pack.sourceScore
    const published = pack.clientRows.length
    const buyerRouteScore = round(numberValue(row.company_candidate_score) * 0.75 + Math.min(20, published * 5))
    const institutionBasisScore = round(numberValue(row.institution_signal_score) * 0.68 + Math.min(32, pack.institution_count * 5))
    const evidenceDepthScore = round(numberValue(row.confidence_score) * 0.42 + Math.min(30, pack.source_url_count * 3) + Math.min(28, pack.member_count * 4))
    const executionGateScore = round(pack.execution_score * 0.72 + pack.pilot_feasibility_score * 0.28)
    const decision = pack.pilot_feasibility_score >= 70
      ? 'advance to controlled pilot validation'
      : pack.pilot_feasibility_score >= 58
        ? 'validate buyer and owner route first'
        : pack.pilot_feasibility_score >= 45
          ? 'curate evidence before pilot'
          : 'hold until source gaps are fixed'
    return {
      country: row.country || 'Netherlands',
      state_code: row.state_code,
      state_name: row.state_name,
      package_id: pack.package_id,
      package_label: pack.package_label,
      refined_line_label: row.refined_line_label,
      sector2: row.sector2,
      sector2_label: row.sector2_label,
      pilot_feasibility_score: pack.pilot_feasibility_score,
      buyer_route_score: buyerRouteScore,
      institution_basis_score: institutionBasisScore,
      evidence_depth_score: evidenceDepthScore,
      execution_gate_score: executionGateScore,
      public_safe_candidate_count: row.public_safe_candidate_count,
      published_target_profile_count: published,
      top_municipalities: row.top_municipalities,
      pilot_decision: decision,
      buyer_route: pack.buyer_route,
      privacy_boundary: 'Public rows do not publish company names, KVK numbers, full addresses, phone, email, websites, or personal names.',
      generated_at: buildDate,
    }
  })
}

function main() {
  if (!fs.existsSync(productScoresFile)) {
    throw new Error(`Missing product-line scores: ${productScoresFile}. Run npm run ingest:nl:product-lines first.`)
  }
  fs.mkdirSync(scoringDir, { recursive: true })
  const productScores = readCsv(productScoresFile).records
  const allPackageScores = []
  const allPilotScores = []

  regions.forEach((region) => {
    const stateScores = productScores.filter((row) => row.state_code === region.code)
    if (!stateScores.length) return
    const existingPackages = readCsv(regionFile(region, '03_csv_core', 'grounded_capability_packages')).records
    const members = readCsv(regionFile(region, '04_csv_detail', 'grounded_capability_package_members')).records
    const portfolio = readCsv(regionFile(region, '04_csv_detail', 'grounded_package_portfolio')).records
    const clients = readCsv(regionFile(region, '03_csv_core', 'grounded_package_pilot_clients_concrete')).records
    const { packageRows } = buildPackageRows(region, stateScores, existingPackages, members, portfolio, clients)

    buildPublicTables(region, packageRows, members)
    allPackageScores.push(...buildScoringRows(packageRows))
    allPilotScores.push(...buildPilotScoreRows(packageRows))

    const bucketCounts = packageRows.reduce((counts, row) => {
      counts[row.priority_bucket] = (counts[row.priority_bucket] ?? 0) + 1
      return counts
    }, {})
    console.log(`${region.province}: ${packageRows.length} packages; buckets ${Object.entries(bucketCounts).map(([key, value]) => `${key}=${value}`).join(', ')}`)
  })

  writeCsv(packageScoresFile, packageScoreHeaders, allPackageScores)
  writeCsv(pilotScoresFile, pilotScoreHeaders, allPilotScores)

  const allBuckets = allPackageScores.reduce((counts, row) => {
    counts[row.priority_bucket] = (counts[row.priority_bucket] ?? 0) + 1
    return counts
  }, {})
  console.log(`Prepared ${allPackageScores.length} NL grounded package scores`)
  console.log(`Prepared ${allPilotScores.length} NL pilot feasibility scores`)
  console.log(`Bucket counts: ${Object.entries(allBuckets).map(([key, value]) => `${key}=${value}`).join(', ')}`)
}

main()
