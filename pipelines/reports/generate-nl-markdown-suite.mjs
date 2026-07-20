import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const appRoot = process.cwd()
const reportRoot = path.join(appRoot, 'public/reports')
const workingRoot = path.resolve(process.env.NL_ENRICHMENT_ROOT || path.join(appRoot, 'working-data'))
const qualityRoot = path.join(workingRoot, '06_quality_reports')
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

const modules = [
  { id: 'investment-dashboard', title: 'Investment Dashboard' },
  { id: 'market-intelligence', title: 'Market Intelligence' },
  { id: 'science-capacity', title: 'Science Capacity' },
  { id: 'product-lines', title: 'Product Lines' },
  { id: 'roadmap', title: 'Roadmap' },
  { id: 'priority-execution', title: 'Priority Execution' },
  { id: 'grounded-packages', title: 'Grounded Packages' },
  { id: 'ninety-day-board', title: '90-Day Board' },
  { id: 'pilot-clients', title: 'Pilot Clients' },
]

const requiredTables = [
  'sector_summary',
  'municipality_summary',
  'line_operating_prospective',
  'line_financial_roadmap',
  'priority_line_execution_portfolio',
  'grounded_capability_packages',
  'grounded_package_90d_plans',
  'grounded_package_pilot_clients_concrete',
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

function splitList(value) {
  return String(value ?? '')
    .split(';')
    .map((item) => cleanText(item))
    .filter(Boolean)
}

function isApprovedNamedCompany(row) {
  const identity = cleanText(row.public_identity_status).toLowerCase()
  const evidence = cleanText(row.company_evidence_status).toLowerCase()
  const workflow = cleanText(row.kvk_workflow_status).toLowerCase()
  const combined = `${identity} ${evidence} ${workflow}`
  if (
    combined.includes('not a legal entity') ||
    combined.includes('aggregate target profile') ||
    combined.includes('public-safe target') ||
    combined.includes('no public named company') ||
    combined.includes('pending')
  ) {
    return false
  }
  return (
    combined.includes('approved named company') ||
    combined.includes('approved named legal entity') ||
    combined.includes('approved legal entity') ||
    combined.includes('named legal entity')
  )
}

function topRows(rows, field, limit = 3) {
  return [...rows].sort((a, b) => numberValue(b[field]) - numberValue(a[field])).slice(0, limit)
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

function unique(values) {
  return [...new Set(values.map((value) => cleanText(value)).filter(Boolean))]
}

function mdList(items) {
  return items.filter(Boolean).map((item) => `- ${item}`).join('\n')
}

function mdTable(headers, rows) {
  return [
    `| ${headers.join(' | ')} |`,
    `| ${headers.map(() => '---').join(' | ')} |`,
    ...rows.map((row) => `| ${headers.map((header) => cleanText(row[header])).join(' | ')} |`),
  ].join('\n')
}

function htmlEscape(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function simpleMarkdownToHtml(markdown) {
  const lines = markdown.split('\n')
  const html = []
  let inList = false
  let inTable = false
  let tableHasHeader = false

  const closeBlocks = () => {
    if (inList) {
      html.push('</ul>')
      inList = false
    }
    if (inTable) {
      html.push('</table>')
      inTable = false
      tableHasHeader = false
    }
  }

  for (const line of lines) {
    if (line.startsWith('|') && line.endsWith('|')) {
      if (line.includes('---')) continue
      if (!inTable) {
        closeBlocks()
        html.push('<table>')
        inTable = true
        tableHasHeader = false
      }
      const cells = line.slice(1, -1).split('|').map((cell) => htmlEscape(cell.trim()))
      const tag = tableHasHeader ? 'td' : 'th'
      html.push(`<tr>${cells.map((cell) => `<${tag}>${cell}</${tag}>`).join('')}</tr>`)
      tableHasHeader = true
      continue
    }
    if (line.startsWith('- ')) {
      if (inTable) {
        html.push('</table>')
        inTable = false
      }
      if (!inList) {
        html.push('<ul>')
        inList = true
      }
      html.push(`<li>${htmlEscape(line.slice(2))}</li>`)
      continue
    }
    closeBlocks()
    if (line.startsWith('# ')) html.push(`<h1>${htmlEscape(line.slice(2))}</h1>`)
    else if (line.startsWith('## ')) html.push(`<h2>${htmlEscape(line.slice(3))}</h2>`)
    else if (line.startsWith('### ')) html.push(`<h3>${htmlEscape(line.slice(4))}</h3>`)
    else if (line.trim()) html.push(`<p>${htmlEscape(line)}</p>`)
  }
  closeBlocks()
  return html.join('\n')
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
    line: readCsv(reportFile(region, core, 'line_operating_prospective')).records,
    roadmap: readCsv(reportFile(region, core, 'line_financial_roadmap')).records,
    priority: readCsv(reportFile(region, core, 'priority_line_execution_portfolio')).records,
    fichas: readCsv(reportFile(region, core, 'priority_line_execution_fichas')).records,
    packages: readCsv(reportFile(region, core, 'grounded_capability_packages')).records,
    plans: readCsv(reportFile(region, core, 'grounded_package_90d_plans')).records,
    clients: readCsv(reportFile(region, core, 'grounded_package_pilot_clients_concrete')).records,
    official: readCsv(reportFile(region, detail, 'official_signal_assessment')).records,
    members: readCsv(reportFile(region, detail, 'grounded_capability_package_members')).records,
    weekly: readCsv(reportFile(region, detail, 'grounded_package_weekly_board')).records,
    graph: readCsv(reportFile(region, detail, 'opportunity_graph')).records,
  }
}

function classifyReadiness(lines, packages, clients) {
  const namedClientCount = clients.filter(isApprovedNamedCompany).length
  const advanceLines = lines.filter((row) => row.score_tier === 'advance').length
  const bucketA = packages.filter((row) => row.priority_bucket === 'A').length
  if (advanceLines >= 2 && bucketA >= 1 && namedClientCount === 0) return 'public-safe investor discovery'
  if (advanceLines >= 2 && bucketA >= 1 && namedClientCount > 0) return 'investor diligence candidate'
  return 'source curation'
}

function buildContext(region, tables) {
  const sectors = topRows(tables.sector, 'establishments', 6)
  const linesByReadiness = topRows(tables.line, 'prospective_readiness', 6)
  const packagesByScore = topRows(tables.packages, 'package_score', 6)
  const priorityRows = topRows(tables.priority, 'score', 6)
  const municipalities = topRows(tables.municipality, 'establishments', 6)
  const topSector = first(sectors)
  const topLine = first(linesByReadiness)
  const topPackage = first(packagesByScore)
  const totalEstablishments = sum(tables.sector, 'establishments')
  const namedClientCount = tables.clients.filter(isApprovedNamedCompany).length
  const publicSafeClients = tables.clients.length
  const moduleReadiness = classifyReadiness(tables.line, tables.packages, tables.clients)
  const sourceUrls = unique([
    ...tables.packages.flatMap((row) => splitList(row.source_urls)),
    ...tables.clients.flatMap((row) => splitList(row.source_urls)),
    ...tables.official.flatMap((row) => splitList(row.top_official_urls)),
  ]).filter((url) => /^https?:\/\//.test(url))

  return {
    region,
    tables,
    sectors,
    linesByReadiness,
    packagesByScore,
    priorityRows,
    municipalities,
    topSector,
    topLine,
    topPackage,
    totalEstablishments,
    namedClientCount,
    publicSafeClients,
    moduleReadiness,
    sourceUrls,
    avgInvestmentReadiness: average(tables.line, 'investment_readiness_score'),
    avgPackageScore: average(tables.packages, 'package_score'),
    avgPilotScore: average(tables.packages, 'pilot_feasibility_score'),
  }
}

function moduleNarrative(module, context) {
  const { region, tables, topSector, topLine, topPackage, totalEstablishments } = context
  const sourceBoundary = 'Public outputs use CBS aggregate market evidence, OpenAlex/NWO/ROR and official institution signals, PDOK/CBS geodata, and KVK public-safe target profiles. Named companies, personal researcher names, contacts, patents/procurement, and owner interviews remain validation gates.'

  if (module.id === 'investment-dashboard') {
    return [
      `# ${region.province} - Investment Dashboard`,
      '',
      `The dashboard positions ${region.province} as a ${context.moduleReadiness} province for international science investment. The current evidence base covers ${formatNumber(totalEstablishments)} establishments across the selected SBI sections and ranks ${topLine.refined_line_label || 'the leading product line'} as the strongest near-term thesis.`,
      '',
      mdList([
        `Top demand sector: ${topSector.sector2_label || 'pending'} with ${formatNumber(topSector.establishments)} establishments.`,
        `Average investment readiness: ${formatScore(context.avgInvestmentReadiness)} across ${tables.line.length} product lines.`,
        `Top package: ${topPackage.package_label || 'pending'} with package score ${formatScore(topPackage.package_score)} and pilot feasibility ${formatScore(topPackage.pilot_feasibility_score)}.`,
        `Named-client status: ${context.namedClientCount} approved named companies; ${context.publicSafeClients} public-safe target profiles.`,
      ]),
      '',
      sourceBoundary,
    ].join('\n')
  }

  if (module.id === 'market-intelligence') {
    const rows = context.sectors.slice(0, 5).map((row) => ({
      Sector: row.sector2_label,
      Establishments: formatNumber(row.establishments),
      Municipalities: row.distinct_municipalities,
      'Top municipalities': row.top_municipalities,
    }))
    return [
      `# ${region.province} - Market Intelligence`,
      '',
      `The market story is anchored in official CBS establishment counts. The strongest market concentration is ${topSector.sector2_label || 'pending'}, with ${formatNumber(topSector.establishments)} establishments distributed across ${topSector.distinct_municipalities || 'available'} municipalities.`,
      '',
      mdTable(['Sector', 'Establishments', 'Municipalities', 'Top municipalities'], rows),
      '',
      `Interpretation: this is market-entry evidence, not company-level prospecting. The public platform should keep maps and filters at aggregate municipality/sector level until KVK named-company use is approved.`,
    ].join('\n')
  }

  if (module.id === 'science-capacity') {
    const rows = context.linesByReadiness.slice(0, 5).map((row) => ({
      Line: row.refined_line_label,
      Science: formatScore(row.science_readiness_score),
      Institutions: row.enriched_institution_count,
      Signals: row.official_signal_count,
    }))
    return [
      `# ${region.province} - Science Capacity`,
      '',
      `${region.province} has a first-layer science capacity model based on OpenAlex works, NWO project metadata, ROR/OpenAlex institution matching, and official ecosystem pages. The strongest science-backed line is ${topLine.refined_line_label || 'pending'}, with science readiness ${formatScore(topLine.science_readiness_score)}.`,
      '',
      mdTable(['Line', 'Science', 'Institutions', 'Signals'], rows),
      '',
      `Boundary: public researcher identities remain anonymized as capability refs. ORCID/profile validation, patents, procurement, and owner interviews are still pending.`,
    ].join('\n')
  }

  if (module.id === 'product-lines') {
    const rows = context.linesByReadiness.slice(0, 6).map((row) => ({
      Line: row.refined_line_label,
      Tier: row.score_tier,
      Investment: formatScore(row.investment_readiness_score),
      Proof: formatScore(row.proof_feasibility_score),
      Action: row.weak_line_action,
    }))
    return [
      `# ${region.province} - Product Lines`,
      '',
      `Product lines convert the market and science layers into investable offers. ${topLine.refined_line_label || 'The leading line'} is the current lead because it combines market entry ${formatScore(topLine.market_entry_score)}, science readiness ${formatScore(topLine.science_readiness_score)}, and institution signal ${formatScore(topLine.institution_signal_score)}.`,
      '',
      mdTable(['Line', 'Tier', 'Investment', 'Proof', 'Action'], rows),
      '',
      `The line portfolio should be used as a funnel, not as final diligence. Lines marked watchlist or downgraded should stay visible but should not lead investor outreach.`,
    ].join('\n')
  }

  if (module.id === 'roadmap') {
    const rows = context.linesByReadiness.slice(0, 5).map((row) => ({
      Line: row.refined_line_label,
      Vehicle: row.recommended_vehicle,
      Capex: row.capex_band_mxn,
      Revenue: `${row.time_to_first_revenue_months} months`,
      Risk: row.roadmap_risk_focus,
    }))
    return [
      `# ${region.province} - Roadmap`,
      '',
      `The roadmap tells when a science-backed line can become a controlled pilot and then a repeatable investment product. The first active vehicle is ${topLine.recommended_vehicle || 'pending'}, attached to ${topLine.refined_line_label || 'the lead line'}.`,
      '',
      mdTable(['Line', 'Vehicle', 'Capex', 'Revenue', 'Risk'], rows),
      '',
      `Budget bands are derived planning estimates and require owner validation before being shown as investment ticket guidance.`,
    ].join('\n')
  }

  if (module.id === 'priority-execution') {
    const topPriority = first(context.priorityRows)
    const rows = context.priorityRows.slice(0, 5).map((row) => ({
      Tier: row.priority_tier,
      Line: row.refined_line_label,
      Score: formatScore(row.score),
      Vehicle: row.recommended_vehicle,
      Gate: row.commercial_gate,
    }))
    return [
      `# ${region.province} - Priority Execution`,
      '',
      `Priority Execution turns scored product lines into operating decisions. The current first action is ${topPriority.first_90d_move || 'to validate evidence, buyer route, and institution owner'} for ${topPriority.refined_line_label || 'the lead line'}.`,
      '',
      mdTable(['Tier', 'Line', 'Score', 'Vehicle', 'Gate'], rows),
      '',
      `Execution should stay role-based until real owners and approved named buyers are validated.`,
    ].join('\n')
  }

  if (module.id === 'grounded-packages') {
    const rows = context.packagesByScore.slice(0, 6).map((row) => ({
      Package: row.package_label,
      Bucket: row.priority_bucket,
      Score: formatScore(row.package_score),
      Pilot: formatScore(row.pilot_feasibility_score),
      Maturity: row.package_maturity,
    }))
    return [
      `# ${region.province} - Grounded Packages`,
      '',
      `Grounded Packages define what can be claimed to investors. The strongest package is ${topPackage.package_label || 'pending'}, with score ${formatScore(topPackage.package_score)}, pilot feasibility ${formatScore(topPackage.pilot_feasibility_score)}, and go/no-go gate: ${topPackage.go_no_go_gate || 'pending'}.`,
      '',
      mdTable(['Package', 'Bucket', 'Score', 'Pilot', 'Maturity'], rows),
      '',
      `Every package remains bounded by source evidence. Public capability refs are anonymized; named buyers and personal owners are not published.`,
    ].join('\n')
  }

  if (module.id === 'ninety-day-board') {
    const plans = topRows(tables.plans, 'package_score', 6)
    const rows = plans.map((row) => ({
      Bucket: row.priority_bucket,
      Package: row.package_label,
      Score: formatScore(row.package_score),
      'Day 90': row.go_no_go_criterion,
    }))
    return [
      `# ${region.province} - 90-Day Board`,
      '',
      `The 90-Day Board converts packages into a 13-week validation cadence. ${tables.weekly.length} weekly rows are active for ${tables.plans.length} packages, with role owners rather than personal names.`,
      '',
      mdTable(['Bucket', 'Package', 'Score', 'Day 90'], rows),
      '',
      `The board is suitable for public-safe investor discovery. It is not a staffing plan until owner interviews and named-client validation are complete.`,
    ].join('\n')
  }

  const publicSafeRows = tables.clients.slice(0, 6).map((row) => ({
    Rank: row.client_rank,
    Profile: row.establishment_name,
    Municipality: row.municipality_name,
    Score: formatScore(row.score),
  }))
  return [
    `# ${region.province} - Pilot Clients`,
    '',
    `Pilot Clients currently shows public-safe target profiles, not legal entities. ${region.province} has ${tables.clients.length} target-profile rows and ${context.namedClientCount} approved named companies.`,
    '',
    mdTable(['Rank', 'Profile', 'Municipality', 'Score'], publicSafeRows),
    '',
    `Privacy boundary: no company names, KVK numbers, full addresses, phone numbers, emails, websites, or personal names are published from the KVK branch.`,
  ].join('\n')
}

function executiveBrief(context, moduleNotes) {
  const { region, topSector, topLine, topPackage } = context
  const rows = context.linesByReadiness.slice(0, 5).map((row) => ({
    Line: row.refined_line_label,
    Tier: row.score_tier,
    Investment: formatScore(row.investment_readiness_score),
    Proof: formatScore(row.proof_feasibility_score),
    'Buyer status': row.kvk_source_boundary || 'public-safe profile only',
  }))
  return [
    `# ${region.province} Scientific Intelligence Brief`,
    '',
    `Generated: ${buildDate}`,
    '',
    `## Executive Thesis`,
    '',
    `${region.province} is currently a ${context.moduleReadiness} opportunity for international science investment. The strongest market sector is ${topSector.sector2_label || 'pending'} with ${formatNumber(topSector.establishments)} establishments. The strongest product line is ${topLine.refined_line_label || 'pending'}, and the leading grounded package is ${topPackage.package_label || 'pending'} with package score ${formatScore(topPackage.package_score)}.`,
    '',
    `## KPI Snapshot`,
    '',
    mdList([
      `Selected-sector establishment base: ${formatNumber(context.totalEstablishments)}`,
      `Average investment readiness: ${formatScore(context.avgInvestmentReadiness)}`,
      `Average package score: ${formatScore(context.avgPackageScore)}`,
      `Average pilot feasibility: ${formatScore(context.avgPilotScore)}`,
      `Public-safe pilot target profiles: ${context.publicSafeClients}`,
      `Approved named companies: ${context.namedClientCount}`,
    ]),
    '',
    `## Lead Product Lines`,
    '',
    mdTable(['Line', 'Tier', 'Investment', 'Proof', 'Buyer status'], rows),
    '',
    `## Module Notes`,
    '',
    mdList(moduleNotes.map((note) => `${note.title}: ${note.path}`)),
    '',
    `## Evidence Boundary`,
    '',
    `This report is public-safe first-layer intelligence. It is suitable for investor discovery, regional comparison, and evidence review. It is not full diligence until named KVK buyers, patents/procurement, ORCID/profile validation, owner interviews, and investment ticket review are complete.`,
  ].join('\n')
}

function auditRegion(context, moduleNotes) {
  const { region, tables } = context
  const rows = []
  const add = (check_id, severity, status, finding, evidence, recommendation) => rows.push({
    region_code: region.code,
    region_name: region.province,
    check_id,
    severity,
    status,
    finding,
    evidence,
    recommendation,
  })

  requiredTables.forEach((table) => {
    const file = reportFile(region, '03_csv_core', table)
    add(
      `required-table-${table}`,
      fs.existsSync(file) ? 'info' : 'blocker',
      fs.existsSync(file) ? 'pass' : 'fail',
      fs.existsSync(file) ? `Required table ${table} exists.` : `Required table ${table} is missing.`,
      file,
      fs.existsSync(file) ? 'No action.' : 'Regenerate upstream workflows before public release.',
    )
  })

  add(
    'module-notes',
    moduleNotes.length === modules.length ? 'info' : 'blocker',
    moduleNotes.length === modules.length ? 'pass' : 'fail',
    `${moduleNotes.length}/${modules.length} module notes generated.`,
    path.join(reportRoot, region.slug, '05_docs_markdown/modules'),
    moduleNotes.length === modules.length ? 'No action.' : 'Generate all module narratives.',
  )

  const blankMemberIds = tables.members.filter((row) => !row.package_id).length
  add(
    'package-member-ids',
    blankMemberIds ? 'blocker' : 'info',
    blankMemberIds ? 'fail' : 'pass',
    `${blankMemberIds} package member rows have blank package_id.`,
    'grounded_capability_package_members',
    blankMemberIds ? 'Rerun Workflow 6.' : 'No action.',
  )

  const nonAnonResearchers = tables.members.filter((row) => row.full_name && !row.full_name.startsWith('Public capability ref')).length
  add(
    'researcher-anonymization',
    nonAnonResearchers ? 'blocker' : 'info',
    nonAnonResearchers ? 'fail' : 'pass',
    `${nonAnonResearchers} public member rows appear to expose non-anonymized researcher names.`,
    'grounded_capability_package_members.full_name',
    nonAnonResearchers ? 'Remove personal names or move them to a private crosswalk.' : 'No action.',
  )

  const clientsWithContacts = tables.clients.filter((row) => row.website || row.phone || row.email || row.street).length
  add(
    'client-contact-privacy',
    clientsWithContacts ? 'blocker' : 'info',
    clientsWithContacts ? 'fail' : 'pass',
    `${clientsWithContacts} public client rows include contact/address fields.`,
    'grounded_package_pilot_clients_concrete',
    clientsWithContacts ? 'Remove contact/address fields before public release.' : 'No action.',
  )

  const namedClients = tables.clients.filter(isApprovedNamedCompany).length
  add(
    'named-company-gate',
    namedClients ? 'warning' : 'warning',
    'gate',
    `${namedClients} approved named companies are available; public tables currently rely on ${tables.clients.length} public-safe target profiles.`,
    'KVK branch',
    'Use this platform for public-safe discovery until KVK/legal named-company release is approved.',
  )

  const packageBoundaries = tables.packages.filter((row) => cleanText(row.evidence_boundary).length > 20).length
  add(
    'package-evidence-boundary',
    packageBoundaries === tables.packages.length ? 'info' : 'warning',
    packageBoundaries === tables.packages.length ? 'pass' : 'gate',
    `${packageBoundaries}/${tables.packages.length} package rows include evidence boundaries.`,
    'grounded_capability_packages.evidence_boundary',
    packageBoundaries === tables.packages.length ? 'No action.' : 'Add evidence boundaries before public release.',
  )

  const blockers = rows.filter((row) => row.severity === 'blocker' && row.status === 'fail').length
  add(
    'workflow7-public-release-status',
    blockers ? 'blocker' : 'info',
    blockers ? 'fail' : 'pass',
    blockers ? `${blockers} blockers found.` : 'No public-safe blockers found for narrative artifact generation.',
    'Workflow 7 audit',
    blockers ? 'Fix blockers and rerun Workflow 7.' : 'Public-safe narrative artifacts can be shared with stated gates.',
  )

  return rows
}

function finalReportMarkdown(context, moduleNotes, auditRows) {
  const blockers = auditRows.filter((row) => row.severity === 'blocker' && row.status === 'fail').length
  return [
    executiveBrief(context, moduleNotes),
    '',
    `## Public Release Audit`,
    '',
    mdList([
      `Public-safe blockers: ${blockers}`,
      `Narrative modules generated: ${moduleNotes.length}`,
      `Primary source URLs represented: ${context.sourceUrls.length}`,
      `Named-company gate: ${context.namedClientCount} approved named companies; keep KVK target profiles anonymized.`,
    ]),
    '',
    `## Source URLs Sample`,
    '',
    mdList(context.sourceUrls.slice(0, 12)),
  ].join('\n')
}

function writeHtmlReport(region, markdown) {
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${htmlEscape(region.province)} Scientific Intelligence Report</title>
  <style>
    body { font-family: Inter, Arial, sans-serif; margin: 48px; color: #172033; line-height: 1.55; }
    h1 { font-size: 32px; margin-bottom: 8px; }
    h2 { font-size: 22px; margin-top: 32px; border-top: 1px solid #d8e1e8; padding-top: 18px; }
    h3 { font-size: 18px; margin-top: 24px; }
    table { border-collapse: collapse; width: 100%; margin: 16px 0 24px; font-size: 12px; }
    th, td { border: 1px solid #d8e1e8; padding: 8px; vertical-align: top; }
    th { background: #eef6f8; text-align: left; }
    ul { padding-left: 22px; }
    @media print { body { margin: 22mm; } a { color: inherit; } }
  </style>
</head>
<body>
${simpleMarkdownToHtml(markdown)}
</body>
</html>`
  writeText(path.join(reportRoot, region.slug, '02_reports_pdf', `${region.prefix}_scientific_intelligence_report.html`), html)
}

function updateManifest(region) {
  const file = path.join(reportRoot, region.slug, '00_overview/manifest.csv')
  const parsed = readCsv(file)
  const headers = parsed.headers.length ? parsed.headers : ['artifact', 'path', 'source_status', 'notes']
  const rows = parsed.records.filter((row) => row.artifact !== 'Workflow 7 narrative reports and audit')
  rows.push({
    artifact: 'Workflow 7 narrative reports and audit',
    path: `/reports/${region.slug}/05_docs_markdown/${region.prefix}_executive_brief.md`,
    source_status: `generated narrative and audit ${buildDate}`,
    notes: 'Generates module notes, executive brief, print-ready HTML report, workflow manifest, and public-safe audit from current report CSV evidence.',
  })
  writeCsv(file, headers, rows)
}

function writeRegionOutputs(region, options = {}) {
  const tables = readRegionTables(region)
  const context = buildContext(region, tables)
  const moduleDir = path.join(reportRoot, region.slug, '05_docs_markdown/modules')
  const moduleNotes = modules.map((module) => {
    const markdown = moduleNarrative(module, context)
    const relativePath = `05_docs_markdown/modules/${region.prefix}_${module.id}.md`
    const file = path.join(reportRoot, region.slug, relativePath)
    if (!options.auditOnly) writeText(file, markdown)
    return { ...module, path: relativePath, markdown }
  })
  const auditModuleNotes = options.auditOnly
    ? moduleNotes.filter((note) => fs.existsSync(path.join(reportRoot, region.slug, note.path)))
    : moduleNotes

  const brief = executiveBrief(context, moduleNotes)
  const auditRows = auditRegion(context, auditModuleNotes)
  const finalMarkdown = finalReportMarkdown(context, moduleNotes, auditRows)
  const auditMarkdown = [
    `# ${region.province} Public-Safe Audit`,
    '',
    `Generated: ${buildDate}`,
    '',
    mdTable(['check_id', 'severity', 'status', 'finding', 'recommendation'], auditRows),
  ].join('\n')
  const workflowManifest = {
    generated_at: buildDate,
    region: region.province,
    region_code: region.code,
    module_notes: moduleNotes.map((note) => ({ id: note.id, title: note.title, path: note.path })),
    final_report_markdown: `01_final_report/${region.prefix}_scientific_intelligence_final_report.md`,
    print_ready_html: `02_reports_pdf/${region.prefix}_scientific_intelligence_report.html`,
    audit_report: `06_audit/${region.prefix}_public_safe_audit.md`,
    evidence_boundary: 'Public-safe first-layer intelligence; named companies, personal names, owner interviews, patents/procurement, and investment tickets remain validation gates.',
  }

  if (!options.auditOnly) {
    writeText(path.join(reportRoot, region.slug, '05_docs_markdown', `${region.prefix}_executive_brief.md`), brief)
    writeText(path.join(reportRoot, region.slug, '01_final_report', `${region.prefix}_scientific_intelligence_final_report.md`), finalMarkdown)
    writeHtmlReport(region, finalMarkdown)
    writeText(path.join(reportRoot, region.slug, '06_workflows', `${region.prefix}_workflow7_manifest.json`), JSON.stringify(workflowManifest, null, 2))
    updateManifest(region)
  } else if (!fs.existsSync(moduleDir)) {
    fs.mkdirSync(moduleDir, { recursive: true })
  }

  writeText(path.join(reportRoot, region.slug, '06_audit', `${region.prefix}_public_safe_audit.md`), auditMarkdown)
  writeCsv(path.join(reportRoot, region.slug, '06_audit', `${region.prefix}_audit_findings.csv`), [
    'region_code', 'region_name', 'check_id', 'severity', 'status', 'finding', 'evidence', 'recommendation',
  ], auditRows)

  return {
    region,
    context,
    auditRows,
    moduleNotes: auditModuleNotes,
  }
}

export function runWorkflow7(options = {}) {
  fs.mkdirSync(qualityRoot, { recursive: true })
  const results = regions.map((region) => writeRegionOutputs(region, options))
  const allAuditRows = results.flatMap((result) => result.auditRows)
  const summaryRows = results.map(({ region, context, auditRows, moduleNotes }) => {
    const blockers = auditRows.filter((row) => row.severity === 'blocker' && row.status === 'fail').length
    const gates = auditRows.filter((row) => row.status === 'gate').length
    return {
      state_code: region.code,
      state_name: region.province,
      module_notes: moduleNotes.length,
      establishment_base: context.totalEstablishments,
      average_investment_readiness: context.avgInvestmentReadiness,
      average_package_score: context.avgPackageScore,
      average_pilot_feasibility: context.avgPilotScore,
      public_safe_target_profiles: context.publicSafeClients,
      approved_named_companies: context.namedClientCount,
      blockers,
      gates,
      public_safe_status: blockers ? 'blocked' : 'pass_with_named-company_gate',
    }
  })

  writeCsv(path.join(qualityRoot, 'nl_workflow7_audit_findings.csv'), [
    'region_code', 'region_name', 'check_id', 'severity', 'status', 'finding', 'evidence', 'recommendation',
  ], allAuditRows)
  writeCsv(path.join(qualityRoot, 'nl_workflow7_audit_summary.csv'), [
    'state_code',
    'state_name',
    'module_notes',
    'establishment_base',
    'average_investment_readiness',
    'average_package_score',
    'average_pilot_feasibility',
    'public_safe_target_profiles',
    'approved_named_companies',
    'blockers',
    'gates',
    'public_safe_status',
  ], summaryRows)
  writeText(path.join(qualityRoot, 'nl_workflow7_audit_report.md'), [
    '# NL Workflow 7 Audit Summary',
    '',
    `Generated: ${buildDate}`,
    '',
    mdTable(['state_name', 'module_notes', 'blockers', 'gates', 'public_safe_status'], summaryRows),
    '',
    'Named company publication remains blocked until KVK/legal approval exists. Current artifacts are public-safe narrative and audit outputs.',
  ].join('\n'))

  console.log(`${options.auditOnly ? 'Audited' : 'Generated'} Workflow 7 narrative artifacts for ${results.length} provinces`)
  console.log(`${options.auditOnly ? 'Validated' : 'Generated'} ${summaryRows.reduce((total, row) => total + numberValue(row.module_notes), 0)} module notes`)
  console.log(`Audit findings: ${allAuditRows.length}`)
  console.log(`Public-safe blockers: ${summaryRows.reduce((total, row) => total + numberValue(row.blockers), 0)}`)
  return { results, allAuditRows, summaryRows }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  runWorkflow7({ auditOnly: process.argv.includes('--audit-only') })
}
