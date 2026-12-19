/**
 * speechCleaner.ts
 * Comprehensive Dictionary Mapping & Text Normalizer for Text-to-Speech (ElevenLabs & Web Speech API).
 * Converts rich markdown, mathematical LaTeX ($r$, $$v = \sqrt{...}$$), unicode symbols,
 * currency values, programming operators, and scientific units into natural, spoken English.
 */

// ==========================================
// 1. DICTIONARIES & LOOKUP TABLES
// ==========================================

export type MessageEnergy = 'soulful' | 'mature' | 'playful' | 'loving' | 'excited' | 'peaceful' | 'thoughtful' | 'motivational' | 'neutral';

export interface EmotionProfile {
  energy: MessageEnergy;
  rateMultiplier: number;
  pitchMultiplier: number;
  vibeLabel: string;
}

/**
 * Detects the emotional vibe and energy level of any incoming message text
 * to adjust pitch, cadence, and expressive vocal inflection naturally.
 */
export function detectTextEmotionAndEnergy(text: string): EmotionProfile {
  if (!text) {
    return { energy: 'mature', rateMultiplier: 1.04, pitchMultiplier: 1.0, vibeLabel: 'Bold, Confident & Authoritative' };
  }

  const lower = text.toLowerCase();

  // Explicit MOOD tag check first
  const explicitMood = text.match(/\[MOOD:\s*([a-zA-Z_]+)\]/i);
  if (explicitMood) {
    const m = explicitMood[1].toLowerCase();
    if (m === 'soulful' || m === 'vulnerable') {
      return { energy: 'soulful', rateMultiplier: 1.01, pitchMultiplier: 1.0, vibeLabel: 'Resonant & Poised' };
    }
    if (m === 'calm' || m === 'peaceful' || m === 'comforting') {
      return { energy: 'peaceful', rateMultiplier: 1.02, pitchMultiplier: 1.0, vibeLabel: 'Steady, Calm & Assured' };
    }
    if (m === 'energetic' || m === 'excited') {
      return { energy: 'excited', rateMultiplier: 1.08, pitchMultiplier: 1.04, vibeLabel: 'Vibrant & Dynamic' };
    }
    if (m === 'playful' || m === 'witty') {
      return { energy: 'playful', rateMultiplier: 1.06, pitchMultiplier: 1.03, vibeLabel: 'Sharp & Confident' };
    }
    if (m === 'thoughtful' || m === 'philosophical') {
      return { energy: 'thoughtful', rateMultiplier: 1.03, pitchMultiplier: 1.01, vibeLabel: 'Clear, Insightful & Authoritative' };
    }
    if (m === 'inspiring' || m === 'motivational') {
      return { energy: 'motivational', rateMultiplier: 1.08, pitchMultiplier: 1.03, vibeLabel: 'Commanding & Empowered' };
    }
  }

  // Soulful / Deep Insight (spoke with deep resonant conviction, never timid)
  const soulfulMatches = (text.match(/[🌌✨🕊️🌿💛🕯️👁️‍🗨️🪷]/gu) || []).length;
  const soulfulWords = (lower.match(/\b(soul|spirit|universe|humanity|depth|resonance|intuit|presence|longing|yearn|unfold|tapestry of existence|heart of hearts|sacred|profound|meaning of life)\b/g) || []).length;
  if (soulfulMatches >= 1 || soulfulWords >= 1) {
    return { energy: 'soulful', rateMultiplier: 1.02, pitchMultiplier: 1.0, vibeLabel: 'Resonant & Grounded' };
  }

  // Playful / Witty / Sharp
  const playfulMatches = (text.match(/[😜😂🤣🙃😉😝🤡😋😏🤭]/gu) || []).length;
  const playfulWords = (lower.match(/\b(haha|hehe|lol|joke|playful|giggle|fun|silly|tease|cheeky|hilarious|kidding|rofl|purr|meow|woof)\b/g) || []).length;
  if (playfulMatches >= 1 || playfulWords >= 2 || (playfulMatches + playfulWords >= 2)) {
    return { energy: 'playful', rateMultiplier: 1.06, pitchMultiplier: 1.03, vibeLabel: 'Lively & Confident' };
  }

  // Excited / High Impact
  const excitedMatches = (text.match(/[🎉🥳🎊🍾🚀⭐🤩💥🔥🎈👑🏆🥇]/gu) || []).length;
  const excitedWords = (lower.match(/\b(yay|woohoo|hurray|congrats|congratulations|celebrate|amazing|awesome|superstar|epic|fantastic|fire|boom|incredible|unbelievable)\b/g) || []).length;
  const exclamationCount = (text.match(/!{1,}/g) || []).length;
  if (excitedMatches >= 1 || excitedWords >= 2 || (exclamationCount >= 2 && excitedWords >= 1)) {
    return { energy: 'excited', rateMultiplier: 1.09, pitchMultiplier: 1.05, vibeLabel: 'Powerful & Energized' };
  }

  // Loving / Tender (conveyed with clear, confident warmth and steady presence)
  const lovingMatches = (text.match(/[❤️🧡💛💚💙💜🤍🤎🖤💖💗💓💞💕🥰😍🫂🤗😘🫶]/gu) || []).length;
  const lovingWords = (lower.match(/\b(love|hug|sweet|tender|warm|warmth|cherish|darling|heart|comfort|gentle|caring|holding space|so much love|adore)\b/g) || []).length;
  if (lovingMatches >= 1 || lovingWords >= 2) {
    return { energy: 'loving', rateMultiplier: 1.02, pitchMultiplier: 1.0, vibeLabel: 'Warm, Assured & Loving' };
  }

  // Peaceful / Grounded (delivered with serene strength and steady conviction)
  const peacefulMatches = (text.match(/[🧘🍃🌱🌸🌙😌☕🍵]/gu) || []).length;
  const peacefulWords = (lower.match(/\b(breathe|breath|inhale|exhale|peace|peaceful|serene|calm|grounded|stillness|tranquil|soothing|relax|meditate|serenity|easy)\b/g) || []).length;
  if (peacefulMatches >= 1 || peacefulWords >= 2) {
    return { energy: 'peaceful', rateMultiplier: 1.01, pitchMultiplier: 1.0, vibeLabel: 'Poised, Steady & Grounded' };
  }

  // Motivational / Empowering (commanding authority and drive)
  const motivationalMatches = (text.match(/[💪⚡🎯💯👊🦾🛡️💎]/gu) || []).length;
  const motivationalWords = (lower.match(/\b(strong|unstoppable|power|resilient|achieve|focus|crush it|champion|proud|discipline|dedication|strength|warrior)\b/g) || []).length;
  if (motivationalMatches >= 1 || motivationalWords >= 2) {
    return { energy: 'motivational', rateMultiplier: 1.08, pitchMultiplier: 1.03, vibeLabel: 'Authoritative & Inspiring' };
  }

  // Thoughtful / Analytical / Clear
  const thoughtfulMatches = (text.match(/[🤔🧐💡🔮🧠]/gu) || []).length;
  const thoughtfulWords = (lower.match(/\b(think|ponder|wonder|perhaps|consider|reflect|insight|curious|fascinating|explore|question|perspective)\b/g) || []).length;
  const questionCount = (text.match(/\?/g) || []).length;
  if (thoughtfulMatches >= 1 || thoughtfulWords >= 2 || questionCount >= 2) {
    return { energy: 'thoughtful', rateMultiplier: 1.04, pitchMultiplier: 1.01, vibeLabel: 'Sharp, Inquisitive & Clear' };
  }

  // Default: Bold, confident, articulate authority and grounded poise (Gemini style)
  return { energy: 'mature', rateMultiplier: 1.04, pitchMultiplier: 1.0, vibeLabel: 'Bold, Confident & Authoritative' };
}

