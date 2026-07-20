import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { spawnSync } from 'node:child_process'

const appRoot = process.cwd()
const reportRoot = path.join(appRoot, 'public/reports')
const workingRoot = path.resolve(process.env.NL_ENRICHMENT_ROOT || path.join(appRoot, 'working-data'))
const deliverablesRoot = path.resolve(process.env.NL_DELIVERABLE_ROOT || path.join(appRoot, 'outputs', 'client-deliverables'))
const qualityRoot = path.join(workingRoot, '06_quality_reports')
const buildDate = new Date().toISOString().slice(0, 10)
const logoPath = path.join(appRoot, 'src/assets/brand/hadox-research-labs-lockup.png')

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

const editorialReports = [
  { id: 'investment-thesis', title: 'Investment Thesis', builder: buildInvestmentThesis },
  { id: 'market-intelligence', title: 'Market Intelligence', builder: buildMarketIntelligence },
  { id: 'science-capacity', title: 'Science Capacity', builder: buildScienceCapacity },
  { id: 'product-line-industrialization', title: 'Product-Line Industrialization', builder: buildProductLines },
  { id: 'line-prospective-roadmap', title: 'Line Prospective Roadmap', builder: buildRoadmap },
  { id: 'priority-execution', title: 'Priority Execution', builder: buildPriorityExecution },
  { id: 'grounded-capability-packages', title: 'Grounded Capability Packages', builder: buildGroundedPackages },
  { id: 'ninety-day-board', title: '90-Day Board', builder: buildNinetyDayBoard },
  { id: 'pilot-client-targets', title: 'Pilot Client Targets', builder: buildPilotClients },
]

function cleanText(value) {
  return String(value ?? '')
    .replace(/&amp;/g, 'and')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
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
  const lines = [
    headers.join(','),
    ...rows.map((row) => headers.map((header) => csvEscape(row[header])).join(',')),
  ]
  fs.writeFileSync(file, `${lines.join('\n')}\n`)
}

function writeText(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, text.endsWith('\n') ? text : `${text}\n`)
}

function numberValue(value) {
  const number = Number(String(value ?? '').replace(/[^0-9.-]/g, ''))
  return Number.isFinite(number) ? number : 0
}

function formatNumber(value) {
  return Math.round(numberValue(value)).toLocaleString('en-US')
}

function formatScore(value) {
  return `${Math.round(numberValue(value))}/100`
}

function splitList(value, limit = 8) {
  return String(value ?? '')
    .split(';')
    .map((item) => cleanText(item))
    .filter(Boolean)
    .slice(0, limit)
}

function first(rows, fallback = {}) {
  return rows[0] ?? fallback
}

function sum(rows, field) {
  return rows.reduce((total, row) => total + numberValue(row[field]), 0)
}

function average(rows, field) {
  const values = rows.map((row) => numberValue(row[field])).filter((value) => value > 0)
  if (!values.length) return 0
  return Math.round(values.reduce((total, value) => total + value, 0) / values.length)
}

function topRows(rows, field, limit = 5) {
  return [...rows].sort((a, b) => numberValue(b[field]) - numberValue(a[field])).slice(0, limit)
}

function countUnique(rows, field) {
  return new Set(rows.map((row) => cleanText(row[field])).filter(Boolean)).size
}

function municipalityDemandBullet(row) {
  const population = numberValue(row.population)
  const addressDensity = numberValue(row.address_density)
  const populationText = population > 0 ? `, population ${formatNumber(population)}` : ''
  const densityText = addressDensity > 0 ? `, address-density proxy ${formatNumber(addressDensity)}` : ''
  return `- ${cleanText(row.municipality_name)}: ${formatNumber(row.establishments)} establishments${populationText}${densityText}.`
}

function companySegmentBullet(row) {
  const sizeLabel = cleanText(row.size_label) || 'all size classes'
  const estimate = numberValue(row.estimated_regional_establishments)
  const status = cleanText(row.company_discovery_status) || 'aggregate official prior'
  return `- ${cleanText(row.sector2_label)} / ${sizeLabel}: estimated ${formatNumber(estimate)} regional establishments from CBS aggregate priors. Evidence status: ${status}.`
}

function reportFile(region, section, table) {
  return path.join(reportRoot, region.slug, section, `${region.prefix}_${table}.csv`)
}

function readRegionTables(region) {
  const core = '03_csv_core'
  const detail = '04_csv_detail'
  return {
    sector: readCsv(reportFile(region, core, 'sector_summary')).records,
    municipality: readCsv(reportFile(region, core, 'municipality_summary')).records,
    offer: readCsv(reportFile(region, core, 'offer_line_summary')).records,
    vehicle: readCsv(reportFile(region, core, 'strategic_vehicle_summary')).records,
    line: readCsv(reportFile(region, core, 'line_operating_prospective')).records,
    roadmap: readCsv(reportFile(region, core, 'line_financial_roadmap')).records,
    priority: readCsv(reportFile(region, core, 'priority_line_execution_portfolio')).records,
    fichas: readCsv(reportFile(region, core, 'priority_line_execution_fichas')).records,
    packages: readCsv(reportFile(region, core, 'grounded_capability_packages')).records,
    priorityTop: readCsv(reportFile(region, core, 'grounded_package_priority_top4')).records,
    plans: readCsv(reportFile(region, core, 'grounded_package_90d_plans')).records,
    weeklySummary: readCsv(reportFile(region, core, 'grounded_package_weekly_board_summary')).records,
    namedSummary: readCsv(reportFile(region, core, 'grounded_package_named_summary')).records,
    clients: readCsv(reportFile(region, core, 'grounded_package_pilot_clients_concrete')).records,
    marketSegments: readCsv(reportFile(region, core, 'market_company_segments')).records,
    graph: readCsv(reportFile(region, detail, 'opportunity_graph')).records,
    researchers: readCsv(reportFile(region, detail, 'researcher_product_intelligence_clean')).records,
    outputs: readCsv(reportFile(region, detail, 'researcher_external_outputs_clean')).records,
    resolution: readCsv(reportFile(region, detail, 'researcher_resolution_status')).records,
    official: readCsv(reportFile(region, detail, 'official_signal_assessment')).records,
    members: readCsv(reportFile(region, detail, 'grounded_capability_package_members')).records,
    weekly: readCsv(reportFile(region, detail, 'grounded_package_weekly_board')).records,
    refined: readCsv(reportFile(region, detail, 'refined_line_match_enriched')).records,
  }
}

