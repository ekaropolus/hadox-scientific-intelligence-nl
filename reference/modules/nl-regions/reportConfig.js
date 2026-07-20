const commonTables = (slug, prefix, hasPriorityExecution = true, researcherClean = false) => {
  const core = `/reports/${slug}/03_csv_core`
  const detail = `/reports/${slug}/04_csv_detail`
  const researcherSuffix = researcherClean ? '_clean' : ''

  return {
    manifest: `/reports/${slug}/00_overview/manifest.csv`,
    finalReport: `/reports/${slug}/01_final_report/${prefix}_scientific_intelligence_final_report.md`,
    clientGuide: `/reports/${slug}/01_final_report/${prefix}_client_guide.pdf`,
    bundle: `/reports/${slug}/01_final_report/${prefix}_scientific_intelligence_bundle.pdf`,
    printReport: `/reports/${slug}/02_reports_pdf/${prefix}_scientific_intelligence_report.html`,
    sectorSummary: `${core}/${prefix}_sector_summary.csv`,
    municipalitySummary: `${core}/${prefix}_municipality_summary.csv`,
    offerLineSummary: `${core}/${prefix}_offer_line_summary.csv`,
    strategicVehicleSummary: `${core}/${prefix}_strategic_vehicle_summary.csv`,
    marketCompanySegments: `${core}/${prefix}_market_company_segments.csv`,
    lineOperatingProspective: `${core}/${prefix}_line_operating_prospective.csv`,
    lineFinancialRoadmap: `${core}/${prefix}_line_financial_roadmap.csv`,
    priorityLineExecutionPortfolio: hasPriorityExecution ? `${core}/${prefix}_priority_line_execution_portfolio.csv` : null,
    priorityLineExecutionFichas: hasPriorityExecution ? `${core}/${prefix}_priority_line_execution_fichas.csv` : null,
    groundedCapabilityPackages: `${core}/${prefix}_grounded_capability_packages.csv`,
    groundedPackagePriorityTop4: `${core}/${prefix}_grounded_package_priority_top4.csv`,
    groundedPackage90dPlans: `${core}/${prefix}_grounded_package_90d_plans.csv`,
    groundedPackageWeeklyBoardSummary: `${core}/${prefix}_grounded_package_weekly_board_summary.csv`,
    groundedPackageNamedSummary: `${core}/${prefix}_grounded_package_named_summary.csv`,
    groundedPackagePilotClients: `${core}/${prefix}_grounded_package_pilot_clients_concrete.csv`,
    opportunityGraph: `${detail}/${prefix}_opportunity_graph.csv`,
    marketEntrySegmentEvidence: `${detail}/${prefix}_market_entry_segment_evidence.csv`,
    sectorCandidates: `${detail}/${prefix}_sector_candidates.csv`,
    researcherProductIntelligence: `${detail}/${prefix}_researcher_product_intelligence${researcherSuffix}.csv`,
    researcherExternalOutputs: `${detail}/${prefix}_researcher_external_outputs${researcherSuffix}.csv`,
    researcherResolutionStatus: `${detail}/${prefix}_researcher_resolution_status.csv`,
    refinedLineMatch: `${detail}/${prefix}_refined_line_match_enriched.csv`,
    officialSignalAssessment: `${detail}/${prefix}_official_signal_assessment.csv`,
    groundedCapabilityMatrix: `${detail}/${prefix}_grounded_capability_matrix.csv`,
    groundedCapabilityPackageMembers: `${detail}/${prefix}_grounded_capability_package_members.csv`,
    groundedPackagePortfolio: `${detail}/${prefix}_grounded_package_portfolio.csv`,
    groundedPackageWeeklyBoard: `${detail}/${prefix}_grounded_package_weekly_board.csv`,
    groundedPackageNamedWeeklyBoard: `${detail}/${prefix}_grounded_package_named_weekly_board.csv`,
  }
}

const buildState = (state) => ({
  ...state,
  tables: commonTables(state.slug, state.prefix, state.hasPriorityExecution, state.researcherClean),
})

