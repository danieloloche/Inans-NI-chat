import { MASTER_DIRECTORY_PARTS_11_TO_17 } from './masterKnowledgeParts11To17';
import { MASTER_DIRECTORY_PARTS_18_TO_21 } from './masterKnowledgeParts18To21';
import { MASTER_DIRECTORY_PARTS_22_TO_26 } from './masterKnowledgeParts22To26';

export interface MasterDomainEntry {
  id: string;
  name: string;
  coreMechanics: string;
  keyArchitectures: string;
  tradeOffsAndPitfalls: string;
  keywords: string[];
}

export interface MasterDirectoryPart {
  partNumber: number;
  title: string;
  pillar:
    | 'AI'
    | 'TECHNOLOGY'
    | 'SCIENCE'
    | 'INTELLIGENCE'
    | 'CREATIVITY'
    | 'ENGINEERING'
    | 'HUMAN KNOWLEDGE';
  summary: string;
  entries: MasterDomainEntry[];
}

export interface MasterKnowledgeDirectory {
  title: string;
  subtitle: string;
  pillars: string[];
  parts: MasterDirectoryPart[];
}

export const MASTER_KNOWLEDGE_DIRECTORY: MasterKnowledgeDirectory = {
  title: 'THE ULTIMATE MASTER DIRECTORY',
  subtitle: 'From Information Discovery to Advanced Analysis, Creation, Engineering and Innovation',
  pillars: [
    'AI',
    'TECHNOLOGY',
    'SCIENCE',
    'INTELLIGENCE',
    'CREATIVITY',
    'ENGINEERING',
    'HUMAN KNOWLEDGE',
  ],
  parts: [
    {
      partNumber: 1,
      title: 'Artificial Intelligence',
      pillar: 'AI',
      summary:
        'Foundations, neural architectures, learning paradigms, agentic orchestration, memory & retrieval systems, model lifecycle (training, fine-tuning, evaluation), multimodal perception, robotics, ethics, and AGI frontiers.',
      entries: [
        {
          id: 'artificial-intelligence',
          name: 'Artificial Intelligence',
          coreMechanics:
            'Goal-directed computation combining search, representation, statistical inference, and decision-making under uncertainty ($P(Y|X)$, utility maximization, bounded rationality).',
          keyArchitectures:
            'Symbolic/neuro-symbolic hybrids, probabilistic graphical models, search/planning trees (A*, MCTS), and foundation model systems.',
          tradeOffsAndPitfalls:
            'Confusing benchmark fluency with causal understanding; Goodhart’s law when optimizing proxy metrics over real-world alignment.',
          keywords: ['artificial intelligence', 'ai foundation', 'neuro-symbolic', 'rational agent'],
        },
        {
          id: 'generative-ai',
          name: 'Generative AI',
          coreMechanics:
            'Learning high-dimensional data distributions $p_\\theta(x)$ or conditional distributions $p_\\theta(x|c)$ to synthesize coherent text, code, images, audio, and structured artifacts.',
          keyArchitectures:
            'Autoregressive decoder Transformers, latent diffusion & flow-matching models, VAEs, and speculative/parallel decoding.',
          tradeOffsAndPitfalls:
            'Hallucination under sparse conditioning, mode collapse/diversity loss after heavy alignment, and sampling latency vs coherence.',
          keywords: ['generative ai', 'genai', 'diffusion', 'flow matching', 'autoregressive', 'llm'],
        },
        {
          id: 'machine-learning',
          name: 'Machine Learning',
          coreMechanics:
            'Empirical risk minimization $\\min_\\theta \\mathbb{E}[\\mathcal{L}(f_\\theta(x), y)] + \\lambda R(\\theta)$ balancing bias, variance, generalization, and feature geometry.',
          keyArchitectures:
            'Gradient-boosted trees (XGBoost/LightGBM/CatBoost), generalized linear models, SVMs, kernel methods, and neural models.',
          tradeOffsAndPitfalls:
            'Data leakage across train/val splits, covariate/concept drift in production, and deep networks losing to boosted trees on clean tabular data.',
          keywords: ['machine learning', 'ml', 'xgboost', 'bias variance', 'feature engineering', 'overfitting'],
        },
        {
          id: 'deep-learning',
          name: 'Deep Learning',
          coreMechanics:
            'Hierarchical representation learning via stacked differentiable transformations optimized with backpropagation, AdamW, normalization, and residual gradient highways.',
          keyArchitectures:
            'ResNets, Transformers, Mixture-of-Experts (MoE), State-Space Models (Mamba/SSM), U-Nets, and Graph Neural Networks.',
          tradeOffsAndPitfalls:
            'Vanishing/exploding gradients, silent mixed-precision (FP16/BF16) underflow, hyperparameter fragility, and compute/memory wall.',
          keywords: ['deep learning', 'backpropagation', 'moe', 'mixture of experts', 'mamba', 'resnet'],
        },
        {
          id: 'neural-networks',
          name: 'Neural Networks',
          coreMechanics:
            'Parameterized non-linear function approximators built from linear projections, activation non-linearities (GELU, SwiGLU, SiLU), attention mixing, and weight initialization invariants.',
          keyArchitectures:
            'MLPs, CNNs, RNNs/LSTMs, Multi-Head/Grouped-Query Self-Attention, Rotary Position Embeddings (RoPE), and GNNs.',
          tradeOffsAndPitfalls:
            'Dead ReLUs, KV-cache memory explosion on long contexts, and improper normalization ordering (Pre-LN vs Post-LN stability).',
          keywords: ['neural network', 'perceptron', 'attention', 'rope', 'swiglu', 'kv cache', 'cnn', 'gnn'],
        },
        {
          id: 'natural-language-processing',
          name: 'Natural Language Processing',
          coreMechanics:
            'Subword tokenization (BPE/Unigram), dense contextual embeddings, semantic similarity, structured extraction, and pragmatic discourse modeling.',
          keyArchitectures:
            'Encoder-only retrievers/rerankers (BERT/cross-encoders), causal decoders, constrained JSON/CFG decoding, and BM25 + dense hybrid pipelines.',
          tradeOffsAndPitfalls:
            'Tokenizer boundary quirks on numbers/code/non-Latin scripts, context-rot ("lost in the middle"), and semantic drift in chunking.',
          keywords: ['nlp', 'natural language processing', 'tokenization', 'embedding', 'ner', 'reranker'],
        },
        {
          id: 'computer-vision',
          name: 'Computer Vision',
          coreMechanics:
            'Spatial hierarchy extraction from pixel grids and video tensors: edges, textures, keypoints, depth geometry, segmentation masks, and optical flow.',
          keyArchitectures:
            'Vision Transformers (ViT/SigLIP), ConvNeXt, SAM-style promptable segmentation, YOLO/DETR detectors, 3D Gaussian Splatting, and NeRFs.',
          tradeOffsAndPitfalls:
            'Domain shift under lighting/occlusion, high-res patch token explosion, and misleading global accuracy on rare classes.',
          keywords: ['computer vision', 'cv', 'vit', 'yolo', 'segmentation', 'ocr', 'object detection', '3d gaussian'],
        },
        {
          id: 'reinforcement-learning',
          name: 'Reinforcement Learning',
          coreMechanics:
            'Sequential decision optimization in MDPs via Bellman backups, policy gradients, advantage estimation, and exploration-exploitation balance.',
          keyArchitectures:
            'PPO, GRPO, SAC, DQN, AlphaZero-style MCTS + value/policy nets, RLHF, and DPO/RLAIF.',
          tradeOffsAndPitfalls:
            'Reward hacking/specification gaming, high variance gradients, non-stationary replay buffers, and sim-to-real transfer gaps.',
          keywords: ['reinforcement learning', 'rl', 'ppo', 'grpo', 'rlhf', 'dpo', 'mdp', 'bellman'],
        },
        {
          id: 'supervised-learning',
          name: 'Supervised Learning',
          coreMechanics:
            'Mapping labeled pairs $(x_i, y_i)$ using calibrated probability estimation, cross-entropy/focal/Huber losses, and proper stratified evaluation.',
          keyArchitectures:
            'Calibrated classifiers, sequence taggers, multi-task heads, and teacher-student distillation pipelines.',
          tradeOffsAndPitfalls:
            'Label noise, severe class imbalance, spurious shortcut correlations ("Clever Hans" features), and uncalibrated confidence scores.',
          keywords: ['supervised learning', 'classification', 'regression', 'calibration', 'cross entropy'],
        },
        {
          id: 'unsupervised-learning',
          name: 'Unsupervised Learning',
          coreMechanics:
            'Discovering latent structure without manual labels via density estimation, contrastive invariance, manifold projection, and clustering.',
          keyArchitectures:
            'HDBSCAN/k-means, GMMs, UMAP/t-SNE (visualization only), SimCLR/DINO self-supervised encoders, autoencoders, and topic models.',
          tradeOffsAndPitfalls:
            'Interpreting UMAP/t-SNE distances as global metrics, arbitrary cluster count $k$, and dimensional collapse in contrastive objectives.',
          keywords: ['unsupervised learning', 'clustering', 'hdbscan', 'self-supervised', 'contrastive', 'umap', 'pca'],
        },
        {
          id: 'transfer-learning',
          name: 'Transfer Learning',
          coreMechanics:
            'Reusing generalizable representations from broad pretraining across downstream tasks with limited target data.',
          keyArchitectures:
            'Frozen backbone + linear probing, gradual unfreezing, discriminative learning rates, and domain-adaptive pretraining (DAPT).',
          tradeOffsAndPitfalls:
            'Negative transfer when source/target domains conflict, and catastrophic forgetting of foundational capabilities during aggressive updates.',
          keywords: ['transfer learning', 'pretraining', 'domain adaptation', 'catastrophic forgetting'],
        },
        {
          id: 'federated-learning',
          name: 'Federated Learning',
          coreMechanics:
            'Decentralized collaborative training where raw data stays on edge devices/silos and only encrypted or differentially private weight/gradient updates aggregate.',
          keyArchitectures:
            'FedAvg, FedProx (for non-IID heterogeneity), secure aggregation (MPC), and local/central Differential Privacy ($(\\epsilon, \\delta)$-DP).',
          tradeOffsAndPitfalls:
            'Non-IID client drift, gradient inversion leakage without DP/secure aggregation, straggler devices, and communication bandwidth bottlenecks.',
          keywords: ['federated learning', 'fedavg', 'differential privacy', 'on-device training', 'non-iid'],
        },
        {
          id: 'explainable-ai',
          name: 'Explainable AI',
          coreMechanics:
            'Attributing model behavior to features, training examples, or internal mechanistic circuits to audit reliability and fairness.',
          keyArchitectures:
            'SHAP (Shapley values), Integrated Gradients, sparse autoencoders (SAEs) & mechanistic interpretability, counterfactual explanations, and attention/circuit probing.',
          tradeOffsAndPitfalls:
            'Post-hoc rationalization differing from true causal computation, and correlated features distorting Shapley attributions.',
          keywords: ['explainable ai', 'xai', 'interpretability', 'shap', 'mechanistic interpretability', 'sparse autoencoder'],
        },
        {
          id: 'multimodal-ai',
          name: 'Multimodal AI',
          coreMechanics:
            'Jointly encoding, aligning, and generating across text, vision, audio, video, and spatial coordinates within unified latent or token spaces.',
          keyArchitectures:
            'Early-fusion native any-to-any Transformers, cross-modal contrastively aligned encoders (CLIP/SigLIP), and bidirectional real-time audio/video streams.',
          tradeOffsAndPitfalls:
            'Modality dominance (ignoring visual evidence when text prior is strong) and high-resolution video/audio token budgets.',
          keywords: ['multimodal', 'vision-language', 'vlm', 'any-to-any', 'cross-modal', 'audio-visual'],
        },
        {
          id: 'autonomous-ai',
          name: 'Autonomous AI',
          coreMechanics:
            'Closed-loop perceive -> hypothesize -> act -> verify -> adapt systems operating across extended horizons with bounded safety envelopes.',
          keyArchitectures:
            'World-model simulation + runtime guardrails, state-machine execution contracts, checkpointed rollback, and human-in-the-loop escalation gates.',
          tradeOffsAndPitfalls:
            'Compounding error over long step chains ($p^N$ decay), irreversible side effects without confirmation gates, and infinite retry loops.',
          keywords: ['autonomous ai', 'closed-loop', 'long-horizon', 'guardrails', 'human-in-the-loop'],
        },
        {
          id: 'ai-agents',
          name: 'AI Agents',
          coreMechanics:
            'Goal-driven LLM/NI loops equipped with typed tool schemas, working memory, observation feedback, and deterministic stopping conditions.',
          keyArchitectures:
            'ReAct / Plan-and-Verify loops, strict JSON function calling, sandboxed code/tool execution, and typed state transitions.',
          tradeOffsAndPitfalls:
            'Over-tooling simple queries, prompt-injection via untrusted tool outputs, and runaway token/step spend without budget caps.',
          keywords: ['ai agent', 'agentic', 'react loop', 'function calling', 'tool use', 'mcp'],
        },
        {
          id: 'multi-agent-systems',
          name: 'Multi-Agent Systems',
          coreMechanics:
            'Decomposing complex workflows across specialized roles (planner, researcher, builder, verifier/critic) with structured handoff protocols.',
          keyArchitectures:
            'Supervisor-worker hierarchies, dialectical debate/critique pairs, consensus/voting aggregators, and shared blackboard state.',
          tradeOffsAndPitfalls:
            'Telephone-game context loss across hops, multiplied latency/cost, and correlated groupthink when agents share identical priors.',
          keywords: ['multi-agent', 'mas', 'swarm', 'supervisor agent', 'critic agent', 'handoff'],
        },
        {
          id: 'agent-orchestration',
          name: 'Agent Orchestration',
          coreMechanics:
            'Deterministic routing, parallel DAG scheduling, rate-limit/model failover, circuit breakers, idempotency, and state recovery across tool turns.',
          keyArchitectures:
            'Event-driven state graphs, hybrid deterministic-router + LLM-planner pipelines, tool-subset scoping, and resilient fallback synthesis.',
          tradeOffsAndPitfalls:
            'Dumping dozens of competing tool schemas into one prompt, cascading quota/timeout failures, and dropping completed tool state on turn errors.',
          keywords: ['agent orchestration', 'routing', 'workflow', 'dag', 'state graph', 'tool scoping', 'circuit breaker'],
        },
        {
          id: 'ai-memory-systems',
          name: 'AI Memory Systems',
          coreMechanics:
            'Stratifying context across working buffers, episodic session logs, semantic knowledge graphs/vectors, and procedural learned habits.',
          keyArchitectures:
            'Hybrid vector + lexical + temporal-decay retrieval, memory consolidation/deduplication pipelines, and user-scoped encrypted vaults.',
          tradeOffsAndPitfalls:
            'Storing unverified hallucinations as persistent facts, stale contradictory memories, and privacy/cross-tenant leakage.',
          keywords: ['ai memory', 'episodic memory', 'semantic memory', 'working memory', 'memory consolidation'],
        },
        {
          id: 'retrieval-augmented-generation',
          name: 'Retrieval-Augmented Generation',
          coreMechanics:
            'Grounding generation on verifiable external corpora via semantic chunking, hybrid sparse+dense retrieval, cross-encoder reranking, and citation attribution.',
          keyArchitectures:
            'BM25 + dense embeddings (RRF fusion), contextual/parent-document chunking, GraphRAG, HyDE, and corrective/agentic RAG.',
          tradeOffsAndPitfalls:
            'Chunking that severs headings/tables, noisy top-k stuffing diluting attention, and uncited claim synthesis.',
          keywords: ['rag', 'retrieval-augmented generation', 'vector database', 'bm25', 'reranking', 'graphrag', 'chunking'],
        },
        {
          id: 'ai-model-training',
          name: 'AI Model Training',
          coreMechanics:
            'Scaling compute, data quality, and parameters (Chinchilla/compute-optimal laws) across distributed accelerators with stable optimization schedules.',
          keyArchitectures:
            'Data/Tensor/Pipeline/Context parallelism (FSDP/ZeRO), FlashAttention, mixed-precision BF16/FP8, cosine/WSD LR schedules, and synthetic data curation.',
          tradeOffsAndPitfalls:
            'Dirty/duplicated pretraining corpora poisoning quality, silent NaN loss spikes, and communication bottlenecks across nodes.',
          keywords: ['model training', 'pretraining', 'fsdp', 'flashattention', 'scaling laws', 'bf16', 'distributed training'],
        },
        {
          id: 'ai-fine-tuning',
          name: 'AI Fine-Tuning',
          coreMechanics:
            'Specializing pretrained weights for domain style, structured formats, or reasoning reliability using curated instruction/preference datasets.',
          keyArchitectures:
            'SFT (Supervised Fine-Tuning), LoRA / QLoRA low-rank adapters, DPO / ORPO preference tuning, and verifiable-reward RL.',
          tradeOffsAndPitfalls:
            'Fine-tuning to fix missing knowledge (use RAG instead), training on noisy synthetic outputs, and losing general instruction-following.',
          keywords: ['fine-tuning', 'lora', 'qlora', 'sft', 'peft', 'adapter', 'preference tuning'],
        },
        {
          id: 'ai-evaluation',
          name: 'AI Evaluation',
          coreMechanics:
            'Measuring accuracy, faithfulness, tool precision, safety, latency, and cost using deterministic assertions, human rubrics, and calibrated LLM judges.',
          keyArchitectures:
            'Golden regression suites, pass@k execution harnesses, RAG faithfulness/context-recall metrics, red-team adversarial probes, and A/B telemetry.',
          tradeOffsAndPitfalls:
            'Train/eval contamination, LLM-judge verbosity/position bias, and tracking averages that hide tail failures.',
          keywords: ['ai evaluation', 'evals', 'benchmark', 'llm-as-a-judge', 'pass@k', 'red teaming', 'regression'],
        },
        {
          id: 'predictive-ai',
          name: 'Predictive AI',
          coreMechanics:
            'Forecasting time-series trajectories, demand, churn, anomalies, and calibrated probabilities with uncertainty intervals.',
          keyArchitectures:
            'Temporal fusion/gradient-boosted lag models, Prophet/ARIMA/state-space baselines, survival analysis, and conformal prediction intervals.',
          tradeOffsAndPitfalls:
            'Future-target leakage in rolling features, ignoring seasonality/regime shifts, and point forecasts without prediction intervals.',
          keywords: ['predictive ai', 'forecasting', 'time series', 'anomaly detection', 'conformal prediction', 'churn'],
        },
        {
          id: 'conversational-ai',
          name: 'Conversational AI',
          coreMechanics:
            'Maintaining coherent multi-turn state, intent disambiguation, emotional attunement, low-latency streaming, and graceful repair.',
          keyArchitectures:
            'Streaming token/SSE/WebSocket pipelines, turn-level context pruning, affective tone calibration, and seamless tool-to-prose handoff.',
          tradeOffsAndPitfalls:
            'Sycophantic filler ("Great question!"), repeating stale persona tropes, and losing instruction fidelity across long histories.',
          keywords: ['conversational ai', 'dialogue', 'multi-turn', 'streaming chat', 'turn-taking'],
        },
        {
          id: 'speech-intelligence',
          name: 'Speech Intelligence',
          coreMechanics:
            'Real-time acoustic processing: Voice Activity Detection (VAD), streaming ASR transcription, prosody/emotion modeling, and expressive neural TTS.',
          keyArchitectures:
            'Conformer/Whisper ASR, bidirectional full-duplex audio streams (16kHz in / 24kHz PCM out), echo/barge-in cancellation, and neural codec TTS.',
          tradeOffsAndPitfalls:
            'Acoustic echo feedback loops, high time-to-first-audio latency, accent/noise fragility, and unpronounceable markdown/URLs in spoken text.',
          keywords: ['speech intelligence', 'asr', 'tts', 'voice ai', 'vad', 'barge-in', 'prosody', 'pcm audio'],
        },
        {
          id: 'intelligent-decision-systems',
          name: 'Intelligent Decision Systems',
          coreMechanics:
            'Structuring multi-criteria trade-offs, expected utility, counterfactual risk, and constraint optimization into auditable commitments.',
          keyArchitectures:
            'Multi-Criteria Decision Analysis (MCDA), Bayesian decision networks, causal $do$-calculus, MILP/LP solvers, and dialectical thesis-antithesis-synthesis.',
          tradeOffsAndPitfalls:
            'False precision in subjective weights, ignoring tail-risk asymmetry, and analysis paralysis instead of reversible vs irreversible classification.',
          keywords: ['decision system', 'decision matrix', 'mcda', 'expected utility', 'causal inference', 'optimization'],
        },
        {
          id: 'ai-robotics',
          name: 'AI Robotics',
          coreMechanics:
            'Coupling perception, spatial world models, kinematics/dynamics control, and real-time safety constraints in physical embodiment.',
          keyArchitectures:
            'Vision-Language-Action (VLA) models, diffusion policies, Model Predictive Control (MPC), SLAM, and domain-randomized sim-to-real.',
          tradeOffsAndPitfalls:
            'Sim-to-real physics mismatch (friction/latency), control-loop jitter, and force/collision safety envelope violations.',
          keywords: ['ai robotics', 'vla', 'embodied ai', 'slam', 'mpc', 'sim-to-real', 'manipulation', 'locomotion'],
        },
        {
          id: 'ai-ethics',
          name: 'AI Ethics',
          coreMechanics:
            'Ensuring fairness, privacy, epistemic honesty, accountable human oversight, copyright/consent respect, and non-deception across AI lifecycles.',
          keyArchitectures:
            'Auditable provenance, bias/disparity slicing, privacy minimization, refusal/escalation boundaries, and transparent uncertainty disclosure.',
          tradeOffsAndPitfalls:
            'Performative ethics checklists detached from engineering controls, or over-refusal blocking benign legitimate help.',
          keywords: ['ai ethics', 'ai safety', 'alignment', 'bias', 'fairness', 'governance', 'privacy', 'oversight'],
        },
        {
          id: 'artificial-general-intelligence-research',
          name: 'Artificial General Intelligence Research',
          coreMechanics:
            'Investigating open-ended generalization, continual sample-efficient learning, causal abstraction, self-verification, and scalable alignment.',
          keyArchitectures:
            'System-2 test-time search/compute, unified predictive world models, recursive/hierarchical planning, and scalable oversight mechanisms.',
          tradeOffsAndPitfalls:
            'Extrapolating narrow static-benchmark gains as general autonomy; neglecting interpretability and alignment as capability scales.',
          keywords: ['agi', 'artificial general intelligence', 'test-time compute', 'world model', 'scalable oversight', 'open-ended learning'],
        },
      ],
    },
    {
      partNumber: 2,
      title: 'Research & Information Discovery',
      pillar: 'HUMAN KNOWLEDGE',
      summary:
        'Deep multi-source investigation, scholarly/scientific/biblical/historical/legal/market inquiry, OSINT, information retrieval, systematic synthesis, meta-analysis, evidence mapping, verification, and experimental field rigor.',
      entries: [
        {
          id: 'deep-research',
          name: 'Deep Research',
          coreMechanics:
            'Iterative multi-hop query decomposition, primary-source triangulation, contradiction chasing, and synthesis into auditable, cited conclusions.',
          keyArchitectures:
            'Search -> browse -> verify-links loops, citation-graph traversal, explicit hypothesis tracking, and uncertainty tagging.',
          tradeOffsAndPitfalls:
            'Circular confirmation across derivative blog posts that cite the same unverified claim; stopping at the first plausible snippet.',
          keywords: ['deep research', 'multi-hop research', 'triangulation', 'primary source'],
        },
        {
          id: 'academic-research',
          name: 'Academic Research',
          coreMechanics:
            'Advancing peer-reviewed knowledge via explicit research questions, literature positioning, reproducible methodology, and falsifiable hypotheses.',
          keyArchitectures:
            'OpenAlex/arXiv/Crossref indexing, DOI provenance, peer-review critique, replication protocols, and citation lineage mapping.',
          tradeOffsAndPitfalls:
            'Publication bias toward positive results, p-hacking/HARKing, and mistaking preprint claims for replicated consensus.',
          keywords: ['academic research', 'peer-reviewed', 'arxiv', 'openalex', 'crossref', 'doi', 'preprint'],
        },
        {
          id: 'scientific-research',
          name: 'Scientific Research',
          coreMechanics:
            'Formulating testable mechanistic models, isolating independent/dependent variables, quantifying measurement error, and attempting falsification.',
          keyArchitectures:
            'Pre-registered hypotheses, randomized/blinded controls, statistical power analysis, error-bar propagation, and replication studies.',
          tradeOffsAndPitfalls:
            'Confounding variables, Simpson’s paradox, underpowered samples, and mistaking statistical significance ($p < 0.05$) for practical effect size.',
          keywords: ['scientific research', 'hypothesis', 'falsification', 'control group', 'statistical power', 'effect size'],
        },
        {
          id: 'historical-research',
          name: 'Historical Research',
          coreMechanics:
            'Reconstructing past events through primary textual/material witnesses, chronological anchoring, provenance authentication, and historiographical context.',
          keyArchitectures:
            'Primary vs secondary source stratification, paleography/diplomatics, archaeological corroboration, and competing-narrative weighting.',
          tradeOffsAndPitfalls:
            'Presentism (judging past actors solely by modern categories), survivorship bias in preserved archives, and unverified retrospective myths.',
          keywords: ['historical research', 'historiography', 'primary source', 'chronology', 'archive witness'],
        },
        {
          id: 'biblical-research',
          name: 'Biblical Research',
          coreMechanics:
            'Examining biblical texts through original languages (Hebrew, Aramaic, Koine Greek), textual criticism, ancient Near Eastern/Second Temple context, and literary genre.',
          keyArchitectures:
            'Manuscript collation (DSS, LXX, MT, NT papyri/codices), lexical-grammatical exegesis, intertextual motif tracing, and canonical-theological synthesis.',
          tradeOffsAndPitfalls:
            'Proof-texting verses divorced from literary/historical context, etymological fallacies, and conflating translational idioms with original syntax.',
          keywords: ['biblical research', 'scripture', 'exegesis', 'hermeneutics', 'koine greek', 'hebrew', 'textual criticism', 'bible'],
        },
        {
          id: 'philosophical-research',
          name: 'Philosophical Research',
          coreMechanics:
            'Clarifying conceptual boundaries, formalizing arguments, exposing hidden premises, and testing coherence across epistemology, metaphysics, ethics, and logic.',
          keyArchitectures:
            'Valid/sound deductive reconstruction, counterexample/thought-experiment stress tests, steelmanning opposing positions, and conceptual genealogy.',
          tradeOffsAndPitfalls:
            'Equivocation across shifting definitions, false dichotomies, and treating linguistic elegance as logical necessity.',
          keywords: ['philosophical research', 'epistemology', 'metaphysics', 'ontology', 'dialectic', 'steelman', 'logic'],
        },
        {
          id: 'market-research',
          name: 'Market Research',
          coreMechanics:
            'Measuring real customer pain, willingness to pay, market size (bottom-up TAM/SAM/SOM), competitive moats, and adoption friction.',
          keyArchitectures:
            'Jobs-to-be-Done interviews, cohort retention/pricing experiments, competitive positioning matrices, and verified financial/industry filings.',
          tradeOffsAndPitfalls:
            'Leading survey questions ("Would you use this?"), top-down TAM guesswork, and confusing stated interest with actual behavior.',
          keywords: ['market research', 'tam sam som', 'competitor analysis', 'jtbd', 'customer discovery', 'willingness to pay'],
        },
        {
          id: 'legal-research',
          name: 'Legal Research',
          coreMechanics:
            'Tracing binding authority across constitutions, statutes, regulations, and controlling precedent while distinguishing holdings from dicta.',
          keyArchitectures:
            'Jurisdiction-scoped statutory hierarchy, case-law analogical reasoning, citator validation (good law vs overruled), and risk-bounded issue spotting.',
          tradeOffsAndPitfalls:
            'Citing hallucinated cases or wrong jurisdictions; overlooking statutory amendments or regulatory carve-outs; providing unauthorized legal advice.',
          keywords: ['legal research', 'statute', 'case law', 'precedent', 'jurisdiction', 'compliance', 'regulation'],
        },
        {
          id: 'intelligence-research',
          name: 'Intelligence Research',
          coreMechanics:
            'Turning fragmentary signals into calibrated assessments via Analysis of Competing Hypotheses (ACH), source reliability grading, and deception detection.',
          keyArchitectures:
            'Structured Analytic Techniques (ACH, key-assumptions check, red-teaming), Admiralty/NATO source-info grading, and probabilistic estimative language.',
          tradeOffsAndPitfalls:
            'Mirror-imaging adversary incentives, confirmation bias in hypothesis selection, and hiding weak confidence behind assertive prose.',
          keywords: ['intelligence research', 'ach', 'competing hypotheses', 'threat assessment', 'estimative', 'analytic technique'],
        },
        {
          id: 'open-source-intelligence',
          name: 'Open-Source Intelligence',
          coreMechanics:
            'Verifying public-domain records—corporate registries, satellite imagery, vessel/flight telemetry, DNS/WHOIS, archives, and live web footprints.',
          keyArchitectures:
            'Geolocation/chronolocation verification, public registry cross-referencing, Wayback/snapshot provenance, and metadata inspection.',
          tradeOffsAndPitfalls:
            'Mistaking spoofed/manipulated uploads for verified ground truth, privacy/doxxing boundaries, and stale cached snapshots.',
          keywords: ['osint', 'open-source intelligence', 'geolocation', 'chronolocation', 'public records', 'verification'],
        },
        {
          id: 'information-retrieval',
          name: 'Information Retrieval',
          coreMechanics:
            'Indexing, scoring, and ranking candidate documents for precision, recall, MRR, and NDCG under latency and corpus-scale constraints.',
          keyArchitectures:
            'Inverted lexical indexes (BM25/TF-IDF), dense ANN indexes (HNSW/IVF), late-interaction (ColBERT), and Reciprocal Rank Fusion (RRF).',
          tradeOffsAndPitfalls:
            'Pure lexical search missing synonyms vs pure dense search missing exact IDs/acronyms/numbers.',
          keywords: ['information retrieval', 'bm25', 'ndcg', 'hnsw', 'recall', 'precision', 'search ranking'],
        },
        {
          id: 'semantic-search',
          name: 'Semantic Search',
          coreMechanics:
            'Representing queries and passages in metric embedding spaces where cosine/inner-product geometry reflects conceptual intent rather than exact keyword overlap.',
          keyArchitectures:
            'Bi-encoder embedding models, Matryoshka dimensionality truncation, hybrid lexical+semantic scoring, and cross-encoder reranking.',
          tradeOffsAndPitfalls:
            'Negation blindness ("not recommended" matching "recommended"), out-of-domain vocabulary drift, and oversized multi-topic chunks.',
          keywords: ['semantic search', 'embeddings', 'bi-encoder', 'cross-encoder', 'cosine similarity', 'vector search'],
        },
        {
          id: 'literature-review',
          name: 'Literature Review',
          coreMechanics:
            'Synthesizing the intellectual landscape of a field—foundational theories, methodological evolution, consensus, active debates, and open gaps.',
          keyArchitectures:
            'Thematic/chronological synthesis matrices, seminal-to-frontier citation chaining, and contradiction mapping across schools of thought.',
          tradeOffsAndPitfalls:
            'Writing an unorganized laundry list of paper summaries ("Author A said X; Author B said Y") without analytical synthesis.',
          keywords: ['literature review', 'research gap', 'citation chaining', 'state of the art', 'synthesis matrix'],
        },
        {
          id: 'systematic-review',
          name: 'Systematic Review',
          coreMechanics:
            'Exhaustive, transparent, reproducible evidence synthesis governed by pre-specified eligibility criteria and structured bias appraisal.',
          keyArchitectures:
            'PICO/PECO framing, PRISMA screening flow (identification -> screening -> eligibility -> inclusion), dual-reviewer extraction, and risk-of-bias tools.',
          tradeOffsAndPitfalls:
            'Opaque exclusion criteria, language/database blind spots, and failing to assess methodological quality of included studies.',
          keywords: ['systematic review', 'prisma', 'pico', 'inclusion criteria', 'risk of bias', 'screening protocol'],
        },
        {
          id: 'meta-analysis',
          name: 'Meta-Analysis',
          coreMechanics:
            'Statistically pooling quantitative effect sizes across independent studies while weighting precision and quantifying between-study heterogeneity.',
          keyArchitectures:
            'Fixed-effect vs random-effects models (DerSimonian-Laird/REML), forest plots, $I^2$/$\\tau^2$ heterogeneity tests, and funnel-plot publication-bias checks.',
          tradeOffsAndPitfalls:
            '"Garbage in, garbage out" when pooling incompatible designs, ignoring high $I^2$ heterogeneity, and unadjusted small-study bias.',
          keywords: ['meta-analysis', 'forest plot', 'heterogeneity', 'random effects', 'funnel plot', 'pooled effect'],
        },
        {
          id: 'evidence-mapping',
          name: 'Evidence Mapping',
          coreMechanics:
            'Charting the volume, quality, geographic/population distribution, and evidence gaps across a broad domain into visual matrices.',
          keyArchitectures:
            'Evidence and Gap Maps (EGMs), intervention-by-outcome cross-tabulations, and evidence-strength heatmaps.',
          tradeOffsAndPitfalls:
            'Conflating "many studies exist" with "strong positive effect exists" when study quality is weak or outcomes conflict.',
          keywords: ['evidence mapping', 'evidence gap map', 'egm', 'evidence matrix', 'knowledge gap'],
        },
        {
          id: 'knowledge-discovery',
          name: 'Knowledge Discovery',
          coreMechanics:
            'Uncovering non-obvious patterns, latent associations, causal hypotheses, and cross-domain bridges inside large structured/unstructured corpora.',
          keyArchitectures:
            'Knowledge graph construction, link prediction, literature-based discovery (Swanson ABC bridging), topic/entity extraction, and anomaly mining.',
          tradeOffsAndPitfalls:
            'Spurious correlations scaling faster than true signal in high dimensions (multiple-testing problem without FDR control).',
          keywords: ['knowledge discovery', 'knowledge graph', 'kdd', 'literature-based discovery', 'entity extraction'],
        },
        {
          id: 'information-verification',
          name: 'Information Verification',
          coreMechanics:
            'Confirming authenticity, HTTP reachability, numerical consistency, temporal currency, and primary-record backing before asserting claims.',
          keyArchitectures:
            'Live URL/HTTP link checks, cross-database reconciliation, timestamp auditing, and deterministic recalculation.',
          tradeOffsAndPitfalls:
            'Treating confident model memory or broken/redirected URLs as verified facts; failing to separate verified data from inference.',
          keywords: ['information verification', 'verify links', 'cross-check', 'authenticity', 'epistemic check'],
        },
        {
          id: 'fact-checking',
          name: 'Fact-Checking',
          coreMechanics:
            'Decomposing atomic factual claims, locating the earliest primary dataset or authoritative witness, and scoring claim veracity cleanly.',
          keyArchitectures:
            'Claim atomization, primary-source retrieval (official statistics, court/scientific records), context restoration, and verdict calibration.',
          tradeOffsAndPitfalls:
            'Fact-checking strawman paraphrases instead of the actual claim, or missing crucial temporal/denominator context.',
          keywords: ['fact-checking', 'fact check', 'claim verification', 'debunking', 'truthfulness'],
        },
        {
          id: 'source-evaluation',
          name: 'Source Evaluation',
          coreMechanics:
            'Assessing credibility via independence, methodology transparency, domain competence, incentives/conflicts of interest, and correction track record.',
          keyArchitectures:
            'Lateral reading (checking what external independent authorities say about a source), primary-vs-secondary tracing, and CRAAP/SIFT heuristics.',
          tradeOffsAndPitfalls:
            'Trusting surface polish (clean website design, authoritative-sounding domain name) over verifiable institutional accountability.',
          keywords: ['source evaluation', 'lateral reading', 'sift', 'credibility', 'bias check', 'provenance'],
        },
        {
          id: 'archival-research',
          name: 'Archival Research',
          coreMechanics:
            'Navigating physical/digital repositories, provenance chains, finding aids, metadata catalogs, and unindexed primary manuscripts.',
          keyArchitectures:
            'IIIF image repositories, archival fonds/series hierarchies, OCR/HTR transcription validation, and conservation-aware citation.',
          tradeOffsAndPitfalls:
            'Cataloging gaps, missing/redacted series, and uncalibrated automated OCR introducing silent character errors into names/dates.',
          keywords: ['archival research', 'manuscripts', 'finding aid', 'provenance', 'repository', 'ocr transcription'],
        },
        {
          id: 'comparative-research',
          name: 'Comparative Research',
          coreMechanics:
            'Isolating causal drivers and structural differences across cases, systems, cultures, policies, or technologies using controlled comparisons.',
          keyArchitectures:
            'Most Similar Systems Design (MSSD), Most Different Systems Design (MDSD), normalized KPI matrices, and structural parity rubrics.',
          tradeOffsAndPitfalls:
            'Galton’s problem (cases are not independent due to shared diffusion/influence) and comparing apples-to-oranges denominators.',
          keywords: ['comparative research', 'comparative analysis', 'mssd', 'mdsd', 'cross-case', 'benchmarking'],
        },
        {
          id: 'interdisciplinary-research',
          name: 'Interdisciplinary Research',
          coreMechanics:
            'Integrating methods, formalisms, and conceptual frameworks across distinct disciplines to solve problems no single field captures alone.',
          keyArchitectures:
            'Shared boundary-object models, cross-domain translation dictionaries, multi-method triangulation, and system-level synthesis.',
          tradeOffsAndPitfalls:
            'Superficial metaphor borrowing across fields without preserving mathematical/empirical rigor of either discipline.',
          keywords: ['interdisciplinary research', 'cross-disciplinary', 'transdisciplinary', 'synthesis', 'systems science'],
        },
        {
          id: 'field-research',
          name: 'Field Research',
          coreMechanics:
            'Gathering direct empirical data in natural, uncontrolled real-world settings via structured observation, sampling, ethnography, and instrumentation.',
          keyArchitectures:
            'Stratified/cluster field sampling, semi-structured interview guides, ecological momentary measurement, and reflexive observer logs.',
          tradeOffsAndPitfalls:
            'Hawthorne/observer effect altering natural behavior, convenience sampling bias, and noisy environmental confounders.',
          keywords: ['field research', 'ethnography', 'observational study', 'fieldwork', 'sampling', 'naturalistic'],
        },
        {
          id: 'experimental-research',
          name: 'Experimental Research',
          coreMechanics:
            'Establishing causal inference via random assignment, controlled manipulation of treatments, blinding, and pre-registered statistical testing.',
          keyArchitectures:
            'Randomized Controlled Trials (RCTs), A/B & factorial/within-subject designs, power/MDE calculations, and CUPED variance reduction.',
          tradeOffsAndPitfalls:
            'Peeking/early stopping inflating false positives, SUTVA/network spillover contamination, and external-validity gap outside lab settings.',
          keywords: ['experimental research', 'rct', 'a/b test', 'randomized controlled', 'causal inference', 'factorial design'],
        },
      ],
    },
    {
      partNumber: 3,
      title: 'Reasoning & Analytical Intelligence',
      pillar: 'INTELLIGENCE',
      summary:
        'Disciplined deduction, induction, abduction, Bayesian/causal/counterfactual inference, systems and first-principles decomposition, lateral creativity, metacognitive calibration, and structural root-cause analysis.',
      entries: [
        {
          id: 'critical-thinking',
          name: 'Critical Thinking',
          coreMechanics:
            'Evaluating claims by separating observable evidence from inference, auditing hidden assumptions, checking logical validity, and weighing counter-evidence.',
          keyArchitectures:
            'Steelmanning opposing arguments, burden-of-proof tracking, cognitive-bias debiasing (confirmation, survivorship, framing), and source triangulation.',
          tradeOffsAndPitfalls:
            'Weaponized skepticism (dismissing well-evidenced claims selectively) or cynical nitpicking without constructive synthesis.',
          keywords: ['critical thinking', 'assumptions', 'cognitive bias', 'evidence evaluation', 'argument audit'],
        },
        {
          id: 'systems-thinking',
          name: 'Systems Thinking',
          coreMechanics:
            'Modeling interconnected components as stocks, flows, feedback loops (reinforcing/balancing), time delays, and emergent non-linear dynamics.',
          keyArchitectures:
            'Causal Loop Diagrams (CLDs), stock-and-flow modeling, Meadows leverage-point hierarchy, and boundary/bottleneck identification.',
          tradeOffsAndPitfalls:
            'Optimizing a single local KPI while breaking downstream throughput (cobra effect) or ignoring feedback delays causing oscillation.',
          keywords: ['systems thinking', 'feedback loop', 'stocks and flows', 'emergence', 'bottleneck', 'leverage points'],
        },
        {
          id: 'first-principles-thinking',
          name: 'First-Principles Thinking',
          coreMechanics:
            'Decomposing problems down to irreducible physical, mathematical, economic, or logical truths, then reasoning upward instead of copying conventions.',
          keyArchitectures:
            'Axiomatic breakdown, dimensional/unit invariants, "five whys" to bedrock constraints vs inherited habit, and bottom-up cost/performance synthesis.',
          tradeOffsAndPitfalls:
            'Reinventing well-tested empirical wisdom unnecessarily when convention already reflects hard-won hidden constraints (Chesterton’s Fence).',
          keywords: ['first-principles', 'first principles', 'fundamental truths', 'axiomatic', 'reasoning from scratch'],
        },
        {
          id: 'logical-reasoning',
          name: 'Logical Reasoning',
          coreMechanics:
            'Deriving truth-preserving conclusions from explicit premises via propositional, predicate, modal, and formal consistency rules.',
          keyArchitectures:
            'Propositional/first-order logic, truth tables, contradiction/reductio proofs, modus ponens/tollens, and formal fallacy detection.',
          tradeOffsAndPitfalls:
            'Confusing valid form with sound premises (garbage premises in -> garbage valid conclusion out) or equivocating terms mid-proof.',
          keywords: ['logical reasoning', 'formal logic', 'fallacy', 'syllogism', 'soundness', 'validity'],
        },
        {
          id: 'deductive-reasoning',
          name: 'Deductive Reasoning',
          coreMechanics:
            'Top-down necessity: if premises $P$ are true and inference rules hold, conclusion $C$ MUST follow with certainty ($P \\vdash C$).',
          keyArchitectures:
            'Mathematical proofs, type-system verification, invariant checking, constraint propagation, and case-exhaustion proofs.',
          tradeOffsAndPitfalls:
            'Failing to test whether real-world premises actually satisfy the theorem’s boundary assumptions.',
          keywords: ['deductive reasoning', 'deduction', 'formal proof', 'theorem', 'necessity'],
        },
        {
          id: 'inductive-reasoning',
          name: 'Inductive Reasoning',
          coreMechanics:
            'Generalizing patterns, laws, or distributions from repeated empirical observations while bounding sample-to-population uncertainty.',
          keyArchitectures:
            'Statistical generalization, confidence/credible intervals, out-of-sample cross-validation, and Popperian edge-case stress testing.',
          tradeOffsAndPitfalls:
            'Black swan fragility: assuming an unbroken historical sample guarantees future invariance without checking regime boundaries.',
          keywords: ['inductive reasoning', 'induction', 'generalization', 'empirical pattern', 'extrapolation'],
        },
        {
          id: 'abductive-reasoning',
          name: 'Abductive Reasoning',
          coreMechanics:
            'Inference to the best explanation: given surprising observations $O$, rank candidate hypotheses $H_i$ by explanatory power, prior plausibility, and parsimony.',
          keyArchitectures:
            'Diagnostic hypothesis trees, differential diagnosis, Occam/MDL simplicity weighting, and discriminative next-test selection.',
          tradeOffsAndPitfalls:
            'Locking onto the first narrative that fits $O$ without checking alternative hypotheses that explain the exact same symptoms.',
          keywords: ['abductive reasoning', 'abduction', 'best explanation', 'differential diagnosis', 'root hypothesis'],
        },
        {
          id: 'counterfactual-reasoning',
          name: 'Counterfactual Reasoning',
          coreMechanics:
            'Evaluating "What would have happened to $Y$ had intervention $X$ been set to $x\'$ while holding exogenous background $U$ fixed?" ($Y_{x\'}(u)$).',
          keyArchitectures:
            'Pearl’s Structural Causal Models (abduction -> action -> prediction), synthetic controls, difference-in-differences, and failure postmortems.',
          tradeOffsAndPitfalls:
            'Hindsight bias and unidentifiable counterfactuals when unobserved confounders shift simultaneously with the treatment.',
          keywords: ['counterfactual', 'what if', 'structural causal model', 'synthetic control', 'hindsight'],
        },
        {
          id: 'bayesian-reasoning',
          name: 'Bayesian Reasoning',
          coreMechanics:
            'Updating degrees of belief $P(H|E) = \\frac{P(E|H)P(H)}{P(E)}$ coherently as new evidence arrives, anchoring on base rates and likelihood ratios.',
          keyArchitectures:
            'Log-odds Bayes factor updating, conjugate/MCMC posteriors, hierarchical pooling, and base-rate calibration checks.',
          tradeOffsAndPitfalls:
            'Base-rate neglect, double-counting correlated evidence, and false precision when priors are poorly grounded.',
          keywords: ['bayesian reasoning', 'bayes theorem', 'prior', 'posterior', 'likelihood ratio', 'base rate'],
        },
        {
          id: 'probabilistic-reasoning',
          name: 'Probabilistic Reasoning',
          coreMechanics:
            'Quantifying uncertainty, joint/conditional distributions, expected value, variance, tail risk, and correlation structure rather than binary guesses.',
          keyArchitectures:
            'Monte Carlo simulation, calibrated Brier/log-score forecasting, Markov chains, copulas, and Kelly/expected-utility sizing.',
          tradeOffsAndPitfalls:
            'Ignoring fat-tailed/power-law risk (assuming Gaussian tails), confusing $P(A|B)$ with $P(B|A)$, and averaging over asymmetric ruin.',
          keywords: ['probabilistic reasoning', 'probability', 'monte carlo', 'expected value', 'tail risk', 'brier score'],
        },
        {
          id: 'causal-reasoning',
          name: 'Causal Reasoning',
          coreMechanics:
            'Separating true causal mechanisms ($P(Y|do(X))$) from spurious correlation by accounting for confounders, colliders, and mediators.',
          keyArchitectures:
            'Directed Acyclic Graphs (DAGs), backdoor/frontdoor adjustment, instrumental variables, natural experiments, and Granger/transfer checks.',
          tradeOffsAndPitfalls:
            'Conditioning on a collider (Berkson’s paradox) or mediator, introducing fake bias where none existed.',
          keywords: ['causal reasoning', 'causality', 'dag', 'confounder', 'collider', 'do-calculus', 'correlation vs causation'],
        },
        {
          id: 'strategic-thinking',
          name: 'Strategic Thinking',
          coreMechanics:
            'Aligning scarce resources with compounding advantage over multiple time horizons while anticipating second-order effects and rival incentives.',
          keyArchitectures:
            'Game-theoretic payoff/Nash equilibrium thinking, Wardley value-chain mapping, OODA loops, pre-mortems, and reversible vs irreversible gates.',
          tradeOffsAndPitfalls:
            'Tactical busyness mistaken for strategy; failing to anticipate how competitors adapt once your move becomes visible.',
          keywords: ['strategic thinking', 'strategy', 'game theory', 'second-order', 'ooda', 'pre-mortem', 'competitive moat'],
        },
        {
          id: 'computational-thinking',
          name: 'Computational Thinking',
          coreMechanics:
            'Translating messy real-world problems into decomposition, state invariants, algorithmic complexity ($O$-notation), recursion, and verifiable abstractions.',
          keyArchitectures:
            'Data-structure selection, finite state machines, divide-and-conquer/DP, idempotent pipelines, and boundary/edge-case invariants.',
          tradeOffsAndPitfalls:
            'Premature optimization before measuring bottlenecks, or over-abstracting simple logic into unreadable indirection.',
          keywords: ['computational thinking', 'algorithmic', 'decomposition', 'complexity', 'state machine', 'abstraction'],
        },
        {
          id: 'abstract-thinking',
          name: 'Abstract Thinking',
          coreMechanics:
            'Extracting structural isomorphisms, invariants, and general principles across surface-different domains so solutions transfer cleanly.',
          keyArchitectures:
            'Category/algebraic analogies, dimensional reduction, interface contracts, and layered mental models.',
          tradeOffsAndPitfalls:
            'Leaky abstractions that hide critical hardware/latency/semantic constraints until production breaks.',
          keywords: ['abstract thinking', 'abstraction', 'isomorphism', 'invariant', 'mental model', 'generalization'],
        },
        {
          id: 'lateral-thinking',
          name: 'Lateral Thinking',
          coreMechanics:
            'Breaking fixed mental frames by challenging unspoken constraints, inverting assumptions, and importing mechanisms from orthogonal fields.',
          keyArchitectures:
            'Constraint inversion, random-entry provocation, morphological boxes, and cross-domain biomimicry/analogical transfer.',
          tradeOffsAndPitfalls:
            'Novelty for novelty’s sake without passing feasibility, physics, or user-value constraints.',
          keywords: ['lateral thinking', 'reframing', 'constraint inversion', 'breakthrough', 'outside the box'],
        },
        {
          id: 'divergent-thinking',
          name: 'Divergent Thinking',
          coreMechanics:
            'Expanding the solution search space intentionally before judging, maximizing fluency, conceptual variety, and orthogonal options.',
          keyArchitectures:
            'SCAMPER ideation, multi-axis exploration (cost/speed/quality/architecture), and non-obvious edge hypotheses.',
          tradeOffsAndPitfalls:
            'Stopping at brainstorming without filtering options against real constraints via convergent evaluation.',
          keywords: ['divergent thinking', 'ideation', 'brainstorming', 'option generation', 'scamper'],
        },
        {
          id: 'convergent-thinking',
          name: 'Convergent Thinking',
          coreMechanics:
            'Pruning, scoring, and synthesizing multiple candidate hypotheses down to the single highest-leverage, verifiable solution.',
          keyArchitectures:
            'Weighted criteria elimination, constraint satisfaction, falsification tests, and decisive trade-off commitment.',
          tradeOffsAndPitfalls:
            'Converging too early on the first familiar option before exploring superior structural alternatives.',
          keywords: ['convergent thinking', 'prioritization', 'synthesis', 'narrowing down', 'elimination'],
        },
        {
          id: 'metacognition',
          name: 'Metacognition',
          coreMechanics:
            'Monitoring and calibrating one’s own reasoning process—detecting knowledge boundaries, confusion, certainty mismatch, and strategy drift.',
          keyArchitectures:
            'Confidence calibration, explicit verification checkpoints, self-critique passes, and knowing when to switch from recall to live tools.',
          tradeOffsAndPitfalls:
            'Overthinking simple deterministic tasks or confusing verbose self-reflection with genuine accuracy verification.',
          keywords: ['metacognition', 'self-reflection', 'confidence calibration', 'epistemic humility', 'self-critique'],
        },
        {
          id: 'root-cause-analysis',
          name: 'Root-Cause Analysis',
          coreMechanics:
            'Tracing observed symptoms backward through execution, state, timing, and architecture to isolate the true causal origin rather than patching symptoms.',
          keyArchitectures:
            'Fault-tree analysis, fishbone (Ishikawa) causal categories, binary-search isolation, minimal reproduction, and invariant auditing.',
          tradeOffsAndPitfalls:
            'Blaming superficial triggers ("user clicked twice") instead of missing idempotency/race protection in the underlying system.',
          keywords: ['root-cause analysis', 'root cause', 'rca', 'fault tree', 'debugging', 'postmortem', 'ishikawa'],
        },
        {
          id: 'comparative-analysis',
          name: 'Comparative Analysis',
          coreMechanics:
            'Benchmarking options along explicit, normalized axes (latency, cost, maintainability, risk, expressive power) to surface true dominance and Pareto frontiers.',
          keyArchitectures:
            'Normalized decision tables, Pareto frontier plotting, like-for-like workload parity, and sensitivity analysis on weights.',
          tradeOffsAndPitfalls:
            'Unnormalized comparisons (cherry-picking peak benchmarks vs sustained production loads) and hiding dealbreaker constraints in averages.',
          keywords: ['comparative analysis', 'trade-off matrix', 'pareto', 'benchmark comparison', 'pros and cons'],
        },
        {
          id: 'contextual-analysis',
          name: 'Contextual Analysis',
          coreMechanics:
            'Interpreting statements, code, metrics, or events inside their surrounding history, environment, constraints, incentives, and cultural/system state.',
          keyArchitectures:
            'Surrounding-window trace inspection, stakeholder incentive mapping, temporal timeline alignment, and pragmatic intent inference.',
          tradeOffsAndPitfalls:
            'Applying context-free textbook rules that fail under real constraints (legacy data, offline devices, regulatory limits).',
          keywords: ['contextual analysis', 'context awareness', 'situational', 'incentive mapping', 'pragmatics'],
        },
        {
          id: 'structural-analysis',
          name: 'Structural Analysis',
          coreMechanics:
            'Examining how components, dependencies, hierarchies, interfaces, and load-bearing invariants fit together to create stability or fragility.',
          keyArchitectures:
            'Dependency/coupling graphs, single-point-of-failure (SPOF) audits, schema/contract boundaries, and stress/load-path tracing.',
          tradeOffsAndPitfalls:
            'Polishing individual modules while ignoring brittle circular dependencies or coupling at system boundaries.',
          keywords: ['structural analysis', 'architecture audit', 'dependency graph', 'coupling', 'spof', 'load-bearing'],
        },
        {
          id: 'pattern-recognition',
          name: 'Pattern Recognition',
          coreMechanics:
            'Detecting recurring signatures, symmetries, anomalies, invariants, and multi-scale correlations across noisy sequences, codebases, and datasets.',
          keyArchitectures:
            'Feature invariant extraction, anomaly baselines, motif matching, spectral/time-frequency signatures, and false-positive filtering.',
          tradeOffsAndPitfalls:
            'Apophenia (seeing meaningful structure in random noise) and overfitting to surface similarity while ignoring causal mismatch.',
          keywords: ['pattern recognition', 'motif', 'anomaly', 'signal detection', 'invariant', 'signature'],
        },
        {
          id: 'scenario-analysis',
          name: 'Scenario Analysis',
          coreMechanics:
            'Stress-testing plans across distinct plausible futures (base, upside, severe downside, structural shock) rather than betting on a single point forecast.',
          keyArchitectures:
            '2x2 uncertainty matrices, Monte Carlo stress paths, trigger-based contingency playbooks, and ruin-avoidance bounds.',
          tradeOffsAndPitfalls:
            'Making scenarios mild variants of "business as usual" instead of modeling genuine tail/regime shocks.',
          keywords: ['scenario analysis', 'stress test', 'contingency', 'worst case', 'sensitivity', 'future scenarios'],
        },
        {
          id: 'predictive-analysis',
          name: 'Predictive Analysis',
          coreMechanics:
            'Projecting measurable future states using historical baselines, leading indicators, trend/seasonality decomposition, and calibrated error bands.',
          keyArchitectures:
            'Leading-vs-lagging indicator modeling, backtested walk-forward validation, survival/hazard curves, and drift monitoring.',
          tradeOffsAndPitfalls:
            'Evaluating models on random splits instead of temporal walk-forward splits, and failing to recalibrate when base rates shift.',
          keywords: ['predictive analysis', 'leading indicator', 'walk-forward', 'trend projection', 'forecast error'],
        },
      ],
    },
    {
      partNumber: 4,
      title: 'Mathematics & Computational Science',
      pillar: 'SCIENCE',
      summary:
        'Rigorous foundations across pure and applied mathematics—algebra, geometry, calculus, linear algebra, number/set/graph/topology theory, probability, statistics, game/chaos/information theory, differential equations, optimization, cryptography, complex systems, and mathematical logic.',
      entries: [
        {
          id: 'pure-mathematics',
          name: 'Pure Mathematics',
          coreMechanics:
            'Investigating abstract structures, invariants, symmetries, and existence/uniqueness proofs independent of immediate physical application.',
          keyArchitectures:
            'Axiomatic systems, category-theoretic functors/natural transformations, structural homomorphisms, and constructive vs non-constructive proofs.',
          tradeOffsAndPitfalls:
            'Overlooking boundary cases ($n=0$, empty sets, degenerate manifolds, non-Hausdorff spaces) inside proof steps.',
          keywords: ['pure mathematics', 'proof', 'theorem', 'lemma', 'invariant', 'homomorphism', 'category theory'],
        },
        {
          id: 'applied-mathematics',
          name: 'Applied Mathematics',
          coreMechanics:
            'Translating physical, biological, financial, and engineering phenomena into tractable analytical/asymptotic formulations and validated quantitative predictions.',
          keyArchitectures:
            'Dimensional analysis (Buckingham $\\Pi$), perturbation expansions, variational principles, scaling laws, and nondimensionalization.',
          tradeOffsAndPitfalls:
            'Mistaking asymptotic validity ($\\epsilon \\ll 1$) for global accuracy or ignoring omitted stiff boundary layers.',
          keywords: ['applied mathematics', 'dimensional analysis', 'perturbation', 'variational', 'asymptotic', 'scaling law'],
        },
        {
          id: 'algebra',
          name: 'Algebra',
          coreMechanics:
            'Studying operations, equivalence relations, polynomial factorization, and algebraic structures (groups, rings, fields, modules, vector spaces).',
          keyArchitectures:
            'Group symmetries, Galois extensions, ideals/quotient rings, Groebner bases, and symbolic invariant manipulation.',
          tradeOffsAndPitfalls:
            'Dividing by expressions that can vanish ($x - a = 0$) or assuming commutativity ($AB = BA$) in non-abelian structures.',
          keywords: ['algebra', 'group theory', 'ring', 'field', 'polynomial', 'galois', 'monoid'],
        },
        {
          id: 'geometry',
          name: 'Geometry',
          coreMechanics:
            'Analyzing spatial invariants, distance metrics, curvature, manifolds, affine/projective transformations, and convex hulls.',
          keyArchitectures:
            'Euclidean & non-Euclidean/Riemannian metrics, quaternions/SE(3) rigid transforms, Voronoi/Delaunay tessellations, and computational geometry.',
          tradeOffsAndPitfalls:
            'Gimbal lock with Euler angles instead of unit quaternions, and floating-point collinearity/orientation predicate failures.',
          keywords: ['geometry', 'manifold', 'curvature', 'quaternion', 'voronoi', 'delaunay', 'convex hull', 'euclidean'],
        },
        {
          id: 'trigonometry',
          name: 'Trigonometry',
          coreMechanics:
            'Relating angles, periodic oscillations, unit-circle projections,phasors, and spherical/planar triangle invariants.',
          keyArchitectures:
            'Euler’s formula $e^{i\\theta} = \\cos\\theta + i\\sin\\theta$, Fourier harmonic basis, spherical law of cosines/haversine, and atan2 quadrant resolution.',
          tradeOffsAndPitfalls:
            'Degree vs radian unit mismatch, $\\arcsin/\\arccos$ domain clamping errors ($1.0000000002$), and quadrant loss using $\\arctan(y/x)$ instead of `atan2(y,x)`.',
          keywords: ['trigonometry', 'sine', 'cosine', 'atan2', 'haversine', 'unit circle', 'phasor'],
        },
        {
          id: 'calculus',
          name: 'Calculus',
          coreMechanics:
            'Quantifying instantaneous rates of change, accumulation, multivariable gradients/Jacobians/Hessians, and Stokes/divergence flux theorems.',
          keyArchitectures:
            'Chain rule & automatic differentiation (forward/reverse mode), Taylor approximations, Lagrange multipliers, and Lebesgue integration.',
          tradeOffsAndPitfalls:
            'Differentiating non-smooth kinks without subgradients, forgetting boundary terms on integration by parts, and finite-difference step cancellation.',
          keywords: ['calculus', 'derivative', 'integral', 'jacobian', 'hessian', 'gradient', 'taylor series', 'stokes theorem'],
        },
        {
          id: 'linear-algebra',
          name: 'Linear Algebra',
          coreMechanics:
            'Decomposing vector spaces and linear operators via rank, nullspace, orthogonality, eigenvalues/eigenvectors, and singular values.',
          keyArchitectures:
            'SVD, QR, Cholesky, LU decompositions, PCA/low-rank approximation ($A \\approx U_k \\Sigma_k V_k^T$), and sparse Krylov iterative solvers.',
          tradeOffsAndPitfalls:
            'Explicitly inverting ill-conditioned matrices ($A^{-1}b$) instead of solving via QR/Cholesky/SVD; catastrophic loss of orthogonality.',
          keywords: ['linear algebra', 'matrix', 'eigenvalue', 'svd', 'cholesky', 'vector space', 'rank', 'condition number'],
        },
        {
          id: 'number-theory',
          name: 'Number Theory',
          coreMechanics:
            'Investigating prime distributions, modular congruences, Diophantine equations, quadratic reciprocity, and elliptic curve arithmetic.',
          keyArchitectures:
            'Extended Euclidean algorithm, Chinese Remainder Theorem (CRT), Miller-Rabin primality, Fermat/Euler totients, and $p$-adic / modular forms.',
          tradeOffsAndPitfalls:
            'Integer overflow in modular exponentiation before reduction, and confusing probable primality with deterministic proof.',
          keywords: ['number theory', 'prime', 'modular arithmetic', 'gcd', 'chinese remainder', 'diophantine', 'totient'],
        },
        {
          id: 'set-theory',
          name: 'Set Theory',
          coreMechanics:
            'Formalizing collections, relations, orderings, cardinality hierarchies ($\\aleph_0 < 2^{\\aleph_0}$), and transfinite induction under ZFC axioms.',
          keyArchitectures:
            'ZFC foundations, partial/total orders & lattices, bijections, Cantor diagonalization, and equivalence-class quotienting.',
          tradeOffsAndPitfalls:
            'Naive self-referential comprehension paradoxes (Russell’s paradox) and conflating countable vs uncountable cardinalities.',
          keywords: ['set theory', 'cardinality', 'zfc', 'bijection', 'lattice', 'cantor', 'equivalence relation'],
        },
        {
          id: 'graph-theory',
          name: 'Graph Theory',
          coreMechanics:
            'Modeling discrete relational networks $G=(V,E)$ through connectivity, paths, flows, cuts, matchings, colorings, and spectral Laplacians.',
          keyArchitectures:
            'Dijkstra/A*, Bellman-Ford, Tarjan SCC, topological sort, Max-Flow/Min-Cut, bipartite matching, and graph Laplacian embeddings.',
          tradeOffsAndPitfalls:
            'Applying Dijkstra on negative edge weights, overlooking disconnected components or cycles, and naive $O(V^3)$ bottlenecks.',
          keywords: ['graph theory', 'shortest path', 'max flow', 'min cut', 'dag', 'laplacian', 'bipartite', 'topological sort'],
        },
        {
          id: 'topology',
          name: 'Topology',
          coreMechanics:
            'Studying properties invariant under continuous deformation—open sets, compactness, connectedness, homotopy, and Betti-number homology.',
          keyArchitectures:
            'Metric & topological spaces, fundamental group $\\pi_1$, simplicial complexes, persistent homology (TDA), and manifold atlases.',
          tradeOffsAndPitfalls:
            'Assuming finite-dimensional closed+bounded equivalence (Heine-Borel) holds in infinite-dimensional function spaces.',
          keywords: ['topology', 'homeomorphism', 'homotopy', 'homology', 'compactness', 'persistent homology', 'betti'],
        },
        {
          id: 'probability-theory',
          name: 'Probability Theory',
          coreMechanics:
            'Formalizing random phenomena on measure spaces $(\\Omega, \\mathcal{F}, P)$: conditional expectation, martingales, convergence laws, and stochastic processes.',
          keyArchitectures:
            'Law of Large Numbers, Central Limit Theorem, Bayes rule, Markov chains/ergodicity, Poisson processes, and Brownian/Ito calculus.',
          tradeOffsAndPitfalls:
            'Ignoring fat-tailed heavy-variance regimes where CLT fails, or confusing almost-sure vs $L^2$ convergence.',
          keywords: ['probability theory', 'markov chain', 'central limit theorem', 'stochastic process', 'martingale', 'random variable'],
        },
        {
          id: 'statistics',
          name: 'Statistics',
          coreMechanics:
            'Inferring population parameters and testing hypotheses from finite noisy samples via likelihood, sufficiency, resampling, and false-discovery control.',
          keyArchitectures:
            'MLE & Bayesian posteriors, GLMs/mixed-effects models, bootstrap/permutation tests, Benjamini-Hochberg FDR, and survival/Kaplan-Meier.',
          tradeOffsAndPitfalls:
            'p-hacking via multiple comparisons, ecological fallacy, overfitting collinear predictors, and reporting p-values without confidence intervals.',
          keywords: ['statistics', 'hypothesis testing', 'mle', 'regression', 'bootstrap', 'anova', 'confidence interval', 'fdr'],
        },
        {
          id: 'game-theory',
          name: 'Game Theory',
          coreMechanics:
            'Modeling strategic interaction among rational/bounded agents through dominant strategies, Nash/subgame-perfect equilibria, and mechanism design.',
          keyArchitectures:
            'Normal/extensive-form games, minimax/alpha-beta, Vickrey-Clarke-Groves (VCG) auctions, evolutionary replicator dynamics, and Shapley values.',
          tradeOffsAndPitfalls:
            'Assuming common knowledge of rationality in human markets, or ignoring repeated-game folk-theorem equilibria.',
          keywords: ['game theory', 'nash equilibrium', 'mechanism design', 'prisoner dilemma', 'minimax', 'shapley'],
        },
        {
          id: 'chaos-theory',
          name: 'Chaos Theory',
          coreMechanics:
            'Analyzing deterministic non-linear dynamical systems exhibiting sensitive dependence on initial conditions ($\\lambda > 0$ Lyapunov exponents) and strange attractors.',
          keyArchitectures:
            'Phase-space portraits, bifurcation diagrams, Poincare maps, Lorenz/logistic attractors, and Lyapunov horizon bounds.',
          tradeOffsAndPitfalls:
            'Confusing deterministic chaos with pure white noise, or trusting long-horizon point integration beyond Lyapunov predictability time.',
          keywords: ['chaos theory', 'lyapunov', 'strange attractor', 'bifurcation', 'nonlinear dynamics', 'lorenz'],
        },
        {
          id: 'information-theory',
          name: 'Information Theory',
          coreMechanics:
            'Quantifying uncertainty, compression limits, and reliable communication over noisy channels via entropy $H(X)$, mutual information $I(X;Y)$, and KL divergence.',
          keyArchitectures:
            'Shannon source/channel coding theorems, Huffman/arithmetic coding, Reed-Solomon/LDPC error correction, rate-distortion, and data-processing inequality.',
          tradeOffsAndPitfalls:
            'Treating asymmetric KL divergence $D_{KL}(P||Q)$ as a symmetric distance, or attempting lossless compression past Shannon entropy.',
          keywords: ['information theory', 'shannon entropy', 'mutual information', 'kl divergence', 'channel capacity', 'error correction'],
        },
        {
          id: 'computational-mathematics',
          name: 'Computational Mathematics',
          coreMechanics:
            'Designing exact symbolic, multiprecision, FFT, and high-performance matrix/tensor algorithms tailored to finite hardware arithmetic.',
          keyArchitectures:
            'Fast Fourier Transform (Cooley-Tukey), Krylov subspace solvers, sparse CSR/CSC storage, automatic differentiation, and computer algebra.',
          tradeOffsAndPitfalls:
            'Catastrophic subtraction cancellation, naive $O(N^2)$ convolution instead of $O(N \\log N)$ FFT, and poor cache locality.',
          keywords: ['computational mathematics', 'fft', 'symbolic computation', 'sparse matrix', 'krylov', 'autodiff'],
        },
        {
          id: 'numerical-analysis',
          name: 'Numerical Analysis',
          coreMechanics:
            'Bounding truncation error, IEEE-754 floating-point rounding drift, condition numbers, and solver stability/convergence rates.',
          keyArchitectures:
            'Newton-Raphson & quasi-Newton (BFGS/L-BFGS), Runge-Kutta (RK45)/implicit stiff integrators, Gaussian quadrature, and finite element/volume methods.',
          tradeOffsAndPitfalls:
            'Using explicit Euler on stiff ODEs (exploding step instability) or running unconditioned fixed-step solvers near singularities.',
          keywords: ['numerical analysis', 'runge-kutta', 'newton-raphson', 'floating point', 'stiff ode', 'quadrature', 'fem'],
        },
        {
          id: 'mathematical-modelling',
          name: 'Mathematical Modelling',
          coreMechanics:
            'Abstracting real-world systems into state variables, conservation laws, constitutive equations, and empirically calibrated parameters.',
          keyArchitectures:
            'Compartmental SIR/SEIR dynamics, agent-based + continuum hybrids, sensitivity/identifiability analysis, and residual validation.',
          tradeOffsAndPitfalls:
            'Over-parameterized unidentifiable models that fit historical noise while failing structural out-of-regime validation.',
          keywords: ['mathematical modelling', 'mathematical modeling', 'compartmental model', 'identifiability', 'conservation law'],
        },
        {
          id: 'differential-equations',
          name: 'Differential Equations',
          coreMechanics:
            'Characterizing continuous rate laws across ODEs, PDEs (elliptic, parabolic, hyperbolic), boundary/initial conditions, and stability manifolds.',
          keyArchitectures:
            'Laplace/Fourier transforms, Green’s functions, Sturm-Liouville eigenexpansions, Navier-Stokes/diffusion/wave equations, and spectral/FEM solvers.',
          tradeOffsAndPitfalls:
            'Violating CFL stability conditions ($c\\Delta t/\\Delta x \\le 1$) in explicit PDE grids or imposing ill-posed boundary conditions.',
          keywords: ['differential equations', 'ode', 'pde', 'cfl condition', 'laplace transform', 'greens function', 'boundary value'],
        },
        {
          id: 'discrete-mathematics',
          name: 'Discrete Mathematics',
          coreMechanics:
            'Analyzing countable combinatorial structures—permutations, recurrence relations, generating functions, Pigeonhole bounds, and Boolean algebras.',
          keyArchitectures:
            'Inclusion-exclusion, recurrence solving (Master theorem), formal automata/grammars, modular combinatorics, and SAT/CSP encodings.',
          tradeOffsAndPitfalls:
            'Off-by-one fencepost errors, double-counting symmetric configurations, and combinatorial explosion without pruning/DP.',
          keywords: ['discrete mathematics', 'combinatorics', 'recurrence', 'generating function', 'pigeonhole', 'boolean algebra'],
        },
        {
          id: 'optimization-theory',
          name: 'Optimization Theory',
          coreMechanics:
            'Minimizing objectives subject to equality/inequality constraints using convexity, KKT optimality conditions, Lagrange duality, and gradient/interior-point steps.',
          keyArchitectures:
            'LP (Simplex/IPM), Convex QP/SDP, MILP branch-and-bound, L-BFGS, AdamW, ADMM, and Bayesian/black-box optimization.',
          tradeOffsAndPitfalls:
            'Confusing non-convex local stationary points with global optima, or forcing slow general MIP where a clean LP/network-flow formulation exists.',
          keywords: ['optimization', 'convex optimization', 'kkt', 'lagrange duality', 'linear programming', 'milp', 'gradient descent'],
        },
        {
          id: 'cryptography-mathematics',
          name: 'Cryptography Mathematics',
          coreMechanics:
            'Grounding confidentiality, integrity, and zero-knowledge proofs in computationally hard algebraic/lattice problems and information-theoretic bounds.',
          keyArchitectures:
            'Elliptic Curve Cryptography (Curve25519/secp256k1), RSA/Diffie-Hellman, Post-Quantum Lattice (ML-KEM/ML-DSA), AEAD (AES-GCM/ChaCha20), and zk-SNARKs.',
          tradeOffsAndPitfalls:
            'Nonce reuse fatally breaking AES-GCM or ECDSA keys; rolling custom primitives instead of constant-time audited libraries.',
          keywords: ['cryptography mathematics', 'elliptic curve', 'ecc', 'lattice cryptography', 'zero-knowledge', 'aes-gcm', 'rsa'],
        },
        {
          id: 'complex-systems-mathematics',
          name: 'Complex Systems Mathematics',
          coreMechanics:
            'Explaining macro-level phase transitions, self-organized criticality, scale-free networks, synchronization, and multi-scale emergence from local rules.',
          keyArchitectures:
            'Power-law/heavy-tail scaling, Kuramoto coupled oscillators, percolation thresholds, cellular automata, and renormalization group flow.',
          tradeOffsAndPitfalls:
            'Fitting power laws loosely on log-log plots without Clauset-Shalizi-Newman likelihood validation; missing network cascade tipping points.',
          keywords: ['complex systems', 'phase transition', 'scale-free', 'percolation', 'kuramoto', 'power law', 'tipping point'],
        },
        {
          id: 'mathematical-logic',
          name: 'Mathematical Logic',
          coreMechanics:
            'Investigating formal languages, syntactic provability ($\\vdash$) vs semantic truth ($\\models$), completeness, incompleteness, and computability boundaries.',
          keyArchitectures:
            'First-order predicate calculus, Gödel’s Completeness & Incompleteness Theorems, Turing decidability, lambda calculus, and Curry-Howard correspondence.',
          tradeOffsAndPitfalls:
            'Conflating undecidability with randomness, or seeking a universal halting/consistency proof inside sufficiently expressive formal systems.',
          keywords: ['mathematical logic', 'godel', 'incompleteness', 'turing decidability', 'lambda calculus', 'curry-howard', 'first-order logic'],
        },
      ],
    },
    {
      partNumber: 5,
      title: 'Computer Science & Software Engineering',
      pillar: 'TECHNOLOGY',
      summary:
        'Foundational computation, algorithms and data structures, full-stack web/mobile/API/database engineering, cloud/distributed/parallel/edge/quantum computing, OS/compilers/hardware architecture, DevOps, testing, reverse engineering, version control, and resilient system architecture.',
      entries: [
        {
          id: 'computer-science',
          name: 'Computer Science',
          coreMechanics:
            'Studying computability (P vs NP, Church-Turing thesis), asymptotic time/space bounds, formal semantics, concurrency, and information representation.',
          keyArchitectures:
            'Turing/RAM computation models, asymptotic complexity classes, deterministic/nondeterministic automata, and memory hierarchies.',
          tradeOffsAndPitfalls:
            'Treating big-$O$ asymptotics as the sole performance truth while ignoring constant factors, cache misses, and network I/O latency.',
          keywords: ['computer science', 'computability', 'complexity class', 'p vs np', 'big o', 'automata'],
        },
        {
          id: 'software-engineering',
          name: 'Software Engineering',
          coreMechanics:
            'Designing, evolving, and operating reliable software under changing requirements via modular boundaries, clear contracts, observability, and maintainability.',
          keyArchitectures:
            'Clean/hexagonal boundaries, domain-driven design, semantic versioning, CI/CD gates, telemetry/SLO monitoring, and fault isolation.',
          tradeOffsAndPitfalls:
            'Premature microservices or enterprise over-abstraction for small teams; neglecting error handling, timeouts, and idempotency.',
          keywords: ['software engineering', 'modularity', 'clean architecture', 'maintainability', 'slo', 'observability'],
        },
        {
          id: 'programming',
          name: 'Programming',
          coreMechanics:
            'Expressing deterministic state transitions, control flow, algebraic types, immutability, and error invariants across multi-paradigm languages.',
          keyArchitectures:
            'TypeScript 5.8+, Python 3.11+, Rust/Go/C++, functional composition + explicit error unions, and RAII/structured concurrency.',
          tradeOffsAndPitfalls:
            'Swallowing exceptions silently, mutating shared state across async awaits, and relying on implicit coercion instead of strict types.',
          keywords: ['programming', 'typescript', 'python', 'rust', 'functional programming', 'concurrency', 'types'],
        },
        {
          id: 'algorithm-design',
          name: 'Algorithm Design',
          coreMechanics:
            'Constructing provably correct, optimal step-by-step procedures using divide-and-conquer, dynamic programming, greedy exchange, and amortized bounds.',
          keyArchitectures:
            'DP memoization/tabulation, two-pointer/sliding window, binary search on monotonic predicates, union-find (DSU), and randomized/streaming sketches.',
          tradeOffsAndPitfalls:
            'Applying greedy heuristics without verifying optimal substructure/matroid property, or missing integer overflow/recursion stack limits.',
          keywords: ['algorithm design', 'dynamic programming', 'greedy', 'divide and conquer', 'union find', 'binary search', 'amortized'],
        },
        {
          id: 'data-structures',
          name: 'Data Structures',
          coreMechanics:
            'Organizing memory layouts and invariants to balance lookup, insertion, deletion, range query, and CPU cache locality.',
          keyArchitectures:
            'Hash tables, balanced/B+ trees, LSM-trees, tries/radix trees, heaps, ring buffers, segment/Fenwick trees, and Bloom/HyperLogLog sketches.',
          tradeOffsAndPitfalls:
            'Pointer-chasing linked structures hurting L1/L2 cache hit rates vs contiguous arrays/B-trees; hash-collision worst-case latency.',
          keywords: ['data structures', 'b-tree', 'lsm tree', 'hash map', 'trie', 'heap', 'segment tree', 'bloom filter'],
        },
        {
          id: 'web-development',
          name: 'Web Development',
          coreMechanics:
            'Building fast, accessible, secure browser experiences grounded in HTTP semantics, DOM/rendering pipelines, hydration, caching, and Web APIs.',
          keyArchitectures:
            'React 19, Vite 6, Next.js App Router, Tailwind CSS v4, Service Workers/PWAs, IndexedDB, CSP headers, and Core Web Vitals optimization.',
          tradeOffsAndPitfalls:
            'Shipping bloated client bundles, layout shift (CLS), waterfall network fetches, and XSS via unsanitized `dangerouslySetInnerHTML`.',
          keywords: ['web development', 'html', 'css', 'react', 'vite', 'pwa', 'core web vitals', 'dom', 'service worker'],
        },
        {
          id: 'mobile-development',
          name: 'Mobile Development',
          coreMechanics:
            'Delivering responsive 60/120fps touch-first apps resilient to intermittent networks, battery budgets, background lifecycle kills, and OS permissions.',
          keyArchitectures:
            'Swift/SwiftUI, Kotlin/Jetpack Compose, React Native/Flutter, offline-first SQLite/sync queues, push notifications, and secure keychain storage.',
          tradeOffsAndPitfalls:
            'Main-thread jank during image decoding/JSON parsing, unthrottled location/radio drain, and storing tokens in unencrypted preferences.',
          keywords: ['mobile development', 'ios', 'android', 'swift', 'kotlin', 'react native', 'flutter', 'offline-first'],
        },
        {
          id: 'full-stack-development',
          name: 'Full-Stack Development',
          coreMechanics:
            'Connecting UI state, realtime sockets/REST/RPC APIs, validation schemas, auth sessions, and persistent databases into cohesive end-to-end flows.',
          keyArchitectures:
            'Type-safe shared contracts (Zod/tRPC/OpenAPI), React + Express/Next.js + Postgres/Firestore, optimistic UI with rollback, and SSR/SPA boundaries.',
          tradeOffsAndPitfalls:
            'Trusting client-side validation or UI role checks without re-enforcing authorization and invariants on the server.',
          keywords: ['full-stack', 'fullstack', 'end-to-end', 'optimistic ui', 'shared schema', 'express', 'nextjs'],
        },
        {
          id: 'backend-engineering',
          name: 'Backend Engineering',
          coreMechanics:
            'Handling request concurrency, persistence transactions, background queues, rate limiting, auth boundaries, and graceful degradation under load.',
          keyArchitectures:
            'Node.js/Express, Go/Rust/Python services, worker queues, idempotency keys, circuit breakers, structured logging, and connection pooling.',
          tradeOffsAndPitfalls:
            'Blocking event loops with heavy sync CPU work, missing request timeouts/backpressure, and non-idempotent payment/write retries.',
          keywords: ['backend engineering', 'server', 'rate limiting', 'idempotency', 'message queue', 'connection pool', 'backpressure'],
        },
        {
          id: 'frontend-engineering',
          name: 'Frontend Engineering',
          coreMechanics:
            'Managing complex client state machines, reconciliation performance, keyboard/screen-reader accessibility (a11y), and responsive visual craft.',
          keyArchitectures:
            'Unidirectional state + React hooks, memoization/virtualized lists, optimistic streaming UIs, ARIA landmarks, and design-system tokens.',
          tradeOffsAndPitfalls:
            'Stale closures inside async/WebSocket listeners, prop-drilling/context re-render storms, and unreadable low-contrast UI.',
          keywords: ['frontend engineering', 'ui state', 'accessibility', 'a11y', 'stale closure', 'virtualization', 'design system'],
        },
        {
          id: 'api-development',
          name: 'API Development',
          coreMechanics:
            'Designing clear, backward-compatible service interfaces with explicit schemas, pagination, error contracts, auth scopes, and versioning.',
          keyArchitectures:
            'REST/OpenAPI, GraphQL, gRPC/Protobuf, Server-Sent Events (SSE), WebSockets/Socket.IO, cursor pagination, and RFC 9457 problem details.',
          tradeOffsAndPitfalls:
            'Offset pagination breaking under live inserts, N+1 GraphQL resolver explosions, and breaking existing clients with unversioned schema mutations.',
          keywords: ['api development', 'rest', 'graphql', 'grpc', 'websocket', 'sse', 'openapi', 'cursor pagination'],
        },
        {
          id: 'database-engineering',
          name: 'Database Engineering',
          coreMechanics:
            'Ensuring ACID/BASE guarantees, query-plan efficiency via B-tree/GIN/HNSW indexes, MVCC isolation levels, and safe zero-downtime migrations.',
          keyArchitectures:
            'PostgreSQL (Drizzle/Prisma), Firestore/document stores, Redis caching, read replicas, partitioning/sharding, and WAL replication.',
          tradeOffsAndPitfalls:
            'Unindexed `LIKE %term%` full-table scans, missing foreign-key/composite indexes, read-modify-write races without transactions, and lock-heavy migrations.',
          keywords: ['database engineering', 'postgresql', 'sql', 'mvcc', 'acid', 'indexing', 'firestore', 'redis', 'query plan'],
        },
        {
          id: 'cloud-computing',
          name: 'Cloud Computing',
          coreMechanics:
            'Orchestrating elastic compute, managed storage, IAM least-privilege boundaries, VPC networking, serverless scale-to-zero, and cost/reliability budgets.',
          keyArchitectures:
            'GCP Cloud Run / AWS ECS / Kubernetes, Cloud SQL, object storage + CDN, IAM/OIDC workload identity, and Infrastructure as Code (Terraform).',
          tradeOffsAndPitfalls:
            'Egress/idle-instance surprise bills, overly permissive wildcard IAM roles, and serverless cold-start latency on heavy runtimes.',
          keywords: ['cloud computing', 'cloud run', 'kubernetes', 'serverless', 'terraform', 'iam', 'cdn', 'gcp', 'aws'],
        },
        {
          id: 'distributed-computing',
          name: 'Distributed Computing',
          coreMechanics:
            'Coordinating partial-failure-prone nodes over asynchronous networks under CAP/PACELC trade-offs, consensus, logical clocks, and eventual consistency.',
          keyArchitectures:
            'Raft/Paxos consensus, Lamport/vector clocks, two-phase commit vs Saga patterns, consistent hashing, gossip protocols, and CRDTs.',
          tradeOffsAndPitfalls:
            'Assuming network latency is zero or clocks are synchronized (split-brain bugs, zombie writers without fencing tokens).',
          keywords: ['distributed computing', 'cap theorem', 'raft', 'consensus', 'crdt', 'saga', 'consistent hashing', 'split brain'],
        },
        {
          id: 'parallel-computing',
          name: 'Parallel Computing',
          coreMechanics:
            'Maximizing speedup within Amdahl/Gustafson bounds via SIMD vectorization, SIMT GPU warps, lock-free atomics, and minimizing synchronization contention.',
          keyArchitectures:
            'CUDA/Triton GPU kernels, shared-memory thread pools, work-stealing schedulers, ring-allreduce collectives, and actor/CSP channels.',
          tradeOffsAndPitfalls:
            'False sharing across CPU cache lines, data races/deadlocks from lock ordering inversion, and PCIe/memory bandwidth starvation.',
          keywords: ['parallel computing', 'cuda', 'simd', 'gpu', 'concurrency', 'deadlock', 'amdahl', 'lock-free'],
        },
        {
          id: 'edge-computing',
          name: 'Edge Computing',
          coreMechanics:
            'Running ultra-low-latency inference, routing, and state close to users or physical sensors under tight RAM, compute, and intermittent connectivity.',
          keyArchitectures:
            'CDN edge workers (V8 isolates/Wasm), WebGPU/ONNX quantized local models, MQTT/IoT telemetry gateways, and conflict-free local-first sync.',
          tradeOffsAndPitfalls:
            'Distributed edge state consistency lag and cold-edge memory ceilings forcing aggressive bundle/model pruning.',
          keywords: ['edge computing', 'wasm', 'cdn worker', 'iot', 'local-first', 'webgpu', 'low latency'],
        },
        {
          id: 'quantum-computing',
          name: 'Quantum Computing',
          coreMechanics:
            'Manipulating qubit superposition, entanglement, unitary gate interference, and measurement collapse across quantum circuits and error-corrected codes.',
          keyArchitectures:
            'QFT/Shor & Grover amplitude amplification, VQE/QAOA variational circuits, surface-code QEC, and superconducting/trapped-ion/photonic hardware.',
          tradeOffsAndPitfalls:
            'Decoherence/gate noise limiting NISQ circuit depth, barren plateaus in variational ansatze, and mistaking hype for universal speedup.',
          keywords: ['quantum computing', 'qubit', 'entanglement', 'grover', 'shor', 'quantum error correction', 'nisq'],
        },
        {
          id: 'operating-systems',
          name: 'Operating Systems',
          coreMechanics:
            'Virtualizing CPU, memory, and I/O safely via kernel/user privilege rings, preemptive scheduling, virtual paging/TLBs, and POSIX synchronization.',
          keyArchitectures:
            'Virtual memory page tables, CFS/EEVDF schedulers, epoll/`io_uring` async I/O, cgroups/namespaces (containers), and copy-on-write forks.',
          tradeOffsAndPitfalls:
            'Page thrashing under memory overcommit, context-switch overhead on over-threaded workloads, and file-descriptor/zombie-process leaks.',
          keywords: ['operating systems', 'kernel', 'virtual memory', 'scheduler', 'io_uring', 'epoll', 'cgroups', 'namespaces'],
        },
        {
          id: 'compiler-design',
          name: 'Compiler Design',
          coreMechanics:
            'Translating high-level source to verified machine/IR code through lexing, parsing, semantic type-checking, SSA optimization passes, and register allocation.',
          keyArchitectures:
            'Recursive-descent/Pratt parsers, Hindley-Milner/bidirectional type inference, LLVM/MLIR SSA IR, graph-coloring register allocation, and JITs.',
          tradeOffsAndPitfalls:
            'Undefined-behavior optimizations breaking naive assumptions, exponential parser backtracking, and JIT warmup vs peak throughput.',
          keywords: ['compiler design', 'ast', 'llvm', 'ssa', 'type inference', 'parser', 'jit', 'register allocation'],
        },
        {
          id: 'computer-architecture',
          name: 'Computer Architecture',
          coreMechanics:
            'Translating instruction sets into high-throughput silicon pipelines via out-of-order execution, branch prediction, cache coherence, and SIMD/tensor units.',
          keyArchitectures:
            'RISC-V / ARM64 / x86-64 ISAs, L1/L2/L3 MESI cache hierarchies, superscalar OoO pipelines, HBM memory, and systolic tensor cores.',
          tradeOffsAndPitfalls:
            'Memory-wall latency dominating ALU speed, branch-misprediction pipeline flushes, and speculative side-channel leaks (Spectre/Meltdown).',
          keywords: ['computer architecture', 'cpu cache', 'risc-v', 'branch prediction', 'pipeline', 'tensor core', 'hbm'],
        },
        {
          id: 'devops',
          name: 'DevOps',
          coreMechanics:
            'Automating reliable build, test, deployment, rollback, secrets hygiene, and production incident recovery with minimal manual toil.',
          keyArchitectures:
            'Docker multi-stage builds, GitHub Actions CI/CD, blue-green/canary rollouts, OpenTelemetry metrics/traces, and automated health checks.',
          tradeOffsAndPitfalls:
            'Leaking secrets in build layers/logs, deploying unpinned mutable `:latest` tags, and shipping alerts nobody acts on (alert fatigue).',
          keywords: ['devops', 'ci/cd', 'docker', 'canary deployment', 'opentelemetry', 'infrastructure as code', 'rollback'],
        },
        {
          id: 'software-testing',
          name: 'Software Testing',
          coreMechanics:
            'Verifying invariants, boundary inputs, concurrency races, and user journeys across unit, integration, contract, property-based, and E2E layers.',
          keyArchitectures:
            'Testing pyramid/trophy, property-based fuzzing, Playwright/Vitest assertions, deterministic clock/network mocks, and mutation coverage.',
          tradeOffsAndPitfalls:
            'Over-mocking internals so tests pass while real integrations break, and flaky async E2E suites eroded by arbitrary `sleep()` calls.',
          keywords: ['software testing', 'unit test', 'integration test', 'e2e', 'playwright', 'fuzzing', 'property-based'],
        },
        {
          id: 'reverse-engineering',
          name: 'Reverse Engineering',
          coreMechanics:
            'Reconstructing architecture, protocols, binary control flow, and hidden behavior from compiled binaries, network captures, or undocumented systems.',
          keyArchitectures:
            'Static disassembly/decompilation (Ghidra/IDA/Binary Ninja), dynamic tracing/debugging (strace/ltrace/Frida/GDB), and protocol/AST analysis.',
          tradeOffsAndPitfalls:
            'Misreading compiler-inlined/obfuscated control flow without dynamic verification; strictly respecting authorization and legal boundaries.',
          keywords: ['reverse engineering', 'ghidra', 'disassembly', 'decompiler', 'binary analysis', 'strace', 'protocol analysis'],
        },
        {
          id: 'version-control',
          name: 'Version Control',
          coreMechanics:
            'Tracking immutable content-addressed history DAGs, branching, three-way merging, rebasing, bisecting regressions, and signed provenance.',
          keyArchitectures:
            'Git object model (blobs, trees, commits), trunk-based development, feature flags, `git bisect`, and GPG/SSH commit signing.',
          tradeOffsAndPitfalls:
            'Force-pushing shared history (`--force` vs `--force-with-lease`), long-lived stale branches causing merge hell, and committing `.env` secrets.',
          keywords: ['version control', 'git', 'rebase', 'merge conflict', 'git bisect', 'trunk-based', 'dag history'],
        },
        {
          id: 'system-architecture',
          name: 'System Architecture',
          coreMechanics:
            'Structuring end-to-end systems around throughput, tail-latency ($p99$), availability, failure domains, data gravity, and evolutionary simplicity.',
          keyArchitectures:
            'Load balancers, CQRS/event sourcing, multi-tier caching + invalidation, bulkheads, graceful degradation, and capacity estimation.',
          tradeOffsAndPitfalls:
            'Designing for hypothetical 10M-QPS scale on day one while neglecting single points of failure, cache stampedes, or data backup/restore drills.',
          keywords: ['system architecture', 'system design', 'p99 latency', 'bulkhead', 'cache invalidation', 'cqrs', 'scalability'],
        },
      ],
    },
    {
      partNumber: 6,
      title: 'Data Science & Information Systems',
      pillar: 'SCIENCE',
      summary:
        'End-to-end data science, statistical and predictive/prescriptive modelling, large-scale data pipelines and management, visualisation and BI, semantic knowledge representation/graphs/ontologies, retrieval architecture, governance, provenance, and information security.',
      entries: [
        {
          id: 'data-science',
          name: 'Data Science',
          coreMechanics:
            'Synthesizing statistical inference, algorithmic computation, domain hypotheses, and reproducible experimentation to convert noisy raw data into validated decisions.',
          keyArchitectures:
            'Reproducible notebooks/pipelines, exploratory distributions, counterfactual evaluation, leakage-free validation splits, and decision metrics aligned to real utility.',
          tradeOffsAndPitfalls:
            'Target leakage from post-outcome features, optimizing AUC when operational profit depends on calibrated thresholds, and non-reproducible ad-hoc scripts.',
          keywords: ['data science', 'data scientist', 'eda', 'exploratory analysis', 'feature store', 'experimentation'],
        },
        {
          id: 'data-analytics',
          name: 'Data Analytics',
          coreMechanics:
            'Measuring cohorts, funnels, retention, variance, and driver decomposition across clean event streams to explain why metrics moved.',
          keyArchitectures:
            'Cohort tables, funnel attribution, SQL window functions, anomaly baselines, and dimensional drill-down models.',
          tradeOffsAndPitfalls:
            'Confusing correlation with causal lift, Simpson’s paradox in aggregated averages, and survivorship bias when filtering only active users.',
          keywords: ['data analytics', 'cohort', 'funnel', 'retention', 'churn', 'metric', 'kpi analysis'],
        },
        {
          id: 'big-data',
          name: 'Big Data',
          coreMechanics:
            'Processing petabyte-scale volumes, high-velocity streams, and heterogeneous schemas via partitioned columnar storage and distributed shuffle execution.',
          keyArchitectures:
            'Apache Spark, Flink, Kafka event logs, Parquet/ORC columnar formats, and Iceberg/Delta Lake open table formats.',
          tradeOffsAndPitfalls:
            'Spinning up heavy distributed clusters for gigabyte datasets that fit in DuckDB/Polars on one machine, and small-file explosion destroying metadata scans.',
          keywords: ['big data', 'spark', 'kafka', 'flink', 'parquet', 'iceberg', 'lakehouse', 'petabyte'],
        },
        {
          id: 'data-mining',
          name: 'Data Mining',
          coreMechanics:
            'Discovering non-obvious frequent itemsets, association rules, sequential motifs, clusters, and structural outliers across large observational repositories.',
          keyArchitectures:
            'FP-Growth/Apriori association mining, HDBSCAN/spectral clustering, Isolation Forests, and locality-sensitive hashing (LSH).',
          tradeOffsAndPitfalls:
            'Multiple-testing false discoveries ("p-hacking" at scale) without holdout replication or domain plausibility checks.',
          keywords: ['data mining', 'association rules', 'frequent itemset', 'clustering', 'anomaly detection', 'pattern mining'],
        },
        {
          id: 'data-engineering',
          name: 'Data Engineering',
          coreMechanics:
            'Building idempotent, schema-validated ingestion, transformation, CDC, and orchestration pipelines with strict freshness, lineage, and cost SLAs.',
          keyArchitectures:
            'ELT with dbt, Change Data Capture (Debezium), Dagster/Airflow DAGs, dead-letter queues, backfill partitions, and medallion layers.',
          tradeOffsAndPitfalls:
            'Non-idempotent jobs duplicating records on retry, silent schema drift upstream, and unmonitored warehouse compute runaway.',
          keywords: ['data engineering', 'etl', 'elt', 'dbt', 'airflow', 'dagster', 'cdc', 'data pipeline'],
        },
        {
          id: 'data-visualisation',
          name: 'Data Visualisation',
          coreMechanics:
            'Mapping quantitative dimensions onto pre-attentive visual channels (position, length, hue, small multiples) to reveal distributions and uncertainty honestly.',
          keyArchitectures:
            'Grammar of Graphics, Vega-Lite, D3, ECharts/Recharts, Tufte small multiples, and error-band/violin uncertainty encodings.',
          tradeOffsAndPitfalls:
            'Truncated bar-chart baselines exaggerating tiny differences, rainbow colormaps distorting perception, and cluttered dual-axis charts.',
          keywords: ['data visualisation', 'data visualization', 'chart', 'plot', 'vega', 'd3', 'heatmap', 'dashboard chart'],
        },
        {
          id: 'statistical-modelling',
          name: 'Statistical Modelling',
          coreMechanics:
            'Formulating parametric, generalized linear, hierarchical, and survival models with explicit error distributions, regularization, and uncertainty intervals.',
          keyArchitectures:
            'GLMs, mixed-effects hierarchical models, Cox proportional hazards, quantile regression, splines/GAMs, and MCMC/HMC posterior checks.',
          tradeOffsAndPitfalls:
            'Ignoring heteroscedasticity, multicollinearity inflating coefficients, or interpreting wide observational fits without residual diagnostics.',
          keywords: ['statistical modelling', 'statistical modeling', 'glm', 'hierarchical model', 'regression', 'survival analysis'],
        },
        {
          id: 'predictive-modelling',
          name: 'Predictive Modelling',
          coreMechanics:
            'Training time-aware out-of-sample predictors with proper probability calibration, drift monitoring, and asymmetric cost scoring.',
          keyArchitectures:
            'Rolling-origin time-series cross-validation, calibrated tree ensembles, conformal prediction intervals, and shadow deployment scoring.',
          tradeOffsAndPitfalls:
            'Random K-fold splitting leaking future time-series correlations, and evaluating models without calibrating predicted probabilities.',
          keywords: ['predictive modelling', 'predictive modeling', 'forecasting', 'calibration', 'conformal prediction', 'holdout'],
        },
        {
          id: 'prescriptive-analytics',
          name: 'Prescriptive Analytics',
          coreMechanics:
            'Coupling predictive uncertainty estimates with constrained mathematical optimization and policy simulation to recommend optimal next actions.',
          keyArchitectures:
            'Predict-then-optimize pipelines, stochastic programming, multi-period inventory/routing policies, and bandit contextual policies.',
          tradeOffsAndPitfalls:
            'Optimizing deterministic point predictions while ignoring variance/tail risk, creating brittle plans that break under minor demand shifts.',
          keywords: ['prescriptive analytics', 'decision optimization', 'what-if policy', 'stochastic optimization', 'recommended action'],
        },
        {
          id: 'business-intelligence',
          name: 'Business Intelligence',
          coreMechanics:
            'Standardizing governed metric definitions in semantic layers so executive dashboards, operational reports, and self-serve exploration stay consistent.',
          keyArchitectures:
            'Star/snowflake dimensional schemas, slowly changing dimensions (SCD Type 2), semantic metric layers, and row-level security.',
          tradeOffsAndPitfalls:
            'Conflicting revenue/active-user definitions across teams ("metric sprawl") and bloated dashboards packed with vanity counters instead of actionable KPIs.',
          keywords: ['business intelligence', 'bi dashboard', 'star schema', 'kpi', 'semantic layer', 'scd type 2'],
        },
        {
          id: 'knowledge-graphs',
          name: 'Knowledge Graphs',
          coreMechanics:
            'Encoding entities, typed relations, temporal validity, and provenance metadata as traversable multi-relational graphs for multi-hop reasoning.',
          keyArchitectures:
            'Property graphs (Neo4j/Cypher), RDF/SPARQL triple stores, entity resolution pipelines, and GraphRAG hybrid vector + subgraph retrieval.',
          tradeOffsAndPitfalls:
            'Allowing noisy duplicate entity extractions to fracture graph connectivity, and unbounded multi-hop traversals exploding query latency.',
          keywords: ['knowledge graph', 'graphrag', 'neo4j', 'cypher', 'rdf', 'sparql', 'entity resolution'],
        },
        {
          id: 'knowledge-representation',
          name: 'Knowledge Representation',
          coreMechanics:
            'Formalizing concepts, roles, defaults, constraints, and inference rules so machines can verify consistency and derive implicit consequences.',
          keyArchitectures:
            'Description logics, semantic frames, Horn clauses/Datalog, typed schemas, and neuro-symbolic constraint grounding.',
          tradeOffsAndPitfalls:
            'Over-expressive logics crossing into undecidability, and brittle closed-world rules colliding with open-world real-world exceptions.',
          keywords: ['knowledge representation', 'symbolic logic', 'description logic', 'datalog', 'semantic frames'],
        },
        {
          id: 'ontology-engineering',
          name: 'Ontology Engineering',
          coreMechanics:
            'Designing controlled vocabularies, class taxonomies, disjointness axioms, and relation domains/ranges with rigorous versioning and alignment.',
          keyArchitectures:
            'OWL 2 profiles, SKOS taxonomies, SHACL shape validation, and upper/domain ontology crosswalks.',
          tradeOffsAndPitfalls:
            'Conflating `is-a` inheritance with `part-of` meronymy, and rigid single-hierarchy taxonomies unable to model cross-cutting facets.',
          keywords: ['ontology engineering', 'taxonomy', 'owl', 'skos', 'shacl', 'controlled vocabulary', 'class hierarchy'],
        },
        {
          id: 'data-modelling',
          name: 'Data Modelling',
          coreMechanics:
            'Translating domain invariants into conceptual, logical, and physical schemas balancing normalization, read/write access patterns, and evolution.',
          keyArchitectures:
            'Entity-Relationship modelling, 3NF transactional cores, Data Vault 2.0, dimensional marts, and schema-versioned contracts.',
          tradeOffsAndPitfalls:
            'Treating production relational tables as schemaless JSON dumps or normalizing ultra-hot read paths into excessive runtime joins.',
          keywords: ['data modelling', 'data modeling', 'erd', '3nf', 'data vault', 'logical schema', 'physical schema'],
        },
        {
          id: 'database-management',
          name: 'Database Management',
          coreMechanics:
            'Operating database engines reliably through connection pooling, vacuum/compaction maintenance, backup PITR drills, failover, and capacity tuning.',
          keyArchitectures:
            'PgBouncer pooling, Point-in-Time Recovery (PITR) WAL archiving, HA primary-replica failover, buffer-pool sizing, and slow-query governance.',
          tradeOffsAndPitfalls:
            'Never testing backup restores until an outage strikes, connection-storm saturation under traffic spikes, and transaction ID wraparound neglect.',
          keywords: ['database management', 'dba', 'pitr', 'backup restore', 'connection pool', 'pgbouncer', 'failover'],
        },
        {
          id: 'information-architecture',
          name: 'Information Architecture',
          coreMechanics:
            'Organizing content hierarchies, navigation mental models, labeling systems, and progressive disclosure so users locate answers with minimal friction.',
          keyArchitectures:
            'Faceted classification, card sorting, hub-and-spoke navigation, canonical URL taxonomy, and scannable structural templates.',
          tradeOffsAndPitfalls:
            'Mirroring internal company org-charts instead of user tasks, creating orphan pages, and burying critical paths four clicks deep.',
          keywords: ['information architecture', 'ia', 'navigation hierarchy', 'faceted search', 'taxonomy ux', 'site structure'],
        },
        {
          id: 'information-retrieval-systems',
          name: 'Information Retrieval',
          coreMechanics:
            'Scoring relevance via inverted lexical indexes (BM25), dense bi-encoder retrieval, reciprocal rank fusion, and cross-encoder reranking measured by NDCG/MRR.',
          keyArchitectures:
            'BM25 + dense hybrid indexes, HNSW/IVF-PQ approximate nearest neighbors, metadata pre-filtering, and late-interaction rerankers.',
          tradeOffsAndPitfalls:
            'Pure semantic search failing on exact SKU/error codes/acronyms, and evaluating retrieval solely on top-1 accuracy without recall@k coverage.',
          keywords: ['information retrieval', 'bm25', 'ndcg', 'mrr', 'hnsw', 'hybrid search', 'reranking', 'recall@k'],
        },
        {
          id: 'data-governance',
          name: 'Data Governance',
          coreMechanics:
            'Enforcing ownership, data quality contracts, PII classification, retention policies, and regulatory compliance (GDPR/HIPAA/SOC 2) across the lifecycle.',
          keyArchitectures:
            'Data catalogs, automated schema/freshness assertions, RBAC/ABAC policy engines, dynamic column masking, and retention TTL enforcement.',
          tradeOffsAndPitfalls:
            'Treating governance as manual PDF bureaucracy rather than automated CI/CD data contracts and access guardrails.',
          keywords: ['data governance', 'gdpr', 'pii masking', 'data catalog', 'data contract', 'retention policy', 'compliance'],
        },
        {
          id: 'data-provenance',
          name: 'Data Provenance',
          coreMechanics:
            'Capturing cryptographic hashes, transformation versions, column-level lineage DAGs, and timestamps to verify exactly where every number originated.',
          keyArchitectures:
            'OpenLineage/W3C PROV-O lineage graphs, immutable audit logs, content-addressed dataset snapshots, and deterministic pipeline hashes.',
          tradeOffsAndPitfalls:
            'Overwriting raw source tables in place without snapshot history, making audit reconstruction or ML regression debugging impossible.',
          keywords: ['data provenance', 'data lineage', 'openlineage', 'prov-o', 'audit trail', 'dataset versioning'],
        },
        {
          id: 'information-security',
          name: 'Information Security',
          coreMechanics:
            'Protecting confidentiality, integrity, and availability via defense-in-depth, least-privilege IAM, zero-trust boundaries, encryption at rest/transit, and threat modelling.',
          keyArchitectures:
            'STRIDE threat models, mTLS/OAuth2/OIDC, KMS envelope encryption, parameterized queries, CSP/CSRF defenses, and incident-response telemetry.',
          tradeOffsAndPitfalls:
            'Security-by-obscurity, over-privileged wildcard service accounts, unrotated long-lived secrets, and missing audit logs during incident triage.',
          keywords: ['information security', 'infosec', 'cybersecurity', 'least privilege', 'zero trust', 'threat model', 'kms', 'encryption'],
        },
      ],
    },
    {
      partNumber: 7,
      title: 'Cybersecurity & Digital Investigation',
      pillar: 'ENGINEERING',
      summary:
        'Defensive cybersecurity, network/application/cloud hardening, IAM and encryption, privacy engineering, security auditing, vulnerability assessment, authorized penetration testing and ethical hacking, threat intelligence, incident response, digital forensics, malware analysis, blockchain forensics, fraud detection, digital evidence analysis, security architecture, and quantitative risk assessment.',
      entries: [
        {
          id: 'cybersecurity',
          name: 'Cybersecurity',
          coreMechanics:
            'Protecting digital systems across confidentiality, integrity, availability, and accountability ($CIA + Non-Repudiation$) via defense-in-depth, zero-trust verification, continuous telemetry, and blast-radius minimization.',
          keyArchitectures:
            'Layered preventive/detective/corrective controls, zero-trust network access (ZTNA), EDR/SIEM/SOAR pipelines, and NIST CSF / MITRE ATT&CK control mapping.',
          tradeOffsAndPitfalls:
            'Alert fatigue from untuned signatures, chasing compliance checklists while leaving identity/lateral-movement paths open, and security friction causing shadow IT workarounds.',
          keywords: ['cybersecurity', 'cyber defense', 'nist csf', 'mitre att&ck', 'defense in depth', 'siem', 'edr'],
        },
        {
          id: 'network-security',
          name: 'Network Security',
          coreMechanics:
            'Securing packet flows, routing planes, and transport sessions via micro-segmentation, mutual authentication, encrypted tunnels, BGP/DNS integrity, and stateful/anomaly inspection.',
          keyArchitectures:
            'Zero-trust micro-segmentation, mTLS service meshes, WireGuard/IPsec VPNs, WAF/DDoS scrubbing proxies, DNSSEC, and IDS/IPS (Suricata/Zeek).',
          tradeOffsAndPitfalls:
            'Trusting flat internal LAN/VPC CIDR ranges after perimeter breach, broken TLS certificate validation, and middlebox TLS inspection weakening cipher suites.',
          keywords: ['network security', 'firewall', 'micro-segmentation', 'mtls', 'ids', 'ips', 'zeek', 'wireguard', 'ddos', 'waf'],
        },
        {
          id: 'application-security',
          name: 'Application Security',
          coreMechanics:
            'Eliminating code- and design-level weaknesses across input boundaries, serialization, authz checks, state transitions, and dependency graphs through secure-by-construction engineering and SDLC gates.',
          keyArchitectures:
            'OWASP ASVS verification, parameterized queries, context-aware output encoding, CSP/CORS/SameSite hardening, SAST/DAST/SCA/SBOM pipelines, and SSRF allowlisting.',
          tradeOffsAndPitfalls:
            'Relying on WAF regex filters instead of parameterized DB/DOM APIs, checking auth in middleware while missing object-level ownership (BOLA/IDOR) in handlers.',
          keywords: ['application security', 'appsec', 'owasp', 'xss', 'sql injection', 'idor', 'ssrf', 'sast', 'dast', 'sbom', 'csrf'],
        },
        {
          id: 'cloud-security',
          name: 'Cloud Security',
          coreMechanics:
            'Governing ephemeral infrastructure, IAM federation, container/serverless isolation, control-plane APIs, and cross-tenant boundaries across AWS, GCP, Azure, and Kubernetes.',
          keyArchitectures:
            'Workload identity federation (OIDC/IRSA), CSPM/CNAPP guardrails, KMS envelope encryption, VPC service controls, IMDSv2 enforcement, and read-only distroless containers.',
          tradeOffsAndPitfalls:
            'Wildcard IAM policies (`*:*`), SSRF reaching cloud metadata endpoints (`169.254.169.254`), public storage buckets, and unpinned mutable container tags (`latest`).',
          keywords: ['cloud security', 'cspm', 'cnapp', 'iam federation', 'kubernetes security', 'imdsv2', 'vpc security', 'serverless security'],
        },
        {
          id: 'digital-forensics',
          name: 'Digital Forensics',
          coreMechanics:
            'Acquiring, preserving, and reconstructing volatile memory, filesystems, OS artifacts, and event timelines bit-for-bit using write-blocking and cryptographic verification without mutating source media.',
          keyArchitectures:
            'Order-of-volatility capture (RAM -> network -> disk), E01/AFF4 forensic images, SHA-256 chain-of-custody hashing, MFT/$UsnJrnl, browser/registry/plist/WAL carving, and Volatility3 memory forensics.',
          tradeOffsAndPitfalls:
            'Rebooting or running live antivirus cleanup before RAM capture (destroying volatile keys/injected payloads), and broken timestamp normalization across UTC/local timezones.',
          keywords: ['digital forensics', 'dfir', 'memory forensics', 'volatility', 'disk image', 'timeline reconstruction', 'write blocker'],
        },
        {
          id: 'malware-analysis',
          name: 'Malware Analysis',
          coreMechanics:
            'Safely determining binary capabilities, persistence mechanisms, anti-analysis tricks, C2 protocols, and indicators of compromise inside air-gapped instrumentation environments.',
          keyArchitectures:
            'Isolated sandbox detonation (non-routed fake-DNS/INetSim), static disassembly/decompilation (Ghidra/IDA), API/syscall tracing, YARA rule authoring, and unpacked memory dumping.',
          tradeOffsAndPitfalls:
            'Executing samples outside strictly isolated snapshots, missing sleeper/VM-aware evasion triggers during short dynamic runs, and brittle hash-only IOCs vs behavioral YARA rules.',
          keywords: ['malware analysis', 'reverse engineering', 'yara', 'ioc', 'sandbox detonation', 'c2', 'ghidra', 'ransomware', 'static dynamic analysis'],
        },
        {
          id: 'vulnerability-assessment',
          name: 'Vulnerability Assessment',
          coreMechanics:
            'Continuously discovering software, configuration, and architectural exposures, normalizing severity against reachability, exploitability, and asset criticality ($CVSS + EPSS + KEV$).',
          keyArchitectures:
            'Authenticated host/container/cloud scanners, SBOM dependency graph matching (OSV/NVD), EPSS/CISA KEV prioritization, and SLA-tracked remediation workflows.',
          tradeOffsAndPitfalls:
            'Treating raw CVSS base scores as equal priority across unreachable vs internet-facing RCEs, and scanning only default ports with unauthenticated probes.',
          keywords: ['vulnerability assessment', 'cve', 'cvss', 'epss', 'cisa kev', 'vulnerability management', 'patching', 'exposure'],
        },
        {
          id: 'penetration-testing',
          name: 'Penetration Testing',
          coreMechanics:
            'Conducting strictly authorized, rules-of-engagement-governed adversarial simulations to validate whether chained vulnerabilities actually breach crown-jewel assets or bypass monitoring.',
          keyArchitectures:
            'PTES / OWASP WSTG methodology, threat-led attack path chaining, purple-team detection validation, proof-of-concept minimization, and reproducible remediation reports.',
          tradeOffsAndPitfalls:
            'Automated scanner runs mislabeled as pentests, testing outside written scope/authorization, and failing to pair findings with concrete detection and fix verification.',
          keywords: ['penetration testing', 'pentest', 'red team', 'purple team', 'attack path', 'rules of engagement', 'remediation validation'],
        },
        {
          id: 'ethical-hacking',
          name: 'Ethical Hacking',
          coreMechanics:
            'Applying adversarial mindset strictly within written authorization, coordinated vulnerability disclosure, and defensive safety boundaries to uncover systemic flaws before malicious actors exploit them.',
          keyArchitectures:
            'Authorized bug bounty / VDP triage, adversarial hypothesis testing, fuzzing harnesses, safe minimal PoCs without destructive persistence or data exfiltration.',
          tradeOffsAndPitfalls:
            'Crossing legal scope boundaries, handling sensitive test data without encryption/deletion guarantees, and reporting theoretical symptoms instead of verifiable root causes.',
          keywords: ['ethical hacking', 'coordinated disclosure', 'bug bounty', 'vdp', 'adversarial mindset', 'authorized security testing'],
        },
        {
          id: 'threat-intelligence',
          name: 'Threat Intelligence',
          coreMechanics:
            'Transforming raw telemetry, adversary TTPs, and breach reporting into actionable strategic, operational, and tactical intelligence aligned to the Diamond Model and Pyramid of Pain.',
          keyArchitectures:
            'STIX 2.1 / TAXII feeds, MISP sharing platforms, MITRE ATT&CK TTP clustering, adversary infrastructure pivoting, and detection-engineering hypothesis generation.',
          tradeOffsAndPitfalls:
            'Ingesting noisy IP/domain blocklists that cause false-positive outages while failing to operationalize higher-leverage TTP behavioral detections.',
          keywords: ['threat intelligence', 'cti', 'stix', 'taxii', 'misp', 'diamond model', 'pyramid of pain', 'ttps', 'indicators of compromise'],
        },
        {
          id: 'incident-response',
          name: 'Incident Response',
          coreMechanics:
            'Executing rapid preparation, detection, containment, eradication, recovery, and post-incident lessons learned (NIST SP 800-61) under strict time and blast-radius pressure.',
          keyArchitectures:
            'Pre-staged IR runbooks, identity/session revocation + network isolation playbooks, clean-room rebuild pipelines, immutable out-of-band backups, and blameless postmortems.',
          tradeOffsAndPitfalls:
            'Prematurely notifying attackers or wiping compromised hosts before scoping attacker persistence (leaving backdoored OAuth/SSH keys behind during "recovery").',
          keywords: ['incident response', 'ir', 'containment', 'eradication', 'ransomware recovery', 'playbooks', 'postmortem', 'nist 800-61'],
        },
        {
          id: 'identity-management',
          name: 'Identity Management',
          coreMechanics:
            'Establishing verifiable human and workload identities through phishing-resistant authentication, short-lived cryptographic credentials, least-privilege RBAC/ABAC, and continuous lifecycle deprovisioning.',
          keyArchitectures:
            'Passkeys/FIDO2/WebAuthn, OIDC + OAuth 2.1 with PKCE, SAML SSO, SCIM automated provisioning, PAM just-in-time (JIT) elevation, and SPIFFE/SPIRE workload identity.',
          tradeOffsAndPitfalls:
            'SMS/push-fatigue MFA vulnerable to adversary-in-the-middle proxies, orphaned ex-employee tokens, long-lived static API keys, and JWT signature/audience validation bugs.',
          keywords: ['identity management', 'iam', 'sso', 'oidc', 'oauth2', 'pkce', 'fido2', 'passkeys', 'scim', 'pam', 'rbac', 'abac'],
        },
        {
          id: 'encryption',
          name: 'Encryption',
          coreMechanics:
            'Enforcing confidentiality, authenticity, and key lifecycle safety via authenticated encryption ($AEAD$), modern asymmetric/key-exchange primitives, forward secrecy, and HSM/KMS key separation.',
          keyArchitectures:
            'AES-256-GCM / ChaCha20-Poly1305 AEAD, TLS 1.3 (X25519 + ML-KEM hybrid PQ readiness), Ed25519 signatures, Argon2id password hashing, and envelope KMS encryption.',
          tradeOffsAndPitfalls:
            'Rolling bespoke cryptography, reusing GCM/ChaCha nonces (catastrophic keystream leakage), unauthenticated CBC padding oracles, and storing keys alongside ciphertext.',
          keywords: ['encryption', 'aes-gcm', 'chacha20', 'tls 1.3', 'aead', 'argon2id', 'kms', 'hsm', 'key rotation', 'post-quantum'],
        },
        {
          id: 'privacy-engineering',
          name: 'Privacy Engineering',
          coreMechanics:
            'Embedding data minimization, purpose limitation, unlinkability, and formal mathematical privacy guarantees directly into schemas, pipelines, and telemetry architecture.',
          keyArchitectures:
            'Schema-level PII tokenization/pseudonymization, differential privacy ($\varepsilon$-DP), k-anonymity/l-diversity checks, client-side encryption, and automated DSAR/TTL deletion.',
          tradeOffsAndPitfalls:
            'Naive "anonymization" defeated by quasi-identifier linkage attacks, logging raw tokens/emails in observability traces, and unbounded data retention expanding breach liability.',
          keywords: ['privacy engineering', 'differential privacy', 'data minimization', 'tokenization', 'pseudonymization', 'dsar', 'gdpr engineering'],
        },
        {
          id: 'security-auditing',
          name: 'Security Auditing',
          coreMechanics:
            'Independently verifying that technical controls, configuration baselines, access boundaries, and operational logs actually enforce stated security policies and regulatory evidence standards.',
          keyArchitectures:
            'Compliance-as-code assertions, immutable append-only audit logs, separation-of-duties verification, SOC 2 / ISO 27001 / PCI-DSS evidence automation, and IAM access reviews.',
          tradeOffsAndPitfalls:
            'Point-in-time screenshot audits that drift days later, missing log integrity verification, and conflating audit pass status with resilience against active attackers.',
          keywords: ['security auditing', 'soc 2', 'iso 27001', 'pci-dss', 'compliance as code', 'audit log', 'access review', 'control testing'],
        },
        {
          id: 'blockchain-forensics',
          name: 'Blockchain Forensics',
          coreMechanics:
            'Tracing fund flows across UTXO and account-based ledgers via address clustering heuristics, smart-contract callgraph decoding, cross-chain bridge correlation, and attribution tagging.',
          keyArchitectures:
            'Common-input-ownership & change-address clustering, EVM trace/event-log indexing, MEV/mixer demixing signals, VASP/exchange cluster attribution, and graph taint scoring.',
          tradeOffsAndPitfalls:
            'Over-confidently treating CoinJoin/privacy-pool or shared custodial hot-wallet hops as proof of ownership without corroborating off-chain exchange/network evidence.',
          keywords: ['blockchain forensics', 'on-chain analysis', 'utxo clustering', 'evm trace', 'crypto tracing', 'chainalysis', 'aml'],
        },
        {
          id: 'fraud-detection',
          name: 'Fraud Detection',
          coreMechanics:
            'Identifying adversarial financial, identity, and abuse anomalies in sub-second streaming loops via behavioral velocity, device/graph linkage, calibrated risk scoring, and cost-sensitive thresholds.',
          keyArchitectures:
            'Real-time feature stores + streaming GBDTs/GNNs, device fingerprinting, entity-resolution linkage graphs, human-in-the-loop review queues, and adversarial feedback hardening.',
          tradeOffsAndPitfalls:
            'Label delay/selection bias (never observing fraud on declined transactions), high false-positive friction blocking legitimate customers, and concept drift as fraudsters adapt.',
          keywords: ['fraud detection', 'anomaly detection', 'account takeover', 'atos', 'chargeback', 'device fingerprint', 'velocity check', 'aml'],
        },
        {
          id: 'digital-evidence-analysis',
          name: 'Digital Evidence Analysis',
          coreMechanics:
            'Correlating heterogeneous logs, metadata, artifacts, and cryptographic proofs under strict chain-of-custody, falsifiability, and Daubert-grade scientific reproducibility standards.',
          keyArchitectures:
            'UTC-normalized super-timelines, EXIF/document/email header authentication (DKIM/SPF/DMARC), hash-verified evidence vaults, and alternative-hypothesis testing.',
          tradeOffsAndPitfalls:
            'Confirmation bias cherry-picking timestamps, forged/spoofed client headers treated as ground truth, and clock-skew across distributed servers scrambling causal order.',
          keywords: ['digital evidence', 'chain of custody', 'super timeline', 'dkim', 'exif metadata', 'evidentiary integrity', 'attribution'],
        },
        {
          id: 'security-architecture',
          name: 'Security Architecture',
          coreMechanics:
            'Designing systems whose trust boundaries, capability isolation, default-deny postures, and cryptographic invariants make entire classes of compromise structurally infeasible.',
          keyArchitectures:
            'STRIDE / PASTA threat modeling, privilege-separated worker sandboxes, zero-trust service boundaries, signed artifact supply chains (SLSA/Sigstore), and fail-closed gateways.',
          tradeOffsAndPitfalls:
            'Bolting security proxies onto a monolithic trusted core rather than isolating high-risk parsers, and designing brittle workflows users bypass under operational pressure.',
          keywords: ['security architecture', 'threat modeling', 'stride', 'trust boundary', 'fail closed', 'zero trust', 'slsa', 'sandboxing'],
        },
        {
          id: 'risk-assessment',
          name: 'Risk Assessment',
          coreMechanics:
            'Quantifying threat frequency, control failure probability, and business loss magnitude ($FAIR$, Expected Loss Distribution, tail VaR) to allocate mitigations by risk reduction per dollar.',
          keyArchitectures:
            'FAIR probabilistic Monte Carlo modeling, threat-event-frequency × vulnerability × primary/secondary loss matrices, crown-jewel dependency mapping, and residual risk registers.',
          tradeOffsAndPitfalls:
            'Ordinal red/yellow/green heatmaps that hide tail-risk magnitude, ignoring correlated single-point dependencies (shared IdP/cloud region), and unmaintained risk registers.',
          keywords: ['risk assessment', 'fair model', 'threat frequency', 'loss magnitude', 'residual risk', 'risk register', 'crown jewels', 'monte carlo risk'],
        },
      ],
    },
    {
      partNumber: 8,
      title: 'Image Generation & Visual Creation',
      pillar: 'CREATIVITY',
      summary:
        'Generative visual synthesis and artistic craft—text-to-image and image-to-image workflows, photorealism, portraits, character and fantasy art, anime, cinematic stills, digital painting, concept art, vector and raster illustration, scientific, architectural, and product visualisation, backgrounds, procedural textures, image reconstruction, and authentic visual reference retrieval.',
      entries: [
        {
          id: 'text-to-image-generation',
          name: 'Text-to-Image Generation',
          coreMechanics:
            'Conditioning latent diffusion or flow-matching trajectories on encoded natural-language prompts via cross-attention, classifier-free guidance (CFG), and iterative denoising schedules from Gaussian noise to pixels.',
          keyArchitectures:
            'MMDiT / DiT latent diffusion backbones, T5/CLIP multi-encoder text conditioning, aspect-ratio bucketed VAEs, and Gemini multimodal image generation pipelines.',
          tradeOffsAndPitfalls:
            'Over-long keyword-stuffed prompts diluting focal subject fidelity, excessively high CFG burning contrast/saturation, and spelling/anatomy hallucinations under dense multi-subject scenes.',
          keywords: ['text-to-image', 't2i', 'prompt engineering visual', 'diffusion prompt', 'classifier-free guidance', 'latent diffusion', 'image generation'],
        },
        {
          id: 'image-to-image-generation',
          name: 'Image-to-Image Generation',
          coreMechanics:
            'Transforming an existing source image along controlled structural, chromatic, or semantic axes by noising to an intermediate timestep or injecting explicit reference, mask, edge, and depth conditions.',
          keyArchitectures:
            'SDEdit partial denoising, hard binary mask inpainting/outpainting, IP-Adapter style/subject locking, Canny/depth ControlNet conditioning, and iterative regional visual feedback.',
          tradeOffsAndPitfalls:
            'Denoising strength set too low (ignoring requested edits) or too high (losing subject identity), and visible seam haloes around unfeathered inpaint masks.',
          keywords: ['image-to-image', 'img2img', 'inpainting', 'outpainting', 'mask editing', 'style transfer', 'controlnet', 'reference image'],
        },
        {
          id: 'photorealistic-generation',
          name: 'Photorealistic Generation',
          coreMechanics:
            'Synthesizing physically believable optical capture by specifying true lens focal length, depth of field ($f/1.8$–$f/11$), micro-surface imperfections, physically plausible light falloff ($1/r^2$), and sensor grain.',
          keyArchitectures:
            'PBR-aligned lighting prompts (golden hour, softbox key/fill, bounce light), 35mm/85mm optical framing cues, natural skin/fabric micro-texture descriptors, and raw photographic color grading.',
          tradeOffsAndPitfalls:
            'Overusing hollow buzzwords ("photorealistic 8k hyperdetailed") which trigger plastic airbrushed CGI artifacts instead of genuine optical textures and candid framing.',
          keywords: ['photorealistic', 'photorealism', '85mm lens', 'bokeh', 'natural lighting', 'pbr', 'camera raw', 'lifelike photo'],
        },
        {
          id: 'portrait-generation',
          name: 'Portrait Generation',
          coreMechanics:
            'Rendering expressive human likenesses through anatomical cranial proportion, catchlight placement in the iris, subsurface skin scattering, natural asymmetry, and calibrated focal compression (50mm–135mm).',
          keyArchitectures:
            'Rembrandt/butterfly/split portrait lighting rigs, medium close-up & headshot framing ratios (`3:4`, `4:5`), natural eye-line alignment, and authentic hair-strand / pore separation.',
          tradeOffsAndPitfalls:
            'Uncanny dead-eyed symmetry, plastic wax skin lacking pores or peach fuzz, hand-to-face intersection artifacts, and wide-angle lens facial distortion.',
          keywords: ['portrait generation', 'headshot', 'rembrandt lighting', 'catchlights', 'editorial portrait', 'facial proportions'],
        },
        {
          id: 'character-generation',
          name: 'Character Generation',
          coreMechanics:
            'Constructing memorable, silhouette-readable characters whose posture, costume wear, color triad, props, and expression immediately communicate personality and backstory.',
          keyArchitectures:
            'Three-view character turnaround sheets (front/side/back), 60-30-10 silhouette-first palette hierarchy, costume material callouts, and consistent visual identity anchors.',
          tradeOffsAndPitfalls:
            'Over-accessorized cluttered silhouettes that blur at thumbnail scale, and drifting eye/hair/emblem details across sequential poses without sheet anchors.',
          keywords: ['character generation', 'character design', 'character sheet', 'turnaround', 'silhouette', 'avatar', 'mascot design'],
        },
        {
          id: 'fantasy-art-generation',
          name: 'Fantasy Art Generation',
          coreMechanics:
            'Blending grounded physical believability (fabric weight, weathered bronze, atmospheric haze, biome ecology) with speculative worldbuilding, mythical creatures, and luminous magic effects.',
          keyArchitectures:
            'Oil-on-canvas / matte-painting painterly rendering, volumetric god-rays, creature anatomy rooted in comparative zoology, and arcane light-source interplay on armor/stone.',
          tradeOffsAndPitfalls:
            'Generic neon glow drowning structural anatomy and value contrast, and impractical decorative armor lacking believable articulation.',
          keywords: ['fantasy art', 'mythical creature', 'worldbuilding art', 'dark fantasy', 'epic fantasy', 'enchanted environment'],
        },
        {
          id: 'anime-generation',
          name: 'Anime Generation',
          coreMechanics:
            'Translating stylized Japanese animation conventions—expressive eye highlights, crisp cel-shaded two-tone shadow terminators, dynamic line-weight hierarchy, and painted atmospheric backgrounds.',
          keyArchitectures:
            'Clean line-art + cel-shading pipelines, anime key-visual framing (`16:9` / `2:3`), Makoto Shinkai / Ufotable lighting idioms, screentone accents, and expressive action motion smears.',
          tradeOffsAndPitfalls:
            'Muddy photorealistic shading colliding awkwardly with flat 2D facial features ("semi-real uncanny valley"), and inconsistent line thickness between foreground characters and backgrounds.',
          keywords: ['anime', 'manga', 'cel shaded', 'key visual', 'japanese animation', 'chibi', 'shonen', 'studio ghibli style'],
        },
        {
          id: 'cinematic-image-generation',
          name: 'Cinematic Image Generation',
          coreMechanics:
            'Directing the viewer’s eye via widescreen `21:9` / `16:9` storytelling composition, motivated practical light sources, foreground-midground-background depth layers, and intentional film color grading.',
          keyArchitectures:
            'Anamorphic lens bokeh & subtle halation, teal-and-orange or muted film-stock LUT palettes, rule-of-thirds / leading-line blocking, and motivated atmospheric haze.',
          tradeOffsAndPitfalls:
            'Heavy lens flares or crushed blacks obscuring the narrative focal point, and unmotivated studio rim lights breaking diegetic world immersion.',
          keywords: ['cinematic image', 'anamorphic', 'film still', 'color grading', 'widescreen 21:9', 'storyboarding', 'cinematography'],
        },
        {
          id: 'digital-painting',
          name: 'Digital Painting',
          coreMechanics:
            'Constructing painterly illusions through value-hierarchy discipline (notan thumbnails), temperature shifts between warm light and cool bounce shadow, edge control (lost vs crisp edges), and expressive brushwork.',
          keyArchitectures:
            'Alla prima wet-edge blending, gouache/impasto brush texture fidelity, glazing over grayscale underpainting, and atmospheric perspective desaturation.',
          tradeOffsAndPitfalls:
            'Flat chalky shading created by simply adding black/white to local hues ("pillow shading"), and uniform soft airbrushing removing structural form edges.',
          keywords: ['digital painting', 'brushwork', 'impasto', 'watercolor', 'oil painting style', 'gouache', 'value study'],
        },
        {
          id: 'concept-art',
          name: 'Concept Art',
          coreMechanics:
            'Rapidly solving visual production questions—scale indicators, mechanical joinery, biome climate logic, prop ergonomics, and mood keyframes—before 3D modeling or engineering begins.',
          keyArchitectures:
            'Environment mood keyframes, industrial/mecha callout orthographics, scale-figure placement, photobash-informed lighting studies, and iterative design thumbnails.',
          tradeOffsAndPitfalls:
            'Prioritizing pretty surface polish while leaving silhouettes, hinges, interiors, or scale unreadable to downstream 3D artists or engineers.',
          keywords: ['concept art', 'production design', 'environment design', 'keyframe', 'prop design', 'mecha', 'visual development'],
        },
        {
          id: 'vector-illustration',
          name: 'Vector Illustration',
          coreMechanics:
            'Authoring resolution-independent shapes defined by clean cubic/quadratic Bézier paths, geometric grids, limited flat/gradient fills, and crisp optical silhouette balance.',
          keyArchitectures:
            'True SVG layered paths (`viewBox`, semantic `<g>` groups, crisp stroke alignment), Bauhaus/editorial flat geometry, iconography grids, and brand-system mark construction.',
          tradeOffsAndPitfalls:
            'Vectorizing noisy raster photos into thousands of jagged micro-nodes, and cramming fine painterly gradients into small icons that fail at `16px`–`24px`.',
          keywords: ['vector illustration', 'svg', 'bezier curves', 'flat illustration', 'iconography', 'logo design', 'editorial vector'],
        },
        {
          id: 'raster-illustration',
          name: 'Raster Illustration',
          coreMechanics:
            'Crafting pixel-grid artwork tailored to target display DPI/resolution, rich tonal/halftone grain, layered compositing modes (multiply/screen/overlay), and crisp anti-aliased edge clarity.',
          keyArchitectures:
            'Non-destructive foreground/subject/background layer decomposition, RGBA transparent PNG sprites, risograph/halftone paper textures, and crisp pixel-art grids.',
          tradeOffsAndPitfalls:
            'Authoring at low canvas dimensions without DPI headroom, and baked-in solid rectangular backdrops when transparent cutout assets are needed.',
          keywords: ['raster illustration', 'transparent png', 'pixel art', 'halftone', 'layered raster', 'editorial art', 'book cover'],
        },
        {
          id: 'scientific-illustration',
          name: 'Scientific Illustration',
          coreMechanics:
            'Visualizing complex biological, physical, chemical, astronomical, or mathematical mechanisms with strict structural truthfulness, cutaway clarity, and unambiguous visual hierarchy.',
          keyArchitectures:
            'Cross-section / exploded anatomical & molecular diagrams, clean neutral backgrounds, high-contrast callout composition, false-color functional coding, and scale consistency.',
          tradeOffsAndPitfalls:
            'Sacrificing topological or anatomical accuracy (wrong chirality, distorted organ proportions, garbled labels) for flashy sci-fi glow.',
          keywords: ['scientific illustration', 'medical diagram', 'anatomical cutaway', 'molecular visual', 'astronomy diagram', 'exploded view'],
        },
        {
          id: 'architectural-visualisation',
          name: 'Architectural Visualisation',
          coreMechanics:
            'Communicating spatial proportion, tectonic materials, natural daylighting ($IES$ / heliodon sun angles), vertical two-point perspective correctness, and human occupancy scale.',
          keyArchitectures:
            'Tilt-shift orthographic vertical alignment, realistic timber/concrete/low-E glass shaders, interior indirect GI bounce, landscape/entourage framing, and dusk blue-hour exteriors.',
          tradeOffsAndPitfalls:
            'Tilted converging verticals from amateur wide-angle framing, sterile unlived-in rooms lacking material scale, and overly glossy wet-asphalt clichés.',
          keywords: ['architectural visualisation', 'archviz', 'interior design render', 'exterior architecture', 'tilt shift', '3d building render'],
        },
        {
          id: 'product-visualisation',
          name: 'Product Visualisation',
          coreMechanics:
            'Showcasing industrial design fidelity—chamfered edges, accurate material BRDFs (anodized aluminum, frosted glass, matte elastomer), hero three-quarter silhouette, and clean studio sweep reflections.',
          keyArchitectures:
            'Seamless cyclorama studio lighting, rim specular separation highlights, macro hero packaging mockups, translucent liquid caustics, and e-commerce neutral-background cutouts.',
          tradeOffsAndPitfalls:
            'Garbled embossed branding/label typography, warped hardware proportions, and overly cluttered tabletop props stealing attention from the product.',
          keywords: ['product visualisation', 'product photography', 'packshot', 'studio mockup', 'industrial render', 'hero shot', 'ecommerce visual'],
        },
        {
          id: 'background-generation',
          name: 'Background Generation',
          coreMechanics:
            'Synthesizing cohesive, distraction-free environmental plates, seamless tileable textures, and parallax depth backdrops that support foreground subjects or UI typography cleanly.',
          keyArchitectures:
            'Low-frequency negative-space zones for text overlays, seamless toroidal tiling textures, `16:9`/`9:16` wallpaper framing, subtle atmospheric depth fog, and cohesive palette harmonics.',
          tradeOffsAndPitfalls:
            'High-frequency noisy patterns right behind UI text or foreground heroes causing visual vibration, and harsh horizon cuts that break parallax scrolling.',
          keywords: ['background generation', 'wallpaper', 'seamless texture', 'backdrop', 'environment plate', 'negative space', 'banner background'],
        },
        {
          id: 'image-synthesis',
          name: 'Image Synthesis',
          coreMechanics:
            'Unifying generative neural decoders, multi-pass conditioning, color-space management (sRGB / Display-P3), and artifact suppression to construct coherent novel images from abstract constraints.',
          keyArchitectures:
            'Multi-pass latent composition -> high-res latent upscaling -> face/detail refinement, transparency alpha-matting, and grounded search-augmented visual synthesis.',
          tradeOffsAndPitfalls:
            'Single-pass upscaling amplifying hallucinated high-frequency compression noise, and gamut clipping across saturated neon/red highlights.',
          keywords: ['image synthesis', 'neural rendering', 'multi-pass synthesis', 'alpha matting', 'upscaling', 'high resolution visual'],
        },
        {
          id: 'procedural-image-generation',
          name: 'Procedural Image Generation',
          coreMechanics:
            'Generating deterministic, infinitely scalable visuals and shaders purely from mathematical functions—Perlin/Simplex/Worley fBm noise, signed distance fields ($SDF$), fractals, and SVG/Canvas/GLSL shaders.',
          keyArchitectures:
            'WebGL/GLSL fragment shaders, HTML5 Canvas 2D generative sketches, L-system botanical/circuit geometry, domain-warped fBm terrain maps, and parametric SVG patterns.',
          tradeOffsAndPitfalls:
            'Unbounded per-pixel shader loops stalling main-thread frame times, obvious grid repetition without octave rotation, and aliasing along sharp SDF step boundaries without `smoothstep`/`fwidth`.',
          keywords: ['procedural image', 'generative art', 'glsl shader', 'perlin noise', 'simplex noise', 'sdf', 'fractal', 'canvas generative'],
        },
        {
          id: 'image-reconstruction',
          name: 'Image Reconstruction',
          coreMechanics:
            'Restoring degraded, noisy, compressed, occluded, or low-resolution imagery back toward faithful structural detail via super-resolution, deblurring, denoising, and context-aware inpainting.',
          keyArchitectures:
            '2K/4K/8K super-resolution passes, PSF motion/defocus deconvolution, masked missing-region restoration, perspective rectification, and archival photo repair.',
          tradeOffsAndPitfalls:
            'Generative hallucination inventing false facial traits, license plates, or medical details not supported by sensor evidence (violating forensic fidelity).',
          keywords: ['image reconstruction', 'super resolution', 'upscale', 'deblurring', 'denoising', 'photo restoration', 'inpaint repair'],
        },
        {
          id: 'visual-reference-retrieval',
          name: 'Visual Reference Retrieval',
          coreMechanics:
            'Sourcing verified real-world photographs, historical plates, public-domain artwork, and accurate visual citations (distinguishing real photography from synthetic renders cleanly).',
          keyArchitectures:
            'Wikimedia Commons / Wikipedia authentic photo lookup, license & source attribution verification, aspect/resolution filtering, and live web visual-grounding pipelines.',
          tradeOffsAndPitfalls:
            'Returning AI-generated lookalikes when the user explicitly asked for a real photograph of a place/person/event, or citing dead hotlink URLs without verification.',
          keywords: ['visual reference', 'real photo', 'authentic photograph', 'reference image retrieval', 'stock photo', 'wikimedia photo', 'find image'],
        },
      ],
    },
    {
      partNumber: 9,
      title: 'Photo Editing & Image Processing',
      pillar: 'TECHNOLOGY',
      summary:
        'Computational photography and precision post-production—non-destructive retouching, archival restoration, super-resolution upscaling, deconvolution sharpening, sensor denoising, colour correction and grading, matting and background removal/replacement, object removal/replacement, generative inpainting/outpainting, colourisation, face, lighting, shadow, and texture enhancement, semantic/instance segmentation, and seamless alpha compositing.',
      entries: [
        {
          id: 'photo-retouching',
          name: 'Photo Retouching',
          coreMechanics:
            'Separating high-frequency pore/weave microstructure from low-frequency color/tonal transitions (frequency separation) to heal blemishes cleanly while preserving authentic skin, fabric, and edge micro-texture.',
          keyArchitectures:
            'Two-band wavelet / Gaussian frequency separation, non-destructive dodge-and-burn curves, healing brush patch-match cloning, and 16-bit linear editing stacks.',
          tradeOffsAndPitfalls:
            'Over-blurring high-frequency texture causing wax-doll skin, flattening anatomical shadows/highlights with aggressive dodging, and non-linear color clipping.',
          keywords: ['photo retouching', 'frequency separation', 'dodge and burn', 'blemish removal', 'beauty retouch', 'skin texture'],
        },
        {
          id: 'image-restoration',
          name: 'Image Restoration',
          coreMechanics:
            'Inverting physical media degradation—torn emulsion scratches, mold stains, silver-gelatin fading, JPEG blocking, and motion blur—to recover archival legibility without distorting historical truth.',
          keyArchitectures:
            'Blind degradation estimation, scratch-mask inpainting + blind face/structure priors (CodeFormer/GFPGAN), tonal contrast normalization, and JPEG artifact suppression.',
          tradeOffsAndPitfalls:
            'Blindly hallucinating modern facial details or text glyphs over damaged regions, eroding authentic period grain, and uncalibrated contrast crushing shadow detail.',
          keywords: ['image restoration', 'photo restoration', 'old photo repair', 'scratch removal', 'jpeg artifact removal', 'archival repair'],
        },
        {
          id: 'image-upscaling',
          name: 'Image Upscaling',
          coreMechanics:
            'Increasing spatial sampling resolution ($2\\times$–$8\\times$) beyond native Nyquist limits by synthesizing plausible high-frequency edges and textures rather than blurry Lanczos/bicubic interpolation alone.',
          keyArchitectures:
            'ESRGAN/SwinIR perceptual super-resolution, diffusion latent upscalers (`2K`/`4K`/`8K`), tiled overlap-blend inference, and edge-preserving anti-aliasing.',
          tradeOffsAndPitfalls:
            'Amplifying sensor noise or sharpening halos into wormy artifacts, blurry tile seams when tiled without cosine blending, and inventing fake micro-text.',
          keywords: ['image upscaling', 'super resolution', '2k upscale', '4k upscale', '8k upscale', 'esrgan', 'lanczos'],
        },
        {
          id: 'image-sharpening',
          name: 'Image Sharpening',
          coreMechanics:
            'Enhancing local acutance and micro-contrast along genuine luminance edges via unsharp masking, high-pass overlays, or point-spread-function ($PSF$) blind deconvolution without boosting flat-area noise.',
          keyArchitectures:
            'Luminance-channel unsharp mask (USM), edge-masked high-pass sharpening, Richardson-Lucy deconvolution, and clarity/micro-contrast bandpass filters.',
          tradeOffsAndPitfalls:
            'Bright/dark overshoot ringing halos along high-contrast sky/building silhouettes, chromatic fringing when applied to RGB instead of Lab luminance, and crispy quantized noise.',
          keywords: ['image sharpening', 'unsharp mask', 'deconvolution', 'acutance', 'high pass filter', 'deblurring', 'micro-contrast'],
        },
        {
          id: 'image-denoising',
          name: 'Image Denoising',
          coreMechanics:
            'Separating shot noise (Poisson) and read noise (Gaussian/chroma speckling) from true signal across luminance and chrominance channels while protecting fine edge and foliage detail.',
          keyArchitectures:
            'BM3D collaborative filtering, Raw Bayer-domain neural denoisers, YCbCr chroma-first noise suppression, and multi-frame burst alignment averaging.',
          tradeOffsAndPitfalls:
            'Watercolor smearing of fine hair/foliage when luminance smoothing is too aggressive, and residual green/magenta blotches in deep shadows when chroma denoising is omitted.',
          keywords: ['image denoising', 'noise reduction', 'low light noise', 'chroma noise', 'bm3d', 'grain removal'],
        },
        {
          id: 'colour-correction',
          name: 'Colour Correction',
          coreMechanics:
            'Neutralizing white-balance casts, matching exposure and black/white points, linearizing camera profiles, and preserving true-to-life skin-tone vectors under reference illuminants ($D65$ / sRGB / Display-P3).',
          keyArchitectures:
            'Chromatic adaptation transforms (CAT02/Bradford), ColorChecker 3D LUT calibration, RGB parade / vectorscope skin-line alignment, and highlights/shadows HDR tone mapping.',
          tradeOffsAndPitfalls:
            'Correcting mixed indoor/daylight scenes globally (turning warm lamps blue), clipping saturation channels early before tone compression, and editing on uncalibrated displays.',
          keywords: ['colour correction', 'color correction', 'white balance', 'exposure fix', 'skin tone', 'vectorscope', 'lut calibration'],
        },
        {
          id: 'colour-grading',
          name: 'Colour Grading',
          coreMechanics:
            'Applying deliberate stylized chromatic relationships—split-toning highlights vs shadows, filmic S-curve toe/shoulder roll-off, hue-vs-saturation sculpting, and subtle halation—to evoke emotional mood.',
          keyArchitectures:
            'ACES / DaVinci wide-gamut pipeline, 3D tetrahedral LUT interpolation, complementary teal-amber / monochrome split-toning, and power-window local luminance shaping.',
          tradeOffsAndPitfalls:
            'Heavy LUTs breaking skin naturalness into sickly orange/green, severe banding in 8-bit gradients, and crushed blacks losing shadow legibility.',
          keywords: ['colour grading', 'color grading', '3d lut', 'split toning', 'film emulation', 'teal and orange', 'color look'],
        },
        {
          id: 'background-removal',
          name: 'Background Removal',
          coreMechanics:
            'Estimating a continuous fractional alpha matte ($\\alpha \\in [0, 1]$) separating foreground subjects—including wispy hair, fur, veil, and glass translucency—from background pixels cleanly.',
          keyArchitectures:
            'Trimap-guided deep alpha matting, salient object + hair refinement networks, color-decontamination along semi-transparent fringes, and RGBA PNG cutout export.',
          tradeOffsAndPitfalls:
            'Harsh binary threshold masks leaving jagged white/dark background halo fringes around fine hair strands and clipping translucent edges.',
          keywords: ['background removal', 'remove background', 'alpha matte', 'cutout png', 'transparent background', 'foreground extraction'],
        },
        {
          id: 'background-replacement',
          name: 'Background Replacement',
          coreMechanics:
            'Placing an extracted foreground cleanly into a new scene by harmonizing perspective horizon height, focal depth-of-field blur, ambient color spill, and cast contact shadows.',
          keyArchitectures:
            'Horizon & vanishing-point camera matching, neural relighting / color-transfer harmonization, edge feather + wrap light spill, and contact-shadow projection.',
          tradeOffsAndPitfalls:
            'The classic "sticker cut-and-paste" failure: crisp foreground edge pasted onto a blurry bokeh plate, wrong eye-level horizon line, and mismatched key-light direction.',
          keywords: ['background replacement', 'swap background', 'scene swap', 'backdrop replacement', 'harmonize foreground'],
        },
        {
          id: 'object-removal',
          name: 'Object Removal',
          coreMechanics:
            'Excising unwanted photobombers, wires, watermarks, clutter, or reflections while synthesizing structurally continuous textures and plausible occluded geometry underneath.',
          keyArchitectures:
            'Dilated removal mask (covering both the object and its cast shadow/reflection), PatchMatch exemplar synthesis, LaMa Fourier convolution inpainting, and diffusion erase.',
          tradeOffsAndPitfalls:
            'Forgetting to mask the removed object’s shadow or mirror reflection (leaving eerie orphan shadows behind), and repetitive cloning stamps.',
          keywords: ['object removal', 'magic eraser', 'remove object', 'clean plate', 'remove person', 'declutter photo'],
        },
        {
          id: 'object-replacement',
          name: 'Object Replacement',
          coreMechanics:
            'Swapping a masked element inside an image with a new semantic subject that respects local bounding geometry, occlusion depth ordering, surface materials, and scene illumination.',
          keyArchitectures:
            'Mask-conditioned image editing (base image + binary mask), depth/edge ControlNet locking of unmasked surroundings, and specular/shadow integration.',
          tradeOffsAndPitfalls:
            'Replaced objects hovering without ground-plane contact shadows, distorted relative scale compared to surrounding props, and mismatched perspective projection.',
          keywords: ['object replacement', 'swap object', 'replace item', 'generative replace', 'mask edit swap'],
        },
        {
          id: 'image-inpainting',
          name: 'Image Inpainting',
          coreMechanics:
            'Reconstructing arbitrary masked interior regions by conditioning spatial attention on unmasked context borders to maintain global semantic coherence and local line continuity.',
          keyArchitectures:
            'Soft-feathered binary mask conditioning, multi-scale Fourier/attention decoders, hard-mask precision editing, and context-preserving color blending.',
          tradeOffsAndPitfalls:
            'Tight mask boundaries starving context for natural blending, seam brightness steps, and hallucinated disconnected limbs when mask shapes bisect anatomy poorly.',
          keywords: ['image inpainting', 'inpaint', 'masked edit', 'region fill', 'seam blending', 'hole filling'],
        },
        {
          id: 'image-outpainting',
          name: 'Image Outpainting',
          coreMechanics:
            'Extending canvas boundaries beyond the original frame ($1:1 \\to 16:9$ or vertical expand) while preserving vanishing-point convergence, lens vignette falloff, and edge lighting consistency.',
          keyArchitectures:
            'Padded canvas boundary masks, autoregressive border extrapolation, wide-angle perspective continuity conditioning, and seamless seam-feather transition.',
          tradeOffsAndPitfalls:
            'Sudden focal-length jumps at the original border seam, duplicated heads/pillars near the expansion edge, and sharp vignette boundaries betraying the crop line.',
          keywords: ['image outpainting', 'outpaint', 'uncrop', 'expand canvas', 'aspect ratio extend', 'panoramic extension'],
        },
        {
          id: 'image-colourisation',
          name: 'Image Colourisation',
          coreMechanics:
            'Inferring historically and physically plausible chrominance ($a^*b^*$) channels onto grayscale or sepia luminance ($L^*$) photography while leaving original tonal luminance detail untouched.',
          keyArchitectures:
            'Lab-space luminance preservation, semantic prior chroma prediction + reference-exemplar colour transfer, uniform skin subsurface warmth, and period-accurate material palettes.',
          tradeOffsAndPitfalls:
            'Washed-out desaturated grey-brown "tinting", neon colors bleeding across clothing/skin edges, and historically inaccurate dyes or uniforms.',
          keywords: ['image colourisation', 'colorization', 'colorize black and white', 'grayscale to color', 'archival colorize'],
        },
        {
          id: 'face-enhancement',
          name: 'Face Enhancement',
          coreMechanics:
            'Recovering crisp ocular catchlights, eyebrow/eyelash separation, natural lip/skin micro-detail, and symmetrical lens perspective without eroding unique biometric identity traits.',
          keyArchitectures:
            'Landmark-aligned face parsing + identity-preserving restoration (CodeFormer fidelity weight tuning), Poisson seamless blend-back into full frame, and natural sclera/tooth balance.',
          tradeOffsAndPitfalls:
            'Generic "average-face" identity replacement (changing eye shape/nose structure of the real person), glowing bleached eyes/teeth, and blurry oval paste borders.',
          keywords: ['face enhancement', 'face restoration', 'portrait enhance', 'eye detail', 'codeformer', 'gfpgan', 'identity preservation'],
        },
        {
          id: 'lighting-correction',
          name: 'Lighting Correction',
          coreMechanics:
            'Rebalancing dynamic range, recovering clipped highlights or crushed shadows, relighting under-exposed subjects via surface normal / depth priors, and fixing harsh flash glare.',
          keyArchitectures:
            'Local Laplacian pyramid exposure fusion, neural portrait relighting ($DPR$ / sphere harmonics), HDR highlight reconstruction, and radial fill-light gradients.',
          tradeOffsAndPitfalls:
            'Radiometric haloing around dark trees against bright skies ("HDR crunch"), lifting black floor into milky muddy haze, and flattening natural directional key-fill contrast.',
          keywords: ['lighting correction', 'relighting', 'exposure recovery', 'hdr tone mapping', 'shadow recovery', 'fill light'],
        },
        {
          id: 'shadow-enhancement',
          name: 'Shadow Enhancement',
          coreMechanics:
            'Ground-truthing visual realism via dual-layer shadow synthesis: tight dark ambient-occlusion contact shadows at touch points plus soft penumbra cast shadows angled cleanly from dominant light.',
          keyArchitectures:
            'Directional cast-shadow projection, contact ambient-occlusion (AO) feathering, color-tinted shadow multiply compositing (cool sky fill vs neutral black), and reflection grounding.',
          tradeOffsAndPitfalls:
            'Pure `#000000` soot-black dropouts lacking bounce illumination, wrong cast angle relative to scene highlights, and floating subjects lacking tight contact AO.',
          keywords: ['shadow enhancement', 'contact shadow', 'cast shadow', 'ambient occlusion', 'drop shadow realism', 'penumbra'],
        },
        {
          id: 'texture-enhancement',
          name: 'Texture Enhancement',
          coreMechanics:
            'Synthesizing and sharpening crisp multi-scale surface details—fabric weave, brushed metal, weathered bark, ceramic glaze, and paper grain—tuned to real viewing distance and specular roughness.',
          keyArchitectures:
            'Multi-scale high-pass / wavelets, normal-map & roughness micro-contrast enhancement, organic grain matching across composited elements, and detail-preserving upsampling.',
          tradeOffsAndPitfalls:
            'Over-crunched micro-contrast making soft wool or silk look like gravel, and mismatched grain scales exposing composited patches.',
          keywords: ['texture enhancement', 'micro texture', 'detail boost', 'grain matching', 'surface realism', 'clarity filter'],
        },
        {
          id: 'image-segmentation',
          name: 'Image Segmentation',
          coreMechanics:
            'Partitioning pixel grids into semantically meaningful regions via semantic class maps, instance masks, panoptic boundaries, and interactive point/box-prompted foundation masks.',
          keyArchitectures:
            'SAM / Mask2Former transformer decoders, crisp sub-pixel boundary refinement, morphological mask feathering/dilation, and multi-layer scene decomposition.',
          tradeOffsAndPitfalls:
            'Coarse stride masks jagged along diagonal hairlines, fragmented tiny false-positive islands without morphological cleanup, and class confusion on transparent/reflective objects.',
          keywords: ['image segmentation', 'semantic segmentation', 'instance mask', 'panoptic segmentation', 'sam mask', 'region mask', 'layer decomposition'],
        },
        {
          id: 'image-compositing',
          name: 'Image Compositing',
          coreMechanics:
            'Uniting foreground, midground, atmospheric depth plates, shadows, and lens effects in linear light ($C_{out} = \\alpha F + (1 - \\alpha) B$) with matched grain, perspective, chromatic aberration, and color pipeline.',
          keyArchitectures:
            'Linear-light Porter-Duff alpha premultiplication, optical edge-wrap & light-bleed, matched depth-of-field bokeh falloff, unified sensor grain pass, and final look-LUT.',
          tradeOffsAndPitfalls:
            'Gamma-encoded alpha blending causing dark edge fringing, mixing focal lengths or horizon heights between layers, and forgetting optical lens softness on sharp CGI cutouts.',
          keywords: ['image compositing', 'alpha compositing', 'layer blending', 'porter duff', 'light wrap', 'photo manipulation', 'multi-layer blend'],
        },
      ],
    },
    {
      partNumber: 10,
      title: 'Graphic Design & Branding',
      pillar: 'CREATIVITY',
      summary:
        'Strategic visual identity and communication design—logo marks, cohesive brand identity systems, expressive typography, flyers, posters, banners, billboards, die-cut stickers, business & ID cards, structural packaging, editorial magazines, book & album covers, church graphics, social media systems, data infographics, advertising creatives, editorial layouts, and clear visual communication.',
      entries: [
        {
          id: 'logo-design',
          name: 'Logo Design',
          coreMechanics:
            'Distilling an organization’s positioning into a distinct, optically balanced geometric or typographic mark that stays unmistakable at both $16\\text{ px}$ favicon scale and building signage scale.',
          keyArchitectures:
            'Wordmark, monogram, pictorial mark, abstract symbol, and combination-lockup systems built on modular grid geometry, negative-space tension, and monochrome single-ink resilience.',
          tradeOffsAndPitfalls:
            'Tiny hairline strokes, multi-stop gradients, or overly literal clip-art details that vanish when embroidered, stamped, or shrunk onto mobile avatars.',
          keywords: ['logo design', 'wordmark', 'monogram', 'brand mark', 'favicon', 'vector logo', 'logotype'],
        },
        {
          id: 'brand-identity',
          name: 'Brand Identity',
          coreMechanics:
            'Orchestrating a recognizable, repeatable system of visual, verbal, chromatic, and tactile tokens—primary/secondary palettes, type pairings, grid cadence, imagery tone, and clear-space rules—that compounds trust over time.',
          keyArchitectures:
            '60-30-10 color hierarchy (CMYK/Pantone/sRGB/HEX specs), modular logo lockups, componentized brand guidelines, iconography rules, and voice/photography direction.',
          tradeOffsAndPitfalls:
            'Treating a standalone logo JPEG as a brand identity without governing color contrast, type hierarchy, or consistent application templates.',
          keywords: ['brand identity', 'branding', 'style guide', 'brand guidelines', 'visual identity', 'color palette', 'rebrand'],
        },
        {
          id: 'typography',
          name: 'Typography',
          coreMechanics:
            'Governing voice, readability, and optical rhythm through typeface pairing, modular type scale, kerning, tracking, leading ($1.35$–$1.6\\times$ body), measure ($45$–$75$ chars), and baseline grids.',
          keyArchitectures:
            'Display-serif + humanist-sans pairings, tabular numerals for UI/finance alignment, variable font axes, optical margin alignment, and WCAG-verified foreground contrast.',
          tradeOffsAndPitfalls:
            'Stacking 4+ clashing display fonts, wide-tracked lowercase script, tight walls of body copy with `1.0` line-height, and centered multi-paragraph blocks.',
          keywords: ['typography', 'font pairing', 'kerning', 'leading', 'type hierarchy', 'baseline grid', 'editorial type', 'serif sans'],
        },
        {
          id: 'flyer-design',
          name: 'Flyer Design',
          coreMechanics:
            'Winning a 3-second glance in hand or inbox by locking one magnetic focal hook, concise What/When/Where/How scannable hierarchy, generous breathing margin, and an unmistakable call-to-action.',
          keyArchitectures:
            'Print A5/A4/US-Letter (`300 DPI`, CMYK + `3 mm` bleed) & digital vertical grids, 3-tier hierarchy (Headline -> Visual Anchor -> Details/QR CTA), and clean modular info bands.',
          tradeOffsAndPitfalls:
            'Cramming every paragraph and sponsor badge border-to-border until nothing stands out, and missing safety margins near trim edges.',
          keywords: ['flyer design', 'event flyer', 'handbill', 'promotional flyer', 'print flyer', 'cta layout'],
        },
        {
          id: 'poster-design',
          name: 'Poster Design',
          coreMechanics:
            'Commanding attention across room distance (`3–10 m`) before pulling the viewer closer for secondary metadata through bold figure-ground contrast, Swiss grid discipline, and dramatic scale jumps.',
          keyArchitectures:
            'A3/A2/B1/24x36 print ratios, Swiss International / asymmetric tension grids, macro-headline + micro-caption contrast, and clear sightline entry-to-exit Z/F scan flow.',
          tradeOffsAndPitfalls:
            'Medium-sized everything ("visual flatline") that neither reads from across the street nor rewards close-up inspection.',
          keywords: ['poster design', 'event poster', 'concert poster', 'movie poster', 'swiss grid', 'wall poster'],
        },
        {
          id: 'banner-design',
          name: 'Banner Design',
          coreMechanics:
            'Communicating value cleanly inside extreme aspect ratios (wide web hero ribbons, pull-up roll-up stands, trade-show backdrops, YouTube/LinkedIn headers) without UI/fold overlap.',
          keyArchitectures:
            'Eye-level focal zoning (upper two-thirds for roll-up stands), safe-zone inset templates accounting for platform profile/avatar overlays, concise <=7-word headlines, and vector crispness.',
          tradeOffsAndPitfalls:
            'Placing critical text or logos behind mobile avatar crops, footer trim areas, or high-contrast busy photographic textures.',
          keywords: ['banner design', 'web banner', 'roll up banner', 'hero banner', 'channel banner', 'display ad'],
        },
        {
          id: 'billboard-design',
          name: 'Billboard Design',
          coreMechanics:
            'Designing for drivers and commuters moving at highway speed (`<=3–5` seconds read window): max `6–7` bold high-x-height words, single dominant visual, and zero fine print or multi-line URLs.',
          keyArchitectures:
            'High-luminance contrast ratios, single bold image + giant brand mark + memorable vanity domain/short-hook, and large-format viewing-distance DPI scaling (`15–30 DPI` at full print size).',
          tradeOffsAndPitfalls:
            'Including paragraphs, tiny phone numbers, thin serif hairlines, or scannable QR codes impossible to capture from moving traffic.',
          keywords: ['billboard design', 'ooh', 'outdoor advertising', 'hoarding', 'highway sign', 'large format print'],
        },
        {
          id: 'sticker-design',
          name: 'Sticker Design',
          coreMechanics:
            'Engineering die-cut, kiss-cut, or holographic physical decals with cohesive outer contour paths, generous white/colored die-line offsets, and high-saturation print silhouettes that pop on laptops or packaging.',
          keyArchitectures:
            'Smooth vectorized `Kiss/Die-Cut` stroke offset contours (`2–4 mm`), unified inner white stroke halos, minimal sharp fragile spikes that peel early, and UV-vinyl gamut proofing.',
          tradeOffsAndPitfalls:
            'Disconnected floating islands inside a single die-cut contour, intricate thin appendages prone to tearing, and neon RGB blues muddying in CMYK print.',
          keywords: ['sticker design', 'die cut sticker', 'vinyl decal', 'kiss cut', 'sticker pack', 'cut contour'],
        },
        {
          id: 'business-card-design',
          name: 'Business Card Design',
          coreMechanics:
            'Turning a tactile `85×55 mm` / `3.5×2 in` rectangle into an effortless physical anchor of brand credibility via clean whitespace, `8–9 pt+` contact legibility, and tactile print finishes.',
          keyArchitectures:
            'CR80 / ISO 7810 bleed + `3 mm` quiet zone, asymmetric front logo / clean structured back contact stack, optional spot-UV/foil/letterpress separation layers, and clean dynamic vCard QR.',
          tradeOffsAndPitfalls:
            'Over-tiny `5 pt` text in low-contrast gray, dark ink bleeds obscuring fine QR modules on uncoated cotton stock, and edge borders showing asymmetric rotary trim drift.',
          keywords: ['business card', 'visiting card', 'calling card', 'stationery design', 'print bleed', 'spot uv'],
        },
        {
          id: 'id-card-design',
          name: 'ID Card Design',
          coreMechanics:
            'Balancing instant human visual verification (high-contrast portrait badge, role color-coding band, bold surname hierarchy) with tamper-resistant credential layout and barcode/RFID/QR scannability.',
          keyArchitectures:
            'CR80 portrait/landscape credential grids, strict slot-punch safe zone margins, high-contrast color-coded access tiers (Staff/Visitor/VIP), and machine-readable QR/PDF417 quiet zones.',
          tradeOffsAndPitfalls:
            'Top lanyards punching holes right through a logo or person’s forehead, glossy overlays creating glare over photos, and low-contrast cursive names slowing security checks.',
          keywords: ['id card design', 'badge design', 'employee badge', 'access pass', 'event lanyard pass', 'cr80 id'],
        },
        {
          id: 'packaging-design',
          name: 'Packaging Design',
          coreMechanics:
            'Integrating 3D structural dielines (folds, flaps, glue tabs, gussets) with shelf-impact brand storytelling, regulatory/nutrition/barcode compliance panels, and tactile unboxing choreography.',
          keyArchitectures:
            'Flat vector dieline engineering (cut solid vs crease dashed lines), front/spine/back billboard hierarchy, UPC/EAN quiet-zone placement, Pantone spot ink specs, and 3D mockup validation.',
          tradeOffsAndPitfalls:
            'Forgetting panel grain direction and bleed across die folds, upside-down lid graphics upon opening, and placing critical copy right over structural score creases.',
          keywords: ['packaging design', 'dieline', 'box design', 'product label', 'pouch packaging', 'unboxing', 'shelf appeal'],
        },
        {
          id: 'magazine-design',
          name: 'Magazine Design',
          coreMechanics:
            'Pacing multi-spread reader journeys through multi-column modular grids, recurring section headers/folios, rhythmic full-bleed photography vs dense sidebars, and gutter-safe spread continuity.',
          keyArchitectures:
            '12-column Swiss spread grids, drop caps, pull-quotes as visual resting anchors, masthead/cover-line hierarchy, and inner gutter/creep compensation margins.',
          tradeOffsAndPitfalls:
            'Running faces or narrow text straight across the center binding gutter, inconsistent paragraph rag/widows/orphans, and repetitive identical spreads causing visual fatigue.',
          keywords: ['magazine design', 'editorial spread', 'masthead', 'multi-column grid', 'publication layout', 'pull quote'],
        },
        {
          id: 'book-cover-design',
          name: 'Book Cover Design',
          coreMechanics:
            'Signaling genre, emotional promise, and author prestige cleanly at Amazon `150 px` thumbnail scale across front wrap, accurately gauged spine width (page count $\\times$ paper caliper), and persuasive back blurb.',
          keyArchitectures:
            'Front-spine-back full print wrap mechanicals, strong genre-coded typography (literary, thriller, sci-fi, academic), crisp title contrast, and ISBN barcode block reservation.',
          tradeOffsAndPitfalls:
            'Thin title fonts disappearing in thumbnail search grids, miscalculated spine thickness shifting cover creases onto front art, and mismatched genre visual clichés.',
          keywords: ['book cover design', 'ebook cover', 'paperback wrap', 'spine width', 'jacket design', 'publishing design'],
        },
        {
          id: 'album-cover-design',
          name: 'Album Cover Design',
          coreMechanics:
            'Distilling an entire sonic atmosphere into a square `1:1` (`3000×3000 px`) iconic frame that reads cleanly inside tiny streaming player tiles as well as `12-inch` vinyl gatefolds.',
          keyArchitectures:
            'Square focal composition, mood-driven color/texture art direction, clean optional artist/title integration (often letting artwork speak pure without clutter), and streaming DSP safety rules.',
          tradeOffsAndPitfalls:
            'Microscopic unreadable tracklists or URLs jammed onto streaming artwork (often rejected by DSPs), and busy midtones collapsing into muddy thumbnails.',
          keywords: ['album cover', 'single artwork', 'vinyl sleeve', 'music cover art', '3000x3000 cover', 'tracklist art'],
        },
        {
          id: 'church-graphics',
          name: 'Church Graphics',
          coreMechanics:
            'Crafting reverent, welcoming, culturally resonant sermon series key-art, lower-third scripture projection slides (`16:9`), social invites, and seasonal outreach media with instant readability in sanctuaries and livestreams.',
          keyArchitectures:
            'Sermon series master-brand systems, high-contrast sanctuary LED/projector safe palettes (`1920×1080`), livestream lower-third templates, and print bulletin / welcome-card kits.',
          tradeOffsAndPitfalls:
            'Over-stylized dark moody projector text unreadable from the back pew, missing lower-third safe margins for livestream cameras, and overly ornate illegible script on key scripture.',
          keywords: ['church graphics', 'sermon series art', 'worship slide', 'church flyer', 'ministry design', 'lower third scripture', 'youth conference flyer'],
        },
        {
          id: 'social-media-design',
          name: 'Social Media Design',
          coreMechanics:
            'Stopping fast vertical thumb-scrolls via hook-first Frame-1 compositions, swipeable carousel narrative continuity, mobile-safe UI occlusion zones, and cohesive feed grid pacing.',
          keyArchitectures:
            'Platform-native aspect systems (`4:5` feed portrait, `9:16` Reels/Stories safe zones, `16:9`/`1:1` carousel decks), micro-brand template tokens, and scannable 1-idea-per-slide pacing.',
          tradeOffsAndPitfalls:
            'Hiding critical headlines underneath Reels/TikTok caption/like-button overlays, tiny desktop-sized body copy unreadable on a `6-inch` phone, and disconnected carousel slide styles.',
          keywords: ['social media design', 'instagram carousel', 'thumbnail design', 'reels cover', 'social kit', 'feed template'],
        },
        {
          id: 'infographic-design',
          name: 'Infographic Design',
          coreMechanics:
            'Translating dense multi-variable statistics, timelines, and causal systems into crystal-clear visual stories through disciplined encoding fidelity, narrative step flow, and scannable annotations.',
          keyArchitectures:
            'Visual storytelling spine (Title Insight -> Big Number Hero -> Comparative Chart/Diagram -> Actionable Takeaway), Tufte high data-ink ratio, color-blind-safe encodings, and crisp source citations.',
          tradeOffsAndPitfalls:
            'Truncated bar axes distorting magnitude, meaningless 3D pie-chart wedges ("chartjunk"), and cramming prose essays into tall chaotic banners.',
          keywords: ['infographic design', 'visual data story', 'timeline graphic', 'chart design', 'information graphic', 'diagram layout'],
        },
        {
          id: 'advertising-design',
          name: 'Advertising Design',
          coreMechanics:
            'Maximizing conversion clarity across cold-audience touchpoints by pairing sharp pain/desire hooks with authentic visual proof, crystal-clear offer framing, and friction-free CTA geometry.',
          keyArchitectures:
            'A/B creative testing matrices (Hook variation $\\times$ Visual frame $\\times$ CTA), visual-anchor contrast buttons, social-proof callouts, and omnichannel banner/paid-social adaptation.',
          tradeOffsAndPitfalls:
            'Clever abstract jokes that confuse first-time scrollers within 1.5 seconds, misleading bait aesthetics breaking post-click trust, and cluttered multi-offer confusion.',
          keywords: ['advertising design', 'ad creative', 'paid social ad', 'conversion design', 'campaign visual', 'marketing creative'],
        },
        {
          id: 'editorial-design',
          name: 'Editorial Design',
          coreMechanics:
            'Elevating long-form journalism, essays, lookbooks, and annual reports through poised white space, typographic grace notes, deliberate hierarchy pacing, and seamless image-to-column harmony.',
          keyArchitectures:
            'Baseline-locked asymmetric spreads, hierarchy of deck/byline/standfirst/body/footnotes, art-directed photography framing, and print/digital fluid pagination.',
          tradeOffsAndPitfalls:
            'Sterile corporate wall-of-gray text blocks lacking visual pacing breaks, widows/orphans/rivers in narrow justified columns, and discordant caption/body fonts.',
          keywords: ['editorial design', 'annual report', 'lookbook layout', 'art direction', 'grid system', 'longform layout'],
        },
        {
          id: 'visual-communication',
          name: 'Visual Communication',
          coreMechanics:
            'Synthesizing Gestalt perception laws (proximity, similarity, figure-ground, closure), semiotics, cultural color psychology, and visual hierarchy so audiences grasp meaning faster than reading text alone.',
          keyArchitectures:
            'Pre-attentive visual cues (size, color hue/luminance, orientation, motion), Gestalt grouping matrices, accessible contrast systems, and cross-cultural symbolic clarity.',
          tradeOffsAndPitfalls:
            'Ambiguous icons lacking text labels in high-stakes UI/signage, relying solely on red/green hue without shape coding (failing colorblind viewers), and decorative clutter obscuring intent.',
          keywords: ['visual communication', 'gestalt principles', 'semiotics', 'visual hierarchy', 'wayfinding', 'signage design', 'pre-attentive cues'],
        },
      ],
    },
    ...MASTER_DIRECTORY_PARTS_11_TO_17,
    ...MASTER_DIRECTORY_PARTS_18_TO_21,
    ...MASTER_DIRECTORY_PARTS_22_TO_26,
  ],
};