function isApprovedNamedCompany(row) {
  const combined = `${cleanText(row.public_identity_status)} ${cleanText(row.company_evidence_status)} ${cleanText(row.kvk_workflow_status)}`.toLowerCase()
  if (
    combined.includes('not a legal entity') ||
    combined.includes('aggregate target profile') ||
    combined.includes('public-safe target') ||
    combined.includes('pending')
  ) {
    return false
  }
  return combined.includes('approved named') || combined.includes('approved legal entity') || combined.includes('named legal entity')
}

function buildContext(region, tables) {
  const sectors = topRows(tables.sector, 'establishments', 8)
  const municipalities = topRows(tables.municipality, 'establishments', 8)
  const lines = topRows(tables.line, 'investment_readiness_score', 8)
  const packages = topRows(tables.packages, 'package_score', 8)
  const plans = topRows(tables.plans, 'package_score', 8)
  const priorityRows = topRows(tables.priority, 'score', 8)
  const researchers = topRows(tables.researchers, 'confidence_score', 8)
  const official = topRows(tables.official, 'institution_signal_score', 8)
  return {
    region,
    tables,
    sectors,
    municipalities,
    lines,
    packages,
    plans,
    priorityRows,
    researchers,
    official,
    topSector: first(sectors),
    topMunicipality: first(municipalities),
    topLine: first(lines),
    topPackage: first(packages),
    totalEstablishments: sum(tables.sector, 'establishments'),
    publicSafeProfiles: tables.clients.length,
    namedCompanies: tables.clients.filter(isApprovedNamedCompany).length,
    avgInvestment: average(tables.line, 'investment_readiness_score'),
    avgScience: average(tables.line, 'science_readiness_score'),
    avgInstitution: average(tables.line, 'institution_signal_score'),
    avgPackage: average(tables.packages, 'package_score'),
    avgPilot: average(tables.packages, 'pilot_feasibility_score'),
    capabilityRefs: tables.researchers.length,
    outputRefs: tables.outputs.length,
    officialSignals: sum(tables.official, 'official_signal_count') || tables.official.length,
    institutions: countUnique(tables.researchers, 'institution_name') || countUnique(tables.official, 'lead_institution'),
    weeklyRows: tables.weekly.length,
  }
}

function noteHeader(title, context) {
  return [
    `# ${context.region.province} - ${title}`,
    '',
    `Generated: ${buildDate}`,
    '',
    `Province code: ${context.region.code}`,
    '',
  ].join('\n')
}

function evidenceBoundary(context) {
  return [
    '## Evidence Boundary',
    '',
    `This report is a public-safe investment intelligence artifact for ${context.region.province}. It combines official CBS aggregate market counts, CBS/PDOK geography, OpenAlex/NWO/ROR science evidence, official institution and ecosystem pages, and public-safe KVK target profiles. It does not publish personal researcher names, company legal names, KVK numbers, addresses, emails, phone numbers, owner names, or private contacts.`,
    '',
    `The current named-company gate remains closed: ${context.namedCompanies} approved named companies are available and ${context.publicSafeProfiles} public-safe target profiles are published. Full investor diligence still requires named buyer approval, institution owner interviews, patent/procurement evidence, and investment ticket validation.`,
  ].join('\n')
}

function lineBullet(row) {
  return `- ${cleanText(row.refined_line_label)}: investment ${formatScore(row.investment_readiness_score)}, proof ${formatScore(row.proof_feasibility_score)}, science ${formatScore(row.science_readiness_score)}, institution ${formatScore(row.institution_signal_score)}, tier ${cleanText(row.score_tier) || 'review'}.`
}

function packageBullet(row) {
  return `- ${cleanText(row.package_label)}: package ${formatScore(row.package_score)}, pilot ${formatScore(row.pilot_feasibility_score)}, bucket ${cleanText(row.priority_bucket) || 'review'}, maturity ${cleanText(row.package_maturity) || 'pending'}.`
}