export const stateReports = [
  {
    id: 'groningen',
    title: 'Groningen',
    code: 'NL-GR',
    slug: 'groningen',
    prefix: 'nl-gr',
    accent: 'success',
    thesis: 'Groningen is the northern knowledge and energy-transition anchor, with investable routes around healthy ageing, hydrogen systems, digital infrastructure, and regional resilience.',
  },
  {
    id: 'friesland',
    title: 'Friesland',
    code: 'NL-FR',
    slug: 'friesland',
    prefix: 'nl-fr',
    accent: 'info',
    thesis: 'Friesland is positioned for water technology, circular materials, agrifood innovation, and applied SME pilots connected to northern logistics and climate adaptation.',
  },
  {
    id: 'drenthe',
    title: 'Drenthe',
    code: 'NL-DR',
    slug: 'drenthe',
    prefix: 'nl-dr',
    accent: 'warning',
    thesis: 'Drenthe should be read as a living-lab and applied-industry province where health, energy, rural mobility, and circular production can be validated at practical scale.',
  },
  {
    id: 'overijssel',
    title: 'Overijssel',
    code: 'NL-OV',
    slug: 'overijssel',
    prefix: 'nl-ov',
    accent: 'primary',
    thesis: 'Overijssel is a strong deep-tech and manufacturing bridge, with Twente-linked robotics, materials, photonics, medtech, and industrial digitalization opportunities.',
  },
  {
    id: 'flevoland',
    title: 'Flevoland',
    code: 'NL-FL',
    slug: 'flevoland',
    prefix: 'nl-fl',
    accent: 'info',
    thesis: 'Flevoland is suited to controlled pilots in agrifood systems, logistics, circular land use, renewable energy, and data-driven spatial planning.',
  },
  {
    id: 'gelderland',
    title: 'Gelderland',
    code: 'NL-GE',
    slug: 'gelderland',
    prefix: 'nl-ge',
    accent: 'success',
    thesis: 'Gelderland combines life sciences, food systems, health, environmental technology, and logistics corridors into a broad science-to-market investment base.',
  },
  {
    id: 'utrecht',
    title: 'Utrecht',
    code: 'NL-UT',
    slug: 'utrecht',
    prefix: 'nl-ut',
    accent: 'primary',
    thesis: 'Utrecht is a compact national knowledge hub for health, climate, data science, public innovation, and platform-scale services with strong consortium potential.',
  },
  {
    id: 'noord-holland',
    title: 'Noord-Holland',
    code: 'NL-NH',
    slug: 'noord-holland',
    prefix: 'nl-nh',
    accent: 'success',
    thesis: 'Noord-Holland should expose investment theses around digital services, health and creative technology, finance-adjacent analytics, and airport-linked international market access.',
  },
  {
    id: 'zuid-holland',
    title: 'Zuid-Holland',
    code: 'NL-ZH',
    slug: 'zuid-holland',
    prefix: 'nl-zh',
    accent: 'info',
    thesis: 'Zuid-Holland is expected to anchor the Netherlands platform through university density, port and logistics demand, life-science capacity, and internationally visible public research assets.',
  },
  {
    id: 'zeeland',
    title: 'Zeeland',
    code: 'NL-ZE',
    slug: 'zeeland',
    prefix: 'nl-ze',
    accent: 'warning',
    thesis: 'Zeeland is an applied coastal-industry platform for marine systems, offshore energy, water safety, bio-based processing, and port-adjacent industrial services.',
  },
  {
    id: 'noord-brabant',
    title: 'Noord-Brabant',
    code: 'NL-NB',
    slug: 'noord-brabant',
    prefix: 'nl-nb',
    accent: 'primary',
    thesis: 'Noord-Brabant should become the industrial deep-tech comparator, with semiconductors, advanced manufacturing, photonics, embedded systems, and university-industry pilot routes.',
  },
  {
    id: 'limburg',
    title: 'Limburg',
    code: 'NL-LI',
    slug: 'limburg',
    prefix: 'nl-li',
    accent: 'danger',
    thesis: 'Limburg is a cross-border industrial and health-materials corridor where chemistry, logistics, medtech, circular manufacturing, and EU market access can be packaged for investment.',
  },
].map((state) =>
  buildState({
    packageDate: '2026-05-01',
    mode: 'Seed Evidence',
    hasPriorityExecution: true,
    researcherClean: true,
    ...state,
  }),
)

