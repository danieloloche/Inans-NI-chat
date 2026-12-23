export type CognitiveMode = 'companion' | 'reasoning' | 'coder' | 'creative' | 'planner';

export interface ToolCitation {
  title: string;
  url: string;
  snippet?: string;
  domain?: string;
}

export interface SocialInsight {
  platform: 'reddit' | 'x' | 'youtube' | 'linkedin' | 'threads' | 'instagram' | 'other';
  sentiment: 'positive' | 'neutral' | 'mixed' | 'critical' | 'enthusiastic';
  headline: string;
  summary: string;
  talkingPoints?: string[];
  sampleQuote?: string;
  estimatedMentions?: string;
}

export interface CodeExecutionResult {
  code: string;
  language: string;
  description?: string;
  logs: string[];
  output: any;
  executionTimeMs: number;
  success: boolean;
  error?: string;
  dataSummary?: {
    rowCount?: number;
    columns?: string[];
    sampleRows?: Record<string, any>[];
  };
}

export type ToolType =
  | 'web_search'
  | 'web_browser'
  | 'social_search'
  | 'code_data'
  | 'python_interpreter'
  | 'file_search'
  | 'file_reader'
  | 'code_grep'
  | 'file_editor'
  | 'data_transformer'
  | 'link_verifier'
  | 'personal_context'
  | 'gmail_workspace'
  | 'google_calendar'
  | 'google_contacts'
  | 'google_drive'
  | 'google_docs'
  | 'google_sheets'
  | 'google_slides'
  | 'google_tasks'
  | 'google_forms'
  | 'google_meet'
  | 'google_classroom'
  | 'automation'
  | 'plugin_integration'
  | 'computer_use'
  | 'function_calling'
  | 'weather'
  | 'finance'
  | 'world_clock'
  | 'calculator'
  | 'file_writer'
  | 'academic_search'
  | 'wikipedia'
  | 'decision_matrix'
  | 'action_planner'
  | 'scholarly_docs'
  | 'pure_reasoning'
  | 'image_gen'
  | 'photo_search'
  | 'phone_action'
  | 'inans_app'
  | 'interactive_artifact'
  | 'dialectical_analysis'
  | 'knowledge_domain'
  | 'memory_recall';

export type JobSourceId =
  | 'auto'
  | 'all_sources'
  | 'web_search'
  | 'web_browser'
  | 'image_gen'
  | 'image_search'
  | 'python'
  | 'files_context'
  | 'workspace'
  | 'automations_plugins'
  | 'computer_use'
  | 'artifact_studio'
  | 'dialectical'
  | 'phone_actions'
  | 'reasoning'
  | 'code_data'
  | 'decision'
  | 'scholarly_docs';

export type PhoneActionType =
  | 'call'
  | 'sms'
  | 'whatsapp'
  | 'email'
  | 'maps'
  | 'calendar'
  | 'reminder'
  | 'youtube'
  | 'spotify'
  | 'telegram'
  | 'share'
  | 'copy'
  | 'web_url'
  | 'pick_contact';

export interface PhoneActionPayload {
  actionType: PhoneActionType;
  title: string;
  recipient?: string;
  subject?: string;
  messageOrBody?: string;
  queryOrLocation?: string;
  delayMinutes?: number;
  startTimeIso?: string;
  launchUrl?: string;
}

export type InansAppOperation =
  | 'add_todo'
  | 'complete_todo'
  | 'list_todos'
  | 'save_memory'
  | 'switch_mode'
  | 'open_panel'
  | 'set_voice_style'
  | 'set_voice';

export interface InansAppActionPayload {
  operation: InansAppOperation;
  value: string;
  label?: string;
  extra?: string;
}

export interface JobSourceConfig {
  id: JobSourceId;
  name: string;
  shortName: string;
  icon: string;
  description: string;
  badgeBg: string;
}

export interface ScholarlyDocResult {
  topic: string;
  sourceType: 'standards' | 'mdn' | 'rfc' | 'encyclopedia' | 'academic' | 'api_ref';
  title: string;
  authority: string;
  summary: string;
  keySpecifications: string[];
  syntaxOrFormula?: string;
  referenceUrl?: string;
}

export interface DecisionOption {
  name: string;
  verdict: 'selected' | 'runner_up' | 'alternative';
  score?: number;
  pros: string[];
  cons: string[];
}