/**
 * Currency symbol mapping with singular/plural and decimal formatting support
 */
export const CURRENCY_DICTIONARY: Record<string, { singular: string; plural: string; subunitSingular: string; subunitPlural: string }> = {
  '$': { singular: 'dollar', plural: 'dollars', subunitSingular: 'cent', subunitPlural: 'cents' },
  '£': { singular: 'pound', plural: 'pounds', subunitSingular: 'penny', subunitPlural: 'pence' },
  '€': { singular: 'euro', plural: 'euros', subunitSingular: 'cent', subunitPlural: 'cents' },
  '¥': { singular: 'yen', plural: 'yen', subunitSingular: 'sen', subunitPlural: 'sen' },
  '₹': { singular: 'rupee', plural: 'rupees', subunitSingular: 'paisa', subunitPlural: 'paise' },
  '₦': { singular: 'naira', plural: 'naira', subunitSingular: 'kobo', subunitPlural: 'kobo' },
  '₩': { singular: 'won', plural: 'won', subunitSingular: 'jeon', subunitPlural: 'jeon' },
  '₱': { singular: 'peso', plural: 'pesos', subunitSingular: 'centavo', subunitPlural: 'centavos' },
  '₿': { singular: 'bitcoin', plural: 'bitcoins', subunitSingular: 'satoshi', subunitPlural: 'satoshis' },
};

/**
 * Unicode mathematical and logical symbols to spoken forms
 */
export const COMMON_SYMBOLS_DICTIONARY: Record<string, string> = {
  // Arithmetic & Comparison
  '±': ' plus or minus ',
  '∓': ' minus or plus ',
  '×': ' times ',
  '⋅': ' times ',
  '÷': ' divided by ',
  '≠': ' is not equal to ',
  '≈': ' is approximately ',
  '≃': ' is approximately equal to ',
  '≅': ' is congruent to ',
  '≡': ' is equivalent to ',
  '≤': ' is less than or equal to ',
  '≥': ' is greater than or equal to ',
  '≪': ' is much less than ',
  '≫': ' is much greater than ',
  '∝': ' is proportional to ',
  '∞': ' infinity ',
  '√': ' square root of ',
  '∛': ' cube root of ',
  '∜': ' fourth root of ',
  
  // Calculus & Advanced Math
  '∑': ' sum of ',
  '∏': ' product of ',
  '∫': ' integral of ',
  '∬': ' double integral of ',
  '∭': ' triple integral of ',
  '∮': ' contour integral of ',
  '∂': ' partial derivative ',
  '∇': ' del ',
  '∆': ' change in ',
  'Δ': ' change in ',
  '∀': ' for all ',
  '∃': ' there exists ',
  '∄': ' there does not exist ',
  '∈': ' is in ',
  '∉': ' is not in ',
  '⊂': ' subset of ',
  '⊃': ' superset of ',
  '⊆': ' subset or equal to ',
  '⊇': ' superset or equal to ',
  '∪': ' union ',
  '∩': ' intersection ',
  '∅': ' empty set ',
  '∴': ' therefore ',
  '∵': ' because ',
  '∎': ' end of proof ',
  
  // Arrows & Direction
  '→': ' leads to ',
  '⇒': ' implies ',
  '↦': ' maps to ',
  '↔': ' is equivalent to ',
  '⇔': ' if and only if ',
  '←': ' from ',
  '⇐': ' is implied by ',
  '↑': ' increases ',
  '↓': ' decreases ',
  '↗': ' rising ',
  '↘': ' falling ',
  
  // Marks & Characters
  '&': ' and ',
  '@': ' at ',
  '#': ' number ',
  '°': ' degrees ',
  '℃': ' degrees Celsius ',
  '℉': ' degrees Fahrenheit ',
  '‰': ' per thousand ',
  '©': ' copyright ',
  '®': ' registered trademark ',
  '™': ' trademark ',
  '✓': ' check ',
  '✔': ' check ',
  '✗': ' cross ',
  '✘': ' cross ',
  '★': ' star ',
  '☆': ' star ',
  '•': ', ',
  '⁃': ', ',
  '‣': ', ',
  '▪': ', ',
  '▫': ', ',
  '—': ', ',
  '–': ', ',
  '…': '...',
};

/**
 * Human Emoji Emotion & Vibe Dictionary.
 * Instead of robotic literal names, emojis are translated into natural conversational expressions,
 * warm emotional pauses, and energetic vibe inflections.
 */