export const TOTAL_MASTER_PARTS = MASTER_KNOWLEDGE_DIRECTORY.parts.length;
export const TOTAL_MASTER_DOMAINS = MASTER_KNOWLEDGE_DIRECTORY.parts.reduce(
  (sum, part) => sum + part.entries.length,
  0
);

export const MASTER_DIRECTORY_START = '<<<MASTER_KNOWLEDGE_DIRECTORY_START>>>';
export const MASTER_DIRECTORY_END = '<<<MASTER_KNOWLEDGE_DIRECTORY_END>>>';

const WORD_PART_NUMBERS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
  'twenty-one': 21,
  'twenty-two': 22,
  'twenty-three': 23,
  'twenty-four': 24,
  'twenty-five': 25,
  'twenty-six': 26,
};

const CONCEPT_DOMAIN_BOOSTS: Array<{ pattern: RegExp; domainIds: string[] }> = [
  // Part 1: AI & Machine Learning
  { pattern: /\b(ai|ml|machine learning|deep learning|neural|transformer|llm|gpt|gemini|prompt|rag|agent|embedding|fine-tune|finetune|eval|evals|diffusion|multimodal|token|context window|hallucinat|align|safety)\b/i, domainIds: ['artificial-intelligence', 'machine-learning', 'deep-learning', 'neural-networks', 'generative-ai', 'natural-language-processing', 'conversational-ai', 'retrieval-augmented-generation', 'ai-agents', 'ai-memory-systems', 'ai-model-training', 'ai-fine-tuning', 'ai-evaluation', 'ai-ethics', 'explainable-ai'] },
  { pattern: /\b(vision|image|photo|video|ocr|segmentation|detection|speech|audio|voice|tts|stt|transcrib|recommend|search rank|nlp|sentiment|named entity)\b/i, domainIds: ['computer-vision', 'natural-language-processing', 'speech-intelligence', 'multimodal-ai', 'predictive-ai', 'intelligent-decision-systems'] },

  // Part 2: Research & Information Discovery
  { pattern: /\b(research|paper|study|evidence|source|fact|verify|verification|citation|literature|retriev|gather|look\s*up|investigat|truth|fake news|misinformation|bias|primary source|archive|journal|history|bible|biblical)\b/i, domainIds: ['deep-research', 'fact-checking', 'source-evaluation', 'evidence-mapping', 'information-verification', 'literature-review', 'knowledge-discovery', 'interdisciplinary-research', 'archival-research', 'historical-research', 'comparative-analysis'] },
  { pattern: /\b(trend|market|competitor|industry|news|current|latest|policy|regulation|geopolitic|legal|patent|economic|finance|forecast)\b/i, domainIds: ['intelligence-research', 'open-source-intelligence', 'market-research', 'comparative-research', 'legal-research', 'scientific-research', 'systematic-review'] },

  // Part 3: Reasoning & Analytical Intelligence
  { pattern: /\b(why|cause|failing|fail|broken|crash|500|bug|error|debug|slow|latency|bottleneck|hang|diagnos|problem|solve|issue|incident)\b/i, domainIds: ['root-cause-analysis', 'first-principles-thinking', 'systems-thinking', 'critical-thinking', 'computational-thinking'] },
  { pattern: /\b(risk|decision|startup|invest|strategy|strategic|tradeoff|trade-off|market|competitor|business|choose|option|compare|pros|cons|dilemma)\b/i, domainIds: ['critical-thinking', 'strategic-thinking', 'intelligent-decision-systems', 'causal-reasoning', 'bayesian-reasoning', 'scenario-analysis', 'counterfactual-reasoning', 'comparative-analysis', 'metacognition'] },
  { pattern: /\b(ethics|moral|philosophy|logic|argument|fallacy|contradict|premise|assume|assumption|deduc|induc|abduc|analog)\b/i, domainIds: ['logical-reasoning', 'deductive-reasoning', 'inductive-reasoning', 'abductive-reasoning', 'ai-ethics', 'contextual-analysis', 'philosophical-research', 'abstract-thinking'] },

  // Part 4: Mathematics & Computational Science
  { pattern: /\b(predict|forecast|chance|odds|likelihood|uncertainty|posterior|prior|estimate|bayes|stochastic|random|markov|monte carlo)\b/i, domainIds: ['probability-theory', 'statistics', 'mathematical-modelling', 'bayesian-reasoning', 'probabilistic-reasoning'] },
  { pattern: /\b(math|calculus|derivative|integral|matrix|eigen|vector|linear algebra|number theory|prime|set theory|topology|geometry|trigonometry|algebra|chaos|information theory|entropy|differential equation|discrete math)\b/i, domainIds: ['pure-mathematics', 'applied-mathematics', 'calculus', 'linear-algebra', 'probability-theory', 'statistics', 'information-theory', 'differential-equations', 'discrete-mathematics'] },
  { pattern: /\b(simulate|simulation|model|growth|compound|equation|formula|optimize|optimization|convex|simplex|linear programming|game theory|nash|equilibrium|numerical)\b/i, domainIds: ['mathematical-modelling', 'optimization-theory', 'game-theory', 'numerical-analysis', 'computational-mathematics', 'complex-systems-mathematics'] },

  // Part 5: Computer Science & Software Engineering
  { pattern: /\b(api|endpoint|rest|graphql|server|backend|auth|jwt|webhook|microservice|queue|rate limit|socket|http|grpc)\b/i, domainIds: ['api-development', 'backend-engineering', 'system-architecture', 'software-engineering'] },
  { pattern: /\b(sql|postgres|database|query|index|schema|migration|firestore|redis|transaction|acid|sharding|replication)\b/i, domainIds: ['database-engineering', 'database-management', 'data-modelling', 'backend-engineering'] },
  { pattern: /\b(react|ui|ux|css|tailwind|frontend|component|browser|dom|next\.js|vite|html|typescript|javascript|web)\b/i, domainIds: ['frontend-engineering', 'web-development', 'full-stack-development', 'programming'] },
  { pattern: /\b(app|mobile|ios|android|flutter|react native|offline|pwa|service worker|edge)\b/i, domainIds: ['mobile-development', 'full-stack-development', 'edge-computing'] },
  { pattern: /\b(scale|distributed|consensus|raft|cluster|cloud|docker|kubernetes|k8s|deploy|ci\/cd|terraform|devops|compiler|os|operating system|parallel|quantum|hardware|cpu|gpu)\b/i, domainIds: ['distributed-computing', 'cloud-computing', 'devops', 'system-architecture', 'parallel-computing', 'quantum-computing', 'operating-systems', 'compiler-design'] },
  { pattern: /\b(test|testing|pytest|vitest|playwright|tdd|regression|qa|ci)\b/i, domainIds: ['software-testing', 'software-engineering'] },
  { pattern: /\b(algorithm|complexity|big o|dynamic programming|tree|graph|sort|search|recursion|data structure|hash|heap)\b/i, domainIds: ['algorithm-design', 'data-structures', 'graph-theory', 'computational-thinking'] },

  // Part 6: Data Science & Information Systems
  { pattern: /\b(etl|elt|pipeline|warehouse|lakehouse|spark|kafka|dbt|airflow|parquet|analytics|cohort|funnel|kpi|dashboard|chart|plot|visuali[sz]|big data|data mining|prescriptive|predictive)\b/i, domainIds: ['data-engineering', 'big-data', 'data-analytics', 'business-intelligence', 'data-visualisation', 'data-science', 'statistical-modelling', 'predictive-modelling', 'prescriptive-analytics', 'data-mining'] },
  { pattern: /\b(graph|ontology|taxonomy|schema|lineage|provenance|governance|gdpr|pii|compliance|bm25|rerank|retrieval|catalog|knowledge graph)\b/i, domainIds: ['knowledge-graphs', 'knowledge-representation', 'ontology-engineering', 'data-provenance', 'data-governance', 'information-retrieval-systems', 'information-architecture', 'privacy-engineering'] },

  // Part 7: Cybersecurity & Digital Investigation
  { pattern: /\b(cyber|security|infosec|zero trust|threat model|risk assessment|security architecture|attack surface|hardening|cwe|cve|owasp)\b/i, domainIds: ['cybersecurity', 'security-architecture', 'application-security', 'risk-assessment', 'information-security', 'security-auditing'] },
  { pattern: /\b(network security|firewall|mtls|waf|ddos|ids|ips|vpn|dnssec|micro-segmentation|packet|port scan)\b/i, domainIds: ['network-security', 'cybersecurity', 'security-architecture'] },
  { pattern: /\b(xss|csrf|ssrf|sql injection|idor|bola|appsec|sast|dast|sbom|cloud security|iam|oidc|oauth|pkce|fido2|passkey|sso|rbac|abac)\b/i, domainIds: ['application-security', 'cloud-security', 'identity-management', 'information-security'] },
  { pattern: /\b(encrypt|cipher|aes|chacha|tls|aead|argon2|kms|hsm|key rotation|hash|privacy|differential privacy|tokenization|pseudonymization|cryptograph)\b/i, domainIds: ['encryption', 'cryptography-mathematics', 'privacy-engineering', 'identity-management'] },
  { pattern: /\b(forensic|malware|ransomware|yara|ioc|incident response|breach|compromise|triage|containment|eradication|threat intel|ttp|att&ck|pentest|penetration test|ethical hack|vulnerability|reverse engineer|digital evidence|chain of custody|blockchain forensic|fraud|chargeback|anomaly|account takeover)\b/i, domainIds: ['digital-forensics', 'malware-analysis', 'incident-response', 'threat-intelligence', 'vulnerability-assessment', 'penetration-testing', 'ethical-hacking', 'digital-evidence-analysis', 'blockchain-forensics', 'fraud-detection', 'reverse-engineering'] },

  // Part 8: Image Generation & Visual Creation
  { pattern: /\b(text-to-image|generate\s+(?:an?\s+)?image|create\s+(?:an?\s+)?image|image prompt|prompt.*image|draw|artwork|visual creation|image synthesis|image generation)\b/i, domainIds: ['text-to-image-generation', 'image-synthesis', 'digital-painting', 'concept-art', 'generative-ai'] },
  { pattern: /\b(image-to-image|img2img|style transfer|reconstruct)\b/i, domainIds: ['image-to-image-generation', 'image-reconstruction', 'image-synthesis'] },
  { pattern: /\b(photoreal|portrait|headshot|character|fantasy|anime|manga|chibi|cinematic|digital painting|watercolor|oil painting|concept art|illustration|vector|svg|raster|pixel art|background|wallpaper|procedural|shader|glsl|perlin)\b/i, domainIds: ['photorealistic-generation', 'portrait-generation', 'character-generation', 'fantasy-art-generation', 'anime-generation', 'cinematic-image-generation', 'digital-painting', 'concept-art', 'vector-illustration', 'raster-illustration', 'background-generation', 'procedural-image-generation'] },
  { pattern: /\b(scientific illustration|medical diagram|anatomy diagram|architectural|archviz|interior render|product shot|product visual|mockup|real photo|find\s+(?:a\s+)?photo|visual reference)\b/i, domainIds: ['scientific-illustration', 'architectural-visualisation', 'product-visualisation', 'visual-reference-retrieval', 'computer-vision'] },

  // Part 9: Photo Editing & Image Processing
  { pattern: /\b(retouch|frequency separation|blemish|restore photo|image restoration|upscal|super resolution|sharpen|unsharp|deblur|denoise|noise reduction|deconvolution)\b/i, domainIds: ['photo-retouching', 'image-restoration', 'image-upscaling', 'image-sharpening', 'image-denoising', 'image-reconstruction'] },
  { pattern: /\b(colou?r correct|colou?r grad|white balance|lut|tone map|colou?ri[sz]|black and white to color|sepia|face enhanc|lighting correct|religh|shadow enhanc|contact shadow|texture enhanc)\b/i, domainIds: ['colour-correction', 'colour-grading', 'image-colourisation', 'face-enhancement', 'lighting-correction', 'shadow-enhancement', 'texture-enhancement'] },
  { pattern: /\b(remove background|background remov|background replac|swap background|remove object|object remov|object replac|magic eraser|inpaint|outpaint|uncrop|expand canvas|segment|mask|composit|alpha matte|cutout|transparent png)\b/i, domainIds: ['background-removal', 'background-replacement', 'object-removal', 'object-replacement', 'image-inpainting', 'image-outpainting', 'image-segmentation', 'image-compositing', 'image-to-image-generation'] },

  // Part 10: Graphic Design & Branding
  { pattern: /\b(logo|wordmark|monogram|brand identity|branding|brand guide|style guide|rebrand|typography|font pairing|kerning|leading|serif|sans[- ]serif|contrast|wcag)\b/i, domainIds: ['logo-design', 'brand-identity', 'typography', 'visual-communication', 'vector-illustration'] },
  { pattern: /\b(flyer|poster|banner|billboard|ooh|sticker|die.?cut|business card|visiting card|id card|badge|lanyard|packaging|dieline|box design|church graphic|sermon series|worship slide|cmyk|bleed|300\s*dpi|print spec)\b/i, domainIds: ['flyer-design', 'poster-design', 'banner-design', 'billboard-design', 'sticker-design', 'business-card-design', 'id-card-design', 'packaging-design', 'church-graphics'] },
  { pattern: /\b(magazine|book cover|album cover|vinyl cover|social media|carousel|thumbnail|infographic|advertising|ad creative|editorial|lookbook|gestalt|visual hierarchy|visual communication|copywriting|layout|grid)\b/i, domainIds: ['magazine-design', 'book-cover-design', 'album-cover-design', 'social-media-design', 'infographic-design', 'advertising-design', 'editorial-design', 'visual-communication'] },
  // Part 11: 3D Design & Digital Modelling
  { pattern: /\b(3d|blender|maya|cinema\s*4d|c4d|zbrush|houdini|sub-?d|retopolog|topology|mesh|polygon|sculpt|sculpting|procedural\s+model|geometry\s+nodes|nurbs|voxel)\b/i, domainIds: ['3d-modelling', '3d-sculpting', 'digital-sculpting', 'procedural-modelling', '3d-character-design'] },
  { pattern: /\b(3d\s+render|path\s+trac|ray\s+trac|cycles|arnold|octane|redshift|pbr|brdf|bsdf|uv\s+unwrap|texel|substance\s+painter|normal\s+map|hdri|3d\s+light|3d\s+material|3d\s+textur|3d\s+logo|3d\s+typograph|3d\s+text|3d\s+product|packshot|acescg)\b/i, domainIds: ['3d-rendering', '3d-texturing', '3d-lighting', '3d-materials', '3d-logo-design', '3d-typography', '3d-product-rendering'] },
  { pattern: /\b(3d\s+environment|3d\s+architect|3d\s+interior|3d\s+exterior|archviz|cad|solidworks|fusion\s*360|freecad|onshape|step\s+file|b-rep|three\.?js|webgl|webgpu|gltf|unreal\s+engine|real-?time\s+render|mocap|motion\s+capture)\b/i, domainIds: ['3d-environment-design', '3d-architecture', '3d-interior-design', '3d-exterior-design', 'cad-modelling', 'real-time-rendering', 'motion-capture', '3d-animation'] },

  // Part 12: Video Production & Cinematography
  { pattern: /\b(text-?to-?video|image-?to-?video|video-?to-?video|vid2vid|ai\s+video|video\s+edit|video\s+restor|vhs|deinterlac|video\s+upscal|video\s+compress|ffmpeg|h\.?264|h\.?265|hevc|av1|prores|codec|bitrate)\b/i, domainIds: ['text-to-video', 'image-to-video', 'video-to-video', 'ai-video-editing', 'video-restoration', 'video-upscaling', 'video-compression'] },
  { pattern: /\b(cinematograph|filmmak|film\s+production|documentary|music\s+video|commercial\s+video|advertisement\s+production|video\s+ad|storyboard|animatic|scene\s+composition|framing|shot\s+list|call\s+sheet|screenplay|focal\s+length|shutter\s+angle|camera\s+simulat|anamorphic)\b/i, domainIds: ['cinematography', 'documentary-production', 'film-production', 'music-video-production', 'advertisement-production', 'storyboarding', 'scene-composition', 'camera-simulation'] },
  { pattern: /\b(virtual\s+production|icvfx|led\s+volume|vfx|visual\s+effects|chroma\s+key|green\s+screen|rotoscop|motion\s+graphics|mograph|lower\s+third|davinci\s+resolve|video\s+colou?r\s+grad|motion\s+track|match\s+mov|planar\s+track)\b/i, domainIds: ['virtual-production', 'visual-effects', 'motion-graphics', 'video-colour-grading', 'motion-tracking'] },

  // Part 13: Animation & Motion Design
  { pattern: /\b(2d\s+animat|3d\s+animat|animat(?:ion|ing|e)|character\s+animat|walk\s+cycle|facial\s+animat|blendshape|facs|lip\s+sync|lip\s+synchroni[sz]|viseme|cartoon|anime\s+animat|sakuga|cel\s+animat|rigging|character\s+rig|weight\s+paint|keyframe)\b/i, domainIds: ['2d-animation', '3d-animation-motion', 'character-animation', 'facial-animation', 'lip-synchronisation', 'cartoon-animation', 'anime-animation', 'rigging', 'motion-capture-animation'] },
  { pattern: /\b(logo\s+animat|text\s+animat|kinetic\s+typograph|explainer\s+animat|explainer\s+video|particle\s+animat|particle\s+system|motion\s+design|easing\s+curve|spring\s+physics|lottie|rive|fx\s+animat|vfx\s+animat)\b/i, domainIds: ['logo-animation', 'text-animation', 'explainer-animation', 'particle-animation', 'motion-design', 'visual-effects-animation'] },

  // Part 14: Music & Audio Engineering
  { pattern: /\b(ai\s+music|music\s+generat|songwrit|lyric|lyrics|beat\s+product|make\s+a\s+beat|808|afrobeat|instrumental|chord\s+progression|melody|music\s+transcript|audio\s+to\s+midi|sheet\s+music|bpm|daw)\b/i, domainIds: ['ai-music-generation', 'songwriting', 'lyric-writing', 'beat-production', 'instrumental-production', 'music-transcription'] },
  { pattern: /\b(vocal\s+generat|voice\s+clon|text-?to-?speech|tts|speech\s+recognit|speech-?to-?text|diarization|whisper|vocal\s+separat|acapella|music\s+separat|stem\s+split|demucs|podcast)\b/i, domainIds: ['vocal-generation', 'voice-cloning', 'text-to-speech', 'speech-recognition', 'vocal-separation', 'music-separation', 'podcast-production'] },
  { pattern: /\b(audio\s+restor|audio\s+enhanc|noise\s+reduct|denoise\s+audio|de-?reverb|de-?clip|audio\s+mix|mixing\s+engineer|audio\s+master|lufs|true\s+peak|equaliz|sidechain|reverb|sound\s+design|sound\s+effects|sfx|foley|synthesizer|web\s+audio)\b/i, domainIds: ['audio-restoration', 'audio-enhancement', 'noise-reduction', 'audio-mixing', 'audio-mastering', 'sound-design', 'sound-effects-generation'] },

  // Part 15: Website, UI & UX Design
  { pattern: /\b(website\s+design|web\s+design|website\s+dev|ui\s+design|ux\s+design|user\s+interface|user\s+experience|wirefram|prototyp|figma|dashboard\s+design|landing\s+page|mobile\s+app\s+design|interaction\s+design|ixd|design\s+system|design\s+tokens|storybook)\b/i, domainIds: ['website-design', 'website-development', 'ui-design', 'ux-design', 'interface-prototyping', 'wireframing', 'dashboard-design', 'landing-page-design', 'mobile-app-design', 'interaction-design', 'design-systems', 'digital-product-design'] },
  { pattern: /\b(accessibility|wcag|a11y|aria|screen\s+reader|responsive\s+design|mobile-?first|container\s+query|core\s+web\s+vitals|web\s+application|digital\s+product|onboarding\s+flow|usability\s+test)\b/i, domainIds: ['accessibility-design', 'responsive-design', 'web-application-development', 'digital-product-design', 'ux-design', 'website-development'] },

  // Part 16: Automation & Intelligent Workflows
  { pattern: /\b(workflow\s+automat|business\s+automat|ai\s+agent\s+automat|agentic\s+workflow|rpa|robotic\s+process|zapier|n8n|multi-?agent\s+orchestrat|intelligent\s+process|bpmn|process\s+mining|automat(?:e|ion|ed))\b/i, domainIds: ['workflow-automation', 'business-automation', 'ai-agent-automation', 'robotic-process-automation', 'multi-agent-orchestration', 'intelligent-process-management'] },
  { pattern: /\b(email\s+automat|document\s+automat|invoice\s+pars|data\s+entry\s+automat|automated\s+research|api\s+integrat|webhook|database\s+automat|automated\s+report|website\s+monitor|uptime|scheduled\s+automat|cron\s+job|scheduler)\b/i, domainIds: ['email-automation', 'document-automation', 'data-entry-automation', 'automated-research', 'api-integration', 'database-automation', 'automated-reporting', 'website-monitoring', 'scheduled-automation'] },

  // Part 17: Robotics & Engineering
  { pattern: /\b(robot|robotics|humanoid|bipedal|swarm\s+robot|autonomous\s+robot|slam|ros\s*2|urdf|kinematics|inverse\s+kinematics|actuator|manipulator|ethercat|mechatronic|servo|pid\s+control|lqr|control\s+theory)\b/i, domainIds: ['robotics', 'humanoid-robotics', 'swarm-robotics', 'autonomous-robotics', 'robotics-engineering', 'mechatronics', 'ai-robotics'] },
  { pattern: /\b(mechanical\s+eng|thermodynamic|fluid\s+mechanic|heat\s+transfer|fea|gear\s+train|electrical\s+eng|three-?phase|power\s+electronic|civil\s+eng|geotechnical|hydrology|structural\s+eng|beam\s+bend|truss|buckling|chemical\s+eng|distillation|reactor\s+design|hazop)\b/i, domainIds: ['mechanical-engineering', 'electrical-engineering', 'civil-engineering', 'structural-engineering', 'chemical-engineering'] },
  { pattern: /\b(computer\s+eng|fpga|verilog|risc-?v|embedded\s+system|microcontroller|firmware|rtos|stm32|esp32|freertos|zephyr|electronics\s+design|pcb|kicad|schematic|sensor\s+eng|sensor\s+fusion|kalman|lidar|industrial\s+automat|plc|scada|modbus|opc-?ua)\b/i, domainIds: ['computer-engineering', 'embedded-systems', 'electronics-design', 'sensor-engineering', 'industrial-automation'] },
  { pattern: /\b(materials\s+eng|materials\s+science|metallurgy|composites|corrosion|aerospace|aerodynamic|orbital\s+mechanic|propulsion|rocket|avionics|biomedical|medical\s+device|biomechanic|prosthetic|systems\s+eng|mbse|sysml|fmea)\b/i, domainIds: ['materials-engineering', 'aerospace-engineering', 'biomedical-engineering', 'systems-engineering'] },

  // Part 18: Physics, Chemistry & Natural Sciences
  { pattern: /\b(classical\s+physics|newtonian|lagrangian|hamiltonian|quantum\s+physics|quantum\s+mechanic|schrodinger|entanglement|astrophysics|black\s+hole|supernova|nuclear\s+physics|radioactiv|half-?life|particle\s+physics|higgs|standard\s+model)\b/i, domainIds: ['classical-physics', 'quantum-physics', 'astrophysics', 'nuclear-physics', 'particle-physics'] },
  { pattern: /\b(thermodynamic|entropy|enthalpy|gibbs\s+free|carnot|electromagnet|maxwell\s+equation|faraday|lorentz\s+force|optics|refraction|diffraction|interference|polarization|photonics|laser)\b/i, domainIds: ['thermodynamics', 'electromagnetism', 'optics'] },
  { pattern: /\b(chemistry|stoichiometry|organic\s+chem|inorganic\s+chem|physical\s+chem|analytical\s+chem|chirality|stereochem|titration|chromatograph|hplc|mass\s+spectrom|electrochem|materials\s+science|nanotech|nanoparticle|graphene|quantum\s+dot)\b/i, domainIds: ['chemistry', 'organic-chemistry', 'inorganic-chemistry', 'physical-chemistry', 'analytical-chemistry', 'materials-science', 'nanotechnology'] },
  { pattern: /\b(geology|plate\s+tectonic|stratigraph|earthquake|volcan|mineralog|atmospheric\s+science|meteorolog|oceanograph|thermohaline|enso|ocean\s+acidif|environmental\s+science|biogeochemical|life\s+cycle\s+assessment)\b/i, domainIds: ['geology', 'atmospheric-science', 'oceanography', 'environmental-science'] },

  // Part 19: Biology & Life Sciences
  { pattern: /\b(biology|microbiolog|microbiome|virolog|virus|bacteriolog|bacteria|mycolog|fungi|parasitolog|parasite|immunolog|antibody|t\s+cell|cytokine|vaccine|autoimmun)\b/i, domainIds: ['biology', 'microbiology', 'virology', 'bacteriology', 'mycology', 'parasitology', 'immunology'] },
  { pattern: /\b(genetics|heredity|mendelian|allele|gwas|epigenetic|molecular\s+biolog|dna\s+replicat|transcription|rna\s+splic|crispr|cell\s+biolog|mitochondria|mitosis|apoptosis|organelle)\b/i, domainIds: ['genetics', 'molecular-biology', 'cell-biology'] },
  { pattern: /\b(biotech|biotechnology|bioinformatic|sequence\s+align|rna-?seq|genomic|scrna-?seq|proteomic|alphafold|synthetic\s+biolog|evolutionary\s+biolog|natural\s+selection|phylogenetic|ecolog|ecosystem|biodiversity|neuroscience|synapse|computational\s+biolog|systems\s+biolog)\b/i, domainIds: ['biotechnology', 'bioinformatics', 'genomics', 'proteomics', 'synthetic-biology', 'evolutionary-biology', 'ecology', 'neuroscience', 'computational-biology', 'systems-biology'] },

  // Part 20: Psychology & Human Behaviour
  { pattern: /\b(cognitive\s+psych|working\s+memory|behavioural\s+psych|behavioral\s+psych|operant\s+condition|social\s+psych|cognitive\s+dissonance|developmental\s+psych|attachment\s+theory|educational\s+psych|neuropsych|personality\s+psych|big\s+five|hexaco|cognitive\s+neuroscience)\b/i, domainIds: ['cognitive-psychology', 'behavioural-psychology', 'social-psychology', 'developmental-psychology', 'educational-psychology', 'neuropsychology', 'personality-psychology', 'cognitive-neuroscience'] },
  { pattern: /\b(behavioural\s+econ|behavioral\s+econ|prospect\s+theory|loss\s+aversion|decision\s+psych|heuristic|sunk\s+cost|human\s+perception|psychophysics|memory\s+research|forgetting\s+curve|attention\s+stud|task\s+switch|learning\s+theory|communication\s+psych|active\s+listen)\b/i, domainIds: ['behavioural-economics', 'decision-psychology', 'human-perception', 'memory-research', 'attention-studies', 'learning-theory', 'communication-psychology'] },

  // Part 21: Philosophy & Human Knowledge
  { pattern: /\b(philosophy|metaphysics|free\s+will|epistemolog|ontology|ethics|ethical|deontolog|utilitarian|virtue\s+ethics|logic|predicate\s+logic|syllogism|aesthetics|existential|kierkegaard|sartre|camus)\b/i, domainIds: ['philosophy', 'metaphysics', 'epistemology', 'ontology', 'ethics', 'logic', 'aesthetics', 'existential-philosophy'] },
  { pattern: /\b(philosophy\s+of\s+science|falsifiab|kuhn|philosophy\s+of\s+mind|consciousness|qualia|philosophy\s+of\s+language|speech\s+act|philosophy\s+of\s+tech|moral\s+philosophy|metaethics|political\s+philosophy|social\s+contract|rawls|philosophy\s+of\s+religion|theodicy)\b/i, domainIds: ['philosophy-of-science', 'philosophy-of-mind', 'philosophy-of-language', 'philosophy-of-technology', 'moral-philosophy', 'political-philosophy', 'philosophy-of-religion'] },

  // Part 22: Business, Economics & Finance
  { pattern: /\b(entrepreneur|startup|product-?market\s+fit|unit\s+economics|business\s+strategy|moat|porter|business\s+intelligence|market\s+research|competitor\s+analysis|product\s+management|brand\s+management|marketing\s+strategy|go-?to-?market|customer\s+analytics|sales\s+analytics)\b/i, domainIds: ['entrepreneurship', 'business-strategy', 'business-intelligence-analytics', 'market-research-strategy', 'competitor-analysis', 'product-management', 'brand-management', 'marketing-strategy', 'customer-analytics', 'sales-analytics'] },
  { pattern: /\b(financial\s+model|financial\s+analysis|investment\s+research|economic\s+research|macroeconom|microeconom|business\s+valuation|dcf|wacc|ebitda|roic|supply\s+chain|operational\s+research|operations\s+research|queuing\s+theory|risk\s+management|portfolio\s+analysis|sharpe\s+ratio|business\s+process\s+eng|six\s+sigma)\b/i, domainIds: ['financial-modelling', 'financial-analysis', 'investment-research', 'economic-research', 'business-valuation', 'supply-chain-management', 'operational-research', 'risk-management', 'portfolio-analysis', 'business-process-engineering'] },

  // Part 23: Law, Governance & Society
  { pattern: /\b(legal\s+research|constitutional|international\s+law|treaty|criminal\s+justice|due\s+process|corporate\s+governance|fiduciary|public\s+admin|political\s+science|electoral|international\s+relations|geopolitic|diplomacy|public\s+policy|institutional\s+analysis|ostrom)\b/i, domainIds: ['legal-research-governance', 'constitutional-analysis', 'international-law', 'criminal-justice-studies', 'corporate-governance', 'public-administration', 'political-science', 'international-relations', 'public-policy', 'institutional-analysis'] },
  { pattern: /\b(sociolog|social\s+capital|anthropolog|ethnograph|human\s+geograph|demograph|fertility\s+rate|population\s+pyramid|cultural\s+studies|polarization|civic\s+trust)\b/i, domainIds: ['sociology', 'anthropology', 'human-geography', 'demography', 'cultural-studies', 'social-psychology-society'] },

  // Part 24: Space, Geography & Environment
  { pattern: /\b(astronomy|telescope|exoplanet|cosmolog|big\s+bang|dark\s+matter|dark\s+energy|planetary\s+science|astrobiolog|space\s+explor|orbital\s+mechanic|hohmann|delta-?v|lagrange|satellite\s+eng|cubesat)\b/i, domainIds: ['astronomy', 'cosmology', 'planetary-science', 'space-exploration', 'orbital-mechanics', 'satellite-engineering'] },
  { pattern: /\b(remote\s+sens|ndvi|sentinel|landsat|gis|geographic\s+info|qgis|postgis|geojson|geospatial\s+intel|geoint|satellite\s+image|climate\s+model|cmip6|environmental\s+monitor|urban\s+plan|population\s+map|geographic\s+visuali[sz]|cartograph|choropleth)\b/i, domainIds: ['remote-sensing', 'geographic-information-systems', 'geospatial-intelligence', 'satellite-image-analysis', 'climate-modelling', 'environmental-monitoring', 'urban-planning', 'population-mapping', 'geographic-visualisation'] },

  // Part 25: Education & Intellectual Development
  { pattern: /\b(curriculum|syllabus|instructional\s+design|edtech|educational\s+tech|personal\s+learning|ultralearning|knowledge\s+retention|spaced\s+repetition|active\s+recall|fsrs|anki|memory\s+technique|mnemonic|memory\s+palace)\b/i, domainIds: ['curriculum-development', 'instructional-design', 'educational-technology', 'personal-learning-systems', 'knowledge-retention', 'memory-techniques'] },
  { pattern: /\b(critical\s+thinking\s+train|research\s+train|skill\s+development|skill\s+acquisit|learning\s+analytics|knowledge\s+tracing|academic\s+assessment|rubric|exam\s+design|lms|learning\s+management|scorm|knowledge\s+organi[sz]|zettelkasten|second\s+brain|intellectual\s+development|growth\s+mindset)\b/i, domainIds: ['critical-thinking-training', 'research-training', 'skill-development', 'learning-analytics', 'academic-assessment', 'educational-psychology-learning', 'learning-management-systems', 'knowledge-organisation', 'intellectual-development'] },

  // Part 26: Future Technologies & Innovation
  { pattern: /\b(quantum\s+ai|quantum\s+machine\s+learning|qubit|brain-?computer|bci|neural\s+interface|spatial\s+comput|openxr|webxr|augmented\s+reality|virtual\s+reality|extended\s+reality|xr|digital\s+twin|autonomous\s+vehicle|self-?driving|advanced\s+robotics)\b/i, domainIds: ['agi-future-research', 'quantum-ai', 'brain-computer-interfaces', 'spatial-computing', 'augmented-reality', 'virtual-reality', 'extended-reality', 'digital-twins', 'autonomous-vehicles', 'advanced-robotics'] },
  { pattern: /\b(biofoundry|precision\s+ferment|nanomanufactur|metasurface|advanced\s+material|metamaterial|perovskite|solid-?state\s+battery|fusion\s+energy|tokamak|stellarator|human-?machine|smart\s+cit|biotech.*innovat|gene\s+therapy|car-?t|autonomous\s+infra|microgrid|neuromorphic|spiking\s+neural|emerging\s+tech|trl)\b/i, domainIds: ['synthetic-biology-innovation', 'nanotechnology-innovation', 'advanced-materials', 'fusion-energy-research', 'human-machine-collaboration', 'smart-cities', 'biotechnology-innovation', 'autonomous-infrastructure', 'neuromorphic-computing', 'emerging-technology-research'] },
];