function buildInvestmentThesis(context) {
  const { region, tables, topSector, topMunicipality, topLine, topPackage } = context
  const body = [
    noteHeader('Investment Thesis and Province Summary', context),
    '## Executive Reading',
    '',
    `${region.province} currently reads as a public-safe investor discovery province, not a completed diligence case. The evidence base is broad enough to tell an investment story: ${formatNumber(context.totalEstablishments)} selected-sector establishments, ${tables.line.length} scored product lines, ${tables.packages.length} grounded packages, ${context.capabilityRefs} public capability refs, and ${context.publicSafeProfiles} public-safe pilot target profiles. The strongest near-term thesis is ${cleanText(topLine.refined_line_label) || 'the leading product line'}, anchored by ${cleanText(topPackage.package_label) || 'the leading package'}.`,
    '',
    'The province should not be pitched as a list of generic opportunities. It should be pitched as a controlled evidence portfolio where market demand, science capacity, institutional support, and execution gates are visible at the same time. The strongest sector by establishment base is ' +
      `${cleanText(topSector.sector2_label)} with ${formatNumber(topSector.establishments)} establishments, while the strongest municipality signal is ${cleanText(topMunicipality.municipality_name)} with ${formatNumber(topMunicipality.establishments)} establishments.`,
    '',
    '## KPI Snapshot',
    '',
    `- Selected establishment base: ${formatNumber(context.totalEstablishments)}`,
    `- Average investment readiness: ${formatScore(context.avgInvestment)}`,
    `- Average science readiness: ${formatScore(context.avgScience)}`,
    `- Average institution signal: ${formatScore(context.avgInstitution)}`,
    `- Average package score: ${formatScore(context.avgPackage)}`,
    `- Average pilot feasibility: ${formatScore(context.avgPilot)}`,
    `- Public-safe target profiles: ${context.publicSafeProfiles}`,
    `- Approved named companies: ${context.namedCompanies}`,
    '',
    '## Investable Lines',
    '',
    ...context.lines.slice(0, 6).map(lineBullet),
    '',
    '## Package Thesis',
    '',
    ...context.packages.slice(0, 6).map(packageBullet),
    '',
    '## How An Investor Should Read This',
    '',
    `The immediate use of this package is investor discovery. The next decision is not whether ${region.province} has activity; it does. The decision is where a controlled proof can be built without overstating evidence. Lines in the advance tier can enter sponsor interviews. Lines in the validate tier need an owner and a buyer route before being presented as a near-term product. Watchlist or downgraded lines should remain visible, but they should not drive outreach.`,
    '',
    'The strongest story is where three conditions overlap: market density in named municipalities, public science or institution evidence, and a package with a 90-day go/no-go path. The current open gap is not dashboarding; it is validation. That means the next work should focus on named buyer approval, owner interviews, patent/procurement signals, and investment ticket sizing.',
    '',
    evidenceBoundary(context),
  ]
  return body.join('\n')
}

function buildMarketIntelligence(context) {
  const { region, topSector, topMunicipality } = context
  const segmentRows = topRows(context.tables.marketSegments, 'estimated_regional_establishments', 8)
  return [
    noteHeader('Market Intelligence and Demand Concentration', context),
    '## Executive Reading',
    '',
    `${region.province} has enough official aggregate market evidence to support a market-entry story. The largest sector is ${cleanText(topSector.sector2_label)} with ${formatNumber(topSector.establishments)} establishments. The top municipality is ${cleanText(topMunicipality.municipality_name)}, which matters because the first pilot motion should be geographically narrow, not province-wide.`,
    '',
    'The key distinction is that the market layer is official and aggregate. It is strong for demand sizing, municipal concentration, size-segment modelling, and product-line targeting. It is not yet a named-client list. That boundary is important because it keeps the platform credible for international investors and avoids presenting unapproved company identities as proof clients.',
    '',
    '## Sector Concentration',
    '',
    ...context.sectors.slice(0, 8).map((row) => `- ${cleanText(row.sector2_label)}: ${formatNumber(row.establishments)} establishments across ${cleanText(row.distinct_municipalities) || 'available'} municipalities. Top municipalities: ${cleanText(row.top_municipalities) || 'pending'}.`),
    '',
    '## Municipal Demand Anchors',
    '',
    ...context.municipalities.slice(0, 8).map(municipalityDemandBullet),
    '',
    '## Company-Size Reading',
    '',
    ...(segmentRows.length
      ? segmentRows.map(companySegmentBullet)
      : ['- Company-size segmentation is not available in this package; use sector and municipality concentration only.']),
    '',
    '## Market Entry Implication',
    '',
    `The market-entry path should be built around concentrated demand clusters. For ${region.province}, the first screen should filter by sector, municipality, package, and company-size model. The output should be a shortlist of target profiles, not a table of names. The commercial claim should be: "there is enough aggregate demand to justify a named-buyer validation branch."`,
    '',
    evidenceBoundary(context),
  ].join('\n')
}