export const EMOJI_VIBE_DICTIONARY: Record<string, string> = {
  // Laughter, Playfulness & Cheeky Fun
  '😂': ' haha! ',
  '🤣': ' haha, that is hilarious! ',
  '😹': ' haha, love it! ',
  '😆': ' hehe, so funny! ',
  '😄': ' smiling bright, ',
  '😃': ' cheerfully, ',
  '😀': ' with a big smile, ',
  '😁': ' beaming with joy, ',
  '😅': ' hehe, whew! ',
  '🙃': ' haha, delightfully playful! ',
  '😉': ' with a cheeky wink, ',
  '😜': ' teasing with a playful wink! ',
  '😝': ' haha, so cheeky and fun! ',
  '😛': ' playfully, ',
  '😋': ' yum, absolutely loving this! ',
  '😏': ' with a clever smirk, ',
  '😎': ' looking super cool! ',
  '🤩': ' wow, superstar energy! ',
  '🥳': ' woohoo, party time! ',
  '🤭': ' giggles, ',
  '🤫': ' shh, our special secret! ',
  '🫠': ' melting with pure happiness! ',
  '🫡': ' aye aye, captain! ',
  '😊': ' with a warm smile, ',
  '☺️': ' feeling sweet, ',
  '😇': ' pure angelic vibes, ',
  '🤓': ' full-on genius mode! ',
  '🤠': ' yee-haw! ',
  '🤡': ' clowning around, ',
  '🤖': ' beep boop, friendly robot style! ',
  '👻': ' peek-a-boo! ',

  // Love, Warmth, Hugs & Tenderness
  '❤️': ' lots of love, ',
  '🧡': ' warm cheerful love, ',
  '💛': ' bright sunshine love, ',
  '💚': ' healing green love, ',
  '💙': ' calm and peaceful love, ',
  '💜': ' sweet magical love, ',
  '🤍': ' pure sparkling love, ',
  '🤎': ' cozy gentle warmth, ',
  '🖤': ' deep soulful love, ',
  '❤️🩹': ' healing positive energy, ',
  '💔': ' holding warm space for you, ',
  '💖': ' sparkling with lots of love, ',
  '💗': ' heartfelt warmth, ',
  '💓': ' happy loving beats, ',
  '💞': ' connected with love, ',
  '💕': ' sweet love all around, ',
  '🥰': ' utterly adore that, ',
  '😍': ' wow, totally in love with this! ',
  '😻': ' feline fabulous love! ',
  '😘': ' sending a warm playful kiss! ',
  '😗': ' smooches, ',
  '😙': ' cheerful kisses, ',
  '😚': ' cozy warmth, ',
  '🫂': ' giving you a giant warm hug! ',
  '🤗': ' big loving cuddles! ',

  // Magic, Sparkles, Celebration & High Energy
  '✨': ' sparkling magic, ',
  '🌟': ' shining bright like a star, ',
  '⭐': ' brilliant superstar, ',
  '💫': ' magical dazzle, ',
  '❇️': ' sparkling bright, ',
  '🔥': ' that is straight fire! ',
  '⚡': ' supercharged energy! ',
  '💥': ' booming with excitement! ',
  '🎉': ' yay, huge celebration! ',
  '🎊': ' confetti flying everywhere! ',
  '🍾': ' pop the bubbly, cheers! ',
  '🥂': ' cheers to that wonderful moment, ',
  '🎈': ' floating high with joy! ',
  '🎁': ' what a fantastic gift! ',
  '👑': ' absolute royal excellence! ',
  '🏆': ' champion winner energy! ',
  '🥇': ' number one top tier! ',
  '🎖️': ' distinguished honor! ',

  // Playful Animals & Food Delights
  '🐱': ' meow, purr! ',
  '🐶': ' woof, happy puppy vibes! ',
  '🐾': ' happy playful paws! ',
  '🦊': ' clever little fox, ',
  '🐼': ' cute cuddly panda vibes, ',
  '🦄': ' pure unicorn magic! ',
  '🍕': ' delicious slice of pizza! ',
  '🍦': ' sweet ice cream delight! ',
  '🍪': ' yummy warm cookie treat! ',
  '🍩': ' sweet donut happiness! ',
  '🍫': ' rich chocolate goodness! ',
  '🍿': ' grab the popcorn and enjoy! ',
  '☕': ' sipping a cozy warm cup, ',
  '🍵': ' peaceful cup of matcha tea, ',
  '🧋': ' refreshing boba treat, ',
  '🧁': ' sweet frosted cupcake! ',
  '🍓': ' fresh juicy berry, ',

  // Mindfulness, Nature & Growth
  '🌿': ' taking a deep easy breath, ',
  '🍃': ' fresh invigorating breeze, ',
  '🌱': ' blooming with new growth, ',
  '🪴': ' thriving beautifully, ',
  '🌲': ' firmly rooted and calm, ',
  '🌳': ' magnificent ancient tree vibes, ',
  '🍀': ' lucky lucky vibes! ',
  '🌸': ' blooming softly with grace, ',
  '🌺': ' tropical vibrant warmth, ',
  '🌻': ' radiant sunny optimism, ',
  '🌼': ' cheerful daisy blossoms, ',
  '🌹': ' graceful elegance, ',
  '🌷': ' fresh springtime spirit, ',
  '🧘': ' taking a mindful breath in, ',
  '🧘‍♂️': ' taking a peaceful mindful breath, ',
  '🧘‍♀️': ' taking a peaceful mindful breath, ',
  '🕊️': ' in gentle peaceful serenity, ',
  '🦋': ' fluttering in beautiful transformation, ',
  '🌈': ' bursting with rainbow colors! ',
  '☀️': ' glorious sunny day! ',
  '🌅': ' gorgeous golden sunrise, ',
  '🌄': ' fresh new dawn, ',
  '🌙': ' serene moonlight, ',
  '🌊': ' flowing effortlessly with the waves, ',

  // High Fives, Support & Gestures
  '🙏': ' with heartfelt gratitude, ',
  '🤲': ' receiving with open arms, ',
  '👏': ' round of applause! ',
  '🙌': ' hands in the air, woohoo! ',
  '🫶': ' sending heart hands, ',
  '🤝': ' high five and agreement! ',
  '👍': ' sounds fantastic, thumbs up! ',
  '👌': ' absolutely spot-on perfect! ',
  '✌️': ' peace, love, and harmony! ',
  '🤙': ' hang loose and chill, ',
  '👊': ' fist bump, you totally got this! ',
  '💪': ' flex those strong resilient muscles! ',
  '🦾': ' bionic powerhouse strength! ',
  '💃': ' dancing with joyful groove! ',
  '🕺': ' bust out the happy dance moves! ',
  '💅': ' sleek, effortless, and fabulous! ',

  // Thoughtful, Inquisitive & Mind-Blowing
  '🤔': ' hmm, let us ponder this, ',
  '🧐': ' examining closely with curiosity, ',
  '💡': ' aha! Bright idea lightbulb! ',
  '🔮': ' gazing into the crystal ball, ',
  '🪄': ' abracadabra, like pure magic! ',
  '🥺': ' aww, so incredibly sweet! ',
  '🥹': ' feeling so moved and touched, ',
  '😌': ' feeling deeply content and grounded, ',
  '😴': ' drifting into sweet restful dreams, ',
  '🥱': ' cozy and ready to recharge, ',
  '🤯': ' whoa, totally mind-blowing! ',
  '🧠': ' big brain mastermind move! ',

  // Ambition, Rocket Launch & Tech
  '🚀': ' 3, 2, 1, blast off to the stars! ',
  '🎯': ' bullseye, right on target! ',
  '💯': ' one hundred percent certified! ',
  '🎨': ' splashing creative colors! ',
  '🎵': ' sweet harmonious melody, ',
  '🎶': ' lively music in the air, ',
  '🎸': ' rock and roll chords! ',
  '🥁': ' energetic drum roll, ',
  '🛡️': ' safe, sound, and protected, ',
  '🔒': ' locked down tight and secure, ',
  '💎': ' sparkling like a rare diamond, ',
  '⚡️': ' electric energy! ',
};