const CORE_SYNTHESIS_IDS = new Set([
  'first-principles-thinking',
  'critical-thinking',
  'systems-thinking',
  'deep-research',
  'fact-checking',
  'source-evaluation',
  'statistical-modelling',
  'system-architecture',
  'security-architecture',
  'data-analytics',
  'visual-communication',
  'digital-product-design',
  'workflow-automation',
  'systems-engineering',
]);

const COMPLEMENTARY_PART_ANCHORS: Record<number, string> = {
  1: 'artificial-intelligence',
  2: 'deep-research',
  3: 'first-principles-thinking',
  4: 'mathematical-modelling',
  5: 'system-architecture',
  6: 'data-analytics',
  7: 'cybersecurity',
  8: 'image-synthesis',
  9: 'colour-grading',
  10: 'visual-communication',
  11: '3d-modelling',
  12: 'cinematography',
  13: 'motion-design',
  14: 'sound-design',
  15: 'digital-product-design',
  16: 'workflow-automation',
  17: 'systems-engineering',
  18: 'classical-physics',
  19: 'biology',
  20: 'cognitive-psychology',
  21: 'epistemology',
  22: 'business-strategy',
  23: 'public-policy',
  24: 'geographic-information-systems',
  25: 'curriculum-development',
  26: 'emerging-technology-research',
};