function buildScienceCapacity(context) {
  const topInstitutions = Object.entries(
    context.tables.researchers.reduce((acc, row) => {
      const key = cleanText(row.institution_name) || 'Unspecified institution'
      acc[key] = (acc[key] || 0) + 1
      return acc
    }, {}),
  ).sort((a, b) => b[1] - a[1]).slice(0, 8)

  return [
    noteHeader('Science Capacity and Institution Evidence', context),
    '## Executive Reading',
    '',
    `${context.region.province} has ${context.capabilityRefs} public capability refs and ${context.outputRefs} public output refs in the current science layer. These are not personal researcher profiles; they are anonymized public capability references backed by OpenAlex works, NWO project metadata, ROR/OpenAlex institution matching, and official institution or ecosystem pages.`,
    '',
    `Average science readiness across product lines is ${formatScore(context.avgScience)}. The current institution layer includes ${context.institutions} distinct institution signals and ${context.officialSignals} counted official signal points. This is enough to describe capability density, but not enough to claim named owners or commercial readiness without interviews.`,
    '',
    '## Strongest Capability Refs',
    '',
    ...context.researchers.slice(0, 8).map((row) => `- ${cleanText(row.full_name)} at ${cleanText(row.institution_name)}: ${cleanText(row.discipline)}, confidence ${formatScore(row.confidence_score)}, evidence ${cleanText(row.product_evidence) || 'public evidence available'}.`),
    '',
    '## Institution Concentration',
    '',
    ...topInstitutions.map(([institution, count]) => `- ${institution}: ${count} public capability refs.`),
    '',
    '## Official Institution Signals',
    '',
    ...context.official.slice(0, 8).map((row) => `- ${cleanText(row.refined_line_label)}: lead signal ${cleanText(row.lead_institution) || cleanText(row.top_institution)}, signal score ${formatScore(row.institution_signal_score)}, categories ${cleanText(row.official_category_mix) || cleanText(row.signal_categories)}.`),
    '',
    '## Strategic Meaning',
    '',
    'The science layer should be used to identify productizable capability, not to publish a researcher directory. A strong line needs more than works or grants. It needs a repeatable service direction, an institution basis, a buyer route, and a go/no-go gate. Current public capability refs are sufficient for investor discovery and package design; they are not sufficient for staffing, owner assignment, or commercialization claims.',
    '',
    evidenceBoundary(context),
  ].join('\n')
}

function buildProductLines(context) {
  return [
    noteHeader('Product-Line Industrialization', context),
    '## Executive Reading',
    '',
    `${context.region.province} has ${context.tables.line.length} scored product lines. The strongest line is ${cleanText(context.topLine.refined_line_label)}, with investment readiness ${formatScore(context.topLine.investment_readiness_score)}, proof feasibility ${formatScore(context.topLine.proof_feasibility_score)}, science readiness ${formatScore(context.topLine.science_readiness_score)}, and international fit ${formatScore(context.topLine.international_investment_fit)}.`,
    '',
    'The product-line layer is where the platform stops being a dashboard and starts acting like an investment thesis engine. It converts market demand, science evidence, institution signals, public-safe company profiles, and geodata quality into ranked line decisions. The line score is not a final recommendation; it is a disciplined way to decide what enters a pilot conversation.',
    '',
    '## Product-Line Portfolio',
    '',
    ...context.lines.slice(0, 8).map((row) => [
      `- ${cleanText(row.refined_line_label)}: tier ${cleanText(row.score_tier) || 'review'}, market ${formatScore(row.market_entry_score)}, science ${formatScore(row.science_readiness_score)}, institution ${formatScore(row.institution_signal_score)}, company ${formatScore(row.company_candidate_score)}, investment ${formatScore(row.investment_readiness_score)}, proof ${formatScore(row.proof_feasibility_score)}.`,
      `  Vehicle: ${cleanText(row.recommended_vehicle) || 'pending'}. Action: ${cleanText(row.weak_line_action) || 'validate with owner and buyer route'}.`,
    ].join('\n')),
    '',
    '## Interpretation',
    '',
    'Advance-tier lines should be prepared as investor discovery briefs. Validate-tier lines should receive a 90-day owner and buyer validation plan. Watchlist lines should stay visible as future options, but should not be allowed to inflate the province story. This discipline is the main difference between an evidence platform and a generic regional brochure.',
    '',
    '## Industrialization Rule',
    '',
    'A product line becomes investable only when it has a service direction, a buyer route, an institution basis, and a defined proof asset. If any of those four pieces are missing, the correct output is a validation task, not a commercial claim.',
    '',
    evidenceBoundary(context),
  ].join('\n')
}

function buildRoadmap(context) {
  const phases = context.tables.roadmap.slice(0, 12)
  return [
    noteHeader('Prospective Roadmap and Investment Timing', context),
    '## Executive Reading',
    '',
    `The roadmap layer translates the line portfolio into timing, budget bands, operating model, and risk focus. For ${context.region.province}, the strongest roadmap anchor is ${cleanText(context.topLine.refined_line_label)}, currently attached to ${cleanText(context.topLine.recommended_vehicle) || 'a validation vehicle'}.`,
    '',
    'This report should be read as a staged execution model. It is not yet an investment memorandum with final ticket sizes. Budget bands and time-to-revenue estimates are planning estimates until a package owner, buyer route, procurement/IP evidence, and delivery path are validated.',
    '',
    '## Roadmap Signals',
    '',
    ...phases.map((row) => `- ${cleanText(row.refined_line_label)} / ${cleanText(row.phase_label) || cleanText(row.roadmap_phase) || 'phase'}: vehicle ${cleanText(row.recommended_vehicle) || 'pending'}, capex ${cleanText(row.capex_band_mxn) || 'review'}, first revenue ${cleanText(row.time_to_first_revenue_months) || 'review'} months, risk focus ${cleanText(row.roadmap_risk_focus) || 'owner and buyer validation'}.`),
    '',
    '## Execution Logic',
    '',
    'The first 90 days should not attempt to build every line. It should freeze evidence, validate the lead institution path, select a sponsor or buyer route, and decide whether the line deserves a deeper pilot. Lines with higher science readiness but weaker company evidence need commercial validation. Lines with stronger market entry but weaker science need a capability owner.',
    '',
    '## Investor Use',
    '',
    'Use this roadmap to control the conversation about time and risk. A good investor conversation should ask what can be proven in 90 days, what can be priced in six months, and what requires a longer institutional partnership. The roadmap makes those distinctions explicit.',
    '',
    evidenceBoundary(context),
  ].join('\n')
}