export interface InansDecisionData {
  decision: string;
  confidence: string;
  rationale: string;
  optionsEvaluated?: DecisionOption[];
  criteriaEvaluated?: string[];
  actionSteps?: string[];
  riskMitigation?: string;
}

export interface ActionPlanTask {
  id: string;
  title: string;
  completed?: boolean;
  timeline?: string;
  detail?: string;
}

export interface ActionPlanPhase {
  phaseName: string;
  timeline?: string;
  tasks: ActionPlanTask[];
}

export interface ActionPlanResult {
  title: string;
  timeHorizon?: string;
  summary?: string;
  phases: ActionPlanPhase[];
  keyMilestones?: string[];
  contingencies?: string;
}

export interface InteractiveArtifactResult {
  title: string;
  description: string;
  artifactType: 'web_app' | 'visualization' | 'simulation' | 'study_tool' | 'diagram';
  htmlCode: string;
  features?: string[];
}

export interface DialecticalSide {
  stanceTitle: string;
  coreThesis: string;
  strongestPoints: string[];
}

export interface DialecticalAnalysisResult {
  topic: string;
  thesis: DialecticalSide;
  antithesis: DialecticalSide;
  hiddenAssumptions: string[];
  synthesis: string;
  actionableTakeaways: string[];
  probingQuestion?: string;
}

export interface WebBrowserResult {
  url: string;
  finalUrl?: string;
  title: string;
  description?: string;
  headings: string[];
  textContent: string;
  links: { text: string; url: string }[];
  interactiveElements?: { tag: string; label: string; href?: string }[];
  wordCount: number;
  statusCode: number;
  fetchedAt: string;
  error?: string;
}

export interface PythonExecutionResult {
  code: string;
  description?: string;
  stdout: string;
  stderr: string;
  executionTimeMs: number;
  pythonVersion?: string;
  success: boolean;
  error?: string;
}

export interface WorkspaceFileEntry {
  id: string;
  name: string;
  type: string;
  size: number;
  source: 'attachment' | 'knowledge' | 'memory' | 'toolbox';
  content: string;
  updatedAt?: string;
}

export interface FileSearchMatch {
  id: string;
  name: string;
  source: string;
  type: string;
  size: number;
  score: number;
  snippets: string[];
  lineCount: number;
}

export interface FileSearchResult {
  query: string;
  totalIndexedFiles: number;
  matches: FileSearchMatch[];
}

export interface FileReaderResult {
  fileId?: string;
  name: string;
  type: string;
  size: number;
  source: string;
  totalLines: number;
  startLine: number;
  endLine: number;
  content: string;
  parsedPreview?: {
    kind: 'csv' | 'json' | 'text';
    columns?: string[];
    rowCount?: number;
    keys?: string[];
  };
  error?: string;
}

export interface PersonalContextResult {
  action: 'read' | 'save_memory' | 'update_profile';
  profileSummary: {
    name?: string;
    role?: string;
    pronouns?: string;
    communicationPreference?: string;
    personalityTraits?: string[];
    coreInterests?: string[];
    customBio?: string;
  };
  matchedMemories: { id?: string; text: string; category?: string }[];
  recentTopics: string[];
  savedNote?: string;
}

export interface ConversationRecallSessionSummary {
  sessionId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messageCount: number;
  cognitiveMode?: CognitiveMode;
  summary: string;
  keyTopics: string[];
  recentTurns: Array<{
    role: 'user' | 'model';
    text: string;
    timestamp?: string;
  }>;
}

export interface CurrentThreadContextSummary {
  sessionTitle: string;
  totalMessages: number;
  earlierMessagesCount: number;
  earlierTopicsSummary: string;
  earlierHighlights: Array<{
    role: 'user' | 'model';
    text: string;
    timestamp?: string;
  }>;
  earliestTimestamp?: string;
  latestTimestamp?: string;
}

export interface ConversationRecallSnapshot {
  currentThread?: CurrentThreadContextSummary;
  savedSessions: ConversationRecallSessionSummary[];
  totalSavedSessions: number;
}

export interface DiscussionRecallResult {
  query: string;
  sourcesUsed: string[];
  personalContextMatched: number;
  profileName?: string;
  memoryItems: Array<{
    title?: string;
    text: string;
    category?: string;
    score?: number;
  }>;
  currentThreadSummary?: CurrentThreadContextSummary;
  savedSessionSummaries: Array<{
    sessionId: string;
    title: string;
    updatedAt: string;
    messageCount: number;
    cognitiveMode?: string;
    summary: string;
    keyTopics?: string[];
    matchedExcerpts: Array<{
      role: 'user' | 'model';
      text: string;
      timestamp?: string;
    }>;
  }>;
  crossConversationInsights: string[];
  totalSavedSessionsScanned: number;
}