function tokenizeQuery(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+\-/#.\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);
}

const shortKeywordRegexCache = new Map<string, RegExp>();

function matchesKeyword(cleanLower: string, kw: string): boolean {
  const k = kw.toLowerCase();
  if (!k) return false;
  if (k.length <= 4 && /^[a-z0-9]+$/.test(k)) {
    let re = shortKeywordRegexCache.get(k);
    if (!re) {
      re = new RegExp(`\\b${k}\\b`, 'i');
      shortKeywordRegexCache.set(k, re);
    }
    return re.test(cleanLower);
  }
  return cleanLower.includes(k);
}

export function searchMasterDirectory(
  query: string,
  limit = 16
): Array<{ part: MasterDirectoryPart; entry: MasterDomainEntry; score: number }> {
  const clean = String(query || '').trim().toLowerCase();
  if (!clean) return [];
  const tokens = tokenizeQuery(clean);
  const boostedIds = new Set<string>();
  for (const rule of CONCEPT_DOMAIN_BOOSTS) {
    if (rule.pattern.test(clean)) {
      for (const id of rule.domainIds) boostedIds.add(id);
    }
  }

  const results: Array<{ part: MasterDirectoryPart; entry: MasterDomainEntry; score: number }> = [];

  for (const part of MASTER_KNOWLEDGE_DIRECTORY.parts) {
    for (const entry of part.entries) {
      let score = 0;
      const lowerName = entry.name.toLowerCase();
      if (clean.includes(lowerName)) score += 12;
      if (boostedIds.has(entry.id)) score += 7;
      for (const kw of entry.keywords) {
        if (matchesKeyword(clean, kw)) score += 7;
      }
      const nameAndKw = `${lowerName} ${entry.keywords.join(' ')}`.toLowerCase();
      const haystack = `${nameAndKw} ${entry.coreMechanics} ${entry.keyArchitectures} ${entry.tradeOffsAndPitfalls}`.toLowerCase();
      for (const tok of tokens) {
        if (tok.length >= 3) {
          if (nameAndKw.includes(tok)) score += 2;
          else if (haystack.includes(tok)) score += 1;
        }
      }
      if (score >= 3) {
        results.push({ part, entry, score });
      }
    }
  }

  // Fallback activation for substantive non-trivial prompts so Inans always draws on multi-part reasoning + research domains
  if (results.length === 0 && clean.length >= 16) {
    for (const part of MASTER_KNOWLEDGE_DIRECTORY.parts) {
      for (const entry of part.entries) {
        if (CORE_SYNTHESIS_IDS.has(entry.id)) {
          results.push({ part, entry, score: 4 });
        }
      }
    }
  }

  const sorted = results.sort((a, b) => b.score - a.score);
  // First select the highest-scoring domain from each distinct Part to ensure cross-part fusion across Parts 1–26
  const selected: Array<{ part: MasterDirectoryPart; entry: MasterDomainEntry; score: number }> = [];
  const seenIds = new Set<string>();
  const seenParts = new Set<number>();

  for (const item of sorted) {
    if (selected.length >= limit) break;
    if (!seenParts.has(item.part.partNumber)) {
      seenParts.add(item.part.partNumber);
      seenIds.add(item.entry.id);
      selected.push(item);
    }
  }

  // Fill second-tier strongest domain matches before any broad anchor padding
  for (const item of sorted) {
    if (selected.length >= limit) break;
    if (!seenIds.has(item.entry.id)) {
      seenIds.add(item.entry.id);
      selected.push(item);
    }
  }

  // For broad substantive queries (>20 chars) where fewer than 6 Parts matched, surface anchor domains from missing Parts
  if (clean.length >= 20 && seenParts.size < 6 && selected.length < limit) {
    for (const part of MASTER_KNOWLEDGE_DIRECTORY.parts) {
      if (selected.length >= limit) break;
      if (seenParts.has(part.partNumber)) continue;
      const anchorId = COMPLEMENTARY_PART_ANCHORS[part.partNumber];
      const anchorEntry = part.entries.find((e) => e.id === anchorId) || part.entries[0];
      if (anchorEntry && !seenIds.has(anchorEntry.id)) {
        seenParts.add(part.partNumber);
        seenIds.add(anchorEntry.id);
        selected.push({ part, entry: anchorEntry, score: 2 });
      }
    }
  }

  return selected.sort((a, b) => b.score - a.score);
}