function buildPriorityExecution(context) {
  return [
    noteHeader('Priority Execution Portfolio', context),
    '## Executive Reading',
    '',
    `${context.region.province} has ${context.tables.priority.length} priority execution rows and ${context.tables.fichas.length} operating cards. This is the layer where product-line scoring becomes a concrete sequence of action. The current first line is ${cleanText(first(context.priorityRows).refined_line_label) || cleanText(context.topLine.refined_line_label)}, with score ${formatScore(first(context.priorityRows).score || context.topLine.investment_readiness_score)}.`,
    '',
    'Priority Execution should not be read as a table of everything to do. It should be read as an order of attack. The goal is to select a first wave, define evidence gates, and prevent weak lines from consuming execution capacity.',
    '',
    '## Priority Rows',
    '',
    ...context.priorityRows.slice(0, 8).map((row) => `- Tier ${cleanText(row.priority_tier) || 'review'} / rank ${cleanText(row.priority_rank) || 'n/a'}: ${cleanText(row.refined_line_label)}. Score ${formatScore(row.score)}, vehicle ${cleanText(row.recommended_vehicle)}, first 90-day move ${cleanText(row.first_90d_move) || 'validate owner, buyer route, and evidence pack'}.`),
    '',
    '## Operating Cards',
    '',
    ...context.tables.fichas.slice(0, 6).map((row) => `- ${cleanText(row.refined_line_label)}: lead ${cleanText(row.lead_institution) || 'role owner pending'}, support ${cleanText(row.support_institutions) || 'pending'}, pilot ${cleanText(row.pilot_client) || cleanText(row.pilot_client_profile) || 'public-safe target profile'}, budget ${cleanText(row.budget_q1_q8) || cleanText(row.budget_band) || 'review'}.`),
    '',
    '## Management Reading',
    '',
    'The right management question is not "which chart is best?" It is "which decision should change this week?" Priority Execution should drive three operating decisions: what to validate first, who owns the evidence, and what kills the line if proof does not appear. That is why owner interviews and named-buyer approval are now the critical next gates.',
    '',
    evidenceBoundary(context),
  ].join('\n')
}

function buildGroundedPackages(context) {
  return [
    noteHeader('Grounded Capability Packages', context),
    '## Executive Reading',
    '',
    `${context.region.province} has ${context.tables.packages.length} grounded packages. The strongest package is ${cleanText(context.topPackage.package_label)}, with score ${formatScore(context.topPackage.package_score)} and pilot feasibility ${formatScore(context.topPackage.pilot_feasibility_score)}. This is the most important report layer because it separates evidence-backed capability from generic regional promise.`,
    '',
    'A grounded package is credible only when it includes a product direction, public capability evidence, institution basis, buyer route, and explicit evidence boundary. If the package cannot pass that test, it belongs in a gap queue, not in an investor deck.',
    '',
    '## Package Portfolio',
    '',
    ...context.packages.slice(0, 8).map((row) => [
      packageBullet(row),
      `  Direction: ${cleanText(row.grounded_product_direction) || cleanText(row.grounded_service_direction) || 'pending product direction'}.`,
      `  Institution basis: ${cleanText(row.institution_basis) || cleanText(row.anchor_institutions) || 'pending'}.`,
      `  Buyer route: ${cleanText(row.buyer_route) || 'public-safe target profile only'}.`,
      `  Gate: ${cleanText(row.go_no_go_gate) || 'validate named buyer, owner, and IP/procurement evidence'}.`,
    ].join('\n')),
    '',
    '## Package Quality Reading',
    '',
    'The best packages are not simply the highest scoring rows. They are the ones where a specific proof can be built, a buyer route can be tested, and the evidence boundary is honest. A strong package can still be blocked if the buyer route is anonymous, if the owner has not been interviewed, or if the IP/procurement signal is missing.',
    '',
    '## Next Validation',
    '',
    'The next branch should add named buyer approval, owner validation, and patent/procurement evidence. Until then, the package is suitable for investor discovery, not final diligence.',
    '',
    evidenceBoundary(context),
  ].join('\n')
}

function buildNinetyDayBoard(context) {
  return [
    noteHeader('90-Day Validation Board', context),
    '## Executive Reading',
    '',
    `${context.region.province} has ${context.tables.plans.length} 90-day plans and ${context.weeklyRows} weekly board rows. This is the operating bridge between an investment thesis and real validation. The board should be used to control cadence, not to decorate the report package.`,
    '',
    '## 90-Day Plans',
    '',
    ...context.plans.slice(0, 8).map((row) => [
      `- ${cleanText(row.package_label)}: bucket ${cleanText(row.priority_bucket)}, score ${formatScore(row.package_score)}, pilot ${formatScore(row.pilot_feasibility_score)}.`,
      `  Weeks 1-2: ${cleanText(row.week_1_2_goal) || 'freeze evidence and boundary'}.`,
      `  Weeks 3-4: ${cleanText(row.week_3_4_goal) || 'validate institution basis and buyer route'}.`,
      `  Weeks 5-8: ${cleanText(row.week_5_8_goal) || 'build proof asset and investor memo'}.`,
      `  Weeks 9-13: ${cleanText(row.week_9_13_goal) || 'run sponsor validation and go/no-go'}.`,
      `  Decision: ${cleanText(row.go_no_go_criterion) || cleanText(row.evidence_gate) || 'go/no-go after named buyer and owner validation'}.`,
    ].join('\n')),
    '',
    '## Board Logic',
    '',
    'The 90-day board should produce a decision, not a status update. Each package should exit the period as one of three things: advance to named pilot, hold for source enrichment, or stop because the evidence is not strong enough. This is the core operational discipline missing from most regional intelligence platforms.',
    '',
    evidenceBoundary(context),
  ].join('\n')
}

