import type { MasterDirectoryPart } from './masterKnowledgeDirectory';

export const MASTER_DIRECTORY_PARTS_18_TO_21: MasterDirectoryPart[] = [
  {
    partNumber: 18,
    title: 'Physics, Chemistry & Natural Sciences',
    pillar: 'SCIENCE',
    summary:
      'Classical and modern physics (quantum, astro, nuclear, particle, thermodynamics, electromagnetism, optics), core chemistry branches, materials science, nanotechnology, geology, atmospheric science, oceanography, and environmental science.',
    entries: [
      {
        id: 'classical-physics',
        name: 'Classical Physics',
        coreMechanics:
          'Describing macroscopic motion, forces, gravity, oscillations, waves, and continuum fluids via Newtonian laws, conservation principles (energy, momentum, angular momentum), and variational mechanics.',
        keyArchitectures:
          'Newtonian free-body formulations ($\\mathbf{F}=m\\mathbf{a}$), Lagrangian/Hamiltonian mechanics, Noether symmetry-conservation links, Euler-Lagrange equations, and Navier-Stokes fluid models.',
        tradeOffsAndPitfalls:
          'Dropping non-inertial fictitious forces (Coriolis/centrifugal), applying rigid-body Newtonian approximations at relativistic speeds ($v \\sim c$) or atomic scales, and ignoring sign/unit consistency.',
        keywords: ['classical physics', 'newtonian mechanics', 'lagrangian', 'hamiltonian', 'kinematics', 'conservation of energy'],
      },
      {
        id: 'quantum-physics',
        name: 'Quantum Physics',
        coreMechanics:
          'Modeling microscopic matter and energy using complex probability amplitudes, superposition, quantized spectra, operator commutation, Heisenberg uncertainty, tunneling, and entanglement.',
        keyArchitectures:
          'Schrödinger/Dirac wave mechanics, Hilbert-space Dirac notation ($|\\psi\\rangle$), Born rule, density matrices & decoherence, perturbation theory, and Quantum Field Theory (QFT).',
        tradeOffsAndPitfalls:
          'Treating wave-function collapse as mystical consciousness-driven magic or claiming entanglement enables faster-than-light signaling (no-communication theorem forbids it).',
        keywords: ['quantum physics', 'quantum mechanics', 'schrodinger', 'superposition', 'entanglement', 'heisenberg', 'wave function'],
      },
      {
        id: 'astrophysics',
        name: 'Astrophysics',
        coreMechanics:
          'Applying gravity, radiative transfer, nuclear fusion, plasma physics, and spectroscopy to explain the birth, structure, evolution, and death of stars, galaxies, black holes, and compact objects.',
        keyArchitectures:
          'Hertzsprung-Russell stellar evolution, hydrostatic equilibrium, Schwarzschild/Kerr black-hole metrics, radiative/convective energy transport, and multi-messenger observations (EM + gravitational waves + neutrinos).',
        tradeOffsAndPitfalls:
          'Confusing apparent vs absolute magnitude (neglecting distance/dust extinction), overlooking selection bias in flux-limited surveys, and misapplying Newtonian gravity near event horizons.',
        keywords: ['astrophysics', 'stellar evolution', 'black hole', 'spectroscopy', 'supernova', 'neutron star', 'gravitational waves'],
      },
      {
        id: 'nuclear-physics',
        name: 'Nuclear Physics',
        coreMechanics:
          'Studying atomic nuclei governed by the residual strong force, weak decay, electromagnetic repulsion, binding-energy-per-nucleon curves, radioactivity, fission, and fusion.',
        keyArchitectures:
          'Semi-empirical mass formula, nuclear shell model, alpha/beta/gamma decay kinematics ($N(t)=N_0 e^{-\\lambda t}$), cross-sections, medical isotopes, and stellar nucleosynthesis.',
        tradeOffsAndPitfalls:
          'Confusing ionizing radiation with contamination, conflating peaceful medical/energy physics with hazardous proliferation/weaponization, and omitting strict non-actionable radiation-safety boundaries.',
        keywords: ['nuclear physics', 'binding energy', 'radioactive decay', 'half-life', 'nuclear fission', 'nuclear fusion', 'isotopes'],
      },
      {
        id: 'particle-physics',
        name: 'Particle Physics',
        coreMechanics:
          'Probing the universe’s fundamental constituents (quarks, leptons) and gauge force carriers (photons, gluons, $W/Z$, Higgs) via local gauge symmetry and relativistic scattering.',
        keyArchitectures:
          'Standard Model ($SU(3)_C \\times SU(2)_L \\times U(1)_Y$), Feynman diagrams, spontaneous Higgs symmetry breaking, collider calorimetry/tracking, and $5\\sigma$ discovery significance thresholds.',
        tradeOffsAndPitfalls:
          'Look-elsewhere effect turning random statistical bumps into hyped "new particles", ignoring confinement when picturing free quarks, and overlooking open gaps (dark matter, neutrino mass, quantum gravity).',
        keywords: ['particle physics', 'standard model', 'higgs boson', 'quarks', 'leptons', 'feynman diagram', 'cern', 'quantum field theory'],
      },
      {
        id: 'thermodynamics',
        name: 'Thermodynamics',
        coreMechanics:
          'Governing heat, work, internal energy, temperature, entropy production, equilibrium, and phase transitions across closed and open systems via the four fundamental laws.',
        keyArchitectures:
          'State functions ($U, H, S, F, G$), Carnot efficiency bound ($\\eta_{\\max} = 1 - T_C/T_H$), Maxwell relations, Gibbs free energy spontaneity ($\\Delta G = \\Delta H - T\\Delta S$), and Boltzmann statistical ensembles.',
        tradeOffsAndPitfalls:
          'Plugging Celsius instead of Kelvin into gas/Carnot equations, confusing path functions (heat/work) with state functions, and claiming "free energy" machines bypass entropy or conservation.',
        keywords: ['thermodynamics', 'entropy', 'enthalpy', 'gibbs free energy', 'carnot cycle', 'heat transfer', 'boltzmann'],
      },
      {
        id: 'electromagnetism',
        name: 'Electromagnetism',
        coreMechanics:
          'Unifying electric and magnetic fields, charge/current sources, electromagnetic induction, and transverse light-speed wave propagation through Maxwell’s four coupled equations and the Lorentz force.',
        keyArchitectures:
          'Gauss/Faraday/Ampère-Maxwell laws, scalar/vector potentials, Gauss/Stokes boundary conditions, waveguides & transmission lines, Poynting energy flux, and dielectric/ferromagnetic media.',
        tradeOffsAndPitfalls:
          'Treating high-frequency circuits as lumped quasistatic wires when trace length approaches $\\lambda/10$, sign errors in Lenz’s law/right-hand rule, and confusing $\\mathbf{E}$ vs $\\mathbf{D}$ or $\\mathbf{B}$ vs $\\mathbf{H}$ inside media.',
        keywords: ['electromagnetism', 'maxwell equations', 'magnetic field', 'electric field', 'faraday induction', 'lorentz force', 'em waves'],
      },
      {
        id: 'optics',
        name: 'Optics',
        coreMechanics:
          'Analyzing light generation, reflection, refraction, dispersion, diffraction, interference, polarization, and quantum photon interactions across ray, wave, and Fourier regimes.',
        keyArchitectures:
          'Snell’s law & ABCD ray matrices, thin-lens/Gaussian imaging, Fresnel coefficients, diffraction limits (Rayleigh/Abbe), interferometry (Michelson/Fabry-Pérot), lasers, and fiber optics.',
        tradeOffsAndPitfalls:
          'Applying geometric ray optics to apertures near wavelength scale where diffraction dominates, ignoring chromatic/spherical aberrations, and forgetting laser eye-safety classes.',
        keywords: ['optics', 'refraction', 'diffraction', 'interference', 'polarization', 'snell law', 'laser', 'photonics', 'fiber optics'],
      },
      {
        id: 'chemistry',
        name: 'Chemistry',
        coreMechanics:
          'Connecting atomic electron configuration, chemical bonding, molecular geometry, stoichiometry, acid-base/redox equilibria, and reaction energetics to the properties and transformations of matter.',
        keyArchitectures:
          'Periodic trends, VSEPR & molecular orbital theory, balanced stoichiometric mole ratios, limiting-reagent mass balance, Le Chatelier equilibrium shifts, and pH/Henderson-Hasselbalch buffers.',
        tradeOffsAndPitfalls:
          'Unbalanced reaction equations breaking conservation of mass/charge, mixing molarity with molality, and confusing thermodynamic favorability ($\\Delta G < 0$) with fast kinetic rate.',
        keywords: ['chemistry', 'stoichiometry', 'chemical bonding', 'periodic table', 'acid base', 'redox', 'molarity', 'equilibrium'],
      },
      {
        id: 'organic-chemistry',
        name: 'Organic Chemistry',
        coreMechanics:
          'Understanding carbon-based molecules through functional-group reactivity, electron-pushing arrow mechanisms, resonance stabilization, acid-base $pK_a$ logic, stereochemistry, and retrosynthetic planning.',
        keyArchitectures:
          'Nucleophile/electrophile mechanisms ($S_N1/S_N2/E1/E2$), carbonyl chemistry, aromaticity (Hückel $4n+2$), chirality ($R/S$, enantiomers/diastereomers), orbital symmetry, and NMR/IR structure elucidation.',
        tradeOffsAndPitfalls:
          'Rote-memorizing hundreds of reactions instead of reasoning from $pK_a$, sterics, and resonance; drawing pentavalent "Texas carbons"; and neglecting enantiomeric selectivity in biology.',
        keywords: ['organic chemistry', 'functional group', 'stereochemistry', 'chirality', 'reaction mechanism', 'retrosynthesis', 'pka'],
      },
      {
        id: 'inorganic-chemistry',
        name: 'Inorganic Chemistry',
        coreMechanics:
          'Exploring main-group, transition-metal, coordination, organometallic, and solid-state compounds through molecular symmetry, $d$-orbital splitting, oxidation states, and crystal lattices.',
        keyArchitectures:
          'Point-group symmetry, Crystal Field & Ligand Field Theory, 18-electron organometallic rule, bioinorganic active sites, heterogeneous catalysis, and Bravais/ionic crystal structures.',
        tradeOffsAndPitfalls:
          'Assuming main-group octet rules cover transition-metal complexes, ignoring high-spin vs low-spin pairing energy in magnetic/color predictions, and overlooking moisture/air sensitivity.',
        keywords: ['inorganic chemistry', 'coordination complex', 'ligand field', 'transition metal', 'organometallic', 'crystal lattice', 'catalysis'],
      },
      {
        id: 'physical-chemistry',
        name: 'Physical Chemistry',
        coreMechanics:
          'Bridging physics and chemistry quantitatively via chemical thermodynamics, statistical mechanics, quantum electronic structure, reaction kinetics, electrochemistry, and molecular spectroscopy.',
        keyArchitectures:
          'Arrhenius & Eyring transition-state theory, rate laws & steady-state approximations, Nernst/Butler-Volmer electrochemistry, phase diagrams (Clausius-Clapeyron), and DFT/ab initio modeling.',
        tradeOffsAndPitfalls:
          'Conflating reaction molecularity with empirical reaction order from an overall balanced equation, and misusing ideal-gas/ideal-solution assumptions at high pressures or concentrated ionic strengths.',
        keywords: ['physical chemistry', 'chemical kinetics', 'arrhenius', 'electrochemistry', 'nernst equation', 'phase diagram', 'dft'],
      },
      {
        id: 'analytical-chemistry',
        name: 'Analytical Chemistry',
        coreMechanics:
          'Identifying and quantifying chemical composition accurately through selective separation, calibration curves, limit-of-detection rigor, interference control, and propagated measurement uncertainty.',
        keyArchitectures:
          'Chromatography (HPLC/GC), mass spectrometry (LC-MS/GC-MS), spectroscopy (UV-Vis/FTIR/NMR/ICP-MS), titration, internal standards, standard addition, and QA/QC method validation.',
        tradeOffsAndPitfalls:
          'Extrapolating linear Beer-Lambert calibration curves past detector saturation, matrix effects biasing signals without internal standards, and confusing precision (repeatability) with accuracy.',
        keywords: ['analytical chemistry', 'chromatography', 'hplc', 'mass spectrometry', 'titration', 'spectroscopy', 'calibration curve'],
      },
      {
        id: 'materials-science',
        name: 'Materials Science',
        coreMechanics:
          'Linking processing -> atomic/crystal/microstructure -> macroscopic properties -> real-world performance across metals, ceramics, polymers, semiconductors, and functional composites.',
        keyArchitectures:
          'Crystallography & point/line defects (dislocations, grain boundaries), diffusion (Fick’s laws), TTT/phase transformations, Hall-Petch strengthening, band theory, and SEM/TEM/XRD characterization.',
        tradeOffsAndPitfalls:
          'Ignoring the classic strength-vs-ductility/toughness trade-off, overlooking microstructural anisotropy from rolling/3D printing, and neglecting environmental degradation (hydrogen embrittlement, creep).',
        keywords: ['materials science', 'crystallography', 'semiconductor band', 'dislocation', 'phase transformation', 'polymers', 'ceramics'],
      },
      {
        id: 'nanotechnology',
        name: 'Nanotechnology',
        coreMechanics:
          'Engineering matter at the 1–100 nm scale where extreme surface-area-to-volume ratios, van der Waals/electrostatic forces, plasmonics, and quantum confinement produce emergent behavior.',
        keyArchitectures:
          'Top-down lithography (EUV/e-beam, ALD, etching) vs bottom-up self-assembly, quantum dots, 2D materials (graphene/TMDs), lipid/polymer nanoparticles, and AFM/STM/TEM metrology.',
        tradeOffsAndPitfalls:
          'Agglomeration destroying nanoscale dispersion without surface functionalization, batch-to-batch scaling variance, and overlooking nanotoxicology/environmental-fate and safety assessments.',
        keywords: ['nanotechnology', 'nanoscale', 'quantum dot', 'graphene', 'nanoparticle', 'lithography', 'self-assembly', 'atomic force'],
      },
      {
        id: 'geology',
        name: 'Geology',
        coreMechanics:
          'Reconstructing Earth’s composition, internal dynamics, plate tectonics, rock cycle, stratigraphy, mineral formation, volcanism, earthquakes, and 4.5-billion-year deep-time history.',
        keyArchitectures:
          'Plate-tectonic boundary mechanics, Steno’s stratigraphic laws, radiometric isotope geochronology, seismic wave tomography, igneous/sedimentary/metamorphic petrology, and hydrogeology.',
        tradeOffsAndPitfalls:
          'Ignoring unconformities (missing time gaps) in stratigraphic logs, confusing short-term local stability with long-return-period seismic/landslide hazard, and extrapolating sparse boreholes blindly.',
        keywords: ['geology', 'plate tectonics', 'stratigraphy', 'mineralogy', 'earthquake', 'volcanism', 'radiometric dating', 'petrology'],
      },
      {
        id: 'atmospheric-science',
        name: 'Atmospheric Science',
        coreMechanics:
          'Modeling atmospheric thermodynamics, radiative energy balance, geophysical fluid dynamics, boundary-layer turbulence, cloud microphysics, aerosols, air chemistry, and weather/climate regimes.',
        keyArchitectures:
          'Primitive equations & geostrophic/Coriolis balance, Clausius-Clapeyron moisture scaling (~7%/°C), skew-T/CAPE convection diagnostics, radiative forcing, NWP data assimilation, and ensemble forecasts.',
        tradeOffsAndPitfalls:
          'Confusing short-term chaotic local weather (predictability ~10–14 days) with multi-decadal forced climate statistics, and misreading single deterministic model runs without ensemble spread.',
        keywords: ['atmospheric science', 'meteorology', 'climate physics', 'coriolis', 'radiative forcing', 'weather model', 'air quality'],
      },
      {
        id: 'oceanography',
        name: 'Oceanography',
        coreMechanics:
          'Investigating physical ocean circulation, seawater chemistry (salinity, carbonate buffering, dissolved oxygen), marine geology, and ocean ecosystems as Earth’s primary heat and carbon reservoir.',
        keyArchitectures:
          'Wind-driven Ekman/gyre circulation, thermohaline overturning (AMOC), ENSO coupled ocean-atmosphere dynamics, Argo profiling floats, tide harmonics, and carbonate acidification equilibria.',
        tradeOffsAndPitfalls:
          'Treating ocean surface temperature as representative of the vast deep-ocean heat sink, ignoring mesoscale eddies in coarse models, and overlooking coastal upwelling/hypoxia lags.',
        keywords: ['oceanography', 'marine science', 'thermohaline', 'ocean current', 'enso', 'ocean acidification', 'salinity', 'tides'],
      },
      {
        id: 'environmental-science',
        name: 'Environmental Science',
        coreMechanics:
          'Analyzing coupled human-environment systems across biogeochemical cycles (carbon, nitrogen, phosphorus, water), pollutant transport, biodiversity loss, resource budgets, and restoration.',
        keyArchitectures:
          'Mass-balance fate & transport models, Life Cycle Assessment (LCA, ISO 14040), DPSIR indicator frameworks, carbon accounting (Scopes 1–3), EIA protocols, and watershed remediation.',
        tradeOffsAndPitfalls:
          'Burden shifting (reducing tailpipe emissions while shifting toxic waste or water stress upstream), unverified greenwashing offsets, and measuring one narrow metric instead of full LCA scope.',
        keywords: ['environmental science', 'biogeochemical cycle', 'life cycle assessment', 'sustainability', 'pollution', 'carbon footprint', 'watershed'],
      },
    ],
  },
  {
    partNumber: 19,
    title: 'Biology & Life Sciences',
    pillar: 'SCIENCE',
    summary:
      'Foundational biology, microbiology (virology, bacteriology, mycology, parasitology), immunology, genetics, molecular and cell biology, biotechnology, bioinformatics, genomics, proteomics, synthetic/evolutionary/computational/systems biology, ecology, and neuroscience.',
    entries: [
      {
        id: 'biology',
        name: 'Biology',
        coreMechanics:
          'Studying living systems across hierarchical scales—from biomolecules and cells to organs, organisms, and ecosystems—unified by cell theory, homeostasis, energy metabolism, genetics, and evolution.',
        keyArchitectures:
          'Central dogma (DNA -> RNA -> protein), ATP bioenergetics, negative/positive homeostatic feedback, phylogenetic taxonomy, and comparative anatomical/physiological analysis.',
        tradeOffsAndPitfalls:
          'Teleological framing (saying traits evolved "in order to" fulfill a goal instead of variation + selection), and generalizing mouse/in-vitro findings straight to human clinical outcomes.',
        keywords: ['biology', 'life sciences', 'homeostasis', 'cell theory', 'metabolism', 'physiology', 'organism'],
      },
      {
        id: 'microbiology',
        name: 'Microbiology',
        coreMechanics:
          'Examining microscopic organisms (bacteria, archaea, viruses, fungi, protists)—their cellular structures, metabolic diversity, ecological roles, microbiomes, and host-microbe interactions.',
        keyArchitectures:
          'Microbial growth kinetics, aseptic/biosafety-level (BSL) concepts, Gram/phenotypic & 16S/metagenomic taxonomy, biogeochemical cycling, antimicrobial stewardship, and fermentation concepts.',
        tradeOffsAndPitfalls:
          'Assuming all microbes are harmful pathogens (ignoring indispensable gut/soil microbiomes), misusing antibiotics against non-bacterial infections, and respecting biosafety boundaries.',
        keywords: ['microbiology', 'microbes', 'microbiome', 'metagenomics', 'microbial ecology', 'antimicrobial', 'fermentation'],
      },
      {
        id: 'virology',
        name: 'Virology',
        coreMechanics:
          'Understanding obligate intracellular viruses conceptually—capsid/envelope structure, Baltimore genome classes, host-cell entry/replication cycles, immune evasion, mutation, and antiviral/vaccine defense.',
        keyArchitectures:
          'Baltimore classification (I–VII), antigenic drift vs shift, neutralising-antibody correlates, epidemiological $R_0$ dynamics, and defensive surveillance/diagnostic sequencing principles.',
        tradeOffsAndPitfalls:
          'Conflating viral infection with bacterial infection (antibiotics do not treat viruses); always keep discussions strictly educational/defensive and never provide actionable pathogen enhancement or acquisition steps.',
        keywords: ['virology', 'virus', 'baltimore classification', 'antiviral', 'viral immunology', 'antigenic drift'],
      },
      {
        id: 'bacteriology',
        name: 'Bacteriology',
        coreMechanics:
          'Studying prokaryotic bacteria—peptidoglycan cell walls, metabolism, binary fission, quorum sensing, biofilms, horizontal gene transfer, beneficial symbiosis, and antimicrobial resistance mechanisms.',
        keyArchitectures:
          'Gram-positive vs Gram-negative architecture, plasmid conjugation/transformation/transduction, antibiotic target classes & resistance stewardship, and diagnostic susceptibility concepts.',
        tradeOffsAndPitfalls:
          'Incomplete/unnecessary antibiotic courses accelerating resistance selection, underestimating biofilm tolerance vs planktonic cells, and keeping pathogen handling strictly high-level and defensive.',
        keywords: ['bacteriology', 'bacteria', 'gram stain', 'biofilm', 'antibiotic resistance', 'quorum sensing', 'prokaryote'],
      },
      {
        id: 'mycology',
        name: 'Mycology',
        coreMechanics:
          'Studying eukaryotic fungi (yeasts, molds, mushrooms)—chitin cell walls, absorptive heterotrophy, hyphal/mycelial networks, spore lifecycles, mycorrhizal symbiosis, and decomposition.',
        keyArchitectures:
          'Ascomycota/Basidiomycota diversity, ecto-/arbuscular mycorrhizal nutrient exchange, yeast model-organism biology, industrial enzyme/food fermentation, and antifungal drug-target concepts.',
        tradeOffsAndPitfalls:
          'Treating fungi as plants (fungi are closer to animals evolutionarily), and never relying on casual visual guesses to identify wild mushrooms as edible (deadly look-alikes exist).',
        keywords: ['mycology', 'fungi', 'mycelium', 'yeast', 'mycorrhizae', 'mushrooms', 'antifungal'],
      },
      {
        id: 'parasitology',
        name: 'Parasitology',
        coreMechanics:
          'Analyzing host-parasite ecology, multi-host lifecycles, vector transmission, immune modulation, and public-health control across protozoa, helminths, and ectoparasites.',
        keyArchitectures:
          'Definitive vs intermediate hosts, vector-control & sanitation interruption (WASH), malaria/helminth epidemiology, host-parasite co-evolution, and diagnostic microscopy/antigen concepts.',
        tradeOffsAndPitfalls:
          'Assuming parasites always aim to kill hosts (virulence trades off against transmission), neglecting environmental/vector reservoirs, and substituting general education for clinical diagnosis.',
        keywords: ['parasitology', 'parasite', 'protozoa', 'helminth', 'vector-borne', 'malaria epidemiology', 'host-parasite'],
      },
      {
        id: 'immunology',
        name: 'Immunology',
        coreMechanics:
          'Explaining how innate and adaptive immunity distinguish self from non-self, eliminate threats, build durable immunological memory, and maintain tolerance to avoid autoimmunity or runaway inflammation.',
        keyArchitectures:
          'PAMP/PRR innate signaling, MHC I/II antigen presentation, B-cell antibody somatic hypermutation & T-cell ($CD4^+/CD8^+$) clonal selection, cytokine networks, complement, and vaccine adjuvants.',
        tradeOffsAndPitfalls:
          'Oversimplifying immunity as a dial to "boost" (overactive immunity causes cytokine storms/autoimmunity/allergies), and confusing antibody titer alone with total cellular immune protection.',
        keywords: ['immunology', 'immune system', 'antibody', 't cell', 'b cell', 'mhc', 'cytokine', 'vaccine', 'autoimmunity'],
      },
      {
        id: 'genetics',
        name: 'Genetics',
        coreMechanics:
          'Tracing heredity, gene variation, recombination, dominance, linkage, epistasis, penetrance, polygenic architecture, and epigenetics across individuals and populations.',
        keyArchitectures:
          'Mendelian segregation & Punnett/pedigree analysis, Hardy-Weinberg equilibrium ($p^2+2pq+q^2=1$), linkage disequilibrium, GWAS & polygenic risk scores, and QTL/heritability decomposition.',
        tradeOffsAndPitfalls:
          'Genetic determinism (ignoring gene-by-environment interactions), misreading heritability as "percent of an individual’s trait caused by genes", and transferring polygenic scores across ancestries blindly.',
        keywords: ['genetics', 'heredity', 'mendelian', 'allele', 'gwas', 'polygenic', 'epigenetics', 'hardy-weinberg', 'mutation'],
      },
      {
        id: 'molecular-biology',
        name: 'Molecular Biology',
        coreMechanics:
          'Elucidating DNA replication, repair, chromatin remodeling, transcription, RNA splicing/processing, translation, and post-translational modification at the macromolecular level.',
        keyArchitectures:
          'Polymerase fidelity & repair pathways (MMR/BER/NER/HR/NHEJ), promoter/enhancer/transcription-factor regulation, spliceosome/ncRNA/miRNA control, and CRISPR-Cas mechanism concepts.',
        tradeOffsAndPitfalls:
          'Treating mRNA abundance as a 1:1 proxy for active protein level (ignoring translation efficiency, turnover, and phosphorylation), and overlooking context-specific chromatin accessibility.',
        keywords: ['molecular biology', 'dna replication', 'transcription', 'translation', 'rna splicing', 'chromatin', 'crispr'],
      },
      {
        id: 'cell-biology',
        name: 'Cell Biology',
        coreMechanics:
          'Understanding eukaryotic and prokaryotic cell architecture—lipid-bilayer membranes, organelles, cytoskeleton, vesicular trafficking, signal transduction, cell-cycle checkpoints, and apoptosis/autophagy.',
        keyArchitectures:
          'Endomembrane secretory pathway (ER/Golgi/lysosome), mitochondrial oxidative phosphorylation, GPCR/RTK signaling cascades, CDK-cyclin cell-cycle control, and mitosis/meiosis mechanics.',
        tradeOffsAndPitfalls:
          'Picturing the cell interior as a dilute bag of floating water (it is intensely crowded and spatially compartmentalized), and ignoring tissue/extracellular-matrix cues in 2D culture models.',
        keywords: ['cell biology', 'organelles', 'mitochondria', 'cytoskeleton', 'signal transduction', 'cell cycle', 'mitosis', 'apoptosis'],
      },
      {
        id: 'biotechnology',
        name: 'Biotechnology',
        coreMechanics:
          'Harnessing biological systems, enzymes, and cells conceptually to develop therapeutics, diagnostics, sustainable biomaterials, agricultural resilience, and bioprocessing solutions.',
        keyArchitectures:
          'Biologics (monoclonal antibodies, mRNA platforms), enzyme engineering, upstream/downstream bioprocessing concepts, PCR/ELISA/lateral-flow diagnostics, GMP/regulatory ethics, and biosafety governance.',
        tradeOffsAndPitfalls:
          'Ignoring immunogenicity, cold-chain stability, regulatory validation timelines, and ethical/biosafety dual-use safeguards when discussing biological technologies.',
        keywords: ['biotechnology', 'biotech', 'biologics', 'monoclonal antibody', 'diagnostics', 'bioprocessing', 'enzyme engineering'],
      },
      {
        id: 'bioinformatics',
        name: 'Bioinformatics',
        coreMechanics:
          'Developing algorithms, statistical pipelines, and curated databases to store, align, annotate, compare, and interpret biological sequences, structures, and high-throughput omics data.',
        keyArchitectures:
          'Sequence alignment (Needleman-Wunsch, Smith-Waterman, BLAST, BWA/minimap2), variant calling (VCF), differential expression (DESeq2/edgeR), FASTQ QC, multiple-testing FDR (Benjamini-Hochberg), and AlphaFold structural queries.',
        tradeOffsAndPitfalls:
          'Severe batch effects masquerading as biological signal, unadjusted p-values across 20,000 genes producing hundreds of false positives, and mismatched reference genome builds (hg19 vs hg38).',
        keywords: ['bioinformatics', 'sequence alignment', 'blast', 'fastq', 'rna-seq', 'differential expression', 'variant calling'],
      },
      {
        id: 'genomics',
        name: 'Genomics',
        coreMechanics:
          'Analyzing whole genomes—structure, assembly, repetitive elements, structural variants, comparative evolution, pangenomes, functional regulatory elements, and single-cell/spatial transcriptomics.',
        keyArchitectures:
          'Short-read Illumina vs long-read (PacBio HiFi/ONT) sequencing, de Bruijn/overlap assembly graphs, scRNA-seq clustering/pseudotime, ATAC-seq/ChIP-seq, and human pangenome references.',
        tradeOffsAndPitfalls:
          'Short reads collapsing repetitive/structural-variant regions, over-clustering scRNA-seq noise into fake "novel cell types", and genomic privacy/re-identification risks.',
        keywords: ['genomics', 'whole genome', 'scrna-seq', 'single cell', 'genome assembly', 'pangenome', 'atac-seq', 'sequencing'],
      },
      {
        id: 'proteomics',
        name: 'Proteomics',
        coreMechanics:
          'Profiling the full complement of expressed proteins—abundance, isoforms, post-translational modifications (phosphorylation, ubiquitination), folding structure, turnover, and interaction complexes.',
        keyArchitectures:
          'Bottom-up LC-MS/MS (DDA/DIA), TMT/SILAC quantification, target-decoy FDR scoring, cryo-EM/X-ray/AlphaFold structure analysis, protein-protein interaction (PPI) networks, and phosphoproteomics.',
        tradeOffsAndPitfalls:
          'Extreme dynamic range masking low-abundance signaling proteins behind albumin/housekeeping hits, peptide-inference ambiguity across isoforms, and non-random missing values (MNAR) in MS data.',
        keywords: ['proteomics', 'protein structure', 'alphafold', 'phosphoproteomics', 'protein folding', 'interactome', 'peptide'],
      },
      {
        id: 'synthetic-biology',
        name: 'Synthetic Biology',
        coreMechanics:
          'Applying engineering abstractions—standard parts, modular genetic circuits, metabolic-flux balancing, feedback logic, and quantitative modeling—to conceptualize programmable biological functions.',
        keyArchitectures:
          'Design-Build-Test-Learn (DBTL) cycle, toggle switches/oscillators, Hill-function ODE models, flux balance analysis (FBA), orthogonal regulation, and layered biosafety/biocontainment ethics.',
        tradeOffsAndPitfalls:
          'Biological parts are rarely truly plug-and-play (host metabolic burden, crosstalk, and evolutionary loss break rigid circuits); strictly maintain safe, high-level, non-actionable biosecurity boundaries.',
        keywords: ['synthetic biology', 'genetic circuit', 'dbtl', 'flux balance', 'metabolic engineering', 'biocontainment'],
      },
      {
        id: 'evolutionary-biology',
        name: 'Evolutionary Biology',
        coreMechanics:
          'Explaining biological diversity and adaptation through heritable variation, mutation, natural/sexual selection, genetic drift, gene flow, speciation, co-evolution, and macroevolutionary history.',
        keyArchitectures:
          'Population genetics (Wright-Fisher/coalescent), phylogenetic inference (maximum likelihood/Bayesian trees, molecular clocks), $dN/dS$ selection tests, inclusive fitness, and evo-devo.',
        tradeOffsAndPitfalls:
          '"Adaptationist" just-so stories explaining every trait as optimal while ignoring genetic drift, historical constraint, or pleiotropy; mistaking "more evolved" for a linear ladder.',
        keywords: ['evolutionary biology', 'natural selection', 'phylogenetics', 'genetic drift', 'speciation', 'population genetics', 'adaptation'],
      },
      {
        id: 'ecology',
        name: 'Ecology',
        coreMechanics:
          'Studying interactions among organisms and their abiotic environment—population dynamics, competition, predation, mutualism, food webs, energy pyramids, succession, and ecosystem resilience.',
        keyArchitectures:
          'Logistic growth & carrying capacity ($K$), Lotka-Volterra dynamics, island biogeography, trophic cascades, biodiversity indices (Shannon/Simpson), niche theory, and conservation corridors.',
        tradeOffsAndPitfalls:
          'Assuming ecosystems seek a single static "balance of nature", missing tipping points/regime shifts until collapse, and introducing unvetted species for biocontrol causing invasive cascades.',
        keywords: ['ecology', 'ecosystem', 'food web', 'biodiversity', 'carrying capacity', 'trophic cascade', 'conservation biology'],
      },
      {
        id: 'neuroscience',
        name: 'Neuroscience',
        coreMechanics:
          'Investigating how neurons, glia, synapses, neurotransmitters, circuits, and distributed brain networks generate sensation, movement, homeostasis, emotion, memory, and cognition.',
        keyArchitectures:
          'Hodgkin-Huxley action potentials, synaptic plasticity (LTP/LTD, STDP), neuromodulatory systems (dopamine/serotonin/ACh/NE), cortical-subcortical loops, connectomics, and EEG/fMRI/electrophysiology.',
        tradeOffsAndPitfalls:
          'Pop-neuroscience "one chemical = one emotion" myths (dopamine tracks prediction error/salience, not simple happiness), left-brain/right-brain caricatures, and reverse-inference errors in fMRI.',
        keywords: ['neuroscience', 'neuron', 'synapse', 'neuroplasticity', 'action potential', 'neurotransmitter', 'connectome', 'brain circuit'],
      },
      {
        id: 'computational-biology',
        name: 'Computational Biology',
        coreMechanics:
          'Formulating mathematical models, stochastic simulations, and machine-learning predictors of biological dynamics—molecular interactions, population shifts, morphogenesis, and single-cell states.',
        keyArchitectures:
          'ODE/PDE/SDE reaction-diffusion (Turing patterns), Gillespie stochastic simulation, molecular dynamics (MD) force fields, protein language models, and graph/geometric ML on biomolecules.',
        tradeOffsAndPitfalls:
          'Over-parameterized "sloppy" models fitting training curves with completely unidentifiable rate constants, and ignoring timescale/spatial-scale separation assumptions.',
        keywords: ['computational biology', 'molecular dynamics', 'reaction diffusion', 'gillespie', 'in silico biology', 'protein language model'],
      },
      {
        id: 'systems-biology',
        name: 'Systems Biology',
        coreMechanics:
          'Integrating multi-omics data and network dynamics to understand emergent cellular and physiological phenotypes arising from feedback motifs, robustness, redundancy, and pathway crosstalk.',
        keyArchitectures:
          'Gene regulatory/signaling/metabolic networks, feed-forward loops & bistable switches, sensitivity/bifurcation analysis, multi-omics integration, and whole-cell modeling frameworks.',
        tradeOffsAndPitfalls:
          '"Hairball" correlation graphs mistaken for causal directed regulatory networks, and assuming static single-timepoint snapshots capture oscillatory/dynamic signaling.',
        keywords: ['systems biology', 'gene regulatory network', 'network motif', 'multi-omics', 'pathway analysis', 'bistability'],
      },
    ],
  },
  {
    partNumber: 20,
    title: 'Psychology & Human Behaviour',
    pillar: 'HUMAN KNOWLEDGE',
    summary:
      'Cognitive, behavioural, social, developmental, educational, and personality psychology, neuropsychology, cognitive neuroscience, behavioural economics, decision psychology, perception, memory, attention, learning theory, and communication psychology.',
    entries: [
      {
        id: 'cognitive-psychology',
        name: 'Cognitive Psychology',
        coreMechanics:
          'Investigating internal mental processes—perception, attention, working/long-term memory, categorization, language, mental models, schemas, problem solving, and metacognition.',
        keyArchitectures:
          'Information-processing & predictive-processing frameworks, Baddeley working-memory model, dual-process cognition, spreading-activation semantic networks, and signal detection theory.',
        tradeOffsAndPitfalls:
          'Treating human memory as a literal video recorder instead of reconstructive, ignoring cognitive load bottlenecks (~4 chunks in working memory), and over-relying on lab tasks lacking ecological validity.',
        keywords: ['cognitive psychology', 'working memory', 'mental model', 'cognitive load', 'schema', 'metacognition', 'cognition'],
      },
      {
        id: 'behavioural-psychology',
        name: 'Behavioural Psychology',
        coreMechanics:
          'Analyzing how observable actions are shaped, strengthened, maintained, or extinguished by environmental antecedents, associative pairing, reinforcement schedules, and consequences.',
        keyArchitectures:
          'Classical conditioning (Pavlov), operant conditioning (Skinner: positive/negative reinforcement, shaping, variable-ratio schedules), ABC functional analysis, and habit-loop design.',
        tradeOffsAndPitfalls:
          'Confusing negative reinforcement (removing an aversive stimulus to increase behavior) with punishment, over-relying on extrinsic rewards undermining intrinsic motivation (overjustification), and manipulative dark patterns.',
        keywords: ['behavioural psychology', 'behavioral psychology', 'operant conditioning', 'classical conditioning', 'reinforcement', 'habit loop'],
      },
      {
        id: 'social-psychology',
        name: 'Social Psychology',
        coreMechanics:
          'Examining how individuals’ thoughts, feelings, and actions are shaped by the real, imagined, or implied presence of others—conformity, norms, persuasion, attribution, identity, and prejudice.',
        keyArchitectures:
          'Attribution theory, cognitive dissonance, social identity & ingroup/outgroup dynamics, bystander effect, elaboration likelihood model (ELM), and replicated pre-registered social experiments.',
        tradeOffsAndPitfalls:
          'Fundamental attribution error (blaming character for others’ failures while citing situation for our own), and citing flashy non-replicated priming studies from before the replication reforms.',
        keywords: ['social psychology', 'cognitive dissonance', 'conformity', 'attribution bias', 'social norms', 'persuasion', 'ingroup'],
      },
      {
        id: 'developmental-psychology',
        name: 'Developmental Psychology',
        coreMechanics:
          'Tracing physical, cognitive, linguistic, emotional, moral, and social change across the entire lifespan from infancy and adolescence through adulthood and healthy aging.',
        keyArchitectures:
          'Piagetian stages vs continuous dynamic-systems views, Vygotsky sociocultural scaffolding & ZPD, Bowlby/Ainsworth attachment patterns, executive-function maturation, and longitudinal cohort designs.',
        tradeOffsAndPitfalls:
          'Confusing cross-sectional age differences with true within-person aging (cohort effects), viewing development as ending at age 18, and weaponizing attachment labels as permanent destiny.',
        keywords: ['developmental psychology', 'lifespan development', 'attachment theory', 'vygotsky', 'piaget', 'zpd', 'child development'],
      },
      {
        id: 'educational-psychology',
        name: 'Educational Psychology',
        coreMechanics:
          'Applying empirical findings on memory, motivation, transfer, self-regulation, and individual differences to understand how people acquire durable understanding and skills.',
        keyArchitectures:
          'Cognitive Load Theory (intrinsic/extraneous/germane), Self-Determination Theory (autonomy/competence/relatedness), desirable difficulties, worked-example effect, and formative feedback.',
        tradeOffsAndPitfalls:
          'Repeating the debunked "learning styles matching" (VARK) myth instead of matching modality to the content itself, and mistaking effortless fluency (re-reading) for genuine long-term learning.',
        keywords: ['educational psychology', 'cognitive load theory', 'self-determination theory', 'motivation', 'worked example', 'scaffolding'],
      },
      {
        id: 'neuropsychology',
        name: 'Neuropsychology',
        coreMechanics:
          'Linking focal/diffuse brain structure, network integrity, and pathology (stroke, TBI, neurodegeneration, epilepsy) to measurable cognitive, linguistic, perceptual, and behavioral deficits.',
        keyArchitectures:
          'Double-dissociation lesion logic, standardized normed neuropsychological batteries (memory, executive, visuospatial, aphasia), rehabilitation compensation, and neuroplastic recovery.',
        tradeOffsAndPitfalls:
          'Strict phrenology-style 1-region-1-function thinking (cognition is distributed across networks), cultural/language bias in raw test norms, and never replacing licensed clinical evaluation.',
        keywords: ['neuropsychology', 'executive function', 'aphasia', 'lesion study', 'cognitive assessment', 'brain injury'],
      },
      {
        id: 'personality-psychology',
        name: 'Personality Psychology',
        coreMechanics:
          'Characterizing stable yet adaptable individual differences in affective, behavioral, and cognitive patterns across time and situations, alongside person-situation interactions.',
        keyArchitectures:
          'Big Five / OCEAN & HEXACO factor-analytic trait dimensions (continuous spectra, not rigid boxes), CAPS if-then situational profiles, and trait-outcome predictive validity.',
        tradeOffsAndPitfalls:
          'Treating low-reliability binary typologies (like pop MBTI boxes) as scientific truth, Barnum/Forer horoscope statements, and forgetting that traits shift gradually over the lifespan.',
        keywords: ['personality psychology', 'big five', 'ocean traits', 'hexaco', 'psychometrics', 'individual differences'],
      },
      {
        id: 'cognitive-neuroscience',
        name: 'Cognitive Neuroscience',
        coreMechanics:
          'Bridging computational/cognitive theories with biological brain activity measured via fMRI, MEG, EEG, TMS, and intracranial recordings to map how neural populations implement thought.',
        keyArchitectures:
          'Default Mode / Salience / Frontoparietal control networks, MVPA decoding, ERP time-locked waveforms (N400/P300), predictive coding hierarchies, and hippocampal-neocortical consolidation.',
        tradeOffsAndPitfalls:
          'Confusing spatial correlation (fMRI BOLD lag ~4–6s) with causal necessity (requires perturbation like TMS), small underpowered "voodoo correlation" samples, and seductive-allure brain-image bias.',
        keywords: ['cognitive neuroscience', 'fmri', 'eeg', 'erp', 'default mode network', 'predictive coding', 'memory consolidation'],
      },
      {
        id: 'behavioural-economics',
        name: 'Behavioural Economics',
        coreMechanics:
          'Explaining systematic real-world departures from purely rational utility maximization—loss aversion, reference dependence, hyperbolic discounting, framing, defaults, and social preferences.',
        keyArchitectures:
          'Kahneman-Tversky Prospect Theory (asymmetric value + probability-weighting curves), mental accounting, choice architecture/defaults, commitment devices, and bounded rationality (Simon).',
        tradeOffsAndPitfalls:
          'Over-claiming that tiny "nudges" replace structural policy/incentives, designing deceptive "sludge" that exploits users instead of helping, and ignoring heterogeneous context across cultures.',
        keywords: ['behavioural economics', 'behavioral economics', 'prospect theory', 'loss aversion', 'nudge', 'bounded rationality', 'framing effect'],
      },
      {
        id: 'decision-psychology',
        name: 'Decision Psychology',
        coreMechanics:
          'Studying how humans judge probabilities, use fast-and-frugal heuristics, weigh risk/regret under ambiguity and emotion, and improve calibration through structured decision hygiene.',
        keyArchitectures:
          'Heuristics & biases (availability, anchoring, base-rate neglect, sunk cost, overconfidence), naturalistic recognition-primed decision making, outside-view reference-class forecasting, and premortems.',
        tradeOffsAndPitfalls:
          'Bias blind spot (spotting biases in everyone except oneself), resulting (judging decision quality solely by a lucky/unlucky outcome), and confusing quick heuristics with universal stupidity.',
        keywords: ['decision psychology', 'heuristics', 'cognitive biases', 'anchoring', 'base rate neglect', 'sunk cost', 'premortem'],
      },
      {
        id: 'human-perception',
        name: 'Human Perception',
        coreMechanics:
          'Understanding how sensory organs and predictive neural processing actively construct coherent visual, auditory, tactile, and spatial reality from noisy ambiguous physical stimuli.',
        keyArchitectures:
          'Weber-Fechner & Stevens psychophysics, Signal Detection Theory ($d’$, ROC criterion), Gestalt grouping, trichromatic/opponent color vision, depth cues, and bottom-up vs top-down Bayesian priors.',
        tradeOffsAndPitfalls:
          'Naive realism (assuming our eyes report objective pixel truth—illusions prove priors edit input), and ignoring perceptual non-linearity when designing charts, colors, or audio loudness.',
        keywords: ['human perception', 'psychophysics', 'signal detection', 'visual perception', 'weber law', 'sensory processing', 'color vision'],
      },
      {
        id: 'memory-research',
        name: 'Memory Research',
        coreMechanics:
          'Studying encoding, consolidation, storage, retrieval, reconsolidation, interference, and forgetting across sensory, working, episodic, semantic, and procedural memory systems.',
        keyArchitectures:
          'Levels of processing, encoding specificity, Ebbinghaus forgetting curve, Bjork storage vs retrieval strength, sleep-dependent hippocampal replay, and proactive/retroactive interference.',
        tradeOffsAndPitfalls:
          'Mistaking vivid confidence for eyewitness accuracy (misinformation/false-memory implantation effects), and neglecting sleep/spacing when trying to lock in durable knowledge.',
        keywords: ['memory research', 'episodic memory', 'semantic memory', 'forgetting curve', 'reconsolidation', 'false memory', 'interference'],
      },
      {
        id: 'attention-studies',
        name: 'Attention Studies',
        coreMechanics:
          'Analyzing how limited-capacity minds selectively prioritize stimuli, sustain vigilance, orient exogenously vs endogenously, and pay switching costs under interruption and distraction.',
        keyArchitectures:
          'Posner alerting/orienting/executive networks, Load Theory of attention, inattentional & change blindness, attentional blink, Yerkes-Dodson arousal curve, and task-switching residue.',
        tradeOffsAndPitfalls:
          'Believing humans reliably "multitask" two cognitively demanding tasks (it is rapid serial task-switching with error/time penalties), and misinterpreting sustained focus drops as moral laziness.',
        keywords: ['attention studies', 'selective attention', 'task switching', 'inattentional blindness', 'focus', 'vigilance', 'distraction'],
      },
      {
        id: 'learning-theory',
        name: 'Learning Theory',
        coreMechanics:
          'Comparing and integrating behaviorist, cognitivist, constructivist, social-learning, experiential, and connectionist models of how knowledge, motor skills, and transfer actually form.',
        keyArchitectures:
          'Bandura observational/self-efficacy theory, retrieval practice & spacing/interleaving, deliberate practice (Ericsson), schema assimilation/accommodation, and near vs far transfer mechanics.',
        tradeOffsAndPitfalls:
          'Expecting pure unguided discovery to beat structured guided instruction for novices, and assuming practicing one narrow brain-game yields broad "far transfer" intelligence gains.',
        keywords: ['learning theory', 'constructivism', 'deliberate practice', 'self-efficacy', 'social learning', 'transfer of learning'],
      },
      {
        id: 'communication-psychology',
        name: 'Communication Psychology',
        coreMechanics:
          'Understanding verbal/nonverbal signaling, pragmatic inference, active listening, emotional co-regulation, psychological safety, conflict de-escalation, and persuasive clarity.',
        keyArchitectures:
          'Grice’s cooperative maxims, Nonviolent Communication (observation/feeling/need/request), reflective listening & validation, curse-of-knowledge mitigation, and high- vs low-context cultural framing.',
        tradeOffsAndPitfalls:
          'Curse of knowledge (assuming listeners share your unspoken context), reacting to tone/defensiveness before checking underlying intent, and pop "body-language lie-detection" pseudoscience.',
        keywords: ['communication psychology', 'active listening', 'conflict resolution', 'psychological safety', 'persuasion', 'nonverbal', 'empathy'],
      },
    ],
  },
  {
    partNumber: 21,
    title: 'Philosophy & Human Knowledge',
    pillar: 'HUMAN KNOWLEDGE',
    summary:
      'Foundational philosophy, metaphysics, epistemology, ontology, ethics, formal logic, philosophies of science/mind/language/technology/religion, existential/moral/political philosophy, and aesthetics.',
    entries: [
      {
        id: 'philosophy',
        name: 'Philosophy',
        coreMechanics:
          'Investigating foundational conceptual, normative, and methodological questions—what exists, what we can know, how we should live, and how arguments hold together—via rigorous inquiry.',
        keyArchitectures:
          'Conceptual analysis, Socratic elenchus, thought experiments, principle of charity (steelmanning), reflective equilibrium, and dialogue across analytic, continental, and global traditions.',
        tradeOffsAndPitfalls:
          'Dismissing rigorous conceptual clarity as "mere semantics", or getting lost in impenetrable obscure jargon disconnected from concrete truth or lived consequences.',
        keywords: ['philosophy', 'socratic method', 'thought experiment', 'conceptual analysis', 'reflective equilibrium', 'wisdom'],
      },
      {
        id: 'metaphysics',
        name: 'Metaphysics',
        coreMechanics:
          'Examining the fundamental nature of reality—substance, properties, causation, time, space, modality (possibility/necessity), persistence/identity over time, and free will vs determinism.',
        keyArchitectures:
          'Realism vs nominalism, possible-worlds semantics, counterfactual/powers accounts of causation, Ship-of-Theseus identity, compatibilism vs libertarianism vs hard incompatibilism.',
        tradeOffsAndPitfalls:
          'Conflating "metaphysics" with pseudoscientific folklore, making unfalsifiable claims that contradict settled physics, or equivocating on words like "necessary" (logical vs physical).',
        keywords: ['metaphysics', 'causation', 'free will', 'determinism', 'identity over time', 'modality', 'nature of reality'],
      },
      {
        id: 'epistemology',
        name: 'Epistemology',
        coreMechanics:
          'Analyzing the nature, sources, scope, and justification of knowledge, rational belief, evidence, skepticism, testimony, epistemic humility, and calibration under uncertainty.',
        keyArchitectures:
          'Gettier problems beyond JTB, foundationalism vs coherentism vs reliabilism, Bayesian formal epistemology, virtue epistemology, Popper/Quine, and social epistemology of testimony.',
        tradeOffsAndPitfalls:
          'False dichotomy between naive certainty and radical "nothing can be known" cynicism; confusing strong subjective conviction with well-justified reliable evidence.',
        keywords: ['epistemology', 'theory of knowledge', 'justification', 'skepticism', 'gettier', 'belief calibration', 'truth'],
      },
      {
        id: 'ontology',
        name: 'Ontology',
        coreMechanics:
          'Investigating the basic categories of being, what kinds of entities exist, how they stand in dependence, grounding, part-whole (mereology), and instantiation relations.',
        keyArchitectures:
          'Quinean ontological commitment ("to be is to be the value of a bound variable"), universals vs particulars vs tropes, mereology, grounding/supervenience, and formal upper-level ontologies.',
        tradeOffsAndPitfalls:
          'Reifying abstract statistical averages or model categories into concrete physical objects (fallacy of misplaced concreteness), and bloating taxonomies without parsimony.',
        keywords: ['ontology', 'categories of being', 'mereology', 'supervenience', 'universals', 'ontological commitment'],
      },
      {
        id: 'ethics',
        name: 'Ethics',
        coreMechanics:
          'Evaluating right and wrong conduct, obligations, harms, rights, fairness, character, and value trade-offs systematically across personal, professional, civic, and technological contexts.',
        keyArchitectures:
          'Consequentialism/utilitarianism, deontology (duty/rights/Kant), virtue ethics (Aristotle), care ethics, contractualism, and applied-ethics frameworks (bioethics, tech/engineering ethics).',
        tradeOffsAndPitfalls:
          'Reducing genuine tragic value conflicts to simplistic slogans, hiding self-interest behind moral language, and ignoring power asymmetries or foreseeable second-order harms.',
        keywords: ['ethics', 'applied ethics', 'ethical dilemma', 'utilitarianism', 'deontology', 'virtue ethics', 'bioethics'],
      },
      {
        id: 'logic',
        name: 'Logic',
        coreMechanics:
          'Formalizing valid inference, consistency, entailment, proof, completeness, and paradox so truth-preserving structure is evaluated cleanly apart from rhetoric or emotion.',
        keyArchitectures:
          'Propositional & first-order predicate calculus, modal/deontic/temporal logics, natural deduction, semantic tableaux, Gödel completeness/incompleteness, and informal fallacy taxonomy.',
        tradeOffsAndPitfalls:
          'Fallacy fallacy (claiming a conclusion is false merely because someone gave a bad argument for it), affirming the consequent, and confusing material implication with causation.',
        keywords: ['logic', 'predicate logic', 'propositional logic', 'formal proof', 'entailment', 'modal logic', 'godel', 'syllogism'],
      },
      {
        id: 'philosophy-of-science',
        name: 'Philosophy of Science',
        coreMechanics:
          'Examining scientific explanation, demarcation, theory confirmation, underdetermination, induction, models/idealizations, scientific realism vs instrumentalism, and paradigm change.',
        keyArchitectures:
          'Hume’s problem of induction, Popperian falsification, Duhem-Quine holism, Kuhnian paradigms, Lakatos research programmes, inference to the best explanation, and causal modeling.',
        tradeOffsAndPitfalls:
          'Naive falsificationism (single anomalous data points often reveal noisy apparatus, not instant theory death) vs crude relativism claiming all paradigms are equally valid.',
        keywords: ['philosophy of science', 'falsifiability', 'kuhn paradigm', 'popper', 'underdetermination', 'scientific realism', 'induction'],
      },
      {
        id: 'philosophy-of-mind',
        name: 'Philosophy of Mind',
        coreMechanics:
          'Probing the nature of consciousness, subjective experience (qualia), intentionality ("aboutness"), mental causation, personal identity, and the relation between mind, brain, and AI.',
        keyArchitectures:
          'Physicalism/functionalism, dualism, panpsychism, illusionism, Chalmers’ hard vs easy problems, Searle’s Chinese Room, extended/embodied cognition, and computational theory of mind.',
        tradeOffsAndPitfalls:
          'Conflating functional behavioral mimicry (e.g., fluent text generation) with proven phenomenal consciousness—or conversely claiming consciousness is trivially dismissed without argument.',
        keywords: ['philosophy of mind', 'consciousness', 'qualia', 'hard problem', 'functionalism', 'chinese room', 'intentionality'],
      },
      {
        id: 'philosophy-of-language',
        name: 'Philosophy of Language',
        coreMechanics:
          'Investigating how symbols carry meaning, reference, truth conditions, context dependence, vagueness, presupposition, and social force (speech acts that perform actions).',
        keyArchitectures:
          'Frege sense vs reference, Russell descriptions, Kripke causal reference, Tarski truth, late Wittgenstein meaning-as-use, Austin/Searle speech acts, and Gricean implicature.',
        tradeOffsAndPitfalls:
          'Use-mention confusion (confusing a word with the object it names), ignoring pragmatic implicature/context in literal readings, and treating vague concepts as razor-sharp binaries.',
        keywords: ['philosophy of language', 'semantics', 'pragmatics', 'speech act', 'frege', 'wittgenstein', 'implicature', 'reference'],
      },
      {
        id: 'philosophy-of-technology',
        name: 'Philosophy of Technology',
        coreMechanics:
          'Analyzing how artifacts, infrastructure, and algorithms mediate human perception, agency, values, labor, and society—rather than acting as purely passive neutral tools.',
        keyArchitectures:
          'Technological mediation theory, value-sensitive design, Winner’s "artifacts have politics", critique of technological determinism, Collingridge control dilemma, and human autonomy/AI ethics.',
        tradeOffsAndPitfalls:
          'Both naive "technology is 100% neutral" instrumentalism and fatalistic technological determinism (ignoring that design choices, incentives, and governance steer outcomes).',
        keywords: ['philosophy of technology', 'value-sensitive design', 'collingridge dilemma', 'tech ethics', 'human agency', 'mediation'],
      },
      {
        id: 'existential-philosophy',
        name: 'Existential Philosophy',
        coreMechanics:
          'Exploring human freedom, meaning-making, authenticity, anxiety/angst, mortality, absurdity, responsibility, alienation, and commitment in an uncertain world.',
        keyArchitectures:
          'Kierkegaard (leap/despair/authenticity), Nietzsche (value creation), Heidegger (being-in-the-world), Sartre (existence precedes essence, bad faith), Camus (absurdity), de Beauvoir (situated freedom).',
        tradeOffsAndPitfalls:
          'Caricaturing existentialism as bleak passive nihilism (most existentialists emphasize courageous responsibility, honesty, empathy, and active creation of meaning).',
        keywords: ['existential philosophy', 'existentialism', 'authenticity', 'kierkegaard', 'sartre', 'camus', 'meaning of life'],
      },
      {
        id: 'moral-philosophy',
        name: 'Moral Philosophy',
        coreMechanics:
          'Investigating the foundations (metaethics), general principles (normative ethics), and moral psychology of duty, goodness, justice, blame, forgiveness, and moral disagreement.',
        keyArchitectures:
          'Metaethical realism vs constructivism vs expressivism, Hume’s is-ought guillotine, naturalistic fallacy, Kantian categorical imperative, Scanlonian contractualism, and population ethics.',
        tradeOffsAndPitfalls:
          'Jumping directly from "is" (descriptive fact) to "ought" (normative obligation) without defending the bridging value premise, and confusing descriptive cultural disagreement with moral relativism.',
        keywords: ['moral philosophy', 'metaethics', 'normative ethics', 'is-ought', 'moral realism', 'contractualism', 'categorical imperative'],
      },
      {
        id: 'political-philosophy',
        name: 'Political Philosophy',
        coreMechanics:
          'Examining political legitimacy, authority, justice, liberty, equality, rights, democracy, rule of law, property, civil disobedience, and the proper bounds of the state.',
        keyArchitectures:
          'Social contract (Hobbes/Locke/Rousseau), Rawlsian veil of ignorance & difference principle, Nozickian entitlement, Sen/Nussbaum capabilities approach, Berlin’s positive/negative liberty, republicanism.',
        tradeOffsAndPitfalls:
          'Equating every mention of "freedom" or "equality" with one single definition, and comparing an idealized utopia of one theory against the flawed real-world practice of another.',
        keywords: ['political philosophy', 'social contract', 'rawls', 'veil of ignorance', 'distributive justice', 'liberty', 'legitimacy'],
      },
      {
        id: 'aesthetics',
        name: 'Aesthetics',
        coreMechanics:
          'Exploring beauty, taste, artistic form, expression, the sublime, craft, interpretation, emotional resonance, and aesthetic judgment across art, music, architecture, design, and nature.',
        keyArchitectures:
          'Formalism vs expressivism vs institutional art theory, Kantian disinterested judgment, Dewey’s aesthetic experience, everyday/design aesthetics, and intentional fallacy debates.',
        tradeOffsAndPitfalls:
          'Reducing all aesthetic excellence to "purely arbitrary taste" (ignoring trained craft, coherence, and shared perceptual laws) or rigidly enforcing one narrow canon.',
        keywords: ['aesthetics', 'philosophy of art', 'beauty', 'the sublime', 'artistic taste', 'formalism', 'aesthetic judgment'],
      },
      {
        id: 'philosophy-of-religion',
        name: 'Philosophy of Religion',
        coreMechanics:
          'Examining the coherence, rational grounds, meaning, and implications of religious beliefs, concepts of the divine, faith and reason, religious experience, miracles, evil, and pluralism.',
        keyArchitectures:
          'Classical & modern arguments (cosmological, teleological, moral, ontological), problem of evil & theodicies (logical vs evidential), Reformed epistemology, divine hiddenness, and comparative dialogue.',
        tradeOffsAndPitfalls:
          'Attacking weak caricature strawmen of either theism or atheism instead of their strongest scholarly formulations, and conflating respectful philosophical inquiry with hostility or dogma.',
        keywords: ['philosophy of religion', 'theodicy', 'problem of evil', 'faith and reason', 'cosmological argument', 'theism', 'theology'],
      },
    ],
  },
];