export interface WorkspacePendingConfirmation {
  confirmationId: string;
  service: 'gmail' | 'calendar' | 'contacts' | 'tasks' | 'meet';
  action: string;
  title: string;
  description: string;
  payload: Record<string, any>;
  status?: 'pending' | 'confirmed' | 'cancelled' | 'failed';
  resultNote?: string;
}

export interface WorkspaceDriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  webViewLink?: string;
  size?: string;
}

export interface WorkspaceDocPreview {
  documentId: string;
  title: string;
  text: string;
}

export interface WorkspaceSheetPreview {
  spreadsheetId: string;
  title: string;
  sheetTitles: string[];
  activeSheet: string;
  values: string[][];
}

export interface WorkspaceSlidePreview {
  presentationId: string;
  title: string;
  slides: Array<{ index: number; objectId: string; text: string }>;
}

export interface WorkspaceTaskListItem {
  id: string;
  title: string;
}

export interface WorkspaceTaskItem {
  id: string;
  taskListId: string;
  title: string;
  notes?: string;
  due?: string;
  status: 'needsAction' | 'completed';
}

export interface WorkspaceFormQuestionItem {
  itemId: string;
  title: string;
  kind: string;
  required?: boolean;
}

export interface WorkspaceFormResponseItem {
  responseId: string;
  submittedAt?: string;
  respondentEmail?: string;
  answers: Array<{ questionId: string; value: string }>;
}

export interface WorkspaceFormPreview {
  formId: string;
  title: string;
  description?: string;
  responderUri?: string;
  questions: WorkspaceFormQuestionItem[];
  responses: WorkspaceFormResponseItem[];
  responseCount: number;
}

export interface WorkspaceMeetSpaceItem {
  name: string;
  meetingUri: string;
  meetingCode: string;
  accessType?: string;
}

export interface WorkspaceClassroomCourseItem {
  id: string;
  name: string;
  section?: string;
  descriptionHeading?: string;
  alternateLink?: string;
  courseState?: string;
}

export interface WorkspaceClassroomCourseWorkItem {
  id: string;
  title: string;
  description?: string;
  dueDate?: string;
  maxPoints?: number;
  alternateLink?: string;
  state?: string;
}

export interface WorkspaceClassroomAnnouncementItem {
  id: string;
  text: string;
  creationTime?: string;
  alternateLink?: string;
}

export interface WorkspaceGmailItem {
  id: string;
  threadId?: string;
  subject: string;
  from: string;
  to?: string;
  date: string;
  snippet: string;
  bodyText?: string;
}

export interface WorkspaceGmailResult {
  action: 'list' | 'search' | 'read' | 'prepare_send';
  query?: string;
  needsAuth?: boolean;
  authMessage?: string;
  messages?: WorkspaceGmailItem[];
  pendingConfirmation?: WorkspacePendingConfirmation;
  error?: string;
}

export interface WorkspaceCalendarEventItem {
  id: string;
  summary: string;
  start: string;
  end: string;
  location?: string;
  description?: string;
  htmlLink?: string;
  attendees?: string[];
}

export interface WorkspaceCalendarResult {
  action: 'list' | 'search' | 'prepare_create' | 'prepare_update' | 'prepare_delete';
  query?: string;
  needsAuth?: boolean;
  authMessage?: string;
  events?: WorkspaceCalendarEventItem[];
  pendingConfirmation?: WorkspacePendingConfirmation;
  error?: string;
}

export interface WorkspaceContactItem {
  resourceName: string;
  name: string;
  emails: string[];
  phones: string[];
  organization?: string;
}

export interface WorkspaceContactsResult {
  action: 'list' | 'search' | 'prepare_create' | 'prepare_update' | 'prepare_delete';
  query?: string;
  needsAuth?: boolean;
  authMessage?: string;
  contacts?: WorkspaceContactItem[];
  pendingConfirmation?: WorkspacePendingConfirmation;
  error?: string;
}

