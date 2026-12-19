import type { MasterDirectoryPart } from './masterKnowledgeDirectory';

export const MASTER_DIRECTORY_PARTS_22_TO_26: MasterDirectoryPart[] = [
  {
    partNumber: 22,
    title: 'Business, Economics & Finance',
    pillar: 'INTELLIGENCE',
    summary:
      'Entrepreneurship, strategy, business intelligence, market & competitor research, financial modelling/analysis, investment & economic research, valuation, customer/sales analytics, brand/marketing/product management, supply chain, operations research, risk, portfolio analysis, and process engineering.',
    entries: [
      {
        id: 'entrepreneurship',
        name: 'Entrepreneurship',
        coreMechanics:
          'Identifying urgent unsolved problems, validating real customer willingness to pay rapidly, assembling resilient teams, managing cash runway, and building repeatable value-capture engines.',
        keyArchitectures:
          'Lean Customer Discovery, value-proposition & unit-economics loops (LTV:CAC, payback period, gross margin, burn multiple), MVP validation, distribution-first GTM, and founder-market fit.',
        tradeOffsAndPitfalls:
          'Building for 12 months in stealth before talking to paying customers, premature scaling before product-market fit, and confusing fundraising headlines with sustainable revenue.',
        keywords: ['entrepreneurship', 'startup', 'product-market fit', 'mvp', 'unit economics', 'runway', 'founder', 'bootstrapping'],
      },
      {
        id: 'business-strategy',
        name: 'Business Strategy',
        coreMechanics:
          'Making coherent, integrated, hard-to-reverse choices about where to play and how to win so an organization builds durable competitive advantage over time.',
        keyArchitectures:
          'Rumelt strategy kernel (diagnosis, guiding policy, coherent actions), Porter’s Five Forces, Hamilton Helmer’s 7 Powers (network effects, switching costs, scale, brand, cornered resource), and Playing to Win.',
        tradeOffsAndPitfalls:
          'Mistaking a wish list of fluffy goals ("grow 3x and be the best") for an actual strategy, refusing to state what you will NOT do, and failing to align resources with the chosen bottleneck.',
        keywords: ['business strategy', 'competitive advantage', 'moat', 'porter five forces', '7 powers', 'where to play', 'strategic plan'],
      },
      {
        id: 'business-intelligence-analytics',
        name: 'Business Intelligence',
        coreMechanics:
          'Turning operational company data into trusted, single-source-of-truth executive metrics, cohort views, variance diagnostics, and self-serve decision reporting.',
        keyArchitectures:
          'Governed semantic metric layer (consistent MRR/NRR/churn/margin definitions), star-schema marts, executive KPI trees, scheduled alerts, and drill-through operational dashboards.',
        tradeOffsAndPitfalls:
          'Three departments showing three conflicting "revenue" numbers in the same board meeting, drowning executives in 50 lagging metrics, and ignoring data-freshness gaps.',
        keywords: ['business intelligence', 'kpi tree', 'executive dashboard', 'mrr', 'churn', 'semantic layer', 'metric governance'],
      },
      {
        id: 'market-research-strategy',
        name: 'Market Research',
        coreMechanics:
          'Quantifying commercial opportunity, buyer segments, price elasticity, switching triggers, and channel demand to de-risk product launches and expansion decisions.',
        keyArchitectures:
          'Bottom-up TAM/SAM/SOM sizing, Van Westendorp / Gabor-Granger pricing studies, win/loss buyer interviews, conjoint analysis, and triangulated industry-filing + primary survey evidence.',
        tradeOffsAndPitfalls:
          'Claiming "if we just capture 1% of a $100B market" without a credible bottom-up acquisition path, biased convenience samples, and treating enthusiastic free-tier praise as paid intent.',
        keywords: ['market sizing', 'tam sam som', 'buyer persona', 'price elasticity', 'conjoint', 'win loss analysis'],
      },
      {
        id: 'competitor-analysis',
        name: 'Competitor Analysis',
        coreMechanics:
          'Mapping direct, indirect, and "do-nothing" alternatives across positioning, pricing, feature depth, distribution moats, customer complaints, and strategic vulnerability.',
        keyArchitectures:
          'Feature-vs-value positioning matrices, pricing-tier teardowns, customer-review gap mining, value-curve canvas (eliminate/reduce/raise/create), and ongoing signal tracking.',
        tradeOffsAndPitfalls:
          'Obsessing over competitors’ feature checklists instead of customers’ unmet jobs (blindly copying their mistakes), and ignoring the status quo / spreadsheet substitute.',
        keywords: ['competitor analysis', 'competitive landscape', 'positioning map', 'pricing teardown', 'value curve', 'swot'],
      },
      {
        id: 'financial-modelling',
        name: 'Financial Modelling',
        coreMechanics:
          'Building dynamic, auditable, driver-based mathematical forecasts linking operational assumptions to projected income statement, balance sheet, cash flows, and valuation outputs.',
        keyArchitectures:
          'Integrated 3-statement models (balance sheet check = 0), separated inputs/calculations/outputs, scenario & 2D sensitivity tables, working-capital schedules, and Monte Carlo stress tests.',
        tradeOffsAndPitfalls:
          'Hardcoding magic numbers inside formulas, unlinked cash-flow signs causing a silent balance-sheet imbalance, and confusing 4-decimal false precision with forecast certainty.',
        keywords: ['financial modelling', 'financial modeling', '3-statement model', 'dcf model', 'sensitivity analysis', 'forecasting', 'cash flow'],
      },
      {
        id: 'financial-analysis',
        name: 'Financial Analysis',
        coreMechanics:
          'Diagnosing a company’s profitability, liquidity, solvency, efficiency, and cash-generation quality from audited statements, footnotes, and multi-year peer trends.',
        keyArchitectures:
          'DuPont ROE decomposition, ratio analysis (gross/EBITDA/net margin, ROIC, current/quick, Debt/EBITDA, interest coverage), free cash flow conversion, and cash-conversion-cycle tracking.',
        tradeOffsAndPitfalls:
          'Treating headline accounting net income or "adjusted EBITDA" as real cash without checking operating cash flow, capex, stock-based comp, or off-balance-sheet footnote obligations.',
        keywords: ['financial analysis', 'income statement', 'balance sheet', 'roic', 'ebitda', 'free cash flow', 'financial ratios'],
      },
      {
        id: 'investment-research',
        name: 'Investment Research',
        coreMechanics:
          'Constructing falsifiable, evidence-backed investment theses evaluating business durability, management capital allocation, valuation margin of safety, catalysts, and key bear risks.',
        keyArchitectures:
          'Bull/base/bear thesis memos, primary filings (10-K/10-Q/earnings transcripts), expectations investing, ROIC vs WACC spread analysis, and explicit disconfirming-evidence triggers.',
        tradeOffsAndPitfalls:
          'Story-driven confirmation bias ignoring valuation multiples, extrapolating peak cyclical margins forever, and failing to separate educational research from personalized financial advice.',
        keywords: ['investment research', 'equity research', 'investment thesis', 'margin of safety', '10-k', 'capital allocation', 'bear case'],
      },
      {
        id: 'economic-research',
        name: 'Economic Research',
        coreMechanics:
          'Analyzing incentives, scarcity, supply-demand equilibria, market failures, inflation, employment, monetary/fiscal policy, trade, productivity, and causal policy impacts.',
        keyArchitectures:
          'Micro/macro models (elasticity, game theory, Taylor rule, AD-AS, balance of payments), natural-experiment econometrics (DiD, IV, RDD), CPI/PCE/GDP deflators, and real vs nominal adjustment.',
        tradeOffsAndPitfalls:
          'Confusing correlation with causation in macro time series, forgetting to adjust nominal figures for inflation/population, and ignoring second-order general-equilibrium substitution effects.',
        keywords: ['economic research', 'macroeconomics', 'microeconomics', 'inflation', 'monetary policy', 'econometrics', 'gdp', 'fiscal policy'],
      },
      {
        id: 'business-valuation',
        name: 'Business Valuation',
        coreMechanics:
          'Estimating intrinsic and relative enterprise/equity value by triangulating discounted future cash flows, comparable public multiples, precedent transactions, and asset floors.',
        keyArchitectures:
          'Unlevered DCF (FCFF discounted at WACC, Gordon growth/exit multiple terminal value), EV/EBITDA, EV/Revenue, P/E, EV-to-Equity bridge (cash, debt, minority interest), and valuation football fields.',
        tradeOffsAndPitfalls:
          'Terminal growth rate exceeding long-run nominal GDP, mismatching enterprise-level numerators (EV) with equity-level denominators (net income), and letting 85% of value hide in fragile assumptions.',
        keywords: ['business valuation', 'dcf', 'wacc', 'enterprise value', 'valuation multiples', 'terminal value', 'intrinsic value'],
      },
      {
        id: 'customer-analytics',
        name: 'Customer Analytics',
        coreMechanics:
          'Understanding acquisition, activation, engagement, retention, expansion, and churn dynamics across customer cohorts to maximize durable lifetime value and product health.',
        keyArchitectures:
          'Retention cohort triangular curves, RFM segmentation, net/gross dollar retention (NDR/GDR), survival/hazard churn models, LTV vs payback cohorts, and funnel drop-off attribution.',
        tradeOffsAndPitfalls:
          'Blended average metrics hiding rotting recent cohorts behind loyal legacy ones, extrapolating 3-month retention to infinite LTV, and confusing survey NPS with actual repeat retention.',
        keywords: ['customer analytics', 'cohort analysis', 'retention curve', 'ltv cac', 'churn prediction', 'rfm', 'net dollar retention'],
      },
      {
        id: 'brand-management',
        name: 'Brand Management',
        coreMechanics:
          'Building, protecting, and compounding distinctive memory structures, trust, emotional meaning, and price-premium equity across every customer touchpoint over the long term.',
        keyArchitectures:
          'Brand positioning & architecture (branded house vs house of brands), distinctive brand assets, mental & physical availability (Sharp), brand-equity tracking, and consistent governance.',
        tradeOffsAndPitfalls:
          'Constant restless rebrands throwing away hard-won distinctive recognition, chasing short-term heavy discounting that trains customers never to pay full price, and promise-vs-product gaps.',
        keywords: ['brand management', 'brand equity', 'brand positioning', 'brand architecture', 'distinctive assets', 'rebranding'],
      },
      {
        id: 'marketing-strategy',
        name: 'Marketing Strategy',
        coreMechanics:
          'Aligning segmentation, targeting, positioning, messaging, pricing, and owned/earned/paid distribution channels to drive compounding, incremental, profitable demand.',
        keyArchitectures:
          'STP framework, brand-building vs performance activation balance, incrementality/geo-lift testing, marketing mix modeling (MMM), content/SEO/PLG/referral loops, and channel-message fit.',
        tradeOffsAndPitfalls:
          'Over-crediting last-click branded search ads for demand that brand/word-of-mouth already created, spreading budget thinly across 10 channels, and promoting before fixing onboarding leaks.',
        keywords: ['marketing strategy', 'go-to-market', 'gtm', 'acquisition channel', 'incrementality', 'positioning', 'growth loop', 'mmm'],
      },
      {
        id: 'sales-analytics',
        name: 'Sales Analytics',
        coreMechanics:
          'Measuring pipeline health, stage conversion velocity, win rates, quota attainment, deal-cycle bottlenecks, and territory capacity to produce reliable revenue forecasts.',
        keyArchitectures:
          'Sales velocity formula ($(\\text{Opps} \\times \\text{ACV} \\times \\text{Win Rate}) / \\text{Cycle Length}$), pipeline coverage ratios, stage-aging waterfalls, cohort ramp curves, and MEDDPICC/weighted forecasting.',
        tradeOffsAndPitfalls:
          'Bloated "zombie" deals sitting untouched in late stages inflating fake pipeline coverage, sandbagging/happy-ears rep estimates, and discounting wildly on the last day of every quarter.',
        keywords: ['sales analytics', 'sales pipeline', 'sales velocity', 'win rate', 'acv', 'quota attainment', 'revenue forecast'],
      },
      {
        id: 'product-management',
        name: 'Product Management',
        coreMechanics:
          'Maximizing customer and business impact by discovering valuable problems, prioritizing ruthlessly under finite engineering capacity, aligning cross-functional teams, and measuring outcomes.',
        keyArchitectures:
          'Outcome-based roadmaps, opportunity solution trees, RICE/ICE/cost-of-delay prioritization, concise PRDs (problem/goals/non-goals/risks/metrics), North Star + guardrail metrics, and staged rollouts.',
        tradeOffsAndPitfalls:
          'Measuring success by shipped feature count ("feature factory") instead of user outcome change, letting the loudest stakeholder hijack priority, and omitting guardrail metrics during experiments.',
        keywords: ['product management', 'product roadmap', 'prd', 'prioritization', 'rice score', 'north star metric', 'product discovery'],
      },
      {
        id: 'supply-chain-management',
        name: 'Supply Chain Management',
        coreMechanics:
          'Coordinating sourcing, production, inventory, warehousing, logistics, and demand planning to balance service level, landed cost, lead time, and resilience against disruption.',
        keyArchitectures:
          'EOQ & safety-stock ($z \\sigma \\sqrt{L}$) formulas, ABC/XYZ segmentation, S&OP/IBP planning, multi-sourcing redundancy, bullwhip-effect dampening, and Incoterms/landed-cost modeling.',
        tradeOffsAndPitfalls:
          'Brittle hyper-lean single-source just-in-time chains collapsing on one port/supplier shock, bullwhip inventory whipsaws from unshared end-demand data, and ignoring carrying/obsolescence costs.',
        keywords: ['supply chain', 'inventory management', 'safety stock', 'logistics', 'bullwhip effect', 'procurement', 'lead time'],
      },
      {
        id: 'operational-research',
        name: 'Operational Research',
        coreMechanics:
          'Formulating and solving constrained allocation, scheduling, routing, queuing, and network-flow problems mathematically to maximize throughput or minimize cost/wait time.',
        keyArchitectures:
          'Linear & mixed-integer programming (LP/MILP), network flows (min-cost/max-flow), vehicle routing (VRP), queuing theory (Little’s Law $L=\\lambda W$, M/M/c), dynamic programming, and discrete-event simulation.',
        tradeOffsAndPitfalls:
          'Running servers/lines at 99% utilization (wait times explode asymptotically under variance!), missing real-world soft constraints, and treating deterministic inputs as variance-free.',
        keywords: ['operational research', 'operations research', 'linear programming', 'milp', 'queuing theory', 'littles law', 'scheduling', 'vrp'],
      },
      {
        id: 'risk-management',
        name: 'Risk Management',
        coreMechanics:
          'Identifying, quantifying, prioritizing, mitigating, transferring, and monitoring financial, operational, strategic, regulatory, and tail-risk exposures across an enterprise.',
        keyArchitectures:
          'Likelihood $\\times$ impact matrices (plus fat-tail stress tests), VaR / Conditional VaR (Expected Shortfall), scenario/reverse stress testing, hedging, insurance, and three-lines-of-defense governance.',
        tradeOffsAndPitfalls:
          'Relying on Gaussian normal-distribution models that blindside firms during correlated crisis tail events, and turning risk registers into dusty checkbox spreadsheets nobody updates.',
        keywords: ['risk management', 'expected shortfall', 'stress testing', 'hedging', 'tail risk', 'enterprise risk', 'mitigation'],
      },
      {
        id: 'portfolio-analysis',
        name: 'Portfolio Analysis',
        coreMechanics:
          'Evaluating and constructing diversified multi-asset portfolios by balancing expected return, volatility, covariance/correlation, drawdown, liquidity, fees, taxes, and investor horizon.',
        keyArchitectures:
          'Mean-variance efficient frontier (Markowitz), CAPM/Fama-French factor exposures, Sharpe/Sortino/max-drawdown/information ratios, attribution (Brinson), risk parity, and rebalancing bands.',
        tradeOffsAndPitfalls:
          'Overfitting historical backtests with tiny sample covariance matrices (sample-error maximization), forgetting correlations spike toward 1 in panics, and ignoring fees/taxes/slippage.',
        keywords: ['portfolio analysis', 'asset allocation', 'sharpe ratio', 'diversification', 'efficient frontier', 'drawdown', 'factor investing'],
      },
      {
        id: 'business-process-engineering',
        name: 'Business Process Engineering',
        coreMechanics:
          'Mapping, analyzing, simplifying, and redesigning end-to-end organizational workflows to remove waste, handoff delays, rework loops, and structural throughput bottlenecks.',
        keyArchitectures:
          'Value-stream mapping (VSM), Theory of Constraints (identify -> exploit -> subordinate -> elevate), Lean waste elimination, Six Sigma DMAIC, RACI accountability, and standard operating procedures.',
        tradeOffsAndPitfalls:
          'Speeding up a non-bottleneck step (merely piles up work-in-process inventory ahead of the real constraint), excessive rigid bureaucracy, and redesigning without frontline operators.',
        keywords: ['business process engineering', 'value stream mapping', 'theory of constraints', 'lean six sigma', 'dmaic', 'bottleneck', 'sop'],
      },
    ],
  },
  {
    partNumber: 23,
    title: 'Law, Governance & Society',
    pillar: 'HUMAN KNOWLEDGE',
    summary:
      'Legal research, constitutional and international law, criminal justice, corporate governance, public administration, political science, international relations, sociology, anthropology, social psychology in society, human geography, demography, cultural studies, institutional analysis, and public policy.',
    entries: [
      {
        id: 'legal-research-governance',
        name: 'Legal Research',
        coreMechanics:
          'Locating, verifying, and synthesizing primary legal authority (constitutions, statutes, agency regulations, controlling judicial precedent) scoped strictly to the right jurisdiction and effective date.',
        keyArchitectures:
          'IRAC/CREAC analytical structure (Issue, Rule, Application, Conclusion), statutory interpretation canons, hierarchy of courts, secondary-to-primary authority tracing, and citator verification.',
        tradeOffsAndPitfalls:
          'Fabricating case names or citations, importing one country’s law into another jurisdiction, overlooking subsequent repeal/amendment, and never substituting general info for a licensed attorney.',
        keywords: ['legal analysis', 'irac', 'statutory interpretation', 'case citation', 'jurisdiction', 'primary legal authority'],
      },
      {
        id: 'constitutional-analysis',
        name: 'Constitutional Analysis',
        coreMechanics:
          'Interpreting foundational charters governing state power, separation of powers, federalism/devolution, judicial review, fundamental rights, and amendment limits.',
        keyArchitectures:
          'Proportionality & tiers-of-scrutiny review, textualism/originalism/structuralism/living-constitutionalism modalities, checks-and-balances mapping, and comparative constitutional design.',
        tradeOffsAndPitfalls:
          'Conflating "I strongly dislike this policy" with "this policy is unconstitutional", or ignoring written text, structural allocation, and binding precedent of the specific country.',
        keywords: ['constitutional analysis', 'constitutional law', 'separation of powers', 'judicial review', 'federalism', 'fundamental rights'],
      },
      {
        id: 'international-law',
        name: 'International Law',
        coreMechanics:
          'Examining rules and norms governing relations among sovereign states, international organizations, and cross-border actors via treaties, customary practice, and general principles.',
        keyArchitectures:
          'Public vs private international law, Vienna Convention on the Law of Treaties, UN Charter & sovereignty, human rights/humanitarian law, WTO trade rules, and ICJ/arbitration tribunals.',
        tradeOffsAndPitfalls:
          'Assuming international law operates with a single domestic police force (enforcement relies heavily on reciprocity, domestic incorporation, reputation, and collective institutions).',
        keywords: ['international law', 'treaty', 'customary law', 'sovereignty', 'un charter', 'icj', 'arbitration', 'humanitarian law'],
      },
      {
        id: 'criminal-justice-studies',
        name: 'Criminal Justice Studies',
        coreMechanics:
          'Analyzing law enforcement, prosecution, defense, courts, due process, sentencing, corrections, rehabilitation, and crime-prevention outcomes empirically across societies.',
        keyArchitectures:
          'Due-process & presumption-of-innocence safeguards, deterrence/incapacitation/rehabilitation/restorative models, recidivism cohort metrics, procedural justice, and victimization vs arrest-rate statistics.',
        tradeOffsAndPitfalls:
          'Confusing reported/arrest rates with true underlying crime rates (underreporting & policing-intensity bias), and ignoring collateral impacts on wrongful convictions or disparities.',
        keywords: ['criminal justice', 'due process', 'criminology', 'sentencing', 'restorative justice', 'recidivism', 'procedural justice'],
      },
      {
        id: 'corporate-governance',
        name: 'Corporate Governance',
        coreMechanics:
          'Structuring oversight, accountability, transparency, and incentive alignment among boards, executives, shareholders, employees, regulators, and broader stakeholders.',
        keyArchitectures:
          'Principal-agent problem mitigation, independent board & audit/risk/comp committees, fiduciary duties (care & loyalty), conflict-of-interest controls, whistleblower channels, and SOX/ISO compliance.',
        tradeOffsAndPitfalls:
          'Rubber-stamp boards dominated by conflicted insiders, perverse short-term executive bonuses encouraging fraud/excess risk, and performative compliance lacking real audit teeth.',
        keywords: ['corporate governance', 'board of directors', 'fiduciary duty', 'principal agent', 'audit committee', 'shareholder rights'],
      },
      {
        id: 'public-administration',
        name: 'Public Administration',
        coreMechanics:
          'Designing and operating effective, accountable, lawful government agencies, civil services, public budgets, procurement, and citizen-facing service delivery.',
        keyArchitectures:
          'Meritocratic civil-service staffing, public-finance budgeting & audit, transparent procurement, digital public infrastructure (DPI), administrative law/due process, and service-delivery KPIs.',
        tradeOffsAndPitfalls:
          'Passing ambitious legislation with zero implementation capacity, opaque procurement inviting corruption, and confusing bureaucratic paperwork volume with actual citizen outcomes.',
        keywords: ['public administration', 'civil service', 'public finance', 'procurement', 'digital government', 'bureaucracy', 'governance'],
      },
      {
        id: 'political-science',
        name: 'Political Science',
        coreMechanics:
          'Studying power, political institutions, voting/electoral systems, party competition, regime types, collective action, polarization, and comparative governance empirically.',
        keyArchitectures:
          'Electoral rules (FPTP/PR/ranked choice, Duverger’s law), Arrow’s impossibility & median-voter theorems, veto-players theory, collective-action logic (Olson), and comparative democratization metrics.',
        tradeOffsAndPitfalls:
          'Conflating partisan commentary with empirical political science, ecological fallacy when inferring individual votes from district aggregates, and ignoring institutional incentives.',
        keywords: ['political science', 'electoral system', 'voting theory', 'comparative politics', 'collective action', 'veto players', 'democracy'],
      },
      {
        id: 'international-relations',
        name: 'International Relations',
        coreMechanics:
          'Analyzing diplomacy, conflict, deterrence, alliances, trade interdependence, global institutions, sanctions, and strategic competition across an anarchic international system.',
        keyArchitectures:
          'Realism, liberal institutionalism, and constructivism lenses; security dilemma, balance of power, bargaining model of war, soft/hard power, and two-level domestic-international games.',
        tradeOffsAndPitfalls:
          'Forcing every geopolitical crisis into one rigid theory or historical analogy, mirror-imaging foreign leaders’ domestic constraints, and underestimating miscalculation/escalation spirals.',
        keywords: ['international relations', 'geopolitics', 'diplomacy', 'security dilemma', 'realism', 'liberalism', 'deterrence', 'alliances'],
      },
      {
        id: 'sociology',
        name: 'Sociology',
        coreMechanics:
          'Examining how social structures, norms, stratification, networks, organizations, family, religion, class, and institutions shape—and are reshaped by—human lives and collective outcomes.',
        keyArchitectures:
          'Structure-agency interplay, social capital (bonding/bridging, weak ties), stratification & mobility, institutional isomorphism, intersectionality, and mixed quantitative/ethnographic methods.',
        tradeOffsAndPitfalls:
          'Reducing all outcomes solely to individual willpower OR solely to deterministic social forces (ignoring agency), and ignoring selection bias when comparing social groups.',
        keywords: ['sociology', 'social structure', 'social capital', 'stratification', 'social mobility', 'inequality', 'weak ties'],
      },
      {
        id: 'anthropology',
        name: 'Anthropology',
        coreMechanics:
          'Investigating human cultural, linguistic, archaeological, and biological diversity holistically through deep contextual immersion, kinship, ritual, material culture, and comparative ethnography.',
        keyArchitectures:
          'Emic (insider) vs etic (analytical) perspectives, participant observation, thick description (Geertz), methodological cultural relativism, linguistic relativity, and archaeological context.',
        tradeOffsAndPitfalls:
          'Ethnocentrism (judging other societies against one’s own unexamined defaults), exoticizing/essentializing whole cultures as static monoliths, and extracting from communities without reciprocity.',
        keywords: ['anthropology', 'ethnography', 'participant observation', 'emic etic', 'kinship', 'material culture', 'archaeology'],
      },
      {
        id: 'social-psychology-society',
        name: 'Social Psychology',
        coreMechanics:
          'Applying intergroup dynamics, collective behavior, polarization, trust, moral framing, rumor/misinformation spread, and prosocial norm shifts to civic life and institutions.',
        keyArchitectures:
          'Intergroup contact theory, affective vs ideological polarization, pluralistic ignorance, spiral of silence, moral foundations, and social-norm intervention experiments.',
        tradeOffsAndPitfalls:
          'Mistaking loud online outrage minorities for the average citizen (false polarization), and lecturing audiences with scolding messaging that triggers psychological reactance/backfire.',
        keywords: ['intergroup relations', 'polarization', 'pluralistic ignorance', 'civic trust', 'collective behavior', 'prosocial norms'],
      },
      {
        id: 'human-geography',
        name: 'Human Geography',
        coreMechanics:
          'Analyzing how humans organize, move across, and transform space and place—migration, urbanization, economic clusters, borders, transport networks, and uneven regional development.',
        keyArchitectures:
          'Tobler’s First Law, central-place & agglomeration economies, gravity models of migration/trade, core-periphery dynamics, spatial justice, and scale-sensitive regional analysis.',
        tradeOffsAndPitfalls:
          'Modifiable Areal Unit Problem (redrawing district boundaries flips spatial correlations), environmental determinism, and ignoring accessibility/transit isolation inside aggregate city stats.',
        keywords: ['human geography', 'urbanization', 'migration', 'agglomeration', 'spatial analysis', 'economic geography', 'regional development'],
      },
      {
        id: 'demography',
        name: 'Demography',
        coreMechanics:
          'Quantifying population size, age-sex structure, fertility, mortality, life expectancy, and migration dynamics—and projecting their profound long-run effects on economies and public systems.',
        keyArchitectures:
          'Demographic transition model, cohort-component projections, population pyramids, total fertility rate (TFR, replacement ~2.1), dependency ratios, life tables, and age-standardization.',
        tradeOffsAndPitfalls:
          'Comparing crude death rates between a young country and an aging country without age-standardization, and confusing period life expectancy with a single baby’s exact lifespan.',
        keywords: ['demography', 'population pyramid', 'fertility rate', 'life expectancy', 'dependency ratio', 'aging population', 'census'],
      },
      {
        id: 'cultural-studies',
        name: 'Cultural Studies',
        coreMechanics:
          'Analyzing how shared meanings, stories, media, symbols, subcultures, heritage, and everyday practices interact with identity, power, technology, and globalization.',
        keyArchitectures:
          'Encoding/decoding media reception (Hall), semiotic discourse analysis, cultural memory, representation analysis, hybridity/glocalization, and archival/historical contextualization.',
        tradeOffsAndPitfalls:
          'Treating audiences as passive sponges rather than active diverse interpreters, flattening rich traditions into stereotypes, and letting dense jargon obscure concrete evidence.',
        keywords: ['cultural studies', 'media studies', 'semiotics', 'encoding decoding', 'cultural heritage', 'representation', 'subculture'],
      },
      {
        id: 'institutional-analysis',
        name: 'Institutional Analysis',
        coreMechanics:
          'Examining formal rules (laws, charters, property rights) and informal rules (norms, conventions, trust) that structure human incentives, cooperation, path dependence, and governance outcomes.',
        keyArchitectures:
          'Ostrom’s IAD framework & 8 common-pool resource design principles, Douglass North’s institutions, transaction-cost economics, path dependence/lock-in, and commitment-device analysis.',
        tradeOffsAndPitfalls:
          'Assuming "tragedy of the commons" leaves only privatization or central state control (Ostrom proved polycentric local governance often excels), and copying laws without supporting norms.',
        keywords: ['institutional analysis', 'ostrom', 'commons governance', 'path dependence', 'transaction costs', 'formal informal rules'],
      },
      {
        id: 'public-policy',
        name: 'Public Policy',
        coreMechanics:
          'Framing public problems, designing feasible policy instruments (taxes, subsidies, regulation, information, public provision), evaluating trade-offs, and measuring real-world causal impact.',
        keyArchitectures:
          'Policy cycle, market-failure diagnosis (externalities, public goods, asymmetry), benefit-cost & distributional analysis, logic models / theory of change, pilot RCTs, and regulatory impact assessment.',
        tradeOffsAndPitfalls:
          'Judging policies by noble intentions rather than measured net outcomes, ignoring unintended behavioral responses (Goodhart’s law/cobra effect), and underfunding enforcement or sunset reviews.',
        keywords: ['public policy', 'policy analysis', 'cost-benefit', 'externalities', 'theory of change', 'regulation', 'impact evaluation'],
      },
    ],
  },
  {
    partNumber: 24,
    title: 'Space, Geography & Environment',
    pillar: 'SCIENCE',
    summary:
      'Astronomy, cosmology, planetary science, space exploration, orbital mechanics, satellite engineering, remote sensing, GIS, geospatial intelligence, satellite image analysis, climate modelling, environmental monitoring, urban planning, population mapping, and geographic visualisation.',
    entries: [
      {
        id: 'astronomy',
        name: 'Astronomy',
        coreMechanics:
          'Observing, cataloging, and measuring celestial bodies across the electromagnetic spectrum—astrometry, celestial coordinates, photometry, optics, exoplanets, and time-domain sky surveys.',
        keyArchitectures:
          'Equatorial (RA/Dec) & galactic coordinate frames, magnitude/parallax distance ladder, transit & radial-velocity exoplanet detection, interferometric radio/optical arrays, and space telescopes.',
        tradeOffsAndPitfalls:
          'Confusing astronomy (empirical science) with astrology, overlooking atmospheric seeing/light pollution and filter bandpasses, and confusing light-years (distance) with time.',
        keywords: ['astronomy', 'telescope', 'exoplanet', 'celestial coordinates', 'parallax', 'constellation', 'observational astronomy'],
      },
      {
        id: 'cosmology',
        name: 'Cosmology',
        coreMechanics:
          'Studying the origin, large-scale structure, geometry, expansion history, composition (baryons, dark matter, dark energy), and ultimate fate of the universe as a whole.',
        keyArchitectures:
          '$\\Lambda$CDM concordance model, FLRW metric & Friedmann equations, Cosmic Microwave Background (CMB) anisotropies, Big Bang nucleosynthesis, cosmic inflation, and baryon acoustic oscillations.',
        tradeOffsAndPitfalls:
          'Picturing the Big Bang as an explosion into pre-existing empty space (it is expansion of space itself), and forgetting dark matter/dark energy remain active unsolved empirical frontiers.',
        keywords: ['cosmology', 'big bang', 'dark matter', 'dark energy', 'cmb', 'hubble constant', 'redshift', 'universe expansion'],
      },
      {
        id: 'planetary-science',
        name: 'Planetary Science',
        coreMechanics:
          'Comparing formation, interiors, surfaces, cratering, atmospheres, magnetospheres, rings, and astrobiological habitability across planets, moons, asteroids, comets, and exoplanets.',
        keyArchitectures:
          'Protoplanetary disk accretion, comparative planetology, crater-counting chronology, tidal heating (Europa/Enceladus/Io), atmospheric escape, and habitable-zone radiative equilibria.',
        tradeOffsAndPitfalls:
          'Assuming "in the habitable zone" automatically equals habitable (Venus sits near the inner edge yet suffers runaway greenhouse; atmosphere, pressure, and magnetic shielding matter).',
        keywords: ['planetary science', 'solar system', 'mars geology', 'astrobiology', 'habitable zone', 'asteroids', 'planetology'],
      },
      {
        id: 'space-exploration',
        name: 'Space Exploration',
        coreMechanics:
          'Planning, launching, operating, and sustaining robotic and crewed missions beyond Earth—mission architectures, life support, radiation shielding, communications latency, and planetary protection.',
        keyArchitectures:
          'Concept of operations (ConOps), deep-space optical/RF networks (DSN), ECLSS closed-loop life support, EDL (entry, descent, landing), ISRU, and NASA/ESA milestone phase gates.',
        tradeOffsAndPitfalls:
          'Underestimating radiation/microgravity human health risks, ignoring multi-minute light-time communication delays requiring onboard autonomy, and ballooning mass/cost margins late.',
        keywords: ['space exploration', 'space mission', 'lander', 'rover', 'life support', 'deep space', 'spaceflight', 'isru'],
      },
      {
        id: 'orbital-mechanics',
        name: 'Orbital Mechanics',
        coreMechanics:
          'Computing spacecraft trajectories under gravity, perturbations, and propulsion maneuvers via Keplerian elements, energy/angular-momentum conservation, and $\\Delta v$ budgets.',
        keyArchitectures:
          'Vis-viva equation ($v^2 = \\mu(2/r - 1/a)$), Hohmann/bi-elliptic transfers, plane-change costs, gravity assists, Lagrange points ($L_1$–$L_5$), J2 precession, sun-synchronous orbits, and patched conics.',
        tradeOffsAndPitfalls:
          'Intuiting that "thrusting forward speeds you up permanently" (raising apogee actually puts you in a slower higher orbit!), and underestimating huge $\\Delta v$ cost of low-altitude inclination changes.',
        keywords: ['orbital mechanics', 'astrodynamics', 'hohmann transfer', 'vis-viva', 'delta-v', 'kepler orbit', 'lagrange point'],
      },
      {
        id: 'satellite-engineering',
        name: 'Satellite Engineering',
        coreMechanics:
          'Integrating spacecraft bus subsystems (ADCS, EPS power, thermal, comms, OBC avionics, structure, propulsion) with payloads to survive launch vibration, vacuum, and harsh radiation.',
        keyArchitectures:
          'CubeSat/SmallSat vs GEO buses, solar-array + battery eclipse sizing, link budgets ($E_b/N_0$), radiation-tolerant electronics, reaction wheels/magnetorquers/star trackers, and de-orbit compliance.',
        tradeOffsAndPitfalls:
          'Assuming convection cools electronics in vacuum (only conduction and radiation work!), neglecting orbital-eclipse thermal cycling, and creating long-lived space debris without end-of-life disposal.',
        keywords: ['satellite engineering', 'cubesat', 'spacecraft bus', 'adcs', 'link budget', 'leo satellite', 'thermal vacuum'],
      },
      {
        id: 'remote-sensing',
        name: 'Remote Sensing',
        coreMechanics:
          'Measuring Earth and planetary surface/atmospheric properties from airborne or orbital platforms using passive optical/thermal and active radar/LiDAR electromagnetic signatures.',
        keyArchitectures:
          'Multispectral/hyperspectral bands (Landsat/Sentinel-2), spectral indices (NDVI, NDWI, NBR), Synthetic Aperture Radar (SAR, cloud-penetrating), LiDAR DEMs, and radiometric/atmospheric correction.',
        tradeOffsAndPitfalls:
          'Comparing raw uncalibrated digital numbers across dates/sun angles without surface-reflectance correction, cloud/shadow contamination, and trading spatial vs temporal vs spectral resolution.',
        keywords: ['remote sensing', 'ndvi', 'sentinel-2', 'landsat', 'hyperspectral', 'sar radar', 'spectral index', 'earth observation'],
      },
      {
        id: 'geographic-information-systems',
        name: 'Geographic Information Systems',
        coreMechanics:
          'Capturing, storing, indexing, projecting, querying, and analyzing geospatial vector (points/lines/polygons) and raster grid datasets tied to real-world coordinate reference systems.',
        keyArchitectures:
          'CRS/EPSG projections (WGS84 vs UTM/equal-area), GeoJSON/GeoPackage/GeoParquet/COG, PostGIS/Shapely spatial joins & R-tree indexes, buffering, overlay, network routing, and QGIS.',
        tradeOffsAndPitfalls:
          'Measuring distances or areas in raw lat/lon degrees or Web Mercator (massive high-latitude area distortion!), and joining layers with mismatched CRS silently placing points in the ocean.',
        keywords: ['geographic information systems', 'gis', 'qgis', 'postgis', 'geojson', 'crs projection', 'epsg', 'spatial join', 'shapefile'],
      },
      {
        id: 'geospatial-intelligence',
        name: 'Geospatial Intelligence',
        coreMechanics:
          'Fusing imagery, terrain, location data, and contextual geospatial records to analyze physical infrastructure, environmental change, disaster response, logistics, and maritime/land patterns.',
        keyArchitectures:
          'Multi-source GEOINT fusion, change-detection pipelines, line-of-sight/viewshed/terrain analysis, AIS/ADS-B spatial correlation, chronolocation/sun-shadow geometry, and verifiable public-imagery workflows.',
        tradeOffsAndPitfalls:
          'Over-interpreting coarse low-resolution pixels or shadow artifacts without corroboration, stale basemap timestamps, and ignoring privacy/legal/safety boundaries around sensitive sites.',
        keywords: ['geospatial intelligence', 'geoint', 'change detection', 'viewshed', 'terrain analysis', 'spatial fusion', 'ais tracking'],
      },
      {
        id: 'satellite-image-analysis',
        name: 'Satellite Image Analysis',
        coreMechanics:
          'Extracting verified land-cover classes, object counts, crop health, urban sprawl, deforestation, flood extent, and temporal anomalies from calibrated overhead imagery.',
        keyArchitectures:
          'Cloud masking, co-registration, pansharpening, semantic segmentation/object detection (U-Net/ViT on GeoTIFF tiles), multi-temporal NDVI/SAR flood differencing, and spatial cross-validation.',
        tradeOffsAndPitfalls:
          'Random pixel train/test splits leaking spatially autocorrelated neighbors (inflating accuracy wildly—always use spatial block CV!), and seasonal phenology mistaken for permanent clearing.',
        keywords: ['satellite image analysis', 'land cover', 'flood mapping', 'deforestation detection', 'geotiff', 'orthomosaic', 'overhead imagery'],
      },
      {
        id: 'climate-modelling',
        name: 'Climate Modelling',
        coreMechanics:
          'Simulating long-term coupled interactions among atmosphere, ocean, cryosphere, land surface, and biosphere across emission/forcing scenarios to project distributions and uncertainty.',
        keyArchitectures:
          'Energy-balance models to Earth System Models (CMIP6 ensembles), SSP/RCP forcing pathways, sub-grid parameterizations (clouds/convection), statistical/dynamical downscaling, and hindcast validation.',
        tradeOffsAndPitfalls:
          'Cherry-picking one outlier model run or short 5-year internal-variability wobble, and confusing scenario pathways (SSP conditional "if-then") with unconditional predictions.',
        keywords: ['climate modelling', 'climate modeling', 'cmip6', 'earth system model', 'downscaling', 'ssp scenario', 'climate projection'],
      },
      {
        id: 'environmental-monitoring',
        name: 'Environmental Monitoring',
        coreMechanics:
          'Collecting continuous, calibrated field, IoT-sensor, and remote-sensing observations of air, water, soil, noise, temperature, and biodiversity to detect trends, compliance breaches, and hazards.',
        keyArchitectures:
          'Sensor networks (PM2.5/NO2/CO2/turbidity/pH), QA/QC drift calibration against reference stations, baseline sampling protocols, spatial interpolation (kriging/IDW), and early-warning thresholds.',
        tradeOffsAndPitfalls:
          'Uncalibrated low-cost sensors drifting wildly under high humidity, biased station placement (far from pollution hotspots), and missing baseline data before an intervention begins.',
        keywords: ['environmental monitoring', 'air quality sensor', 'water quality', 'pm2.5', 'iot telemetry', 'early warning', 'kriging'],
      },
      {
        id: 'urban-planning',
        name: 'Urban Planning',
        coreMechanics:
          'Shaping equitable, resilient, livable cities through land-use zoning, housing supply, multimodal transit, walkability, green infrastructure, utilities, and participatory governance.',
        keyArchitectures:
          'Transit-oriented development (TOD), mixed-use 15-minute accessibility/isochrone analysis, complete streets, sponge-city stormwater design, urban heat-island mitigation, and zoning/FAR codes.',
        tradeOffsAndPitfalls:
          'Induced demand (widening urban highways quickly refills congestion), exclusionary single-use zoning driving housing scarcity/sprawl, and ignoring floodplains or informal-settlement needs.',
        keywords: ['urban planning', 'zoning', 'transit-oriented', 'walkability', 'city planning', 'isochrone', 'urban heat island', 'housing'],
      },
      {
        id: 'population-mapping',
        name: 'Population Mapping',
        coreMechanics:
          'Estimating fine-grained gridded human population distributions and accessibility by disaggregating census counts or modeling from building footprints, land use, and household surveys.',
        keyArchitectures:
          'Dasymetric top-down mapping (WorldPop/GHSL) vs bottom-up Bayesian geostatistical microcensus models, building-footprint weighting, daytime/nighttime density, and service-catchment analysis.',
        tradeOffsAndPitfalls:
          'Assuming every roof footprint is a residential dwelling (confusing warehouses/offices with homes), outdated censuses missing rapid migration, and privacy risks at tiny grid cells.',
        keywords: ['population mapping', 'dasymetric', 'worldpop', 'gridded population', 'population density', 'catchment area', 'building footprint'],
      },
      {
        id: 'geographic-visualisation',
        name: 'Geographic Visualisation',
        coreMechanics:
          'Communicating spatial patterns clearly and honestly through cartographic hierarchy, appropriate map projections, perceptually uniform color ramps, generalization, and clean legends.',
        keyArchitectures:
          'Normalized choropleths (rates/per-capita, never raw totals on unequal areas), proportional symbols, dot-density, bivariate/isoline maps, Vector Tiles/GeoJSON/SVG, and colorblind-safe Viridis/ColorBrewer.',
        tradeOffsAndPitfalls:
          'Mapping raw count totals on unequal-sized regions (creates misleading "population-density map" artifacts), rainbow colormaps distorting magnitude, and cluttering tiny labels without hierarchy.',
        keywords: ['geographic visualisation', 'geographic visualization', 'cartography', 'choropleth map', 'map projection', 'thematic map', 'geovis'],
      },
    ],
  },
  {
    partNumber: 25,
    title: 'Education & Intellectual Development',
    pillar: 'HUMAN KNOWLEDGE',
    summary:
      'Curriculum development, instructional design, edtech, personal learning systems, knowledge retention, memory techniques, critical-thinking & research training, skill development, learning analytics, academic assessment, educational psychology in practice, LMS, knowledge organisation, and intellectual development.',
    entries: [
      {
        id: 'curriculum-development',
        name: 'Curriculum Development',
        coreMechanics:
          'Sequencing coherent, scaffolded learning progressions from foundational prerequisites to integrated mastery—aligning explicit learning outcomes, activities, materials, and assessments.',
        keyArchitectures:
          'Backward Design (UbD: desired results -> acceptable evidence -> learning plan), spiral curriculum revisiting concepts at deeper rigor, Bloom’s/SOLO taxonomy, and prerequisite dependency graphs.',
        tradeOffsAndPitfalls:
          '"Mile-wide, inch-deep" bloated syllabi rushing coverage over real mastery, hidden unstated prerequisites stranding beginners, and assessments testing trivial recall instead of target outcomes.',
        keywords: ['curriculum development', 'syllabus design', 'backward design', 'learning outcomes', 'spiral curriculum', 'lesson plan'],
      },
      {
        id: 'instructional-design',
        name: 'Instructional Design',
        coreMechanics:
          'Crafting clear, engaging, low-friction learning experiences that minimize extraneous cognitive load while guiding learners from worked examples and guided practice to independent transfer.',
        keyArchitectures:
          'ADDIE / SAM iterative design, Mayer’s multimedia principles (signaling, coherence, dual coding), Merrill’s First Principles, Gagne’s 9 events, and concrete-to-abstract fading.',
        tradeOffsAndPitfalls:
          'Seductive decorative trivia/animations overloading working memory, walls of text read verbatim over identical slides (redundancy), and skipping practice/feedback loops.',
        keywords: ['instructional design', 'addie', 'mayer multimedia', 'course design', 'worked examples', 'e-learning', 'pedagogy'],
      },
      {
        id: 'educational-technology',
        name: 'Educational Technology',
        coreMechanics:
          'Deploying digital tools purposefully to amplify active practice, immediate feedback, interactive simulation, accessibility, and personalization—serving pedagogy rather than replacing it.',
        keyArchitectures:
          'SAMR/TPACK integration, interactive explorable simulations, intelligent tutoring hints, universal design for learning (UDL), LTI/xAPI interoperability, and offline-first mobile delivery.',
        tradeOffsAndPitfalls:
          'Bolt-on flashy tech with zero pedagogical gain ("digital worksheets"), passive AI answer-giving that bypasses desirable struggle/learning, and ignoring student data privacy/accessibility.',
        keywords: ['educational technology', 'edtech', 'tpack', 'udl', 'interactive learning', 'intelligent tutoring', 'xapi'],
      },
      {
        id: 'personal-learning-systems',
        name: 'Personal Learning Systems',
        coreMechanics:
          'Designing sustainable individual workflows that capture curious questions, curate high-signal sources, synthesize ideas into active recall prompts, and produce real applied projects.',
        keyArchitectures:
          'Input -> Processing -> Retrieval -> Output (build/teach) pipeline, spaced-repetition decks, atomic evergreen notes, project-based ultralearning sprints, and weekly review cadences.',
        tradeOffsAndPitfalls:
          'Productivity-porn trap: spending 10 hours tweaking fancy note-app plugins/themes while doing zero actual studying, retrieval, or shipping.',
        keywords: ['personal learning', 'self-directed learning', 'pkm', 'ultralearning', 'study system', 'evergreen notes', 'lifelong learning'],
      },
      {
        id: 'knowledge-retention',
        name: 'Knowledge Retention',
        coreMechanics:
          'Preventing rapid post-study forgetting by timing active retrieval right before memory decay, interleaving related topics, elaborating meaning, and grounding concepts in real use.',
        keyArchitectures:
          'Spaced repetition algorithms (FSRS / SM-2), testing effect (active recall over passive re-reading), interleaved practice, elaborative interrogation ("why/how?"), and Feynman technique.',
        tradeOffsAndPitfalls:
          'Highlighting half the page and re-reading notes feels smooth yet produces fragile illusion of competence; bloated 200-word flashcards that cause review burnout.',
        keywords: ['knowledge retention', 'spaced repetition', 'active recall', 'fsrs', 'anki', 'interleaving', 'feynman technique'],
      },
      {
        id: 'memory-techniques',
        name: 'Memory Techniques',
        coreMechanics:
          'Encoding arbitrary facts, sequences, vocabulary, or structures rapidly by converting them into vivid, spatial, visual, emotional, or meaningful associations tied to durable cues.',
        keyArchitectures:
          'Method of Loci (memory palace), chunking, Major/PAO number systems, peg lists, dual coding (visual + verbal), keyword method for vocabulary, and atomic cloze flashcards.',
        tradeOffsAndPitfalls:
          'Using mnemonic tricks to memorize formulas without understanding the underlying mechanics (memorization complements comprehension; it never replaces it).',
        keywords: ['memory techniques', 'mnemonics', 'memory palace', 'method of loci', 'chunking', 'memorization', 'flashcards'],
      },
      {
        id: 'critical-thinking-training',
        name: 'Critical Thinking Training',
        coreMechanics:
          'Building transferable habits of argument evaluation, evidence checking, probabilistic calibration, steelmanning, assumption auditing, and resistance to manipulation within real domains.',
        keyArchitectures:
          'Argument mapping, Socratic seminars, structured debate (arguing both sides), Brier-score calibration drills, lateral-reading media literacy, and domain-embedded case critiques.',
        tradeOffsAndPitfalls:
          'Teaching generic abstract "critical thinking" devoid of solid domain knowledge (you cannot audit a bad medical or code claim without knowing basic domain facts), or breeding cynicism.',
        keywords: ['critical thinking training', 'argument mapping', 'socratic seminar', 'media literacy', 'debate training', 'calibration'],
      },
      {
        id: 'research-training',
        name: 'Research Training',
        coreMechanics:
          'Mentoring learners to formulate sharp falsifiable questions, navigate primary literature, design clean studies, manage citations/code reproducibly, critique methods, and write clearly.',
        keyArchitectures:
          'Question-scoping matrices, reference managers & reproducible notebooks, experimental/statistical literacy, peer-review checklists, IRB/research-integrity ethics, and IMRaD writing structure.',
        tradeOffsAndPitfalls:
          'Over-broad unanswerable research topics, cherry-picking papers that agree with a preset hunch, messy irreproducible analysis scripts, and accidental plagiarism/unverified citations.',
        keywords: ['research training', 'research methods', 'thesis writing', 'imrad', 'reproducible research', 'academic writing', 'literature search'],
      },
      {
        id: 'skill-development',
        name: 'Skill Development',
        coreMechanics:
          'Moving from conscious novice effort to fluid adaptable mastery by decomposing complex skills into atomic sub-skills, practicing at the stretch edge, and tightening feedback loops.',
        keyArchitectures:
          'Skill decomposition, deliberate practice (specific sub-goal + immediate corrective feedback + repetition), Dreyfus/Fitts-Posner stages, mental rehearsal, and constraint-led drills.',
        tradeOffsAndPitfalls:
          'Mindless autopilot repetition (10 years of the exact same year-1 mistake), skipping weak fundamentals to only practice what already feels easy, and ignoring rest/consolidation.',
        keywords: ['skill development', 'skill acquisition', 'mastery', 'deliberate practice', 'sub-skills', 'upskilling', 'feedback loop'],
      },
      {
        id: 'learning-analytics',
        name: 'Learning Analytics',
        coreMechanics:
          'Measuring, collecting, and analyzing learner interaction, mastery, misconception, and completion data to identify struggling learners early and improve instruction ethically.',
        keyArchitectures:
          'Bayesian Knowledge Tracing (BKT), item-response theory (IRT), engagement/drop-off funnels, misconception clustering, mastery-progression dashboards, and early-warning intervention flags.',
        tradeOffsAndPitfalls:
          'Optimizing vanity click/time-on-page metrics (a confused student stares longer!) instead of actual mastery, punitive surveillance chilling curiosity, and algorithmic bias against subgroups.',
        keywords: ['learning analytics', 'knowledge tracing', 'student retention', 'mastery tracking', 'item response theory', 'edtech metrics'],
      },
      {
        id: 'academic-assessment',
        name: 'Academic Assessment',
        coreMechanics:
          'Designing valid, reliable, fair evaluations that accurately measure whether learners truly mastered intended outcomes—and generate actionable feedback to guide next steps.',
        keyArchitectures:
          'Diagnostic/formative/summative balance, analytic rubrics with observable criteria, authentic performance tasks, MCQ distractor analysis, classical test theory / IRT, and blind grading.',
        tradeOffsAndPitfalls:
          'Construct-irrelevant difficulty (testing obscure vocabulary inside a math exam), vague subjective rubrics ("good job"), grade inflation, and ambiguous trick multiple-choice stems.',
        keywords: ['academic assessment', 'rubric', 'exam design', 'formative assessment', 'summative', 'quiz design', 'grading validity'],
      },
      {
        id: 'educational-psychology-learning',
        name: 'Educational Psychology',
        coreMechanics:
          'Translating classroom and mentoring psychology into daily practice—fostering growth-oriented mindset, safe error cultures, belonging, metacognitive self-monitoring, and intrinsic curiosity.',
        keyArchitectures:
          'Retrieval-based self-testing routines, goal-setting (mastery vs performance goals), process-focused specific feedback, productive struggle calibration, and test-anxiety mitigation.',
        tradeOffsAndPitfalls:
          'Praising raw innate "smartness" (makes learners fear hard tasks where they might look dumb) instead of effective strategy/effort, and forcing unproductive frustration without hints.',
        keywords: ['classroom psychology', 'growth mindset', 'metacognitive monitoring', 'mastery goals', 'productive struggle', 'formative feedback'],
      },
      {
        id: 'learning-management-systems',
        name: 'Learning Management Systems',
        coreMechanics:
          'Structuring, delivering, tracking, and administering courses, cohorts, enrollments, graded assignments, discussions, completions, and certificates cleanly at scale.',
        keyArchitectures:
          'SCORM/cmi5/xAPI/LTI 1.3 content standards, modular drip/self-paced/cohort structures, role-based access (learner/instructor/admin), gradebooks, completion webhooks, and accessible mobile UX.',
        tradeOffsAndPitfalls:
          'Dumping 40 unlabeled PDFs into a cluttered portal with zero pacing or feedback, brittle legacy SCORM iframe scaling on phones, and ignoring instructor grading-workflow friction.',
        keywords: ['learning management system', 'lms', 'scorm', 'lti', 'course platform', 'online course', 'cohort learning', 'gradebook'],
      },
      {
        id: 'knowledge-organisation',
        name: 'Knowledge Organisation',
        coreMechanics:
          'Structuring documents, notes, concepts, and repositories using disciplined taxonomies, metadata, links, and naming conventions so any insight is effortlessly retrievable and reusable.',
        keyArchitectures:
          'Zettelkasten bidirectional linking, PARA/Johnny.Decimal/faceted taxonomies, Maps of Content (MOCs), controlled vocabularies, atomic single-concept notes, and progressive summarization.',
        tradeOffsAndPitfalls:
          'Over-nested 9-level folder hierarchies where nothing fits cleanly, "collector’s fallacy" bookmark hoarding without synthesis, and inconsistent naming breaking search.',
        keywords: ['knowledge organisation', 'knowledge organization', 'zettelkasten', 'taxonomy', 'para method', 'second brain', 'note taking', 'moc'],
      },
      {
        id: 'intellectual-development',
        name: 'Intellectual Development',
        coreMechanics:
          'Cultivating deep curiosity, epistemic humility, intellectual honesty, analytical rigor, interdisciplinary breadth, creative synthesis, and clear writing/speaking across a lifetime.',
        keyArchitectures:
          'Perry’s scheme (dualism -> multiplicity -> contextual relativism -> commitment), syntopical comparative reading, writing-to-think essays, steelmanning peers, and regular belief-update logs.',
        tradeOffsAndPitfalls:
          'Confusing contrarianism with independent thinking, echo-chamber reading confirming existing identity, and accumulating trivia without integrating it into clear judgment.',
        keywords: ['intellectual development', 'syntopical reading', 'epistemic humility', 'writing to think', 'polymath', 'independent thinking'],
      },
    ],
  },
  {
    partNumber: 26,
    title: 'Future Technologies & Innovation',
    pillar: 'TECHNOLOGY',
    summary:
      'AGI research, quantum AI, brain-computer interfaces, spatial computing & XR (AR/VR/XR), digital twins, autonomous vehicles, advanced robotics, synthetic biology & nanotechnology frontiers, advanced materials, fusion energy, human-machine collaboration, smart cities, biotech innovation, autonomous infrastructure, neuromorphic computing, and emerging tech research.',
    entries: [
      {
        id: 'agi-future-research',
        name: 'Artificial General Intelligence Research',
        coreMechanics:
          'Exploring long-horizon trajectories toward broadly capable, self-improving, continually learning intelligence alongside alignment, interpretability, governance, and societal preparedness.',
        keyArchitectures:
          'System-2 deliberative reasoning + world models, continual/meta-learning, formal verification & mechanistic interpretability, scalable oversight/debate, and frontier-risk evaluation gates.',
        tradeOffsAndPitfalls:
          'Mistaking hype-cycle timelines for certainty in either direction, ignoring catastrophic/misuse tail risks during capability races, and overfitting evaluations on static benchmarks.',
        keywords: ['agi research', 'frontier ai', 'ai alignment', 'superintelligence', 'scalable oversight', 'world models'],
      },
      {
        id: 'quantum-ai',
        name: 'Quantum AI',
        coreMechanics:
          'Investigating the intersection of quantum computing and machine learning—variational circuits, quantum kernels, linear-algebra speedups, and using classical AI to decode/control qubits.',
        keyArchitectures:
          'Gate-based superconducting/trapped-ion/neutral-atom qubits, QAOA/VQE, fault-tolerant quantum error correction (surface/LDPC codes), neural QEC decoders, and hybrid quantum-classical loops.',
        tradeOffsAndPitfalls:
          'Hype claiming near-term NISQ machines already crush GPUs on everyday ML (data-loading bottlenecks, barren plateaus, and gate noise remain steep; AI-for-quantum currently shines strongest).',
        keywords: ['quantum ai', 'quantum machine learning', 'qml', 'qubit', 'quantum error correction', 'qaoa', 'vqe', 'nisq'],
      },
      {
        id: 'brain-computer-interfaces',
        name: 'Brain-Computer Interfaces',
        coreMechanics:
          'Establishing direct bidirectional communication pathways between neural activity and external software/prosthetics for assistive restoration, decoding intent, and closed-loop neurofeedback.',
        keyArchitectures:
          'Non-invasive (EEG/fNIRS/MEG) vs minimally/fully invasive (ECoG/endovascular/intracortical arrays), spike sorting & motor/speech decoders, adaptive recalibration, and neural-data privacy.',
        tradeOffsAndPitfalls:
          'Electrode signal drift & tissue scarring over time, brutal bandwidth-vs-invasiveness trade-off, and profound neurorights/mental-privacy/consent ethics.',
        keywords: ['brain-computer interface', 'bci', 'neural interface', 'neurotechnology', 'ecog', 'neural decoding', 'neurorights'],
      },
      {
        id: 'spatial-computing',
        name: 'Spatial Computing',
        coreMechanics:
          'Blending digital interfaces, 3D objects, and spatial audio seamlessly into real physical rooms using continuous 6-DOF tracking, scene-mesh understanding, gaze, hand, and voice input.',
        keyArchitectures:
          'Visual-inertial SLAM, depth-mesh occlusion & plane anchoring, persistent world anchors, foveated rendering, eye-gaze + pinch ergonomics, OpenXR/WebXR, and USDZ/glTF assets.',
        tradeOffsAndPitfalls:
          '"Gorilla arm" fatigue from forcing held-up floating gestures, flat desktop windows pasted awkwardly into 3D space, and ignoring real-world lighting/occlusion mismatch.',
        keywords: ['spatial computing', 'openxr', 'webxr', '6-dof', 'scene understanding', 'spatial audio', 'mixed reality'],
      },
      {
        id: 'augmented-reality',
        name: 'Augmented Reality',
        coreMechanics:
          'Overlaying context-aware, geometrically registered 2D/3D digital graphics and instructions onto a live view of the physical world in real time via phones or optical/passthrough headsets.',
        keyArchitectures:
          'Marker/image/plane/geo-anchoring, optical see-through waveguides vs video passthrough, ARKit/ARCore/WebXR, environmental light estimation, and instant sub-20ms motion-to-photon sync.',
        tradeOffsAndPitfalls:
          'Drifting shaky overlays from low-texture surfaces, cluttered HUDs blocking critical real-world safety sightlines (especially driving/industrial), and washed-out waveguides in bright sun.',
        keywords: ['augmented reality', 'ar overlay', 'arcore', 'waveguide', 'passthrough ar', 'optical see-through'],
      },
      {
        id: 'virtual-reality',
        name: 'Virtual Reality',
        coreMechanics:
          'Immersing users inside fully synthesized stereoscopic 3D worlds with low-latency head/hand tracking, spatialized audio, tactile haptics, and comfort-first locomotion.',
        keyArchitectures:
          'Stereoscopic binocular rendering (90–120Hz), asynchronous timewarp/reprojection, foveated rendering, teleport/snap-turn/vignette comfort modes, guardian play-space boundaries, and OpenXR.',
        tradeOffsAndPitfalls:
          'Dropping below target frame rate or forcing smooth artificial acceleration causing immediate vestibular motion sickness, and cramped unreadable low-PPD tiny text.',
        keywords: ['virtual reality', 'vr headset', 'stereoscopic', 'motion sickness', 'immersive 3d', 'vr locomotion', 'foveated'],
      },
      {
        id: 'extended-reality',
        name: 'Extended Reality',
        coreMechanics:
          'Designing unified experiences spanning the full reality-virtuality continuum (AR, MR, VR) with shared 3D asset standards, cross-device input abstraction, and human-factors ergonomics.',
        keyArchitectures:
          'Milgram-Kishino continuum, OpenXR/WebXR abstraction, glTF/OpenUSD pipelines, multi-user networked spatial presence, adaptive passthrough blending, and accessible seated/one-handed modes.',
        tradeOffsAndPitfalls:
          'Building brittle single-vendor proprietary silos, overlooking eye-strain/vergence-accommodation conflict on long sessions, and forgetting bystander privacy with always-on headset cameras.',
        keywords: ['extended reality', 'xr', 'reality continuum', 'openusd', 'spatial presence', 'vergence accommodation'],
      },
      {
        id: 'digital-twins',
        name: 'Digital Twins',
        coreMechanics:
          'Maintaining a live, synchronized virtual replica of a physical asset, factory, grid, or city continuously updated by real-time sensor telemetry for diagnostics, simulation, and optimization.',
        keyArchitectures:
          'Bidirectional IoT telemetry ingestion, physics + ML hybrid surrogate models, time-series state historians, what-if counterfactual simulation, anomaly detection, and 3D visualization layers.',
        tradeOffsAndPitfalls:
          'Calling a static un-connected 3D CAD model a "digital twin", model drift when physical equipment ages without recalibration, and security risks on write-back control loops.',
        keywords: ['digital twin', 'digital twins', 'cyber-physical', 'live telemetry', 'virtual replica', 'predictive maintenance'],
      },
      {
        id: 'autonomous-vehicles',
        name: 'Autonomous Vehicles',
        coreMechanics:
          'Achieving safe self-driving across perception, localization, multi-agent behavior prediction, motion planning, control, redundancy, and rigorous operational-design-domain (ODD) verification.',
        keyArchitectures:
          'SAE Levels 0–5, LiDAR/radar/camera sensor fusion, HD maps + online vector mapping, occupancy networks, end-to-end vs modular planners, simulation replay, and ISO 26262 / SOTIF safety cases.',
        tradeOffsAndPitfalls:
          'The "march of nines" long tail (rare construction/emergency-vehicle/weather edge cases), deceptive Level-2 driver-monitoring complacency, and failing to specify strict ODD bounds.',
        keywords: ['autonomous vehicles', 'self-driving car', 'sae level', 'occupancy network', 'adas', 'sotif', 'sensor fusion'],
      },
      {
        id: 'advanced-robotics',
        name: 'Advanced Robotics',
        coreMechanics:
          'Advancing dexterous, generalist, compliant, and learning-enabled robots capable of operating safely in unstructured human-centric environments rather than rigid caged factories.',
        keyArchitectures:
          'Vision-Language-Action (VLA) foundation policies, diffusion/imitation policies, tactile/force-torque sensing, soft/compliant actuators, whole-body teleoperation data, and safe human-robot interaction (ISO/TS 15066).',
        tradeOffsAndPitfalls:
          'Cherry-picked one-take demo videos hiding 20% real-world success rates, hardware durability/maintenance bottlenecks, and underestimating unstructured real-world clutter/lighting.',
        keywords: ['advanced robotics', 'dexterous manipulation', 'soft robotics', 'vla policy', 'tactile sensing', 'generalist robot'],
      },
      {
        id: 'synthetic-biology-innovation',
        name: 'Synthetic Biology',
        coreMechanics:
          'Exploring frontier sustainable applications—precision fermentation, carbon-fixing pathways, biodegradable materials, programmable diagnostics, and AI-assisted protein/cell design.',
        keyArchitectures:
          'Automated biofoundries, generative protein/enzyme design concepts, cell-free biosensing platforms, techno-economic scaling (TEA), and international DNA-screening/biosecurity governance.',
        tradeOffsAndPitfalls:
          'Unit-economics collapse when scaling exotic lab fermentation to commodity price points, feedstock land-use trade-offs, and maintaining strict non-actionable dual-use biosecurity standards.',
        keywords: ['biofoundry', 'precision fermentation', 'programmable biology', 'cell-free', 'protein design', 'biomanufacturing'],
      },
      {
        id: 'nanotechnology-innovation',
        name: 'Nanotechnology',
        coreMechanics:
          'Pushing frontier nanoscale breakthroughs—sub-2nm gate-all-around semiconductors, solid-state nano-structured batteries, single-atom catalysts, nanophotonics, and targeted drug-delivery carriers.',
        keyArchitectures:
          'GAA nanosheet transistors, metasurfaces/metalenses, MOFs/COFs for carbon capture & water harvesting, nanostructured electrodes, and green scalable nanomanufacturing.',
        tradeOffsAndPitfalls:
          'Confusing lab-scale milligram proof-of-concepts with factory-ready yield/cost, hype around "sci-fi nanobot swarms", and neglecting lifecycle recyclability and toxicity testing.',
        keywords: ['nanomanufacturing', 'metasurface', 'mof', 'single-atom catalyst', 'gaa transistor', 'nanophotonics', 'nanomedicine'],
      },
      {
        id: 'advanced-materials',
        name: 'Advanced Materials',
        coreMechanics:
          'Discovering and scaling next-generation engineered matter—solid-state electrolytes, metamaterials, perovskites, wide-bandgap semiconductors (SiC/GaN), high-entropy alloys, and self-healing polymers.',
        keyArchitectures:
          'AI/DFT high-throughput computational screening (GNN interatomic potentials), automated self-driving synthesis labs, CALPHAD thermodynamics, and manufacturability/supply-chain vetting.',
        tradeOffsAndPitfalls:
          'The 10–20 year "lab-to-fab" valley of death: an AI-predicted crystal that is unstable in humid air, uses scarce toxic elements, or costs 50× too much to synthesize at scale.',
        keywords: ['advanced materials', 'metamaterials', 'perovskite', 'solid-state battery', 'high-entropy alloy', 'sic gan', 'superconductor'],
      },
      {
        id: 'fusion-energy-research',
        name: 'Fusion Energy Research',
        coreMechanics:
          'Pursuing clean, abundant, low-waste energy by confining ultra-hot light-isotope plasmas long and dense enough to satisfy the Lawson triple product ($n T \\tau_E$) and net electrical gain.',
        keyArchitectures:
          'Magnetic confinement (HTS tokamaks, stellarators), inertial confinement (laser/pulsed-power), plasma MHD stability & AI control, tritium-breeding blankets, and neutron-resistant first-wall materials.',
        tradeOffsAndPitfalls:
          'Confusing target-physics scientific gain ($Q_{\\text{sci}} > 1$, laser energy on pellet) with engineering wall-plug net electricity ($Q_{\\text{eng}} > 1$), and underestimating tritium/divertor materials.',
        keywords: ['fusion energy', 'tokamak', 'stellarator', 'plasma confinement', 'lawson criterion', 'iter', 'hts magnet', 'inertial fusion'],
      },
      {
        id: 'human-machine-collaboration',
        name: 'Human-Machine Collaboration',
        coreMechanics:
          'Designing complementary partnerships where human judgment, empathy, values, and accountability combine with machine speed, memory, and pattern power to outperform either alone.',
        keyArchitectures:
          'Mixed-initiative UX, calibrated trust/uncertainty displays, human-in-the-loop vs human-on-the-loop escalation, ironies-of-automation safeguards, and clear auditability/override controls.',
        tradeOffsAndPitfalls:
          'Automation complacency (humans rubber-stamping slick confident AI mistakes), deskilling operators so they cannot recover during rare failures, and noisy alert fatigue.',
        keywords: ['human-machine collaboration', 'human-ai interaction', 'centaur', 'calibrated trust', 'ironies of automation', 'cobot'],
      },
      {
        id: 'smart-cities',
        name: 'Smart Cities',
        coreMechanics:
          'Applying open urban data, smart grids, adaptive transit, connected utilities, and civic digital platforms to improve sustainability, safety, efficiency, and resident quality of life.',
        keyArchitectures:
          'Open-standard IoT/API civic layers, adaptive traffic & EV-grid load balancing, smart water-leak metering, participatory civic portals, edge resilience, and privacy-by-design data trusts.',
        tradeOffsAndPitfalls:
          'Top-down vendor-locked surveillance cities built without resident consent, stranded costly pilot sensors lacking maintenance budgets, and widening the digital divide for vulnerable citizens.',
        keywords: ['smart cities', 'smart city', 'smart grid', 'civic tech', 'adaptive traffic', 'urban iot', 'intelligent mobility'],
      },
      {
        id: 'biotechnology-innovation',
        name: 'Biotechnology Innovation',
        coreMechanics:
          'Tracking high-impact frontier healthcare and bioeconomy shifts—gene/base/prime editing therapies, RNA medicines, personalized cancer immunotherapy, organoids, and longevity/preventive biology.',
        keyArchitectures:
          'CAR-T & neoantigen therapies, in-vivo non-viral delivery vectors, organ-on-a-chip models, AI-accelerated target/drug discovery, adaptive clinical trials, and equitable access/ethics frameworks.',
        tradeOffsAndPitfalls:
          'Over-hyping preclinical mouse/AI-docking hits as "cures" (most fail in Phase II/III clinical trials on efficacy/toxicity), delivery bottlenecks to target tissues, and prohibitive cost barriers.',
        keywords: ['biotechnology innovation', 'gene therapy', 'base editing', 'car-t', 'organoid', 'ai drug discovery', 'mrna therapy'],
      },
      {
        id: 'autonomous-infrastructure',
        name: 'Autonomous Infrastructure',
        coreMechanics:
          'Building self-monitoring, self-healing, resilient physical and digital infrastructure—energy microgrids, water/telecom networks, ports, bridges, and datacenters with automated fault recovery.',
        keyArchitectures:
          'Grid-forming inverters & autonomous microgrids, structural-health sensor monitoring, automated inspection drones, zero-trust OT/IT segmentation, and graceful degraded-mode fail-safes.',
        tradeOffsAndPitfalls:
          'Cascading automated failures across tightly coupled infrastructure networks, expanded cyberattack surface on critical utilities, and skipping manual physical override disconnects.',
        keywords: ['autonomous infrastructure', 'microgrid', 'self-healing grid', 'critical infrastructure', 'structural health monitoring', 'automated port'],
      },
      {
        id: 'neuromorphic-computing',
        name: 'Neuromorphic Computing',
        coreMechanics:
          'Designing brain-inspired, event-driven, massively parallel hardware and spiking neural networks that co-locate memory and compute to slash latency and milliwatt energy at the edge.',
        keyArchitectures:
          'Spiking Neural Networks (SNNs, LIF/STDP), asynchronous event-based/DVS cameras, analog/memristor in-memory compute, Loihi/SpiNNaker-style chips, and surrogate-gradient training.',
        tradeOffsAndPitfalls:
          'Immature software/compiler ecosystems compared to CUDA/PyTorch, analog device variability/noise limiting high-precision general workloads, and hard training on deep SNNs.',
        keywords: ['neuromorphic computing', 'spiking neural network', 'snn', 'memristor', 'in-memory compute', 'event camera', 'loihi'],
      },
      {
        id: 'emerging-technology-research',
        name: 'Emerging Technology Research',
        coreMechanics:
          'Scouting, evaluating, and forecasting nascent technologies rigorously—separating genuine physical/economic breakthroughs from hype cycles, bottlenecks, and adoption timing.',
        keyArchitectures:
          'Technology Readiness Levels (TRL 1–9), Wright’s Law learning curves, S-curve substitution, patent/citation/talent signal tracking, techno-economic analysis (TEA), and scenario roadmapping.',
        tradeOffsAndPitfalls:
          'Amara’s Law (overestimating short-run 2-year impact, underestimating long-run 10-year change), confusing PR press releases with peer-reviewed TRL progress, and ignoring incumbent bottlenecks.',
        keywords: ['emerging technology', 'technology scouting', 'trl', 'wrights law', 'hype cycle', 'deep tech', 'foresight', 'horizon scanning'],
      },
    ],
  },
];