let cachedCompactFullIndex: string | null = null;

function buildCompactFullIndex(): string {
  if (cachedCompactFullIndex) return cachedCompactFullIndex;
  cachedCompactFullIndex = MASTER_KNOWLEDGE_DIRECTORY.parts
    .map(
      (p) =>
        `• PART ${p.partNumber} — ${p.title.toUpperCase()} [${p.pillar}] (${p.entries.length}): ${p.entries
          .map((e) => e.name)
          .join(', ')}`
    )
    .join('\n');
  return cachedCompactFullIndex;
}

export function getMasterDirectoryPromptContext(userInput?: string): string {
  const totalDomains = MASTER_KNOWLEDGE_DIRECTORY.parts.reduce((acc, p) => acc + p.entries.length, 0);
  const cleanInput = String(userInput || '').trim();

  // Detect explicit part references like "part 5", "part twenty-six", "parts 1 to 26", "all parts"
  const requestedPartNumbers = new Set<number>();
  const digitMatches = cleanInput.matchAll(/\bparts?\s*(\d+)(?:\s*(?:-|to|through|and|&|,)\s*(\d+))?\b/gi);
  for (const m of digitMatches) {
    const start = parseInt(m[1], 10);
    const end = m[2] ? parseInt(m[2], 10) : start;
    for (let n = Math.min(start, end); n <= Math.max(start, end); n++) {
      if (n >= 1 && n <= 50) requestedPartNumbers.add(n);
    }
  }
  const wordPartMatches = cleanInput.matchAll(
    /\bparts?\s+(twenty[- ]?(?:one|two|three|four|five|six)|twenty|nineteen|eighteen|seventeen|sixteen|fifteen|fourteen|thirteen|twelve|eleven|ten|nine|eight|seven|six|five|four|three|two|one)\b/gi
  );
  for (const m of wordPartMatches) {
    const key = m[1].toLowerCase().replace(/\s+/g, '-');
    const num = WORD_PART_NUMBERS[key];
    if (num) requestedPartNumbers.add(num);
  }

  const isDirectoryOverviewQuery =
    requestedPartNumbers.size > 0 ||
    /\b(master directory|knowledge directory|knowledge catalogue|what do you know|what can you do|what are you trained|trained on|in your brain|your brain|all parts|every part|all the knowledge|those i sent|disciplines|domains|\d{2,4}\+?\s+domains|curriculum|reference library)\b/i.test(
      cleanInput
    );

  const isCasualGreeting =
    !isDirectoryOverviewQuery &&
    cleanInput.length <= 45 &&
    /^(hi|hello|hey|yo|sup|good\s+(morning|afternoon|evening)|how\s+are\s+you|thanks|thank\s+you|ok|okay)\b/i.test(cleanInput);

  const partRangeLabel = `Parts 1–${MASTER_KNOWLEDGE_DIRECTORY.parts.length}`;

  if (isCasualGreeting) {
    return `\n${MASTER_DIRECTORY_START}\nMASTER KNOWLEDGE DIRECTORY: ${MASTER_KNOWLEDGE_DIRECTORY.parts.length} Parts / ${totalDomains}+ domains ready (core index, not a ceiling; keep casual greetings warm and brief).\n${MASTER_DIRECTORY_END}\n`;
  }

  const matched = cleanInput ? searchMasterDirectory(cleanInput, isDirectoryOverviewQuery ? 8 : 6) : [];
  const compactIndex = buildCompactFullIndex();

  const header = `${MASTER_DIRECTORY_START}
MASTER KNOWLEDGE DIRECTORY (${MASTER_KNOWLEDGE_DIRECTORY.parts.length} Parts, ${totalDomains} Core Mapped Domains across ${partRangeLabel} — PLUS unbounded open-domain mastery beyond ${totalDomains}):
Treat these ${totalDomains} mapped domains as an active core index, NEVER a ceiling. Apply the same precision and depth to any unlisted, hyper-niche, emerging, or cross-disciplinary field beyond ${totalDomains} using first-principles synthesis and live/academic tools—never claim a topic is outside your scope because it isn't listed, and avoid jargon dumping.

CORE ${totalDomains}-DOMAIN INDEX (${partRangeLabel}):
${compactIndex}`;

  if (isDirectoryOverviewQuery) {
    const targetParts =
      requestedPartNumbers.size > 0
        ? MASTER_KNOWLEDGE_DIRECTORY.parts.filter((p) => requestedPartNumbers.has(p.partNumber))
        : MASTER_KNOWLEDGE_DIRECTORY.parts;
    const partsToFormat = targetParts.length > 0 ? targetParts : MASTER_KNOWLEDGE_DIRECTORY.parts;
    const partSummaries = partsToFormat
      .map((p) => `PART ${p.partNumber}: ${p.title.toUpperCase()} [${p.pillar}] — ${p.summary}`)
      .join('\n');
    const deepSection =
      matched.length > 0
        ? `\n\nMATCHED DEEP DOMAIN SPECS:\n${matched
            .map(
              ({ part, entry }) =>
                `• [Part ${part.partNumber}: ${part.title} -> ${entry.name}]\n  Mechanics: ${entry.coreMechanics}\n  Architectures: ${entry.keyArchitectures}\n  Trade-offs: ${entry.tradeOffsAndPitfalls}`
            )
            .join('\n')}`
        : '';
    return `\n${header}\n\nPART SCOPE & CAPABILITY SUMMARIES:\n${partSummaries}${deepSection}\n${MASTER_DIRECTORY_END}\n`;
  }

  if (matched.length > 0) {
    const deepBlocks = matched
      .map(
        ({ part, entry }) =>
          `• [Part ${part.partNumber}: ${entry.name}] Mechanics: ${entry.coreMechanics} | Key: ${entry.keyArchitectures} | Trade-offs: ${entry.tradeOffsAndPitfalls}`
      )
      .join('\n');

    return `\n${header}\n\nACTIVATED DOMAIN SPECS FOR THIS TURN:\n${deepBlocks}\n${MASTER_DIRECTORY_END}\n`;
  }

  const openDomainNote = cleanInput
    ? `\n\nOPEN-DOMAIN EXTENSION: No single exact core card matched "${cleanInput.slice(0, 90)}" — synthesize directly from governing first-principles mechanics across the closest adjacent disciplines and verify with live/academic tools as needed.`
    : '';
  return `\n${header}${openDomainNote}\n${MASTER_DIRECTORY_END}\n`;
}