export interface AutomationRule {
  id: string;
  name: string;
  description?: string;
  triggerType: 'interval' | 'daily_time' | 'manual';
  intervalMinutes?: number;
  timeOfDay?: string;
  actionType: 'chat_prompt' | 'reminder' | 'webhook';
  actionPayload: string;
  enabled: boolean;
  createdAt: string;
  lastRunAt?: string;
  runCount: number;
}

export interface AutomationToolResult {
  operation: 'create' | 'list' | 'toggle' | 'delete' | 'run_now';
  rule?: AutomationRule;
  rules?: AutomationRule[];
  message: string;
}

export interface PluginIntegration {
  id: string;
  name: string;
  description: string;
  endpointUrl: string;
  method: 'GET' | 'POST';
  headersJson?: string;
  bodyTemplate?: string;
  enabled: boolean;
  builtInPreset?: boolean;
  lastTestedAt?: string;
}

export interface PluginInvocationResult {
  operation: 'invoke' | 'list' | 'register' | 'toggle';
  pluginName: string;
  endpointUrl?: string;
  statusCode?: number;
  success: boolean;
  responseData?: any;
  plugins?: PluginIntegration[];
  error?: string;
}

export interface ComputerUseStep {
  stepNumber: number;
  action: string;
  target: string;
  detail: string;
  status?: 'ready' | 'executed' | 'requires_user';
}

export interface ComputerUseResult {
  actionType: 'inspect_page' | 'navigate_app' | 'prepare_workflow';
  title: string;
  targetUrl?: string;
  appPanel?: string;
  pageInspection?: WebBrowserResult;
  steps?: ComputerUseStep[];
  boundaryNote?: string;
}

export interface FunctionCallingToolMeta {
  id: ToolboxToolId;
  functionName: string;
  displayName: string;
  category: 'web' | 'media' | 'compute' | 'files' | 'workspace' | 'automation';
  description: string;
  enabled: boolean;
  requiresAuth?: boolean;
}

export type ToolboxToolId =
  | 'web_search'
  | 'web_browser'
  | 'image_search'
  | 'image_generation'
  | 'python'
  | 'file_search'
  | 'file_reader'
  | 'personal_context'
  | 'gmail'
  | 'google_calendar'
  | 'google_contacts'
  | 'google_drive'
  | 'google_docs'
  | 'google_sheets'
  | 'google_slides'
  | 'google_tasks'
  | 'google_forms'
  | 'google_meet'
  | 'google_classroom'
  | 'automations'
  | 'plugins'
  | 'computer_use'
  | 'function_calling'
  | 'weather'
  | 'finance'
  | 'world_clock'
  | 'calculator'
  | 'file_writer'
  | 'academic_search'
  | 'wikipedia'
  | 'code_grep'
  | 'file_editor'
  | 'data_transformer'
  | 'link_verifier';

export interface WeatherToolResult {
  locationName: string;
  country?: string;
  latitude: number;
  longitude: number;
  timezone?: string;
  current: {
    temperatureC: number;
    temperatureF: number;
    apparentTemperatureC?: number;
    humidityPct?: number;
    windKmh?: number;
    condition: string;
    usAqi?: number;
    pm25?: number;
  };
  dailyForecast: Array<{
    date: string;
    condition: string;
    tempMaxC: number;
    tempMinC: number;
    precipitationChancePct?: number;
  }>;
  error?: string;
}

export interface FinanceQuoteResult {
  queryType: 'currency' | 'crypto';
  fromSymbol: string;
  toSymbol: string;
  amount: number;
  rate?: number;
  convertedAmount?: number;
  change24hPct?: number;
  marketCapUsd?: number;
  source: string;
  updatedAt?: string;
  error?: string;
}

export interface WorldClockResult {
  referenceUtcIso: string;
  entries: Array<{
    query: string;
    timeZone: string;
    localDateTime: string;
    localTimeOnly: string;
    weekday: string;
    utcOffset: string;
    valid: boolean;
  }>;
}

export interface CalculatorResult {
  mode: 'math' | 'unit_convert' | 'finance_calc';
  inputSummary: string;
  resultValue?: number;
  formattedResult: string;
  unit?: string;
  details?: Record<string, string | number>;
  error?: string;
}

export interface FileWriterResult {
  file: WorkspaceFileEntry;
  saved: boolean;
  note: string;
}

export interface AcademicPaperResult {
  query: string;
  papers: Array<{
    id: string;
    title: string;
    authors: string[];
    published: string;
    summary: string;
    abstractUrl: string;
    pdfUrl?: string;
  }>;
  error?: string;
}

