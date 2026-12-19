export type InansTaskType =
  | 'QUESTION_CHAT'
  | 'FOLLOWUP_CONVERSATION'
  | 'DECISION_MAKING'
  | 'SCHOLARLY_DOCS'
  | 'IMAGE_CREATION'
  | 'IMAGE_RETRIEVAL'
  | 'IMAGE_BOTH'
  | 'IMAGE_EDITING'
  | 'WEB_SEARCH'
  | 'CODING'
  | 'FILE_ANALYSIS'
  | 'CALCULATION_DATA'
  | 'VOICE_AUDIO'
  | 'TRANSLATION'
  | 'WRITING'
  | 'PLANNING'
  | 'RECOMMENDATIONS'
  | 'DIALECTICAL_SYNTHESIS'
  | 'INTERACTIVE_ARTIFACT'
  | 'COMPLEX_REQUEST'
  | 'OTHER';

export interface InansIntentResult {
  taskType: InansTaskType;
  action: string;
  requiredTool:
    | 'none'
    | 'image_gen'
    | 'photo_search'
    | 'image_edit'
    | 'web_search'
    | 'code_data'
    | 'decision_matrix'
    | 'action_planner'
    | 'scholarly_docs'
    | 'multimodal_file'
    | 'voice_tts'
    | 'interactive_artifact'
    | 'dialectical_analysis';
  confidence: number;
  extractedQuery?: string;
  aspectRatio?: string;
  calculatedValue?: string | number;
  isFollowUpRefinement?: boolean;
  isImplicitPhotoLookup?: boolean;
}