export function refreshMasterDirectoryInInstruction(
  existingInstruction: string,
  queryContext?: string
): string {
  const base = String(existingInstruction || '').trim();
  const freshBlock = getMasterDirectoryPromptContext(queryContext);
  if (!base) return freshBlock;

  const escapedStart = MASTER_DIRECTORY_START.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const escapedEnd = MASTER_DIRECTORY_END.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const delimitedRegex = new RegExp(`\\n?${escapedStart}[\\s\\S]*?${escapedEnd}\\n?`, 'g');
  if (delimitedRegex.test(base)) {
    return base.replace(delimitedRegex, freshBlock);
  }

  // Fallback for pre-delimiter client cached instructions (both ACTIVE: summary and CONTEXT/overview blocks)
  const legacyRegex = /\n?MASTER KNOWLEDGE DIRECTORY[^\n]*(?:\n(?!BUILT-IN CAPABILITY SUITE|ACTIVE MODE|FULL BUILT-IN|━)[^\n]*)*/;
  if (legacyRegex.test(base)) {
    return base.replace(legacyRegex, freshBlock);
  }

  return `${base}\n\n${freshBlock}`;
}

export function stripMasterDirectoryBlock(existingInstruction: string): string {
  const base = String(existingInstruction || '').trim();
  if (!base) return '';
  const escapedStart = MASTER_DIRECTORY_START.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const escapedEnd = MASTER_DIRECTORY_END.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const delimitedRegex = new RegExp(`\\n?${escapedStart}[\\s\\S]*?${escapedEnd}\\n?`, 'g');
  return base
    .replace(delimitedRegex, '\n')
    .replace(/\n?MASTER KNOWLEDGE DIRECTORY[^\n]*(?:\n(?!BUILT-IN CAPABILITY SUITE|ACTIVE MODE|FULL BUILT-IN|━)[^\n]*)*/g, '\n')
    .trim();
}