function buildPilotClients(context) {
  return [
    noteHeader('Pilot Client Targets and Privacy Boundary', context),
    '## Executive Reading',
    '',
    `${context.region.province} currently publishes ${context.publicSafeProfiles} pilot target profiles and ${context.namedCompanies} approved named companies. This is intentional. The target profiles are useful for market-entry logic, but they are not legal entities. The platform must continue to separate public-safe demand profiles from named-company diligence.`,
    '',
    '## Public-Safe Target Profiles',
    '',
    ...context.tables.clients.slice(0, 12).map((row) => `- Rank ${cleanText(row.client_rank) || 'n/a'}: ${cleanText(row.establishment_name)} in ${cleanText(row.municipality_name)}. Package ${cleanText(row.package_label)}, sector ${cleanText(row.sector2_label)}, score ${formatScore(row.score)}. Identity status: ${cleanText(row.public_identity_status) || 'public-safe profile only'}.`),
    '',
    '## Why The Boundary Matters',
    '',
    'This report should not be made to look more complete by inventing client precision. Public-safe profiles are enough to show where demand exists and what kind of buyer should be validated. They are not enough to claim outreach readiness. A real pilot client branch requires approved KVK numbers, licensed API output, source terms review, or another lawful named-company source.',
    '',
    '## Recommended Next Step',
    '',
    'Create a private named-company validation queue outside public reports. The public platform should keep profile-level language until a named-public release is explicitly approved. Once approved, the platform can add named buyer counts, buyer categories, and sponsor status without publishing personal contacts.',
    '',
    evidenceBoundary(context),
  ].join('\n')
}

function texEscape(value) {
  let text = cleanText(value)
  const replacements = [
    ['\\', '\\textbackslash{}'],
    ['&', '\\&'],
    ['%', '\\%'],
    ['$', '\\$'],
    ['#', '\\#'],
    ['_', '\\_'],
    ['{', '\\{'],
    ['}', '\\}'],
    ['~', '\\textasciitilde{}'],
    ['^', '\\textasciicircum{}'],
  ]
  for (const [source, target] of replacements) {
    text = text.split(source).join(target)
  }
  return text
}

function markdownToLatex(markdown) {
  const lines = markdown.split('\n')
  const body = []
  let inList = false

  const closeList = () => {
    if (inList) {
      body.push('\\end{itemize}')
      inList = false
    }
  }

  for (const raw of lines) {
    const line = raw.trim()
    if (!line) {
      closeList()
      body.push('')
      continue
    }
    if (line.startsWith('# ')) continue
    if (line.startsWith('## ')) {
      closeList()
      body.push(`\\section*{${texEscape(line.slice(3))}}`)
      continue
    }
    if (line.startsWith('### ')) {
      closeList()
      body.push(`\\subsection*{${texEscape(line.slice(4))}}`)
      continue
    }
    if (line.startsWith('- ')) {
      if (!inList) {
        body.push('\\begin{itemize}')
        inList = true
      }
      body.push(`\\item ${texEscape(line.slice(2))}`)
      continue
    }
    closeList()
    body.push(`${texEscape(line)}\\par`)
  }
  closeList()
  return body.join('\n')
}

function latexDocument({ title, subtitle, bodyLatex }) {
  const hasLogo = fs.existsSync(logoPath)
  const logoBlock = hasLogo ? `\\includegraphics[width=0.30\\linewidth]{${texEscape(logoPath)}}\\par\n\\vspace{6pt}` : ''
  const brandLine = hasLogo
    ? '{\\small\\textcolor{Brand}{\\textbf{Scientific Intelligence}}}\\par'
    : '{\\small\\textcolor{Brand}{\\textbf{Hadox Research Labs}} \\textcolor{Soft}{| Scientific Intelligence}}\\par'
  return `\\documentclass[10pt]{article}
\\usepackage[paperwidth=8.5in,paperheight=11in,margin=0.62in]{geometry}
\\usepackage{graphicx}
\\usepackage{xcolor}
\\usepackage{fontspec}
\\usepackage{enumitem}
\\usepackage[most]{tcolorbox}
\\usepackage{hyperref}
\\setmainfont{DejaVu Sans}
\\newfontfamily\\TitleFont{DejaVu Serif}
\\definecolor{Brand}{HTML}{008B91}
\\definecolor{BrandLight}{HTML}{E9F7F7}
\\definecolor{Deep}{HTML}{172033}
\\definecolor{Ink}{HTML}{101828}
\\definecolor{Soft}{HTML}{475467}
\\definecolor{Line}{HTML}{D8E1E8}
\\hypersetup{colorlinks=true,urlcolor=Brand}
\\setlength{\\parindent}{0pt}
\\setlength{\\parskip}{5pt}
\\setlist[itemize]{leftmargin=15pt,itemsep=3pt,topsep=4pt,parsep=0pt,partopsep=0pt}
\\pagestyle{plain}
\\begin{document}
${logoBlock}
${brandLine}
\\vspace{5pt}
{\\TitleFont\\fontsize{22}{25}\\selectfont\\bfseries\\textcolor{Deep}{${texEscape(title)}}\\par}
\\vspace{4pt}
{\\large\\textcolor{Soft}{${texEscape(subtitle)}}\\par}
\\vspace{10pt}
\\begin{tcolorbox}[colback=BrandLight,colframe=BrandLight,arc=0.04in,boxrule=0pt,left=12pt,right=12pt,top=10pt,bottom=10pt]
{\\small\\textcolor{Ink}{Public-safe first-layer intelligence. Named companies, personal names, owner interviews, patents/procurement, and ticket sizing remain validation gates.}}
\\end{tcolorbox}
\\vspace{8pt}
${bodyLatex}
\\end{document}
`
}