export interface WikipediaKnowledgeResult {
  mode: 'wikipedia' | 'news_headlines';
  query: string;
  title?: string;
  summary?: string;
  url?: string;
  relatedTopics?: Array<{ title: string; snippet: string }>;
  headlines?: Array<{ title: string; url: string; publishedAt?: string; source?: string }>;
  error?: string;
}

export interface CodeGrepMatchLine {
  fileId: string;
  fileName: string;
  lineNumber: number;
  lineText: string;
  contextBefore?: string[];
  contextAfter?: string[];
}

export interface CodeGrepResult {
  pattern: string;
  isRegex: boolean;
  totalFilesSearched: number;
  totalMatches: number;
  matches: CodeGrepMatchLine[];
  error?: string;
}

export interface FileEditorResult {
  file?: WorkspaceFileEntry;
  updated: boolean;
  replacementsCount: number;
  linesAdded: number;
  linesRemoved: number;
  diffPreview?: string;
  note: string;
  error?: string;
}

export interface DataTransformerColumnStats {
  column: string;
  inferredType: 'number' | 'string' | 'boolean' | 'mixed';
  nonNullCount: number;
  nullCount: number;
  numericMin?: number;
  numericMax?: number;
  numericMean?: number;
}

export interface DataTransformerResult {
  inputFormat: 'csv' | 'json' | 'markdown_table' | 'text';
  outputFormat: 'json' | 'csv' | 'markdown_table' | 'stats';
  rowCount: number;
  columns: string[];
  columnStats: DataTransformerColumnStats[];
  formattedOutput: string;
  regexMatches?: string[];
  error?: string;
}

export interface LinkVerifierEntry {
  url: string;
  finalUrl?: string;
  reachable: boolean;
  statusCode?: number;
  title?: string;
  contentType?: string;
  redirected?: boolean;
  latencyMs?: number;
  error?: string;
}

export interface LinkVerifierResult {
  checkedCount: number;
  reachableCount: number;
  results: LinkVerifierEntry[];
}

export type EnabledToolboxMap = Record<ToolboxToolId, boolean>;

export interface FunctionCallLogEntry {
  id: string;
  functionName: string;
  toolType: ToolType;
  queryOrInput: string;
  status: 'running' | 'completed' | 'failed';
  timestamp: string;
  durationMs?: number;
  summary?: string;
}

export interface ToolInvocation {
  id: string;
  tool: ToolType;
  queryOrInput: string;
  status: 'running' | 'completed' | 'failed';
  citations?: ToolCitation[];
  socialInsights?: SocialInsight[];
  codeResult?: CodeExecutionResult;
  webBrowserResult?: WebBrowserResult;
  pythonResult?: PythonExecutionResult;
  fileSearchResult?: FileSearchResult;
  fileReaderResult?: FileReaderResult;
  personalContextResult?: PersonalContextResult;
  workspaceGmailResult?: WorkspaceGmailResult;
  workspaceCalendarResult?: WorkspaceCalendarResult;
  workspaceContactsResult?: WorkspaceContactsResult;
  automationResult?: AutomationToolResult;
  pluginResult?: PluginInvocationResult;
  computerUseResult?: ComputerUseResult;
  functionCatalogResult?: {
    totalActive: number;
    tools: FunctionCallingToolMeta[];
  };
  weatherResult?: WeatherToolResult;
  financeResult?: FinanceQuoteResult;
  worldClockResult?: WorldClockResult;
  calculatorResult?: CalculatorResult;
  fileWriterResult?: FileWriterResult;
  academicPaperResult?: AcademicPaperResult;
  wikipediaResult?: WikipediaKnowledgeResult;
  codeGrepResult?: CodeGrepResult;
  fileEditorResult?: FileEditorResult;
  dataTransformResult?: DataTransformerResult;
  linkVerifierResult?: LinkVerifierResult;
  decisionResult?: InansDecisionData;
  actionPlanResult?: ActionPlanResult;
  scholarlyDocResult?: ScholarlyDocResult;
  phoneActionResult?: PhoneActionPayload;
  inansAppResult?: InansAppActionPayload;
  artifactResult?: InteractiveArtifactResult;
  dialecticalResult?: DialecticalAnalysisResult;
  knowledgeDomainResult?: {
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
    recommendedTools: Array<{
      functionName: string;
      purpose: string;
    }>;
  };
  memoryRecallResult?: DiscussionRecallResult;
  imageResult?: {
    title?: string;
    imageUrl?: string;
    aspectRatio?: string;
    origin?: 'generated' | 'retrieved';
    formatNote?: string;
    sourceName?: string;
    sourceUrl?: string;
    attribution?: string;
  };
  summary?: string;
  startedAt: number;
  completedAt?: number;
}