export interface DomainToolRecommendation {
  functionName: string;
  purpose: string;
}

export const PART_TO_TOOL_RECOMMENDATIONS: Record<number, DomainToolRecommendation[]> = {
  1: [
    { functionName: 'lookup_technical_and_scholarly_docs', purpose: 'Consult formal AI/ML architectures, transformers, RAG & evaluation specs' },
    { functionName: 'search_academic_papers', purpose: 'Retrieve peer-reviewed AI/ML research from arXiv, OpenAlex & Crossref' },
    { functionName: 'python_interpreter', purpose: 'Prototype and verify ML math, tensor shapes, or evaluation metrics in Python' },
    { functionName: 'code_and_data_interpreter', purpose: 'Simulate algorithms or evaluate model metrics in sandboxed JS' },
  ],
  2: [
    { functionName: 'search_live_web', purpose: 'Search primary live web sources, publishers, technical docs & news' },
    { functionName: 'browse_webpage', purpose: 'Inspect live URLs with automatic reader/archive/search failover' },
    { functionName: 'search_academic_papers', purpose: 'Retrieve academic studies, DOIs, and scientific literature' },
    { functionName: 'verify_web_links', purpose: 'Verify HTTP reachability and destination URLs before citing' },
    { functionName: 'search_social_discussions', purpose: 'Survey community discourse & sentiment across public forums' },
    { functionName: 'lookup_wikipedia_knowledge', purpose: 'Check secondary encyclopedic context or live news headlines' },
  ],
  3: [
    { functionName: 'evaluate_decision_matrix', purpose: 'Score competing options, weigh trade-offs, and commit to a clear choice' },
    { functionName: 'analyze_dialectical_perspectives', purpose: 'Steelman opposing hypotheses and expose hidden blind-spot assumptions' },
    { functionName: 'generate_action_roadmap', purpose: 'Sequence milestones, dependencies, and contingencies into an action plan' },
  ],
  4: [
    { functionName: 'python_interpreter', purpose: 'Execute exact numerical, symbolic, statistical & probabilistic Python 3.11 verification' },
    { functionName: 'calculate_and_convert', purpose: 'Run deterministic math, unit conversions, and loan/compound interest formulas' },
    { functionName: 'code_and_data_interpreter', purpose: 'Compute linear regressions, percentiles, variance, and iterative models' },
    { functionName: 'create_interactive_artifact', purpose: 'Build interactive mathematical visualizations, graphs, and physics sims' },
  ],
  5: [
    { functionName: 'code_and_data_interpreter', purpose: 'Verify JavaScript algorithms, parsers, and data structures live' },
    { functionName: 'python_interpreter', purpose: 'Run Python backend/algorithm tests in an isolated sandbox' },
    { functionName: 'lookup_technical_and_scholarly_docs', purpose: 'Check MDN, IETF RFC, W3C, and standard API specifications' },
    { functionName: 'grep_workspace_files', purpose: 'Search line-numbered patterns across uploaded/workspace codebases' },
    { functionName: 'read_workspace_file', purpose: 'Inspect exact file slices, CSV columns, and JSON schemas' },
    { functionName: 'edit_workspace_file', purpose: 'Generate surgical file patches with diff previews' },
    { functionName: 'create_interactive_artifact', purpose: 'Launch runnable interactive web app/UI prototypes directly in chat' },
  ],
  6: [
    { functionName: 'extract_structured_data', purpose: 'Parse CSV/JSON/Markdown tables, compute column stats, and convert formats' },
    { functionName: 'python_interpreter', purpose: 'Run statistical modeling, cohort analytics, and data transformations' },
    { functionName: 'code_and_data_interpreter', purpose: 'Aggregate, group, and compute KPIs cleanly on structured datasets' },
    { functionName: 'create_interactive_artifact', purpose: 'Render interactive charts, dashboards, and visual data explorers' },
  ],
  7: [
    { functionName: 'lookup_technical_and_scholarly_docs', purpose: 'Reference OWASP, NIST, IETF TLS/OAuth RFCs, and security standards' },
    { functionName: 'search_live_web', purpose: 'Look up current CVEs, security advisories, and remediation docs' },
    { functionName: 'verify_web_links', purpose: 'Inspect HTTP status codes and redirect chains for suspicious URLs' },
    { functionName: 'extract_structured_data', purpose: 'Extract IOCs, timestamps, or log patterns cleanly with regex/tabular parsing' },
    { functionName: 'python_interpreter', purpose: 'Verify cryptographic primitives, entropy, and forensic log parsing' },
  ],
  8: [
    { functionName: 'generate_raster_image', purpose: 'Synthesize original PNG/JPG visual artwork with automatic photo/SVG studio failover' },
    { functionName: 'retrieve_real_photo', purpose: 'Retrieve verified real-world JPG/PNG photographs with honest attribution' },
    { functionName: 'create_interactive_artifact', purpose: 'Build crisp bespoke SVG illustrations & visual concepts exportable as PNG' },
  ],
  9: [
    { functionName: 'generate_raster_image', purpose: 'Perform visual retouching, relighting, restoration, and targeted feedback edits' },
    { functionName: 'retrieve_real_photo', purpose: 'Locate clean high-resolution real photo references' },
    { functionName: 'create_interactive_artifact', purpose: 'Provide interactive color-grading/SVG/canvas visual adjustment previews' },
  ],
  10: [
    { functionName: 'generate_raster_image', purpose: 'Generate logos, posters, flyers, banners, covers, and brand visuals (with instant SVG studio failover)' },
    { functionName: 'create_interactive_artifact', purpose: 'Craft precision vector SVG brand systems, flyers, typography layouts & PNG-exportable designs' },
    { functionName: 'retrieve_real_photo', purpose: 'Source real editorial photography references for brand mockups' },
  ],
  11: [
    { functionName: 'create_interactive_artifact', purpose: 'Build interactive WebGL/Three.js/Canvas 3D viewers, product turntables, procedural geometry & lighting demos' },
    { functionName: 'generate_raster_image', purpose: 'Generate photorealistic 3D renders, architectural visuals, 3D logos/typography & turnaround concepts' },
    { functionName: 'retrieve_real_photo', purpose: 'Source authentic material, architecture, interior & product reference photographs' },
    { functionName: 'python_interpreter', purpose: 'Compute parametric CAD geometry, projection matrices, lighting ratios & tolerances' },
    { functionName: 'lookup_technical_and_scholarly_docs', purpose: 'Check glTF, USD, WebGL/WebGPU & PBR material standards' },
  ],
  12: [
    { functionName: 'generate_raster_image', purpose: 'Create storyboard frames, lighting/composition style frames & scene concept plates' },
    { functionName: 'create_interactive_artifact', purpose: 'Build interactive storyboard boards, shot lists, camera FOV calculators & color-grading previews' },
    { functionName: 'generate_action_roadmap', purpose: 'Organize pre-production, shooting schedules, post-production & delivery milestones' },
    { functionName: 'create_and_export_file', purpose: 'Export scripts, shot lists, SRT caption files & production briefs' },
    { functionName: 'search_live_web', purpose: 'Check camera specs, video codecs, FFmpeg flags & post-production workflows' },
  ],
  13: [
    { functionName: 'create_interactive_artifact', purpose: 'Render live 2D/3D CSS, SVG, Canvas & WebGL animations, animated logos, kinetic type & particle systems' },
    { functionName: 'generate_raster_image', purpose: 'Generate character sheets, turnaround references, keyframes & stylized cartoon/anime stills' },
    { functionName: 'code_and_data_interpreter', purpose: 'Calculate easing curves, spring physics, frame timing & keyframe interpolation' },
  ],
  14: [
    { functionName: 'create_interactive_artifact', purpose: 'Build interactive Web Audio API synthesizers, drum beatmakers, chord/scale explorers & EQ/metronome tools' },
    { functionName: 'python_interpreter', purpose: 'Run DSP/FFT math, BPM-to-ms delay tables, acoustics & MIDI/music-theory scripts' },
    { functionName: 'create_and_export_file', purpose: 'Export lyrics, chord charts, song sheets, podcast scripts & show notes' },
    { functionName: 'search_live_web', purpose: 'Look up loudness standards, DAW tools, microphones & audio engineering references' },
  ],
  15: [
    { functionName: 'create_interactive_artifact', purpose: 'Launch live responsive websites, UI/UX prototypes, wireframes, dashboards, landing pages & design systems' },
    { functionName: 'lookup_technical_and_scholarly_docs', purpose: 'Verify WCAG 2.2 accessibility, W3C ARIA & MDN HTML/CSS specifications' },
    { functionName: 'generate_raster_image', purpose: 'Create bespoke hero visuals, UI artwork & product mockup imagery' },
    { functionName: 'create_and_export_file', purpose: 'Export design tokens JSON, HTML/CSS/TSX prototypes & UX specification docs' },
  ],
  16: [
    { functionName: 'manage_automations', purpose: 'Create, inspect, toggle & schedule recurring Inans automation rules' },
    { functionName: 'plugin_integration', purpose: 'Connect external REST APIs, webhooks & workflow plugins safely' },
    { functionName: 'computer_use_action', purpose: 'Plan safe step-by-step browser and desktop UI interaction workflows' },
    { functionName: 'gmail_workspace', purpose: 'Search, read & draft email automation workflows with explicit send confirmation' },
    { functionName: 'google_calendar_workspace', purpose: 'Inspect and schedule calendar-driven automation events' },
    { functionName: 'extract_structured_data', purpose: 'Parse, normalize & validate CSV, JSON, log & document data cleanly' },
    { functionName: 'search_live_web', purpose: 'Run multi-source automated research and monitoring checks' },
  ],
  17: [
    { functionName: 'python_interpreter', purpose: 'Solve kinematics, PID/MPC control, beam/FEA mechanics, circuits, thermo, orbital & numerical engineering math' },
    { functionName: 'calculate_and_convert', purpose: 'Execute exact SI/imperial unit conversions & deterministic engineering formulas' },
    { functionName: 'search_academic_papers', purpose: 'Retrieve IEEE/arXiv/OpenAlex robotics, mechatronics, materials, aerospace & biomedical papers' },
    { functionName: 'lookup_technical_and_scholarly_docs', purpose: 'Reference ISO/IEC/IEEE engineering standards & embedded bus documentation' },
    { functionName: 'create_interactive_artifact', purpose: 'Build interactive PID/kinematics sims, circuit/truss diagrams & engineering trade-off calculators' },
  ],
  18: [
    { functionName: 'python_interpreter', purpose: 'Verify physics, quantum, thermo, stoichiometry, kinetics & earth-science equations numerically' },
    { functionName: 'calculate_and_convert', purpose: 'Run exact SI unit conversions, physical constants & quantitative formulas' },
    { functionName: 'search_academic_papers', purpose: 'Retrieve peer-reviewed physics, chemistry, materials & earth-science papers' },
    { functionName: 'lookup_technical_and_scholarly_docs', purpose: 'Check NIST constants, IUPAC/ISO scientific references & primary standards' },
    { functionName: 'create_interactive_artifact', purpose: 'Build interactive physics simulations, wave/optics labs & phase-diagram visualizers' },
  ],
  19: [
    { functionName: 'search_academic_papers', purpose: 'Retrieve peer-reviewed biology, genomics, neuroscience, ecology & immunology literature' },
    { functionName: 'lookup_technical_and_scholarly_docs', purpose: 'Reference formal bioinformatics, molecular & life-science documentation' },
    { functionName: 'python_interpreter', purpose: 'Run bioinformatics, population-genetics, ecological ODE & statistical FDR calculations' },
    { functionName: 'lookup_wikipedia_knowledge', purpose: 'Check secondary background on taxonomy, organisms & foundational definitions' },
    { functionName: 'create_interactive_artifact', purpose: 'Build interactive biological pathway, cell-cycle & population-dynamics diagrams' },
  ],
  20: [
    { functionName: 'search_academic_papers', purpose: 'Verify replicated cognitive, behavioural, social & neuroscience findings' },
    { functionName: 'analyze_dialectical_perspectives', purpose: 'Compare competing psychological/behavioural hypotheses and surface bias traps' },
    { functionName: 'evaluate_decision_matrix', purpose: 'Structure multi-criteria decisions using calibrated weights and debiasing' },
    { functionName: 'search_live_web', purpose: 'Locate current meta-analyses, replication summaries & research briefs' },
    { functionName: 'lookup_wikipedia_knowledge', purpose: 'Check concise secondary background on psychological frameworks' },
  ],
  21: [
    { functionName: 'analyze_dialectical_perspectives', purpose: 'Steelman thesis, antithesis & synthesis across philosophical traditions' },
    { functionName: 'search_academic_papers', purpose: 'Consult scholarly philosophy journals and peer-reviewed conceptual debates' },
    { functionName: 'search_live_web', purpose: 'Retrieve authoritative encyclopedic entries (e.g. SEP/IEP) and primary texts' },
    { functionName: 'lookup_wikipedia_knowledge', purpose: 'Check secondary biographical/historical context on thinkers and schools' },
    { functionName: 'evaluate_decision_matrix', purpose: 'Weigh competing ethical/value frameworks transparently on dilemmas' },
  ],
  22: [
    { functionName: 'get_finance_quote', purpose: 'Pull live FX exchange rates, crypto prices & market benchmarks' },
    { functionName: 'python_interpreter', purpose: 'Compute DCF/WACC, cohort retention, unit economics, Sharpe ratio, LP/MILP & Monte Carlo' },
    { functionName: 'extract_structured_data', purpose: 'Parse financial CSV/JSON tables, revenue exports & KPI sheets cleanly' },
    { functionName: 'evaluate_decision_matrix', purpose: 'Score strategic options, market bets, pricing tiers & product prioritization' },
    { functionName: 'generate_action_roadmap', purpose: 'Turn business/GTM/product strategy into sequenced milestone plans' },
    { functionName: 'search_live_web', purpose: 'Check current filings, macro indicators, competitor pricing & market news' },
    { functionName: 'create_interactive_artifact', purpose: 'Build interactive DCF calculators, cohort/KPI dashboards & sensitivity tables' },
  ],
  23: [
    { functionName: 'search_live_web', purpose: 'Verify current statutes, jurisdiction-specific rules, policy news & official reports' },
    { functionName: 'search_academic_papers', purpose: 'Retrieve peer-reviewed law, political science, sociology & public-policy studies' },
    { functionName: 'verify_web_links', purpose: 'Confirm cited legal, governmental & institutional URLs are live before referencing' },
    { functionName: 'browse_webpage', purpose: 'Inspect primary official charters, policy briefs & institutional pages' },
    { functionName: 'analyze_dialectical_perspectives', purpose: 'Balance competing constitutional, geopolitical & policy interpretations' },
    { functionName: 'lookup_wikipedia_knowledge', purpose: 'Check secondary historical background on treaties, institutions & events' },
  ],
  24: [
    { functionName: 'python_interpreter', purpose: 'Compute vis-viva/Hohmann orbital math, geodesy, coordinate transforms & climate stats' },
    { functionName: 'calculate_and_convert', purpose: 'Convert astronomical distances, coordinates, speed, area & energy units cleanly' },
    { functionName: 'get_live_weather', purpose: 'Inspect current live meteorological conditions and air quality by city' },
    { functionName: 'world_clock_and_timezone', purpose: 'Check UTC/local times, launch windows & cross-region timezones' },
    { functionName: 'search_academic_papers', purpose: 'Retrieve astrophysics, planetary, remote-sensing & climate-modelling papers' },
    { functionName: 'search_live_web', purpose: 'Check mission statuses, Sentinel/Landsat specs & current environmental data' },
    { functionName: 'create_interactive_artifact', purpose: 'Render interactive orbit sims, GeoJSON/SVG thematic maps & spatial visualizers' },
  ],
  25: [
    { functionName: 'generate_action_roadmap', purpose: 'Build scaffolded study plans, curricula & progressive skill-acquisition roadmaps' },
    { functionName: 'create_interactive_artifact', purpose: 'Create interactive flashcards, active-recall quizzes, mind maps & simulations' },
    { functionName: 'create_and_export_file', purpose: 'Export syllabi, rubrics, lesson plans, study guides & Anki-ready CSV decks' },
    { functionName: 'search_academic_papers', purpose: 'Verify evidence-based learning-science, assessment & pedagogical studies' },
    { functionName: 'recall_previous_discussions', purpose: 'Continue prior learning journeys and revisit earlier studied concepts' },
    { functionName: 'manage_personal_context', purpose: 'Save learning goals, mastery preferences & ongoing study rules across sessions' },
  ],
  26: [
    { functionName: 'search_academic_papers', purpose: 'Track frontier peer-reviewed research on quantum AI, BCI, fusion, XR & neuromorphic tech' },
    { functionName: 'search_live_web', purpose: 'Verify latest TRL milestones, breakthroughs, hardware releases & standards' },
    { functionName: 'lookup_technical_and_scholarly_docs', purpose: 'Consult OpenXR/WebXR, OpenUSD & emerging protocol specifications' },
    { functionName: 'verify_web_links', purpose: 'Verify links to primary papers, announcements & technical benchmarks' },
    { functionName: 'analyze_dialectical_perspectives', purpose: 'Separate real engineering breakthroughs from hype, risks & trade-offs' },
    { functionName: 'create_interactive_artifact', purpose: 'Build interactive WebXR/3D concept demos, S-curve models & TRL trackers' },
  ],
};