function compileMarkdownToPdf(markdown, pdfPath, { title, subtitle }) {
  fs.mkdirSync(path.dirname(pdfPath), { recursive: true })
  const texPath = pdfPath.replace(/\.pdf$/i, '.tex')
  const tex = latexDocument({ title, subtitle, bodyLatex: markdownToLatex(markdown) })
  fs.writeFileSync(texPath, tex)
  const result = spawnSync('xelatex', ['-interaction=nonstopmode', '-halt-on-error', path.basename(texPath)], {
    cwd: path.dirname(pdfPath),
    encoding: 'utf8',
    stdio: 'pipe',
  })
  if (result.status !== 0) {
    throw new Error(`xelatex failed for ${pdfPath}\n${result.stdout}\n${result.stderr}`)
  }
  for (const suffix of ['.aux', '.log', '.out']) {
    const artifact = pdfPath.replace(/\.pdf$/i, suffix)
    if (fs.existsSync(artifact)) fs.unlinkSync(artifact)
  }
  if (fs.existsSync(texPath)) fs.unlinkSync(texPath)
}

function buildGuideMarkdown(context, manifestRows) {
  return [
    `# ${context.region.province} - Scientific Intelligence Client Guide`,
    '',
    `Generated: ${buildDate}`,
    '',
    '## Package Scope',
    '',
    `This package is the editorial reading layer for ${context.region.province}. It collects the full public-safe report bundle: province thesis, market intelligence, science capacity, product-line industrialization, roadmap, priority execution, grounded packages, 90-day board, pilot-client target profiles, source tables, manifests, and audit outputs.`,
    '',
    '## Recommended Reading Order',
    '',
    ...manifestRows.filter((row) => row.category === 'editorial_pdf').map((row, index) => `- ${index + 1}. ${row.description}: ${row.relative_path}`),
    '',
    '## Data Rooms',
    '',
    '- 03_csv_core contains decision tables for KPIs, product lines, roadmaps, packages, 90-day plans, and public-safe target profiles.',
    '- 04_csv_detail contains evidence tables: opportunity graph, capability refs, official signals, output refs, package members, and weekly boards.',
    '- 05_docs_markdown contains the source editorial notes used to render the PDFs.',
    '- 06_audit contains the public-safe audit and release gates.',
    '',
    '## Primary Decision',
    '',
    `The current package supports investor discovery, regional comparison, and evidence review. It does not support publication of named companies or personal owner identities. The next diligence branch should validate KVK/named buyers, owner interviews, patents/procurement, and investment ticket assumptions.`,
    '',
    evidenceBoundary(context),
  ].join('\n')
}

function writePackageManifest(region, rows) {
  const file = path.join(reportRoot, region.slug, '00_overview', `${region.prefix}_editorial_manifest.csv`)
  writeCsv(file, ['category', 'relative_path', 'description'], rows)
}

function mergePdfBundle(pdfFiles, targetFile) {
  if (pdfFiles.length < 2) return
  const result = spawnSync('pdfunite', [...pdfFiles, targetFile], { encoding: 'utf8', stdio: 'pipe' })
  if (result.status !== 0) {
    throw new Error(`pdfunite failed for ${targetFile}\n${result.stdout}\n${result.stderr}`)
  }
}

function copyPackageToDeliverables(region) {
  const packageName = `${region.slug}-scientific-intelligence-package-${buildDate}`
  const packageRoot = path.join(deliverablesRoot, packageName)
  fs.rmSync(packageRoot, { recursive: true, force: true })
  fs.mkdirSync(packageRoot, { recursive: true })

  for (const folder of ['00_overview', '01_final_report', '02_reports_pdf', '03_csv_core', '04_csv_detail', '05_docs_markdown', '06_workflows', '06_audit']) {
    const source = path.join(reportRoot, region.slug, folder)
    if (fs.existsSync(source)) fs.cpSync(source, path.join(packageRoot, folder), { recursive: true })
  }

  const readme = [
    `# ${region.province} Scientific Intelligence Package`,
    '',
    `Generated: ${buildDate}`,
    '',
    'Start with `01_final_report/*_client_guide.pdf`, then open `01_final_report/*_scientific_intelligence_bundle.pdf` for the merged editorial bundle.',
    '',
    'Public-safe boundary: named companies, personal names, contacts, owner interviews, patents/procurement, and investment ticket review remain validation gates.',
  ].join('\n')
  writeText(path.join(packageRoot, '00_overview', 'README.md'), readme)

  const zipPath = `${packageRoot}.zip`
  if (fs.existsSync(zipPath)) fs.unlinkSync(zipPath)
  const result = spawnSync('zip', ['-qr', path.basename(zipPath), path.basename(packageRoot)], {
    cwd: path.dirname(packageRoot),
    encoding: 'utf8',
    stdio: 'pipe',
  })
  if (result.status !== 0) {
    throw new Error(`zip failed for ${zipPath}\n${result.stdout}\n${result.stderr}`)
  }
  return { packageRoot, zipPath }
}