/**
 * Conversational slang, tech abbreviations and spoken idioms normalizer
 */
export const CONVERSATIONAL_SLANG_DICTIONARY: [RegExp, string][] = [
  [/\btbh\b/gi, 'to be honest'],
  [/\bimo\b/gi, 'in my opinion'],
  [/\bimho\b/gi, 'in my humble opinion'],
  [/\bbtw\b/gi, 'by the way'],
  [/\bidk\b/gi, "I don't know"],
  [/\brn\b/gi, 'right now'],
  [/\bfr\b/gi, 'for real'],
  [/\bomg\b/gi, 'oh my gosh'],
  [/\bnp\b/gi, 'no problem'],
  [/\bpls\b/gi, 'please'],
  [/\bplz\b/gi, 'please'],
  [/\bthx\b/gi, 'thanks'],
  [/\bty\b/gi, 'thank you'],
  [/\btysm\b/gi, 'thank you so much'],
  [/\bgg\b/gi, 'great job'],
  [/\btldr\b/gi, 'summary'],
  [/\btl;dr\b/gi, 'summary'],
  [/\bafaik\b/gi, 'as far as I know'],
  [/\bb\/c\b/gi, 'because'],
  [/\bbc\b/gi, 'because'],
  [/\birl\b/gi, 'in real life'],
  [/\bpov\b/gi, 'point of view'],
  [/\bsmh\b/gi, 'shaking my head'],
  [/\bw\//gi, 'with '],
  [/\bw\/o\b/gi, 'without'],
  [/\baka\b/gi, 'also known as'],
  [/\be\.g\.\b/gi, 'for example'],
  [/\bi\.e\.\b/gi, 'that is'],
  [/\betc\.\b/gi, 'and so on'],
  [/\bvs\.\b/gi, 'versus'],
  [/\bapprox\.\b/gi, 'approximately'],
  [/\bmins\b/gi, 'minutes'],
  [/\bhrs\b/gi, 'hours'],
  [/\bsec\b/gi, 'seconds'],
  [/\b24\/7\b/gi, 'twenty-four seven'],
  [/\b10\/10\b/gi, 'ten out of ten'],
  [/\bAI\b/g, 'A-I'],
  [/\bAPI\b/g, 'A-P-I'],
  [/\bUI\b/g, 'U-I'],
  [/\bUX\b/g, 'U-X'],
  [/\bURL\b/g, 'U-R-L'],
  [/\bPDF\b/g, 'P-D-F'],
  [/\bCSV\b/g, 'C-S-V'],
  [/\bFAQ\b/g, 'F-A-Q'],
  [/\bDIY\b/g, 'D-I-Y'],
];

/**
 * Greek letters mapping (LaTeX and unicode) to phonetic English
 */
export const GREEK_LETTERS_DICTIONARY: Record<string, string> = {
  // LaTeX forms
  '\\alpha': 'alpha',
  '\\beta': 'beta',
  '\\gamma': 'gamma',
  '\\Gamma': 'Gamma',
  '\\delta': 'delta',
  '\\Delta': 'Delta',
  '\\epsilon': 'epsilon',
  '\\varepsilon': 'epsilon',
  '\\zeta': 'zeta',
  '\\eta': 'eta',
  '\\theta': 'theta',
  '\\Theta': 'Theta',
  '\\iota': 'iota',
  '\\kappa': 'kappa',
  '\\lambda': 'lambda',
  '\\Lambda': 'Lambda',
  '\\mu': 'mu',
  '\\nu': 'nu',
  '\\xi': 'xi',
  '\\Xi': 'Xi',
  '\\pi': 'pi',
  '\\Pi': 'Pi',
  '\\rho': 'rho',
  '\\sigma': 'sigma',
  '\\Sigma': 'sum of',
  '\\tau': 'tau',
  '\\upsilon': 'upsilon',
  '\\phi': 'phi',
  '\\Phi': 'Phi',
  '\\chi': 'chi',
  '\\psi': 'psi',
  '\\Psi': 'Psi',
  '\\omega': 'omega',
  '\\Omega': 'Omega',
  
  // Unicode forms
  'α': 'alpha',
  'β': 'beta',
  'γ': 'gamma',
  'δ': 'delta',
  'ε': 'epsilon',
  'ζ': 'zeta',
  'η': 'eta',
  'θ': 'theta',
  'ι': 'iota',
  'κ': 'kappa',
  'λ': 'lambda',
  'μ': 'micro',
  'ν': 'nu',
  'ξ': 'xi',
  'π': 'pi',
  'ρ': 'rho',
  'σ': 'sigma',
  'τ': 'tau',
  'υ': 'upsilon',
  'φ': 'phi',
  'χ': 'chi',
  'ψ': 'psi',
  'ω': 'omega',
  'Ω': 'ohms',
};

/**
 * LaTeX commands and syntax translation
 */
export const LATEX_COMMANDS_DICTIONARY: Record<string, string> = {
  '\\approx': ' approximately ',
  '\\approxeq': ' approximately ',
  '\\thickapprox': ' approximately ',
  '\\sim': ' approximately ',
  '\\neq': ' is not equal to ',
  '\\ne': ' is not equal to ',
  '\\leq': ' is less than or equal to ',
  '\\le': ' is less than or equal to ',
  '\\geq': ' is greater than or equal to ',
  '\\ge': ' is greater than or equal to ',
  '\\ll': ' is much less than ',
  '\\gg': ' is much greater than ',
  '\\pm': ' plus or minus ',
  '\\mp': ' minus or plus ',
  '\\times': ' times ',
  '\\cdot': ' times ',
  '\\div': ' divided by ',
  '\\infty': ' infinity ',
  '\\propto': ' is proportional to ',
  '\\equiv': ' is equivalent to ',
  '\\rightarrow': ' approaches ',
  '\\to': ' approaches ',
  '\\leftarrow': ' from ',
  '\\Rightarrow': ' implies ',
  '\\partial': ' partial ',
  '\\nabla': ' del ',
  '\\sum': ' sum of ',
  '\\int': ' integral of ',
  '\\iint': ' double integral of ',
  '\\iiint': ' triple integral of ',
  '\\oint': ' contour integral of ',
  '\\prod': ' product of ',
  '\\forall': ' for all ',
  '\\exists': ' there exists ',
  '\\in': ' in ',
  '\\notin': ' not in ',
  '\\subset': ' subset of ',
  '\\supset': ' superset of ',
  '\\cup': ' union ',
  '\\cap': ' intersection ',
  '\\degree': ' degrees ',
  '\\circ': ' degrees ',
};

/**
 * Scientific and Engineering measurement units expansion dictionary
 */
export const SCIENTIFIC_UNITS_DICTIONARY: [RegExp, string][] = [
  [/(\d+(?:\.\d+)?)\s*m\/s\^2/gi, '$1 meters per second squared'],
  [/(\d+(?:\.\d+)?)\s*m\/s²/gi, '$1 meters per second squared'],
  [/(\d+(?:\.\d+)?)\s*m\/s\b/gi, '$1 meters per second'],
  [/(\d+(?:\.\d+)?)\s*km\/h\b/gi, '$1 kilometers per hour'],
  [/(\d+(?:\.\d+)?)\s*km\/s\b/gi, '$1 kilometers per second'],
  [/(\d+(?:\.\d+)?)\s*km\b/gi, '$1 kilometers'],
  [/(\d+(?:\.\d+)?)\s*cm\b/gi, '$1 centimeters'],
  [/(\d+(?:\.\d+)?)\s*mm\b/gi, '$1 millimeters'],
  [/(\d+(?:\.\d+)?)\s*nm\b/gi, '$1 nanometers'],
  [/(\d+(?:\.\d+)?)\s*μm\b/gi, '$1 micrometers'],
  [/(\d+(?:\.\d+)?)\s*m\b/gi, '$1 meters'],
  [/(\d+(?:\.\d+)?)\s*kg\b/gi, '$1 kilograms'],
  [/(\d+(?:\.\d+)?)\s*mg\b/gi, '$1 milligrams'],
  [/(\d+(?:\.\d+)?)\s*g\b/gi, '$1 grams'],
  [/(\d+(?:\.\d+)?)\s*s\b/gi, '$1 seconds'],
  [/(\d+(?:\.\d+)?)\s*ms\b/gi, '$1 milliseconds'],
  [/(\d+(?:\.\d+)?)\s*ns\b/gi, '$1 nanoseconds'],
  [/(\d+(?:\.\d+)?)\s*Hz\b/gi, '$1 hertz'],
  [/(\d+(?:\.\d+)?)\s*kHz\b/gi, '$1 kilohertz'],
  [/(\d+(?:\.\d+)?)\s*MHz\b/gi, '$1 megahertz'],
  [/(\d+(?:\.\d+)?)\s*GHz\b/gi, '$1 gigahertz'],
  [/(\d+(?:\.\d+)?)\s*J\b/gi, '$1 joules'],
  [/(\d+(?:\.\d+)?)\s*kJ\b/gi, '$1 kilojoules'],
  [/(\d+(?:\.\d+)?)\s*MJ\b/gi, '$1 megajoules'],
  [/(\d+(?:\.\d+)?)\s*eV\b/gi, '$1 electron volts'],
  [/(\d+(?:\.\d+)?)\s*keV\b/gi, '$1 kilo electron volts'],
  [/(\d+(?:\.\d+)?)\s*MeV\b/gi, '$1 mega electron volts'],
  [/(\d+(?:\.\d+)?)\s*GeV\b/gi, '$1 giga electron volts'],
  [/(\d+(?:\.\d+)?)\s*N\b/gi, '$1 newtons'],
  [/(\d+(?:\.\d+)?)\s*kN\b/gi, '$1 kilonewtons'],
  [/(\d+(?:\.\d+)?)\s*W\b/gi, '$1 watts'],
  [/(\d+(?:\.\d+)?)\s*kW\b/gi, '$1 kilowatts'],
  [/(\d+(?:\.\d+)?)\s*MW\b/gi, '$1 megawatts'],
  [/(\d+(?:\.\d+)?)\s*kWh\b/gi, '$1 kilowatt hours'],
  [/(\d+(?:\.\d+)?)\s*V\b/gi, '$1 volts'],
  [/(\d+(?:\.\d+)?)\s*mV\b/gi, '$1 millivolts'],
  [/(\d+(?:\.\d+)?)\s*kV\b/gi, '$1 kilovolts'],
  [/(\d+(?:\.\d+)?)\s*A\b/gi, '$1 amperes'],
  [/(\d+(?:\.\d+)?)\s*mA\b/gi, '$1 milliamperes'],
  [/(\d+(?:\.\d+)?)\s*Pa\b/gi, '$1 pascals'],
  [/(\d+(?:\.\d+)?)\s*kPa\b/gi, '$1 kilopascals'],
  [/(\d+(?:\.\d+)?)\s*MPa\b/gi, '$1 megapascals'],
  [/(\d+(?:\.\d+)?)\s*bar\b/gi, '$1 bar'],
  [/(\d+(?:\.\d+)?)\s*atm\b/gi, '$1 atmospheres'],
  [/(\d+(?:\.\d+)?)\s*dB\b/gi, '$1 decibels'],
  [/(\d+(?:\.\d+)?)\s*°C\b/gi, '$1 degrees Celsius'],
  [/(\d+(?:\.\d+)?)\s*°F\b/gi, '$1 degrees Fahrenheit'],
  [/(\d+(?:\.\d+)?)\s*K\b/gi, '$1 kelvin'],
  [/(\d+(?:\.\d+)?)\s*mol\b/gi, '$1 moles'],
  [/(\d+(?:\.\d+)?)\s*rad\b/gi, '$1 radians'],
  [/(\d+(?:\.\d+)?)\s*deg\b/gi, '$1 degrees'],
];

// ==========================================
// 2. MAIN CONVERSION FUNCTION
// ==========================================

/**
 * Silently strips emojis, ZWJ sequences, skin tones, variation selectors, flags,
 * and keycap badges while preserving ordinary letters, numbers, currency, arrows,
 * Greek letters, and mathematical operators.
 */
export function stripEmojisForSpeech(input: string): string {
  if (!input || typeof input !== 'string') return '';
  let text = input
    // Flag tag sequences (e.g., England/Scotland/Wales)
    .replace(/\u{1F3F4}[\u{E0020}-\u{E007E}]+\u{E007F}/gu, ' ')
    // Keycap sequences (e.g., 1️⃣, #️⃣, *️⃣)
    .replace(/[#*0-9]\uFE0F?\u20E3/gu, ' ')
    // Regional indicator flag pairs (e.g., 🇳🇬, 🇺🇸)
    .replace(/[\u{1F1E6}-\u{1F1FF}]{2}/gu, ' ')
    // Standard and ZWJ emoji clusters with optional skin-tone / variation selectors
    .replace(
      /(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F)(?:[\u{1F3FB}-\u{1F3FF}])?(?:\u200D(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F?)(?:[\u{1F3FB}-\u{1F3FF}])?)*/gu,
      ' '
    )
    // Standalone BMP pictographs, hearts, weather, dingbats, and supplementary emoji blocks
    .replace(
      /[\u{231A}-\u{231B}\u{23E9}-\u{23F3}\u{23F8}-\u{23FA}\u{25AA}-\u{25AB}\u{25B6}\u{25C0}\u{25FB}-\u{25FE}\u{2600}-\u{27BF}\u{2934}-\u{2935}\u{2B05}-\u{2B07}\u{2B1B}-\u{2B1C}\u{2B50}\u{2B55}\u{3030}\u{303D}\u{3297}\u{3299}\u{1F000}-\u{1FAFF}]/gu,
      ' '
    )
    // Leftover variation selectors, ZWJ, keycap marks, skin-tone modifiers, and tag chars
    .replace(/[\u200D\uFE0E\uFE0F\u20E3\u{1F3FB}-\u{1F3FF}\u{E0020}-\u{E007F}]/gu, '')
    // Tidy spaces before punctuation left behind after emoji removal
    .replace(/\s+([,.;:!?])/g, '$1');

  return text;
}

/**
 * Prepares raw text from model responses for clean, natural speech synthesis.
 * Silently strips all emojis (never speaking emoji names or vibe phrases aloud),
 * eliminates LaTeX markup, translates equations, formats currency figures,
 * expands slang/acronyms, and removes robotic markdown noise.
 */
export function prepareTextForSpeech(rawText: string): string {
  if (!rawText || typeof rawText !== 'string') return '';

  let text = rawText;

  // 1. Remove internal reasoning / thoughts
  text = text.replace(/<thought>[\s\S]*?<\/thought>/gi, '');

  // 2. Remove mood tags
  text = text.replace(/\[MOOD:\s*\w+\]/gi, '');

  // 3. Remove raw SVG tags and code blocks
  text = text.replace(/<svg[\s\S]*?<\/svg>/gi, ' [visual artwork] ');
  text = text.replace(/```[\w]*\n[\s\S]*?```/g, ' [code snippet] ');

  // 4. Handle inline code `...`
  text = text.replace(/`([^`]+)`/g, '$1');

  // 5. Convert LaTeX Math blocks ($$...$$) and inline math ($...$) BEFORE currency
  text = convertLatexToSpokenEnglish(text);

  // 6. Format currency values (e.g. $100 -> "100 dollars", $5.50 -> "5 dollars and 50 cents")
  text = formatCurrencyValues(text);

  // 7. Clean markdown formatting
  text = cleanMarkdownDecorations(text);

  // 8. Expand conversational slang and abbreviations
  for (const [pattern, replacement] of CONVERSATIONAL_SLANG_DICTIONARY) {
    text = text.replace(pattern, replacement);
  }

  // 9. Silently strip all emojis and pictographic symbols so TTS never speaks them
  text = stripEmojisForSpeech(text);

  // 10. Expand scientific units
  for (const [pattern, replacement] of SCIENTIFIC_UNITS_DICTIONARY) {
    text = text.replace(pattern, replacement);
  }

  // 11. Map common unicode symbols and operators from dictionary
  for (const [symbol, spokenForm] of Object.entries(COMMON_SYMBOLS_DICTIONARY)) {
    text = text.split(symbol).join(spokenForm);
  }

  // 12. Map unicode Greek letters
  for (const [letter, name] of Object.entries(GREEK_LETTERS_DICTIONARY)) {
    if (!letter.startsWith('\\')) {
      const regex = new RegExp(letter, 'g');
      text = text.replace(regex, ` ${name} `);
    }
  }

  // 13. Handle percentage (e.g. 50% -> 50 percent)
  text = text.replace(/(\d+(?:\.\d+)?)\s*%/g, '$1 percent');

  // 14. Final emoji sweep so zero emoji characters survive dictionary expansion
  text = stripEmojisForSpeech(text);

  // 15. Final safety sweep: ensure NO isolated dollar signs or backslashes survive
  text = text.replace(/\$/g, '');
  text = text.replace(/\\/g, '');

  // 16. Clean up redundant punctuation (e.g., ", ," -> ",", "...," -> "...")
  text = text.replace(/,\s*,+/g, ',');
  text = text.replace(/\.\s*\.+/g, '...');
  text = text.replace(/!\s*!+/g, '!');
  text = text.replace(/\?\s*\?+/g, '?');
  text = text.replace(/^[,;:.\s]+$/, '');

  // 17. Collapse multiple whitespace & trim
  text = text.replace(/\s+/g, ' ').trim();

  return text;
}

export interface SpokenSentenceItem {
  index: number;
  originalText: string;
  spokenText: string;
}

/**
 * Splits formatted markdown content into clean human sentences for synced audio read-along.
 * Guarantees that EVERY piece of text from beginning to end is parsed into digestible,
 * breath-sized chunks (40-120 chars) without any drops, skips, or buffer stalls in web speech synthesis.
 */
export function splitTextIntoSpokenSentences(rawText: string): SpokenSentenceItem[] {
  if (!rawText || typeof rawText !== 'string') return [];

  // 1. Strip thought reasoning tags
  let text = rawText.replace(/<thought>[\s\S]*?<\/thought>/gi, '').trim();
  if (!text) return [];

  // 2. Normalize markdown table rows into spoken list items
  text = text.replace(/^\|(.+)\|$/gm, (_, row) => {
    // If it's a separator row (|---|---|), discard
    if (/^[\s\-:|]+$/.test(row)) return '';
    const cells = row.split('|').map((c: string) => c.trim()).filter((c: string) => c.length > 0);
    return cells.join(', ') + '.';
  });

  // 3. Normalize numbered lists (1. Item -> First, Item. / 2. Item -> Second, Item.)
  const ordinalWords = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth'];
  text = text.replace(/^\s*(\d+)\.\s+(.+)$/gm, (_, numStr, content) => {
    const num = parseInt(numStr, 10);
    const prefix = num >= 1 && num <= 10 ? `${ordinalWords[num - 1]}: ` : `Number ${num}: `;
    return `${prefix}${content}`;
  });

  // 4. Normalize bullet items (- Item / * Item -> Item.)
  text = text.replace(/^\s*[-*+]\s+(.+)$/gm, '$1.');

  // 5. Normalize headers (# Header -> Header.)
  text = text.replace(/^#{1,6}\s+(.+)$/gm, '$1.');

  // 6. Split by paragraphs / newlines first
  const blocks = text.split(/\r?\n+/).map(b => b.trim()).filter(b => b.length > 0);
  const rawSegments: string[] = [];

  for (const block of blocks) {
    // Split block on standard sentence terminators (. ! ? …) while protecting common abbreviations
    // Temporarily mask common abbreviations like e.g., i.e., vs., Dr., Mr., etc., and decimals
    let masked = block
      .replace(/\b(e\.g\.)/gi, 'eg_abbr')
      .replace(/\b(i\.e\.)/gi, 'ie_abbr')
      .replace(/\b(vs\.)/gi, 'vs_abbr')
      .replace(/\b(approx\.)/gi, 'approx_abbr')
      .replace(/\b(etc\.)/gi, 'etc_abbr')
      .replace(/\b(Dr\.)/gi, 'Dr_abbr')
      .replace(/\b(Mr\.)/gi, 'Mr_abbr')
      .replace(/\b(Mrs\.)/gi, 'Mrs_abbr')
      .replace(/\b(Ms\.)/gi, 'Ms_abbr')
      .replace(/(\d+)\.(\d+)/g, '$1_dec_$2');

    // Split on sentence ends (. ! ? …) followed by whitespace or end of string
    const sentenceChunks = masked.split(/(?<=[.!?…])\s+/).map(s => {
      return s
        .replace(/eg_abbr/g, 'for example')
        .replace(/ie_abbr/g, 'that is')
        .replace(/vs_abbr/g, 'versus')
        .replace(/approx_abbr/g, 'approximately')
        .replace(/etc_abbr/g, 'and so on')
        .replace(/Dr_abbr/g, 'Doctor')
        .replace(/Mr_abbr/g, 'Mister')
        .replace(/Mrs_abbr/g, 'Missus')
        .replace(/Ms_abbr/g, 'Ms')
        .replace(/_dec_/g, '.')
        .trim();
    }).filter(s => s.length > 0);

    for (const chunk of sentenceChunks) {
      // If a sentence is longer than 110 characters, split into smaller natural breath clauses
      if (chunk.length > 110) {
        // Split on clause delimiters (commas, semicolons, colons, dashes)
        const clauses = chunk.split(/(?<=[,;:—–])\s+/);
        let currentPart = '';

        for (const part of clauses) {
          if ((currentPart + ' ' + part).trim().length <= 95) {
            currentPart = (currentPart + ' ' + part).trim();
          } else {
            if (currentPart) rawSegments.push(currentPart);
            // If even a single part is extremely long (> 110 chars without punctuation), split by words
            if (part.length > 110) {
              const words = part.split(/\s+/);
              let wordChunk = '';
              for (const w of words) {
                if ((wordChunk + ' ' + w).trim().length <= 90) {
                  wordChunk = (wordChunk + ' ' + w).trim();
                } else {
                  if (wordChunk) rawSegments.push(wordChunk);
                  wordChunk = w;
                }
              }
              if (wordChunk) currentPart = wordChunk;
              else currentPart = '';
            } else {
              currentPart = part.trim();
            }
          }
        }
        if (currentPart) {
          rawSegments.push(currentPart);
        }
      } else {
        rawSegments.push(chunk);
      }
    }
  }

  const result: SpokenSentenceItem[] = [];

  for (let i = 0; i < rawSegments.length; i++) {
    const orig = rawSegments[i];
    const spoken = prepareTextForSpeech(orig);
    // Include only segments that still contain speakable words after silent emoji stripping
    if (spoken && spoken.trim().length > 0 && /[\p{L}\p{N}]/u.test(spoken)) {
      result.push({
        index: result.length,
        originalText: orig,
        spokenText: spoken.trim()
      });
    }
  }

  return result;
}

// ==========================================
// 3. HELPER PROCESSORS
// ==========================================

/**
 * Converts LaTeX formulas inside $$...$$ and $...$ into spoken English
 */
function convertLatexToSpokenEnglish(input: string): string {
  return input
    // Display block equations $$...$$
    .replace(/\$\$([\s\S]*?)\$\$/g, (_, math) => processLatexFormula(math))
    // Inline math $...$
    .replace(/\$([^\$\n]+?)\$/g, (_, math) => processLatexFormula(math));
}

function processLatexFormula(latex: string): string {
  let m = latex.trim();

  // Strip text wrappers like \text{...}, \mathrm{...}
  m = m.replace(/\\(?:text|mathrm|mathbf|mathit)\{([^}]+)\}/g, ' $1 ');

  // Fractions: \frac{a}{b} -> "(a over b)"
  while (/\\frac\{([^{}]+)\}\{([^{}]+)\}/.test(m)) {
    m = m.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, ' ($1 over $2) ');
  }

  // Roots: \sqrt{...} and \sqrt[n]{...}
  while (/\\sqrt\{([^{}]+)\}/.test(m)) {
    m = m.replace(/\\sqrt\{([^{}]+)\}/g, ' square root of ($1) ');
  }
  m = m.replace(/\\sqrt\[([^\]]+)\]\{([^{}]+)\}/g, ' the $1 root of ($2) ');

  // Subscripts: x_{max} -> x max, x_1 -> x 1
  m = m.replace(/_\{([^}]+)\}/g, ' $1 ');
  m = m.replace(/_([a-zA-Z0-9])/g, ' $1 ');

  // Exponents / Powers
  m = m.replace(/\^\{2\}|\^2\b/g, ' squared ');
  m = m.replace(/\^\{3\}|\^3\b/g, ' cubed ');
  m = m.replace(/\^\{([^}]+)\}/g, ' to the power of $1 ');
  m = m.replace(/\^([a-zA-Z0-9])/g, ' to the power of $1 ');

  // Greek letters from dictionary
  for (const [key, value] of Object.entries(GREEK_LETTERS_DICTIONARY)) {
    if (key.startsWith('\\')) {
      const reg = new RegExp(key.replace('\\', '\\\\') + '(?![a-zA-Z])', 'g');
      m = m.replace(reg, ` ${value} `);
    }
  }

  // LaTeX commands from dictionary
  for (const [cmd, spoken] of Object.entries(LATEX_COMMANDS_DICTIONARY)) {
    const reg = new RegExp(cmd.replace('\\', '\\\\') + '(?![a-zA-Z])', 'g');
    m = m.replace(reg, spoken);
  }

  // Basic arithmetic characters inside math blocks
  m = m.replace(/=/g, ' equals ');
  m = m.replace(/\+/g, ' plus ');
  m = m.replace(/-/g, ' minus ');
  m = m.replace(/\*/g, ' times ');
  m = m.replace(/\//g, ' divided by ');
  m = m.replace(/</g, ' is less than ');
  m = m.replace(/>/g, ' is greater than ');

  // Clean up punctuation braces and formatting backslashes
  m = m.replace(/\\left[([{]/g, ' ');
  m = m.replace(/\\right[)\]}]/g, ' ');
  m = m.replace(/\\[,;!quad]+/g, ' ');
  m = m.replace(/[{}]/g, ' ');
  m = m.replace(/\\/g, ' ');
  m = m.replace(/\s+/g, ' ').trim();

  return ` ${m} `;
}

/**
 * Formats currency values (e.g., $100 -> "100 dollars", $12.50 -> "12 dollars and 50 cents")
 */
function formatCurrencyValues(input: string): string {
  let text = input;

  for (const [symbol, info] of Object.entries(CURRENCY_DICTIONARY)) {
    const escapedSymbol = symbol === '$' ? '\\$' : symbol;

    // Currency with decimals: $12.50
    const decimalRegex = new RegExp(`${escapedSymbol}(\\d+)\\.(\\d{1,2})\\b`, 'g');
    text = text.replace(decimalRegex, (_, whole, decimal) => {
      const wholeNum = parseInt(whole, 10);
      const decNum = parseInt(decimal.length === 1 ? decimal + '0' : decimal, 10);
      const wholeLabel = wholeNum === 1 ? info.singular : info.plural;
      const decLabel = decNum === 1 ? info.subunitSingular : info.subunitPlural;

      if (wholeNum === 0) {
        return `${decNum} ${decLabel}`;
      }
      if (decNum === 0) {
        return `${wholeNum} ${wholeLabel}`;
      }
      return `${wholeNum} ${wholeLabel} and ${decNum} ${decLabel}`;
    });

    // Whole currency: $100
    const wholeRegex = new RegExp(`${escapedSymbol}(\\d+(?:,\\d{3})*)\\b`, 'g');
    text = text.replace(wholeRegex, (_, amount) => {
      const cleanAmount = amount.replace(/,/g, '');
      const num = parseInt(cleanAmount, 10);
      const label = num === 1 ? info.singular : info.plural;
      return `${cleanAmount} ${label}`;
    });
  }

  return text;
}

/**
 * Strips markdown styling elements for pure text readability
 */
function cleanMarkdownDecorations(input: string): string {
  let text = input;

  // Headings # Title -> Title.
  text = text.replace(/^#{1,6}\s+(.+)$/gm, '$1.');

  // Bold & Italic
  text = text.replace(/\*\*\*([^*]+)\*\*\*/g, '$1');
  text = text.replace(/\*\*([^*]+)\*\*/g, '$1');
  text = text.replace(/\*([^*]+)\*/g, '$1');
  text = text.replace(/___([^_]+)___/g, '$1');
  text = text.replace(/__([^_]+)__/g, '$1');
  text = text.replace(/_([^_]+)_/g, '$1');

  // Strikethrough
  text = text.replace(/~~([^~]+)~~/g, '$1');

  // Markdown links [label](url) -> label
  text = text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

  // Blockquotes > quote
  text = text.replace(/^\s*>\s*/gm, '');

  // List bullets - item or * item
  text = text.replace(/^\s*[-*+]\s+/gm, '');

  // Numbered list 1. item -> item
  text = text.replace(/^\s*\d+\.\s+/gm, '');

  // Horizontal rules
  text = text.replace(/^[-*_]{3,}\s*$/gm, '');

  return text;
}