export interface FileAttachment {
  id: string;
  name: string;
  type: string; // mimeType (e.g. 'image/png', 'application/pdf', 'text/csv', etc.)
  size: number;
  dataUrl: string; // base64 data url for preview and transmission
  base64Data?: string;
  extractedText?: string;
  status?: 'pending' | 'uploading' | 'uploaded' | 'error' | 'pruned';
  errorMessage?: string;
}

export interface ImplantedMemory {
  id: string;
  messageId?: string;
  text: string;
  sourceRole?: 'user' | 'model';
  createdAt: string;
  category?: 'fact' | 'question' | 'instruction' | 'wisdom';
  tags?: string[];
  pinned?: boolean;
}

export interface ChatSession {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: Message[];
  cognitiveMode?: CognitiveMode;
  isAiTitled?: boolean;
  isCustomRenamed?: boolean;
}

export interface VisualFeedbackRegion {
  id: string;
  xPct: number;
  yPct: number;
  zone: string;
  radiusPct?: number;
  selectionMode?: 'point' | 'freehand';
  strokePoints?: Array<{ xPct: number; yPct: number }>;
  boundsPct?: {
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
    widthPct: number;
    heightPct: number;
  };
  issueType?: string;
  note: string;
}

export interface VisualFeedbackPayload {
  sourceImageUrl: string;
  originalTitle?: string;
  originalSubject?: string;
  regions: VisualFeedbackRegion[];
  overallCorrection?: string;
}

export type VisualCorrectionPhase =
  | 'idle'
  | 'sending'
  | 'received'
  | 'processing'
  | 'completed'
  | 'failed';

export interface VisualFeedbackStatusState {
  requestId: string;
  sourceMessageId?: string;
  sourceImageUrl: string;
  phase: VisualCorrectionPhase;
  statusText: string;
  updatedAt: number;
  promptSummary?: string;
  resultImageUrl?: string;
}

export type TaskStepStatus = 'pending' | 'in_progress' | 'done' | 'skipped' | 'failed';

export interface TaskStep {
  title: string;
  status: TaskStepStatus;
}

export interface Message {
  id: string;
  role: 'user' | 'model' | 'other';
  text: string;
  timestamp: Date;
  userName?: string;
  reactions?: Record<string, number>;
  userReaction?: string;
  thoughts?: string;
  taskSteps?: TaskStep[];
  toolsUsed?: ToolInvocation[];
  citations?: ToolCitation[];
  attachments?: FileAttachment[];
  generatedImages?: string[];
  visualFeedback?: VisualFeedbackPayload;
  isGeneratingImage?: boolean;
  imagePrompt?: string;
  isSearchingWeb?: boolean;
  isExecutingCode?: boolean;
  hasUploadError?: boolean;
  isRetrying?: boolean;
  mood?: string;
  isGreeting?: boolean;
  isRemembered?: boolean;
  rememberedAt?: string;
  starterPrompts?: {
    id: string;
    label: string;
    prompt: string;
    icon: string;
    category?: string;
  }[];
}

export interface ActiveToolsConfig {
  webSearch: boolean;
  socialSearch: boolean;
  codeData: boolean;
}

export type KnowledgeCategory = 'fact' | 'instruction' | 'wisdom' | 'identity' | 'preference' | 'insight' | 'continuity';

export interface KnowledgeMemory {
  id: string;
  sessionId?: string;
  sessionTitle?: string;
  title: string;
  content: string;
  category: KnowledgeCategory;
  tags: string[];
  pinned?: boolean;
  relevanceScore?: number;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  name: string;
  role?: string;
  pronouns?: string;
  personalityTraits: string[];
  communicationPreference: string;
  coreInterests: string[];
  customBio?: string;
  updatedAt?: string;
}

export interface ContinuityContext {
  summary: string;
  memories: KnowledgeMemory[];
  sessionSnippets: {
    sessionId: string;
    sessionTitle: string;
    snippet: string;
  }[];
}