const controlSet = {
  dashboard: [
    {
      title: 'Investor Brief Controls',
      items: [
        { id: 'lens-brief', label: 'Decision brief', kind: 'lens', value: 'brief' },
        { id: 'lens-gates', label: 'Investment gates', kind: 'lens', value: 'gates' },
        { id: 'lens-provinces', label: 'Province comparison', kind: 'lens', value: 'provinces' },
      ],
    },
  ],
  market: [
    {
      title: 'Market Controls',
      items: [
        { id: 'lens-entry', label: 'Entry brief', kind: 'lens', value: 'entry' },
        { id: 'lens-demand', label: 'Demand corridor', kind: 'lens', value: 'demand' },
        { id: 'lens-pilots', label: 'Pilot zones', kind: 'lens', value: 'pilots' },
        { id: 'lens-vehicles', label: 'Vehicles', kind: 'lens', value: 'vehicles' },
      ],
    },
    { title: 'Depth', items: [{ id: 'top-5', label: 'Top 5', kind: 'depth', value: 5 }, { id: 'top-10', label: 'Top 10', kind: 'depth', value: 10 }] },
  ],
  science: [
    {
      title: 'Science Controls',
      items: [
        { id: 'lens-institutions', label: 'Institutions', kind: 'lens', value: 'institutions' },
        { id: 'lens-disciplines', label: 'Disciplines', kind: 'lens', value: 'disciplines' },
        { id: 'lens-researchers', label: 'Researchers', kind: 'lens', value: 'researchers' },
      ],
    },
  ],
  product: [
    {
      title: 'Product Controls',
      items: [
        { id: 'lens-demand', label: 'Demand', kind: 'lens', value: 'demand' },
        { id: 'lens-readiness', label: 'Readiness', kind: 'lens', value: 'readiness' },
        { id: 'lens-vehicles', label: 'Vehicles', kind: 'lens', value: 'vehicles' },
      ],
    },
  ],
  roadmap: [
    {
      title: 'Roadmap Controls',
      items: [
        { id: 'lens-time', label: 'Time to revenue', kind: 'lens', value: 'time' },
        { id: 'lens-budget', label: 'Budget bands', kind: 'lens', value: 'budget' },
        { id: 'lens-risk', label: 'Risk pressure', kind: 'lens', value: 'risk' },
      ],
    },
  ],
  execution: [
    {
      title: 'Execution Controls',
      items: [
        { id: 'lens-tier', label: 'Tier flow', kind: 'lens', value: 'tier' },
        { id: 'lens-consortium', label: 'Consortium', kind: 'lens', value: 'consortium' },
        { id: 'lens-clients', label: 'Target clients', kind: 'lens', value: 'clients' },
      ],
    },
  ],
  grounded: [
    {
      title: 'Evidence Controls',
      items: [
        { id: 'lens-researchers', label: 'Researcher count', kind: 'lens', value: 'researchers' },
        { id: 'lens-lines', label: 'Parent lines', kind: 'lens', value: 'lines' },
        { id: 'lens-boundary', label: 'Evidence boundary', kind: 'lens', value: 'boundary' },
      ],
    },
  ],
  board: [
    {
      title: 'Board Controls',
      items: [
        { id: 'lens-goals', label: 'Goals', kind: 'lens', value: 'goals' },
        { id: 'lens-gates', label: 'Gates', kind: 'lens', value: 'gates' },
        { id: 'lens-risks', label: 'Risks', kind: 'lens', value: 'risks' },
      ],
    },
  ],
  clients: [
    {
      title: 'Client Proof Controls',
      items: [
        { id: 'view-pipeline', label: 'Proof funnel', kind: 'view', value: 'pipeline' },
        { id: 'view-matrix', label: 'Fit matrix', kind: 'view', value: 'matrix' },
        { id: 'view-shortlist', label: 'Shortlist', kind: 'view', value: 'shortlist' },
      ],
    },
  ],
}

const buildModule = ({ id, title, summary, icon, controls, defaultLens = 'readiness' }) => ({
  id,
  title,
  summary,
  eyebrow: 'Netherlands science investment module',
  accent: 'primary',
  icon,
  route: `/intelligence/${id}`,
  permissions: ['science:read', 'business:read', 'reports:read'],
  controlGroups: controls,
  defaultLens,
})

export const modulePlugins = [
  buildModule({
    id: 'investment-dashboard',
    title: 'Investment Dashboard',
    icon: 'activity',
    defaultLens: 'brief',
    controls: controlSet.dashboard,
    summary: 'Investor decision brief for Dutch science opportunities: gates, capital bands, evidence confidence, target profiles, and first 90-day proof moves.',
  }),
  buildModule({
    id: 'market-intelligence',
    title: 'Market Intelligence',
    icon: 'bar-chart',
    defaultLens: 'entry',
    controls: controlSet.market,
    summary: 'Market-entry intelligence for Dutch science investment: demand corridors, pilot zones, targetability, entry vehicles, and public-safe buyer archetype evidence.',
  }),
  buildModule({
    id: 'science-capacity',
    title: 'Science Capacity',
    icon: 'activity',
    defaultLens: 'institutions',
    controls: controlSet.science,
    summary: 'Researcher, institution, discipline, and works evidence supporting science-to-market claims.',
  }),
  buildModule({
    id: 'product-lines',
    title: 'Product Lines',
    icon: 'git-branch',
    defaultLens: 'demand',
    controls: controlSet.product,
    summary: 'Investable science-backed product and service lines, with vehicles and readiness signals.',
  }),
  buildModule({
    id: 'roadmap',
    title: 'Roadmap',
    icon: 'trending-up',
    defaultLens: 'time',
    controls: controlSet.roadmap,
    summary: 'Operating prospective, capital bands, revenue timing, and 12/24/36-month milestones.',
  }),
  buildModule({
    id: 'priority-execution',
    title: 'Priority Execution',
    icon: 'target',
    defaultLens: 'tier',
    controls: controlSet.execution,
    summary: 'Ranked projects, consortium logic, target clients, execution thesis, and budget sequencing.',
  }),
  buildModule({
    id: 'grounded-packages',
    title: 'Grounded Packages',
    icon: 'grid',
    defaultLens: 'researchers',
    controls: controlSet.grounded,
    summary: 'Evidence-backed capability packages grounded in researchers, works, topics, and institutions.',
  }),
  buildModule({
    id: 'ninety-day-board',
    title: '90-Day Board',
    icon: 'file-analytics',
    defaultLens: 'goals',
    controls: controlSet.board,
    summary: 'Near-term execution plans, gates, risks, owners, cadence, and first deliverables.',
  }),
  buildModule({
    id: 'pilot-clients',
    title: 'Pilot Clients',
    icon: 'briefcase',
    defaultLens: 'pipeline',
    controls: controlSet.clients,
    summary: 'Named accounts, science packages, outreach readiness, and 90-day proof paths for international science investment.',
  }),
]