function parseSafeArithmetic(input: string): number | null {
  const s = input.replace(/\s+/g, '');
  if (!s) return null;
  let pos = 0;
  let depth = 0;
  const MAX_DEPTH = 40;

  const parseExpr = (): number => {
    let left = parseTerm();
    while (pos < s.length && (s[pos] === '+' || s[pos] === '-')) {
      const op = s[pos++];
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  };

  const parseTerm = (): number => {
    let left = parseUnary();
    while (pos < s.length && (s[pos] === '*' || s[pos] === '/')) {
      const op = s[pos++];
      const right = parseUnary();
      if (op === '/') {
        if (right === 0) return NaN;
        left = left / right;
      } else {
        left = left * right;
      }
    }
    return left;
  };

  const parseUnary = (): number => {
    if (pos < s.length && (s[pos] === '+' || s[pos] === '-')) {
      const op = s[pos++];
      if (++depth > MAX_DEPTH) return NaN;
      const val = parseUnary();
      depth--;
      return op === '-' ? -val : val;
    }
    return parsePrimary();
  };

  const parsePrimary = (): number => {
    if (s[pos] === '(') {
      if (++depth > MAX_DEPTH) return NaN;
      pos++;
      const val = parseExpr();
      depth--;
      if (s[pos] !== ')') return NaN;
      pos++;
      return val;
    }
    const start = pos;
    let hasDot = false;
    while (pos < s.length) {
      const ch = s[pos];
      if (ch >= '0' && ch <= '9') {
        pos++;
      } else if (ch === '.' && !hasDot) {
        hasDot = true;
        pos++;
      } else {
        break;
      }
    }
    if (pos === start || (pos === start + 1 && hasDot)) return NaN;
    return Number(s.slice(start, pos));
  };

  const value = parseExpr();
  if (pos !== s.length || !Number.isFinite(value)) return null;
  return value;
}

/**
 * Direct evaluation helper for simple arithmetic expressions, percentages, and math
 * e.g., "Calculate 27% of 850", "27% of 850", "15 * 45"
 */
export function evaluateDirectMath(text: string): { expression: string; result: number | string } | null {
  const clean = text.trim();
  
  // Percentage match: e.g. "Calculate 27% of 850", "27% of 850", "what is 15.5% of 2000"
  const pctMatch = clean.match(/(?:calculate|what is|find|compute)?\s*([0-9]+(?:\.[0-9]+)?)\s*%\s*(?:of)\s*([0-9]+(?:\.[0-9]+)?)/i);
  if (pctMatch) {
    const pct = parseFloat(pctMatch[1]);
    const total = parseFloat(pctMatch[2]);
    const res = (pct / 100) * total;
    const rounded = Math.round((res + Number.EPSILON) * 1000) / 1000;
    return {
      expression: `${pct}% of ${total}`,
      result: rounded
    };
  }

  // Compound interest match: e.g. "compound interest on 1000 at 5% for 3 years"
  const compoundMatch = clean.match(/(?:compound interest|interest)\s*(?:on|for)?\s*\$?([0-9,]+)\s*(?:at|with)\s*([0-9.]+)%\s*(?:for|over)?\s*([0-9.]+)\s*years?/i);
  if (compoundMatch) {
    const principal = parseFloat(compoundMatch[1].replace(/,/g, ''));
    const rate = parseFloat(compoundMatch[2]) / 100;
    const years = parseFloat(compoundMatch[3]);
    const amount = principal * Math.pow(1 + rate, years);
    return {
      expression: `Compound interest on $${principal} at ${rate * 100}% for ${years} years`,
      result: `Total: $${Math.round(amount * 100) / 100}, Interest Earned: $${Math.round((amount - principal) * 100) / 100}`
    };
  }

  // Simple direct math: e.g., "calculate 250 * 18 / 4", "what is 450 + 120"
  const mathMatch = clean.match(/^(?:calculate|what is|compute|solve)?\s*([0-9\s.+\-*/()^%]+)$/i);
  if (mathMatch && /[+\-*/^%]/.test(mathMatch[1])) {
    const expr = mathMatch[1].trim();
    if (expr.length <= 200 && /^[0-9\s.+\-*/()]+$/.test(expr)) {
      const val = parseSafeArithmetic(expr);
      if (val !== null && Number.isFinite(val)) {
        return {
          expression: expr,
          result: Math.round((val + Number.EPSILON) * 1000) / 1000
        };
      }
    }
  }

  return null;
}

/**
 * Inans Brain Intent Router
 * Determines: INTENT → TASK TYPE → REQUIRED TOOL/CAPABILITY → ACTION → RESPONSE
 */
export function routeInansIntent(
  messageText: string,
  attachments?: any[],
  history?: any[],
  hasVisualFeedback?: boolean
): InansIntentResult {
  const lower = (messageText || '').toLowerCase().trim();
  const hasAttachments = Array.isArray(attachments) && attachments.length > 0;

  if (hasVisualFeedback || /^(?:visual feedback|fix and regenerate)\b/i.test(lower)) {
    return {
      taskType: 'IMAGE_EDITING',
      action: 'Regenerate image applying highlighted visual region corrections while preserving the intended subject',
      requiredTool: 'image_edit',
      confidence: 0.99,
      extractedQuery: messageText,
      isFollowUpRefinement: true
    };
  }

  // 0. Autonomous Decision Making Intent (explicit decision questions)
  const isVeryLongEssay = lower.length > 650;
  const isDecisionKeywords = /\b(help me decide|make a decision|should i choose|should i go with|which one is better|which is better|decide between|pick for me between|what should i choose|what do you recommend between|evaluate these options|pros and cons between|decide for me)\b/i.test(lower);
  if (isDecisionKeywords && !isVeryLongEssay) {
    return {
      taskType: 'DECISION_MAKING',
      action: 'Evaluate options, weigh trade-offs, and make an explicit reasoned decision with an action plan',
      requiredTool: 'decision_matrix',
      confidence: 0.95,
      extractedQuery: messageText
    };
  }

  // 1. Attached Documents, Files & Images (Multimodal Analysis)
  if (hasAttachments) {
    const isExplicitImagine = lower.startsWith("/imagine") || lower.startsWith("/image") || lower.startsWith("ni imagine") || lower.startsWith("build image:") || lower.startsWith("create image:");
    if (!isExplicitImagine) {
      const isImageEditVerbs = /\b(remove|erase|delete|change|replace|swap|edit|retouch|modify|crop|filter|enhance|upscale)\b/i;
      const isImageTarget = /\b(photo|image|picture|photograph|background|person|face|item|object)\b/i;
      if (isImageEditVerbs.test(lower) && isImageTarget.test(lower)) {
        return {
          taskType: 'IMAGE_EDITING',
          action: 'Edit image, changing only what the user requested',
          requiredTool: 'image_edit',
          confidence: 0.95,
          extractedQuery: messageText
        };
      }

      return {
        taskType: 'FILE_ANALYSIS',
        action: 'Read, inspect, analyze, explain, and provide thoughtful, comprehensive guidance on the attached document, file, or image',
        requiredTool: 'multimodal_file',
        confidence: 0.99,
        extractedQuery: messageText
      };
    }
  }

  // 2. Universal Chat Visual Intent (Generated Images, Retrieved Real Photographs, and BOTH Together)
  const isSlashImagine =
    lower.startsWith("/imagine") ||
    lower.startsWith("/image") ||
    lower.startsWith("ni imagine") ||
    lower.startsWith("imagine:");

  const isSlashPhoto =
    lower.startsWith("/photo") ||
    lower.startsWith("/retrieve");

  const visualVerbs = "(?:create|generate|make|draw|paint|sketch|render|design|build|imagine|visualize|illustrate|produce|craft|give\\s+me|send\\s+me|show\\s+me|get\\s+me|bring\\s+me|find\\s+me|pull\\s+up|fetch|retrieve)";
  const visualNouns = "(?:images?|pictures?|pics?|photos?|photographs?|artworks?|art\\s*works?|art|illustrations?|wallpapers?|posters?|flyers?|banners?|logos?|portraits?|drawings?|paintings?|avatars?|thumbnails?|scenes?|comics?|manga|cartoons?|anime|emblems?|badges?|icons?|stickers?|mockups?|snapshots?|sketches?|pngs?|jpegs?|jpgs?|(?:book|album|magazine|vinyl|ebook)\\s+covers?|(?:birthday|greeting|wedding|invitation|trading|playing|business)\\s+cards?)";

  const isLongMultiSentenceText = lower.length > 420;
  const isThreeDCodeRequest = /\b(three\.js|threejs|webgl|shader|react-three-fiber|geometry code|procedural mesh|zero-occlusion)\b/i.test(lower);
  const isAdvisoryOrEducationalDesignQuery =
    !isSlashImagine &&
    !isSlashPhoto &&
    (/^(?:what\s+(?:is|are)|how\s+(?:do|does|did|to|can|should|would|much)|why\s+(?:is|are|do|does)|when\s+(?:should|do)|where\s+(?:should|do)|explain|teach|define|compare|critique|audit|review|list|summarize|outline|what\s+makes)\b/i.test(lower) ||
      /\b(rules?\s+for|principles?\s+(?:of|for)|guidelines?\s+for|best\s+practices|checklist\s+for|tips\s+for|technique|techniques|workflow|tutorial|how[- ]to|difference\s+between|what\s+makes\s+a\s+good)\b/i.test(lower));

  const hasNonVisualCodeOrTextTarget =
    !isSlashImagine &&
    !isSlashPhoto &&
    /\b(code|shot\s+code|short\s+code|snippet|script|function|method|class|component|widget|app|application|website|webpage|page|ui|ux|wireframe|prototype|template|api|endpoint|sql|query|json|html|css|svg|canvas|python|javascript|typescript|react|node|tailwind|bash|regex|command|bug|error|fix|solution|answer|example|sample|demo|steps|difference|reasoning|way|tip|tips|trick|idea|ideas|thought|question|reason|rule|rules|principle|principles|guideline|guidelines|checklist|essay|article|poem|story|letter|email|speech|plan|schedule|roadmap|list|summary|overview|report|table|quiz|test|formula|equation|definition|meaning|verse|prayer|quote|joke|fact|voice|sound|audio|song|lyrics|setting|settings|mode|chart|charts|graph|graphs|plot|plots|histogram|scatter|heatmap|dashboard|data\s+visuali[sz]ation|regression|distribution|bayesian|knowledge\s+graph|ontology|erd|diagram|flowchart|mermaid|statistics|statistical|dataset|csv|pipeline|etl|lineage|provenance|analytics|cohort|funnel|kpi|simulation|simulator|algorithm|proof|matrix|architecture|schema|database|consensus|raft|brand\s+identity|brand\s+guidelines|style\s+guide|typography|font\s+pairing|color\s+palette|strategy|framework|spec|specification|specs|brief|copywriting|campaign|audit|analysis|critique|presentation|slides|curriculum|domains?|tools?|sources?|interactive|insights?|concepts?|guidance|recommendations?|feedback|help|part\s*(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)|master\s+directory|cross[- ]domain|multi[- ]domain|capabilit(?:y|ies))\b/i.test(lower);

  // Compound multi-task requests (e.g., "research market trends AND generate a flyer", "write Python + calculate + design")
  // must stay in the full Gemini + 26-tool + 510-domain pipeline so ALL tools run instead of raster-only shortcut!
  const hasCompoundMultiTaskCue =
    !isSlashImagine &&
    !isSlashPhoto &&
    /\b(and\s+(?:also|then)?\s*(?:search|research|look\s*up|verify|calculate|compute|run|write|explain|analyze|compare|create\s+(?:a\s+)?(?:plan|roadmap|report|copy|spec|code)|generate\s+(?:a\s+)?(?:poster|flyer|image|logo))|(?:search|research|calculate|compute|verify|analyze)\b.+\b(?:and|then|plus)\b.+\b(?:image|photo|poster|flyer|logo|artwork|picture))\b/i.test(lower);

  const hasVisualNoun = new RegExp(`\\b${visualNouns}\\b`, 'i').test(lower);

  // Explicit retrieval cues (covers "retrieved photograph", "real photo", "actual pic", "find a picture", etc.)
  const hasRealPhotoNoun = /\b(photos?|photographs?|pics?|real[- ]life\s+images?|real[- ]world\s+images?|real\s+images?|actual\s+images?|wikipedia\s+images?|wikimedia\s+images?)\b/i.test(lower);
  const hasRealPhotoCue =
    isSlashPhoto ||
    hasRealPhotoNoun ||
    /\b(retriev(?:e|ed|ing)\s+(?:a\s+|an\s+|the\s+|some\s+|real\s+)?(?:photo|photographs?|picture|pictures?|pics?|images?)|stock\s+photo|real[- ]life\s+(?:photo|photograph|picture|pic|image)|real\s+(?:photo|photograph|picture|pic|image)s?|existing\s+(?:photo|photograph|picture|pic|image)s?|authentic\s+(?:photo|photograph|picture|pic)s?|actual\s+(?:photo|photograph|picture|pic|image)s?|wikipedia\s+(?:photo|photograph|image|pic)s?|wikimedia\s+(?:photo|photograph|image|pic)s?|real[- ]world\s+(?:photo|photograph|picture|pic)s?)\b/i.test(lower);

  // Explicit AI image creation cues
  const hasExplicitGenerationCue =
    isSlashImagine ||
    /\b(create|generate|generated|draw|paint|sketch|render|imagine|visualize|illustrate|design|craft|ai[- ]generated|original\s+(?:image|art|artwork|illustration|picture))\b/i.test(lower);

  const isStylizedArtTarget =
    /\b(3d|pixar|anime|manga|cartoon|cyberpunk|watercolor|oil\s+painting|digital\s+art|pixel\s+art|comic|surreal|fantasy|neon|chibi|gothic|steampunk|logo|avatar|poster|flyer|banner|sticker|emblem)\b/i.test(lower);

  // Dual mode: user wants BOTH an AI-generated visual AND a retrieved real photograph (with or without typing "both")
  const hasUnambiguousDualVisualPhrase =
    /\b(one\s+(?:ai|generated).{1,25}one\s+real|generated\s+(?:image|picture|visual)?\s+and\s+(?:a\s+)?real\s+(?:photo|photograph|picture|pic|image)|real\s+(?:photo(?:graph)?|picture|pic)\s+and\s+(?:an?\s+)?(?:ai|generated)|(?:create|generate|draw|paint|render|make)\s+and\s+retrieve)\b/i.test(lower);

  const hasDualComparisonWords =
    /\b(both|compare|side\s+by\s+side|side-by-side)\b/i.test(lower) &&
    hasVisualNoun &&
    (hasRealPhotoNoun || /\b(retriev(?:e|ed|ing)|ai[- ]generated|generated\s+(?:image|picture|art)|real\s+(?:photo|photograph|picture|pic))\b/i.test(lower));

  const hasCombinedCreateAndRetrieve =
    hasExplicitGenerationCue &&
    hasVisualNoun &&
    /\b(retriev(?:e|ed|ing)|wikipedia|wikimedia|real[- ]world\s+(?:photo|photograph|picture|pic)|real\s+(?:photo|photograph|picture|pic)|actual\s+(?:photo|photograph|picture|pic)|existing\s+(?:photo|photograph|picture|pic)|stock\s+photo)\b/i.test(lower);

  const wantsBothImageModes =
    !isThreeDCodeRequest &&
    !isAdvisoryOrEducationalDesignQuery &&
    !hasNonVisualCodeOrTextTarget &&
    !hasCompoundMultiTaskCue &&
    !isVeryLongEssay &&
    (hasUnambiguousDualVisualPhrase || hasDualComparisonWords || hasCombinedCreateAndRetrieve);

  if (wantsBothImageModes) {
    return {
      taskType: 'IMAGE_BOTH',
      action: 'Provide both an Inans-generated raster image and a retrieved real photograph (both JPG/PNG raster format)',
      requiredTool: 'image_gen',
      confidence: 0.97,
      extractedQuery: messageText,
      aspectRatio: '1:1'
    };
  }

  // Explicit real photograph retrieval (e.g. "Retrieved photographs of Lagos", "find a real photo of Eiffel Tower", "show me a retrieved photo")
  const hasExplicitRetrievedPhrase =
    /\b(retriev(?:e|ed|ing)\s+(?:a\s+|an\s+|the\s+|some\s+|real\s+)?(?:photo|photographs?|picture|pictures?|pics?|images?)|(?:find|fetch(?:ed)?|pull\s+up|look\s+up|search\s+for)\s+(?:me\s+|us\s+)?(?:a\s+|an\s+|the\s+|some\s+|real\s+)?(?:photo|photographs?|picture|pictures?|pics?)|(?:real|actual|authentic|existing|wikipedia|wikimedia|real[- ]world|real[- ]life)\s+(?:photo|photographs?|picture|pictures?|pics?|image|images))\b/i.test(lower);

  const isExplicitPhotoRetrieval =
    !isThreeDCodeRequest &&
    !isAdvisoryOrEducationalDesignQuery &&
    !hasNonVisualCodeOrTextTarget &&
    !hasCompoundMultiTaskCue &&
    !isLongMultiSentenceText &&
    !isStylizedArtTarget &&
    (isSlashPhoto || hasExplicitRetrievedPhrase || (hasRealPhotoCue && hasVisualNoun && !hasExplicitGenerationCue));

  if (isExplicitPhotoRetrieval) {
    return {
      taskType: 'IMAGE_RETRIEVAL',
      action: 'Retrieve a verified real photograph as a JPG/PNG raster file with honest source provenance',
      requiredTool: 'photo_search',
      confidence: 0.96,
      extractedQuery: messageText,
      isImplicitPhotoLookup: false
    };
  }

  // Implicit real-entity photo request ("show me a photo of Toyota Camry", "pics of Burj Khalifa", "what does a red panda look like")
  const hasCreativeSceneCues = /\b(wearing|holding|riding|flying|dancing|fighting|playing|dreamy|magical|dragon|unicorn|alien|robot|astronaut|underwater|on mars|in space|smiling at)\b/i.test(lower);
  const isWhatLooksLikeQuery =
    !isThreeDCodeRequest &&
    !isLongMultiSentenceText &&
    !isStylizedArtTarget &&
    !hasExplicitGenerationCue &&
    !hasCreativeSceneCues &&
    /^(?:can\s+you\s+show\s+me\s+)?(?:what\s+(?:does|do)\s+|how\s+(?:does|do)\s+).+\s+look(?:\s+like)?(?:\s+in\s+real\s+life)?\??$/i.test(lower);

  const isImplicitPhotoRequest =
    !isThreeDCodeRequest &&
    !isAdvisoryOrEducationalDesignQuery &&
    !hasNonVisualCodeOrTextTarget &&
    !hasCompoundMultiTaskCue &&
    !isLongMultiSentenceText &&
    !isStylizedArtTarget &&
    !hasExplicitGenerationCue &&
    !hasCreativeSceneCues &&
    (
      isWhatLooksLikeQuery ||
      (/\b(photos?|photographs?|pics?)\b/i.test(lower) &&
        /^(?:hey\s+|hi\s+|please\s+|inans\s+|can\s+you\s+|could\s+you\s+|show\s+me|give\s+me|send\s+me|get\s+me|(?:an?\s+)?(?:retrieved\s+)?(?:photos?|photographs?|pics?)\s+(?:of|from))\b/i.test(lower))
    );

  if (isImplicitPhotoRequest) {
    return {
      taskType: 'IMAGE_RETRIEVAL',
      action: 'Check for a verified real photograph of this specific subject first (falling back to generation if custom/composite)',
      requiredTool: 'photo_search',
      confidence: 0.91,
      extractedQuery: messageText,
      isImplicitPhotoLookup: true
    };
  }

  // Explicit opening image request (honored for visual art/photo prompts, not data charts/diagrams/code/design-rules/multi-tool questions)
  const isExplicitOpeningImageReq = !isAdvisoryOrEducationalDesignQuery && !hasNonVisualCodeOrTextTarget && !hasCompoundMultiTaskCue && new RegExp(
    `^(?:hey\\s+|hi\\s+|please\\s+|inans\\s+|can\\s+you\\s+|could\\s+you\\s+|would\\s+you\\s+|i\\s+want\\s+you\\s+to\\s+|i\\s+want\\s+)*${visualVerbs}\\s+(?:me\\s+|us\\s+)?(?:an?\\s+|the\\s+|some\\s+|my\\s+)?(?:[a-z0-9-]+\\s+){0,7}${visualNouns}\\b`,
    "i"
  ).test(lower);

  // Direct artistic verbs + subject ("imagine a floating city", "draw a cute cat", "paint an abstract galaxy")
  const isArtVerb = !isLongMultiSentenceText &&
    !hasNonVisualCodeOrTextTarget &&
    !hasCompoundMultiTaskCue &&
    /^(?:hey\s+|hi\s+|please\s+|inans\s+|can you\s+|could you\s+)?(draw|paint|sketch|illustrate|imagine|visualize)\s+(?:me\s+)?(?:an?\s+|the\s+|some\s+)?([a-z0-9\s,_-]+)/i.test(lower) &&
    !lower.includes("draw a conclusion") &&
    !lower.includes("draw conclusions") &&
    !lower.includes("paint a picture with words") &&
    !/^(imagine|visualize)\s+(if|what|how|that you|you are|a world where)\b/i.test(lower);

  // "Show me a/an [visual subject]" — only pre-route when paired with a visual noun or art style and never for code/text/concept queries
  const isShowMeImage = !isLongMultiSentenceText &&
    !hasNonVisualCodeOrTextTarget &&
    !hasCompoundMultiTaskCue &&
    (hasVisualNoun || isStylizedArtTarget) &&
    /^show\s+me\s+(?:an?\s+|the\s+)?([a-z0-9\s,_-]{2,120})$/i.test(lower) &&
    !/^show\s+me\s+(how|why|what|when|where|who|more|your reasoning)\b/i.test(lower);

  // Explicit adjacent visual phrase anywhere in focused prompts
  const hasExplicitVisualPhrase = !isLongMultiSentenceText &&
    !hasNonVisualCodeOrTextTarget &&
    !hasCompoundMultiTaskCue &&
    new RegExp(
      `\\b${visualVerbs}\\s+(?:me\\s+|us\\s+)?(?:an?\\s+|the\\s+|some\\s+|my\\s+)?(?:[a-z0-9-]+\\s+){0,6}${visualNouns}\\b`,
      "i"
    ).test(lower);

  // Prepositional visual forms: "picture of...", "anime style wallpaper of...", "3d render of..."
  const isPrepositionalVisual = !isLongMultiSentenceText &&
    !hasNonVisualCodeOrTextTarget &&
    !hasCompoundMultiTaskCue &&
    /^(?:an?\s+)?(?:[a-z0-9-]+\s+){0,3}(picture|image|photo|photograph|pic|wallpaper|poster|flyer|artwork|art\s*work|painting|drawing|illustration|logo|portrait|avatar|thumbnail|cartoon|anime|comic|sketch|png|jpg|jpeg)\s+(?:of|with|showing|depicting|for)\b/i.test(lower);

  // Direct style/visual subject generation ("Create a 3D Pixar-style cute fox", "Generate a cyberpunk dragon")
  const isDirectVisualStylePrompt = !isLongMultiSentenceText &&
    !hasNonVisualCodeOrTextTarget &&
    !hasCompoundMultiTaskCue &&
    /^(?:hey\s+|hi\s+|please\s+|inans\s+|can\s+you\s+|could\s+you\s+|would\s+you\s+|i\s+want\s+)*(?:generate|create|make|render|imagine|visualize)\s+(?:me\s+|us\s+)?(?:an?\s+|some\s+)?(?:[a-z0-9-]+\s+){0,4}(?:3d|pixar|anime|manga|cartoon|cyberpunk|watercolor|oil\s+painting|digital\s+art|pixel\s+art|comic|photorealistic|hyperrealistic|realistic|cinematic|minimalist|futuristic|surreal|fantasy|neon|vintage|abstract|chibi|gothic|steampunk|dslr|studio)\b/i.test(lower);

  // Creative freedom expressions
  const isCreativeFreedom = !isLongMultiSentenceText && !hasCompoundMultiTaskCue && (
    /\bsurprise me with (?:an?\s+|any\s+|some\s+|your\s+)?(image|picture|photo|artwork|art|drawing|painting|visual)/i.test(lower) ||
    /\b(create|generate|make|draw)\s+(?:an?\s+|any\s+)?(image|picture|art|artwork)\s+(?:on your own|of your (?:choice|desire)|whatever you (?:want|like)|anything you (?:want|desire)|you (?:want|desire|like))/i.test(lower) ||
    lower.includes("create an image pls")
  );

  // Conversational follow-up refinement when the previous turn generated an image
  const lastAssistantMsg = Array.isArray(history)
    ? [...history].reverse().find((h: any) => h?.role === 'model' || h?.role === 'assistant' || h?.sender === 'ai')
    : null;
  const prevTurnWasImage = Boolean(
    lastAssistantMsg &&
    (
      (Array.isArray(lastAssistantMsg.generatedImages) && lastAssistantMsg.generatedImages.length > 0) ||
      /\*Tell me if you'd like any style change|\*Created with .*? lighting|Generated by Inans:|Retrieved Real Photograph:/i.test(lastAssistantMsg.text || lastAssistantMsg.parts?.[0]?.text || '')
    )
  );
  const isFollowUpImageRefinement =
    prevTurnWasImage &&
    !isLongMultiSentenceText &&
    !hasNonVisualCodeOrTextTarget &&
    !hasCompoundMultiTaskCue &&
    !/\b(speak|talk|explain|write|translate|summarize|forget|stop|cancel|something)\b/i.test(lower) &&
    /^(?:now\s+|ok\s+|great\s+|nice\s+)?(make it|change (?:the image|the style|the color|the background|that image|it to look|it into)|turn it into|give me another (?:image|picture|pic|photo|version)|another (?:image|picture|photo)|regenerate (?:the )?(?:image|picture)|try again|add .+\b(?:to|in) the (?:image|picture|background)|remove .+\bfrom the (?:image|picture)|in (?:anime|cartoon|3d|realistic|oil|watercolor|pixel|sketch|cyberpunk|vintage|dark|golden) style|at night|at sunset)/i.test(lower);

  if (!isThreeDCodeRequest && !isAdvisoryOrEducationalDesignQuery && !hasNonVisualCodeOrTextTarget && !hasCompoundMultiTaskCue && (isSlashImagine || isExplicitOpeningImageReq || isShowMeImage || isArtVerb || hasExplicitVisualPhrase || isPrepositionalVisual || isDirectVisualStylePrompt || isCreativeFreedom || isFollowUpImageRefinement)) {
    let chosenAspectRatio = '1:1';
    if (/\b(16:9|widescreen|wide|landscape|desktop wallpaper|youtube thumbnail)\b/i.test(lower)) chosenAspectRatio = '16:9';
    else if (/\b(9:16|phone wallpaper|vertical|story|reel|mobile|lockscreen)\b/i.test(lower)) chosenAspectRatio = '9:16';
    else if (/\b(4:3)\b/i.test(lower)) chosenAspectRatio = '4:3';
    else if (/\b(3:4|poster|portrait)\b/i.test(lower)) chosenAspectRatio = '3:4';

    return {
      taskType: 'IMAGE_CREATION',
      action: 'Generate the exact requested image naturally in chat',
      requiredTool: 'image_gen',
      confidence: 0.96,
      extractedQuery: messageText,
      aspectRatio: chosenAspectRatio,
      isFollowUpRefinement: Boolean(isFollowUpImageRefinement)
    };
  }

  // 3. File / Document Analysis Intent
  if (hasAttachments || (!isLongMultiSentenceText && /\b(this pdf|the pdf|attached file|this document|uploaded file|the spreadsheet|the csv)\b/i.test(lower))) {
    return {
      taskType: 'FILE_ANALYSIS',
      action: 'Read, analyze, create, or modify the relevant file',
      requiredTool: 'multimodal_file',
      confidence: 0.9,
      extractedQuery: messageText
    };
  }

  // 4. Calculations / Data / Python / Conversions Intent
  const directMath = evaluateDirectMath(messageText);
  const isCalcKeywords = !isLongMultiSentenceText && (
    /\b(calculate|computation|compute|solve for|standard deviation|stddev|(?:calculate|compute|find)\s+(?:the\s+)?(?:mean|median|average|variance|statistics)|percentage of|% of|compound interest|loan payment|run\s+code|execute\s+code|run\s+js|run\s+javascript|(?:use|with|in|run|execute)\s+python|convert\s+(?:this\s+)?(?:csv|json|markdown\s+table)|parse\s+(?:this\s+)?(?:csv|json)|transform\s+(?:this\s+)?(?:csv|json))\b/i.test(lower) ||
    /\b[0-9.]+\s*(?:usd|eur|gbp|ngn|jpy|cad|aud|chf|cny|inr|zar|kes|ghs|btc|eth|sol|bnb|xrp|doge)\s+(?:to|in|into)\s+(?:usd|eur|gbp|ngn|jpy|cad|aud|chf|cny|inr|zar|kes|ghs|btc|eth|sol|bnb|xrp|doge)\b/i.test(lower) ||
    /\bconvert\s+[0-9.]+\s*[a-z°]+\s+(?:to|into|in)\s+[a-z°]+\b/i.test(lower)
  );
  if (directMath || isCalcKeywords) {
    return {
      taskType: 'CALCULATION_DATA',
      action: 'Calculate, execute Python/JS, transform structured data, or convert accurately using built-in engines',
      requiredTool: 'code_data',
      confidence: 0.92,
      calculatedValue: directMath?.result,
      extractedQuery: directMath?.expression || messageText
    };
  }

  // 4b. Technical Documentation & Standards Intent
  const isScholarlyKeywords = /\b(mdn|rfc\s*\d+|w3c|specification|ecmascript standard|ecma-\d+|iso\/iec|api signature|official docs for|formal definition of|academic papers?|research papers?|peer[- ]reviewed|arxiv)\b/i.test(lower);
  if (isScholarlyKeywords) {
    return {
      taskType: 'SCHOLARLY_DOCS',
      action: 'Retrieve authoritative technical specifications, RFCs, academic papers, and documentation standards',
      requiredTool: 'scholarly_docs',
      confidence: 0.94,
      extractedQuery: messageText
    };
  }

  // 5. Targeted Web / Search & Real-Time Information Intent
  const isWeather = /\b(weather(?:\s+in|\s+for|\s+today)?|temperature(?:\s+today|\s+in)?|forecast(?:\s+for|\s+in)?|rain today|sunny outside|air quality|aqi(?:\s+in)?)\b/i.test(lower);
  const isNewsOrCurrent = /\b(latest news|breaking news|what happened today with|recent updates on|who won today|election results today|news headlines|top stories)\b/i.test(lower);
  const isSearchDirective = lower.startsWith("search ") || lower.startsWith("look up ") || lower.startsWith("search the web for") || lower.startsWith("google ");
  const isPrices = /\b(current price of|stock price of|crypto price of|live exchange rate|bitcoin price|ethereum price|solana price)\b/i.test(lower);
  const isLinkVerify = /\b(verify\s+(?:these\s+)?(?:links?|urls?)|check\s+(?:if\s+)?(?:this\s+)?(?:url|link)s?\s+(?:works?|is\s+live|are\s+live)|test\s+(?:these\s+)?(?:links?|urls?))\b/i.test(lower);

  if (isWeather || isNewsOrCurrent || isSearchDirective || isPrices || isLinkVerify) {
    return {
      taskType: 'WEB_SEARCH',
      action: 'Targeted web search, live weather/FX/news, or link verification grounding',
      requiredTool: 'web_search',
      confidence: 0.9,
      extractedQuery: messageText
    };
  }

  // 5b. Dialectical & Adversarial Synthesis Intent
  const isDialecticalKeywords = !isLongMultiSentenceText && /\b(dialectic(?:al)?|steelman|both sides of|blind spots? (?:of|in)|thesis\s+(?:vs|and)\s+antithesis|devil'?s advocate|challenge my (?:belief|assumption|idea))\b/i.test(lower);
  if (isDialecticalKeywords) {
    return {
      taskType: 'DIALECTICAL_SYNTHESIS',
      action: 'Steelman opposing perspectives, expose hidden blind spots, and synthesize higher-order clarity',
      requiredTool: 'dialectical_analysis',
      confidence: 0.93,
      extractedQuery: messageText
    };
  }

  // 5c. Interactive Web App / Simulation Artifact Intent
  const isInteractiveArtifactReq = !isLongMultiSentenceText && /\b((?:live\s+)?interactive\s+(?:[a-z0-9-]+\s+){0,5}(?:web\s+app|app|simulator|simulation|chart|widget|dashboard|game|calculator|timer|tool|diagram|sandbox|tracker|visualizer)|runnable\s+(?:[a-z0-9-]+\s+){0,4}(?:app|prototype|artifact)|html5?\s+canvas\s+(?:game|sim|simulator))\b/i.test(lower);
  if (isInteractiveArtifactReq) {
    return {
      taskType: 'INTERACTIVE_ARTIFACT',
      action: 'Build and render a live self-contained interactive artifact inside chat',
      requiredTool: 'interactive_artifact',
      confidence: 0.94,
      extractedQuery: messageText
    };
  }

  // 6. Coding & Development Intent
  const isCoding = /\b(build me a|write a function|write code|implement a|create a component|debug this|refactor|audit\s+(?:this|my)\s+code|grep|find\s+in\s+files|html|css|javascript|typescript|python|react|express|tailwind|login page|navbar|api endpoint|sql query)\b/i.test(lower);
  if (isCoding) {
    return {
      taskType: 'CODING',
      action: 'Write, explain, debug, or build code as requested',
      requiredTool: 'none',
      confidence: 0.88,
      extractedQuery: messageText
    };
  }

  // 7. Translation Intent
  const isTranslate = /\b(translate|in yoruba|in spanish|in french|in german|in japanese|in igbo|in hausa|in chinese|in arabic)\b/i.test(lower);
  if (isTranslate) {
    return {
      taskType: 'TRANSLATION',
      action: 'Translate while preserving the intended meaning and tone',
      requiredTool: 'none',
      confidence: 0.9,
      extractedQuery: messageText
    };
  }

  // 8. Writing Intent
  const isWriting = /\b(write a birthday|write a message|draft an email|write a poem|write a letter|write an essay|compose a story|write a speech)\b/i.test(lower);
  if (isWriting) {
    return {
      taskType: 'WRITING',
      action: 'Create or rewrite the requested content',
      requiredTool: 'none',
      confidence: 0.9,
      extractedQuery: messageText
    };
  }

  // 9. Planning Intent -> route to action_planner tool capability
  const isPlanning = /\b(plan my|trip plan|itinerary|travel plan|schedule for|workout routine|meal plan|roadmap for|action plan|study schedule|90-day|7-day plan)\b/i.test(lower);
  if (isPlanning) {
    return {
      taskType: 'PLANNING',
      action: 'Create a practical phased plan based on the user requirements',
      requiredTool: 'action_planner',
      confidence: 0.88,
      extractedQuery: messageText
    };
  }

  // 10. Recommendations Intent
  const isRecommendations = /\b(recommend|suggest|what should i buy|best options for|top choices)\b/i.test(lower);
  if (isRecommendations) {
    return {
      taskType: 'RECOMMENDATIONS',
      action: 'Understand the user criteria before suggesting options',
      requiredTool: 'web_search',
      confidence: 0.85,
      extractedQuery: messageText
    };
  }

  // 11. Normal question or conversational follow-up (Default)
  return {
    taskType: 'QUESTION_CHAT',
    action: 'Answer clearly, warmly, and naturally',
    requiredTool: 'none',
    confidence: 0.8,
    extractedQuery: messageText
  };
}
