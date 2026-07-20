---
lang: en-GB
fontsize: 8pt
papersize: letter
geometry: margin=1.25cm
header-includes:
  - \usepackage{tikz}
  - \usetikzlibrary{arrows.meta,positioning}
---

\thispagestyle{empty}
\sffamily

\noindent
\begin{minipage}[t]{0.18\textwidth}
\includegraphics[width=0.92\linewidth]{assets/hadox-research-labs-lockup.png}
\end{minipage}
\begin{minipage}[t]{0.55\textwidth}
{\LARGE\bfseries\color{HadoxBlack}Concept Note\par}
\vspace{0.04cm}
{\large\color{HadoxGray}Netherlands Scientific Intelligence\par}
\vspace{0.04cm}
{\footnotesize\color{HadoxGray}Open evidence infrastructure for province-level science-to-market review.\par}
\end{minipage}
\begin{minipage}[t]{0.25\textwidth}
\raggedleft
\footnotesize
\textbf{HADOX}\\
Research Labs\\
20 July 2026\\
\href{https://hadox.org}{hadox.org}
\end{minipage}

\vspace*{0.08cm}
\textcolor{HadoxAccent}{\rule{\textwidth}{1.15pt}}
\vspace{0.08cm}

\begingroup\footnotesize
\begin{tabularx}{\textwidth}{@{}>{\sffamily\bfseries}l X >{\sffamily\bfseries}l X@{}}
Scope & all 12 Dutch provinces & Status & open methodological prototype \\
Decision use & evidence review, gap finding and validation planning & Primary users & regional, research and innovation teams \\
Open release & methods, contracts and selected pipeline source & Not included & historical output bundles or client workspaces \\
\end{tabularx}
\endgroup

\vspace{0.03cm}

\begingroup\footnotesize
\begin{tabularx}{\textwidth}{@{}>{\sffamily\bfseries}l X@{}}
Thesis & A useful regional intelligence system should not hide uncertainty behind a ranking. It should connect Dutch official and open evidence to reviewable opportunity hypotheses, expose what is missing, and define the next human validation step. \\
\end{tabularx}
\endgroup

\vspace{0.06cm}

\begin{hadoxcallout}
\textbf{Why this note exists}\par
The repository contains a Netherlands-specific implementation path, but the earlier concept note described the repository instead of explaining the decision capability. This note states the proposition, evidence boundary, operating shape and 90-day route for converting the open core into a reproducible Dutch review instrument.
\end{hadoxcallout}

\vspace{0.04cm}

\noindent
\begin{minipage}[t]{0.48\textwidth}
\begin{hadoxcallout}
\textbf{Core proposition}\par
Create one traceable evidence package for each of the 12 provinces. Each package links economic structure, geography, research activity, institutional capacity and public-safe buyer signals to a small set of hypotheses that a reviewer can accept, reject or send for further evidence.
\end{hadoxcallout}
\end{minipage}
\hfill
\begin{minipage}[t]{0.48\textwidth}
\begin{hadoxwarmcallout}
\textbf{Important boundary}\par
Scores are \textbf{review priorities}, not investment ratings, forecasts or proof of commercial demand. KVK-safe profiles are not named companies. OpenAlex, ROR and NWO signals are not a verified researcher roster. No automated output replaces lawful sourcing or human diligence.
\end{hadoxwarmcallout}
\end{minipage}

\section{Evidence-to-decision architecture}

\begin{hadoxcallout}
\centering
\begin{tikzpicture}[
  node distance=0.43cm,
  every node/.style={font=\sffamily\scriptsize,align=center},
  box/.style={draw=HadoxRule,fill=HadoxLight,rounded corners=1.2mm,minimum height=1.25cm,text width=2.72cm,inner sep=1.6mm},
  gate/.style={draw=HadoxAccent,fill=white,rounded corners=1.2mm,minimum height=1.25cm,text width=2.72cm,inner sep=1.6mm},
  arrow/.style={-{Latex[length=2mm]},line width=0.75pt,draw=HadoxAccent}
]
\node[box] (sources) {\textbf{Dutch sources}\\CBS, PDOK, OpenAlex, ROR, NWO, KVK-safe};
\node[box,right=of sources] (packages) {\textbf{Province evidence}\\normalised records and source ledger};
\node[gate,right=of packages] (gates) {\textbf{Evidence gates}\\provenance, privacy, quality, confidence};
\node[box,right=of gates] (scores) {\textbf{Review priorities}\\derived scores with gaps and rationale};
\node[gate,right=of scores] (decision) {\textbf{Human decision}\\validate, hold, reject or pilot};
\draw[arrow] (sources) -- (packages);
\draw[arrow] (packages) -- (gates);
\draw[arrow] (gates) -- (scores);
\draw[arrow] (scores) -- (decision);
\end{tikzpicture}
\par\smallskip
\raggedright\footnotesize Every material output should preserve its source status, data vintage, transformation, confidence boundary and required review.
\end{hadoxcallout}

\vfill
\begingroup
\scriptsize\color{HadoxGray}\textbf{Reading rule:} repository modules define a review method and an implementation surface; they do not by themselves establish complete coverage, current source quality or commercial validation.
\par
\endgroup

\newpage
\thispagestyle{empty}

\begingroup
\noindent\footnotesize\sffamily\bfseries\color{HadoxBlack}HADOX RESEARCH LABS\hfill
\mdseries\color{HadoxGray}Netherlands Scientific Intelligence / Concept Note · 2/3
\par
\endgroup
\vspace{0.02cm}
\textcolor{HadoxAccent}{\rule{\textwidth}{0.8pt}}

\section{Operating shape: module families}

\begingroup\footnotesize
\begin{tabularx}{\textwidth}{@{}>{\sffamily\bfseries}p{0.18\textwidth} p{0.25\textwidth} X@{}}
\textbf{Family} & \textbf{Repository modules} & \textbf{Decision function} \\
Evidence baseline & Market Intelligence; Science Capacity & Describe province-level market, geography, research and institutional evidence without converting absence into a positive signal. \\
Opportunity framing & Investment Dashboard; Product Lines & Combine declared inputs into transparent review-priority hypotheses; surface weights, confidence and missing inputs. \\
Execution design & Roadmap; Priority Execution; 90-Day Board & Convert a selected hypothesis into owners, evidence tasks, gates and a bounded validation sequence. \\
Grounding and demand & Grounded Packages; Pilot Clients & Join capability, delivery route and public-safe target profiles while keeping named buyers behind approval gates. \\
Assurance & manifests, audits and editorial packages & Record provenance, public/private status, generated artefacts, limitations and reviewer findings. \\
\end{tabularx}
\endgroup

\section{Source-specific evidence contract}

\begingroup\scriptsize
\begin{tabularx}{\textwidth}{@{}>{\sffamily\bfseries}p{0.105\textwidth} p{0.25\textwidth} p{0.28\textwidth} X@{}}
\textbf{Source} & \textbf{Permitted role} & \textbf{Current use in the open core} & \textbf{Boundary before decision use} \\
CBS & official regional statistics and classifications & establishments by SBI sector; municipality/province mapping; population and address-density context & lock table, period and metadata for each run; treat provisional vintages as provisional \\
PDOK / CBS geo & official administrative geometry and label points & province and municipality spatial controls & label points are not company locations; preserve service and dataset vintage \\
OpenAlex & open scholarly graph & works, topics and citation signals associated with Dutch institutions & topic matching and citation counts require interpretation; not proof of applied capability \\
ROR & organisation identities & institution matching and province assignment support & resolve ambiguous organisations and document manual overrides \\
NWO & public project and funding metadata & recent project themes and institution-linked science signals & not a complete national researcher or funding ledger; validate scope and dates \\
KVK-safe path & anonymised buyer-profile workflow & target profiles and bounded pilot-fit inputs & no public names, KVK numbers, addresses or contacts without an approved lawful source and release review \\
Pending layers & patents, procurement, EU projects and profile validation & documented as evidence gaps & do not infer these layers from adjacent signals \\
\end{tabularx}
\endgroup

\section{Evidence and maturity ledger}

\begingroup\footnotesize
\begin{tabularx}{\textwidth}{@{}>{\sffamily\bfseries}p{0.19\textwidth} p{0.23\textwidth} X p{0.19\textwidth}@{}}
\textbf{Layer} & \textbf{Repository state} & \textbf{What may be said} & \textbf{Required next review} \\
Official baseline & CBS/PDOK ingestion paths documented for 12 provinces & an official/open baseline can be assembled with an explicit vintage & reproduce a clean run and verify manifests \\
Science capacity & OpenAlex/ROR/NWO first-layer pipelines present & the method can form institution-level signals & validate taxonomy, matching and profile boundary \\
Institution signals & official-page collection path present & signals can support a review queue & verify ownership, service readiness and dates \\
Priority scores & formulas and status fields documented & scores order review work under declared assumptions & sensitivity test weights; require human sign-off \\
Buyer route & public-safe KVK candidate workflow present & anonymised profiles may guide validation design & legal/source approval before named publication \\
Commercial diligence & not established by the open release & no revenue, buyer or investment conclusion is supported yet & interviews, procurement, IP and owner validation \\
Historical outputs & deliberately excluded & code and method are available; old generated packages are not evidence in this release & generate new artefacts from controlled inputs \\
\end{tabularx}
\endgroup

\begin{hadoxwarmcallout}
\textbf{Maturity statement}\par
This is an open methodological baseline with active first-layer code paths. It is not a complete diligence product, a validated national benchmark or a turnkey production service.
\end{hadoxwarmcallout}

\vfill
\begingroup
\scriptsize\color{HadoxGray}CBS, PDOK, KVK, NWO, OpenAlex, ROR and every other external source retain their own access, reuse and attribution terms; mention here does not relicense them.
\par
\endgroup

\newpage
\thispagestyle{empty}

\begingroup
\noindent\footnotesize\sffamily\bfseries\color{HadoxBlack}HADOX RESEARCH LABS\hfill
\mdseries\color{HadoxGray}Netherlands Scientific Intelligence / Concept Note · 3/3
\par
\endgroup
\vspace{0.02cm}
\textcolor{HadoxAccent}{\rule{\textwidth}{0.8pt}}

\section{A controlled 90-day route}

\begingroup\footnotesize
\begin{tabularx}{\textwidth}{@{}>{\sffamily\bfseries}p{0.13\textwidth} X X X@{}}
 & \textbf{Days 0--30: reproduce} & \textbf{Days 31--60: challenge} & \textbf{Days 61--90: decide} \\
Objective & freeze source versions and run the same package contract across all 12 provinces & test matching, score sensitivity, privacy gates and two or three bounded hypotheses & submit evidence packs to named reviewers and record go/hold/stop decisions \\
Work & source ledger; checksums; fixtures; CBS/PDOK baseline; OpenAlex/ROR/NWO matching & gap analysis; reviewer sampling; KVK-safe synthetic or anonymised profiles; audit findings & owner interviews where authorised; decision log; revised methods; reproducibility release \\
Exit gate & every output traces to an allowed input and dated method & no priority survives solely because of a missing-data default or opaque weight & each promoted hypothesis has an owner, evidence threshold, lawful buyer route and next test \\
Deliverable & reproducible 12-province baseline and manifest & reviewed evidence/maturity ledger and score sensitivity note & bounded validation portfolio, not a national ranking \\
\end{tabularx}
\endgroup

\section{Governance and operating rules}

\noindent
\begin{minipage}[t]{0.48\textwidth}
\begin{hadoxcallout}
\begin{itemize}
\item Label fields as official, open enrichment, derived, inferred or missing.
\item Keep source URL, table/API identifier, vintage, licence and transformation trace.
\item Separate public artefacts from private crosswalks, contacts and client workspaces.
\item Require a named human reviewer for score promotion and publication.
\end{itemize}
\end{hadoxcallout}
\end{minipage}
\hfill
\begin{minipage}[t]{0.48\textwidth}
\begin{hadoxcallout}
\begin{itemize}
\item Do not transplant Mexican evidence, labels or identifiers into Dutch packages.
\item Recheck each external source's access and reuse terms at collection time.
\item Keep authentication outside this open reference; use a maintained identity provider in deployments.
\item Log overrides, exclusions and confidence changes as reviewable events.
\end{itemize}
\end{hadoxcallout}
\end{minipage}

\section{Open contribution and licence}

\noindent
\begin{minipage}[t]{0.48\textwidth}
\begin{hadoxcallout}
\textbf{What contributors can improve}\par
Reproducible fixtures, source adapters, provenance tests, uncertainty representation, accessible interfaces, interoperable APIs, entity-resolution review tools and benchmark tasks for evidence-grounded recommendations.
\end{hadoxcallout}
\end{minipage}
\hfill
\begin{minipage}[t]{0.48\textwidth}
\begin{hadoxwarmcallout}
\textbf{Licence boundary}\par
The clean Hadox-authored code and documentation are offered under Apache-2.0. External data, source metadata, logos and third-party material retain their own terms. Contributions must not introduce personal or restricted data.
\end{hadoxwarmcallout}
\end{minipage}

\section{Best next step}

\begin{hadoxwarmcallout}
Run one controlled reproducibility sprint against a declared CBS/PDOK vintage across all 12 provinces, add only the permitted OpenAlex/ROR/NWO first layer, and use synthetic or anonymised KVK-safe profiles. Publish the manifest, method, tests and audit findings before publishing any comparative score or opportunity claim.
\end{hadoxwarmcallout}

\section{Sources and repository}

\begingroup\scriptsize
\begin{tabularx}{\textwidth}{@{}>{\sffamily\bfseries}p{0.19\textwidth} X@{}}
Official and open sources & \href{https://opendata.cbs.nl}{CBS Open Data}; \href{https://www.pdok.nl}{PDOK}; \href{https://openalex.org}{OpenAlex}; \href{https://ror.org}{ROR}; \href{https://www.nwo.nl/en/projects}{NWO projects}; \href{https://www.kvk.nl/en/ordering-products/}{KVK data-product information} \\
Methods in this release & \texttt{docs/netherlands/data-source-plan.md}; \texttt{docs/netherlands/derived-kpi-methodology.yaml}; \texttt{docs/platform/country-platform-data-contract.md} \\
Open repository & \href{https://github.com/ekaropolus/hadox-scientific-intelligence-nl}{github.com/ekaropolus/hadox-scientific-intelligence-nl} \\
Issues and proposals & \href{https://github.com/ekaropolus/hadox-scientific-intelligence-nl/issues}{github.com/ekaropolus/hadox-scientific-intelligence-nl/issues} \\
Project page & \href{https://hadox.org/work/netherlands-scientific-intelligence}{hadox.org/work/netherlands-scientific-intelligence} \\
Contact & Hadox Research Labs / \href{https://hadox.org}{hadox.org} \\
\end{tabularx}
\endgroup

\vfill
\textcolor{HadoxAccent}{\rule{\textwidth}{0.9pt}}
\vspace{0.04cm}

\begingroup
\noindent\scriptsize\color{HadoxGray}\textbf{Contact:} Hadox Research Labs · \href{https://hadox.org}{hadox.org} \hfill This note describes the public repository state on 20 July 2026.
\par
\endgroup