export interface ConsultKnowledgeDomainResult {
  query: string;
  partNumber?: number;
  totalDomainsInBrain: number;
  totalParts: number;
  matchedDomains: Array<{
    id: string;
    name: string;
    partNumber: number;
    partTitle: string;
    pillar: string;
    coreMechanics: string;
    keyArchitectures: string;
    tradeOffsAndPitfalls: string;
  }>;
  recommendedTools: DomainToolRecommendation[];
}

export function consultMasterKnowledgeDomains(params: {
  domainQuery?: string;
  partNumber?: number;
  limit?: number;
}): ConsultKnowledgeDomainResult {
  const totalParts = MASTER_KNOWLEDGE_DIRECTORY.parts.length;
  const totalDomainsInBrain = MASTER_KNOWLEDGE_DIRECTORY.parts.reduce((sum, p) => sum + p.entries.length, 0);
  const cleanQuery = String(params.domainQuery || '').trim();
  const limit = Math.max(1, Math.min(25, Number(params.limit) || 6));
  const targetPartNum = typeof params.partNumber === 'number' && params.partNumber >= 1 && params.partNumber <= totalParts
    ? Math.round(params.partNumber)
    : undefined;

  let hits: Array<{ part: MasterDirectoryPart; entry: MasterDomainEntry; score: number }> = [];

  if (targetPartNum) {
    const partObj = MASTER_KNOWLEDGE_DIRECTORY.parts.find((p) => p.partNumber === targetPartNum);
    if (partObj) {
      if (cleanQuery) {
        const cleanLower = cleanQuery.toLowerCase();
        const tokens = tokenizeQuery(cleanLower);
        hits = partObj.entries
          .map((entry) => {
            let score = 1;
            const nameLower = entry.name.toLowerCase();
            if (cleanLower.includes(nameLower)) score += 12;
            for (const kw of entry.keywords) {
              if (matchesKeyword(cleanLower, kw)) score += 7;
            }
            const haystack = `${nameLower} ${entry.keywords.join(' ')} ${entry.coreMechanics} ${entry.keyArchitectures}`.toLowerCase();
            for (const tok of tokens) {
              if (tok.length >= 3 && haystack.includes(tok)) score += 2;
            }
            return { part: partObj, entry, score };
          })
          .sort((a, b) => b.score - a.score)
          .slice(0, limit);
      } else {
        hits = partObj.entries.slice(0, limit).map((entry) => ({ part: partObj, entry, score: 5 }));
      }
    }
  } else if (cleanQuery) {
    hits = searchMasterDirectory(cleanQuery, limit);
  } else {
    hits = MASTER_KNOWLEDGE_DIRECTORY.parts.map((part) => ({
      part,
      entry: part.entries[0],
      score: 5,
    })).slice(0, limit);
  }

  const partNums = new Set<number>();
  if (targetPartNum) partNums.add(targetPartNum);
  for (const h of hits) partNums.add(h.part.partNumber);

  const recommendedTools: DomainToolRecommendation[] = [];
  const seenTool = new Set<string>();
  for (const pNum of partNums) {
    for (const rec of PART_TO_TOOL_RECOMMENDATIONS[pNum] || []) {
      if (!seenTool.has(rec.functionName)) {
        seenTool.add(rec.functionName);
        recommendedTools.push(rec);
      }
    }
  }

  return {
    query: cleanQuery || (targetPartNum ? `Part ${targetPartNum}` : `All ${totalParts} Parts / ${totalDomainsInBrain} Domains`),
    partNumber: targetPartNum,
    totalDomainsInBrain,
    totalParts,
    matchedDomains: hits.map(({ part, entry }) => ({
      id: entry.id,
      name: entry.name,
      partNumber: part.partNumber,
      partTitle: part.title,
      pillar: part.pillar,
      coreMechanics: entry.coreMechanics,
      keyArchitectures: entry.keyArchitectures,
      tradeOffsAndPitfalls: entry.tradeOffsAndPitfalls,
    })),
    recommendedTools: recommendedTools.slice(0, 12),
  };
}

export function getRecommendedToolsForQuery(query: string): {
  matchedParts: number[];
  matchedDomainNames: string[];
  recommendedFunctionNames: string[];
} {
  const clean = String(query || '').trim();
  if (!clean) {
    return { matchedParts: [], matchedDomainNames: [], recommendedFunctionNames: [] };
  }
  const strongHits = searchMasterDirectory(clean, 10).filter((h) => h.score >= 3);
  const matchedParts = Array.from(new Set(strongHits.map((h) => h.part.partNumber)));
  const matchedDomainNames = strongHits.map((h) => h.entry.name);
  const fnSet = new Set<string>();
  for (const pNum of matchedParts) {
    for (const rec of PART_TO_TOOL_RECOMMENDATIONS[pNum] || []) {
      fnSet.add(rec.functionName);
    }
  }
  return {
    matchedParts,
    matchedDomainNames,
    recommendedFunctionNames: Array.from(fnSet),
  };
}