function buildRegionEditorialPackage(region) {
  const tables = readRegionTables(region)
  const context = buildContext(region, tables)
  const markdownDir = path.join(reportRoot, region.slug, '05_docs_markdown', 'editorial')
  const pdfDir = path.join(reportRoot, region.slug, '02_reports_pdf')
  const finalDir = path.join(reportRoot, region.slug, '01_final_report')
  const manifestRows = []
  const pdfFiles = []

  for (const report of editorialReports) {
    const markdown = report.builder(context)
    const mdName = `${region.prefix}_${report.id}.md`
    const pdfName = `${region.prefix}_${report.id}.pdf`
    const mdPath = path.join(markdownDir, mdName)
    const pdfPath = path.join(pdfDir, pdfName)
    writeText(mdPath, markdown)
    compileMarkdownToPdf(markdown, pdfPath, {
      title: `${region.province}: ${report.title}`,
      subtitle: 'Scientific Intelligence editorial report',
    })
    manifestRows.push({
      category: 'editorial_markdown',
      relative_path: `05_docs_markdown/editorial/${mdName}`,
      description: `${report.title} source note`,
    })
    manifestRows.push({
      category: 'editorial_pdf',
      relative_path: `02_reports_pdf/${pdfName}`,
      description: `${report.title} PDF`,
    })
    pdfFiles.push(pdfPath)
  }

  const guideMarkdown = buildGuideMarkdown(context, manifestRows)
  const guideMdName = `${region.prefix}_client_guide.md`
  const guidePdfName = `${region.prefix}_client_guide.pdf`
  const guideMdPath = path.join(finalDir, guideMdName)
  const guidePdfPath = path.join(finalDir, guidePdfName)
  writeText(guideMdPath, guideMarkdown)
  compileMarkdownToPdf(guideMarkdown, guidePdfPath, {
    title: `${region.province}: Scientific Intelligence Client Guide`,
    subtitle: 'Reading order, data rooms, and release gates',
  })

  const bundlePath = path.join(finalDir, `${region.prefix}_scientific_intelligence_bundle.pdf`)
  if (fs.existsSync(bundlePath)) fs.unlinkSync(bundlePath)
  mergePdfBundle([guidePdfPath, ...pdfFiles], bundlePath)

  manifestRows.push({
    category: 'final_report',
    relative_path: `01_final_report/${guideMdName}`,
    description: 'Client guide source note',
  })
  manifestRows.push({
    category: 'final_report',
    relative_path: `01_final_report/${guidePdfName}`,
    description: 'Client guide PDF',
  })
  manifestRows.push({
    category: 'final_report',
    relative_path: `01_final_report/${path.basename(bundlePath)}`,
    description: 'Merged editorial bundle PDF',
  })
  writePackageManifest(region, manifestRows)

  const delivery = copyPackageToDeliverables(region)
  return {
    region,
    packageRoot: delivery.packageRoot,
    zipPath: delivery.zipPath,
    pdf_count: pdfFiles.length + 2,
    markdown_count: editorialReports.length + 1,
    bundle: bundlePath,
    named_companies: context.namedCompanies,
    public_safe_profiles: context.publicSafeProfiles,
  }
}

function selectRegions(regionSelector) {
  if (!regionSelector) return regions
  const normalized = cleanText(regionSelector).toLowerCase()
  const selected = regions.filter((region) => {
    return [region.slug, region.prefix, region.code.toLowerCase(), region.province.toLowerCase()].includes(normalized)
  })
  if (!selected.length) {
    throw new Error(`Unknown NL report region "${regionSelector}". Valid regions: ${regions.map((region) => region.slug).join(', ')}`)
  }
  return selected
}

function parseCliOptions(argv) {
  const regionEquals = argv.find((arg) => arg.startsWith('--region='))
  const regionIndex = argv.findIndex((arg) => arg === '--region')
  return {
    region: regionEquals ? regionEquals.split('=').slice(1).join('=') : regionIndex >= 0 ? argv[regionIndex + 1] : '',
  }
}

export function buildNlEditorialPackages(options = {}) {
  fs.mkdirSync(qualityRoot, { recursive: true })
  fs.mkdirSync(deliverablesRoot, { recursive: true })
  const targetRegions = selectRegions(options.region)
  const results = targetRegions.map(buildRegionEditorialPackage)
  writeCsv(path.join(qualityRoot, 'nl_editorial_package_summary.csv'), [
    'state_code',
    'state_name',
    'pdf_count',
    'markdown_count',
    'public_safe_profiles',
    'named_companies',
    'bundle',
    'package_root',
    'zip_path',
  ], results.map((result) => ({
    state_code: result.region.code,
    state_name: result.region.province,
    pdf_count: result.pdf_count,
    markdown_count: result.markdown_count,
    public_safe_profiles: result.public_safe_profiles,
    named_companies: result.named_companies,
    bundle: result.bundle,
    package_root: result.packageRoot,
    zip_path: result.zipPath,
  })))
  console.log(`Built NL editorial packages for ${results.length} provinces`)
  console.log(`Built ${results.reduce((total, result) => total + result.pdf_count, 0)} PDFs`)
  console.log(`Deliverables root: ${deliverablesRoot}`)
  return results
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  buildNlEditorialPackages(parseCliOptions(process.argv.slice(2)))
}
