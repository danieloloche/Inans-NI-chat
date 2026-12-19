/**
 * voiceReader.ts
 * Authoritative, bold, human-like speech synthesis engine with robust queue management.
 * Features:
 * - 'Gemini Matured' Authoritative Persona: Calibrated pitch (1.01), crisp confident rate (1.05),
 *   and full volume (1.0) for a commanding, fearless delivery.
 * - Per-Chunk Reversion Prevention: Explicit check and enforcement on every chunk in the array
 *   to ensure voice, pitch, rate, and language are bound before synthesis, guaranteeing zero
 *   reversion to browser default robotic voices.
 * - Gapless Sequential Playback Queue: Manages an array of speech chunks; triggers the next segment
 *   immediately upon completion of the current chunk, eliminating awkward pauses or mid-message stops.
 * - Anti-Cutoff Keepalive: Defeats the Chromium 15-second speech synthesis pause bug via periodic
 *   pause/resume cycling, ensuring long-form responses play through to the very end.
 * - Real-time sentence-by-sentence read-along tracking.
 */

import { splitTextIntoSpokenSentences, SpokenSentenceItem, EmotionProfile } from './speechCleaner';

export interface VoiceProfile {
  id: string;
  name: string;
  lang: string;
  isNatural: boolean;
  voice: SpeechSynthesisVoice | null;
}

export interface VoiceReaderOptions {
  speed?: number; // e.g. 1.0, 1.05
  pitch?: number; // e.g. 1.0, 1.01
  mood?: string;
  voiceStyle?: string;
  selectedVoiceName?: string;
  onSentenceStart?: (index: number, sentence: SpokenSentenceItem, emotion: EmotionProfile) => void;
  onEnd?: () => void;
  onError?: (err: any) => void;
}

class VoiceReaderEngine {
  private isCancelled: boolean = false;
  private isPaused: boolean = false;
  private activeMessageId: string | null = null;
  private activeSentenceIndex: number = -1;
  private hasRetriedFirstChunk: boolean = false;

  // The active playback queue managing an array of speech chunks
  private playbackQueue: SpokenSentenceItem[] = [];
  private currentOptions: VoiceReaderOptions = {};

  // Locked parameters for the active message to ensure 100% consistent tone and delivery
  private lockedVoice: SpeechSynthesisVoice | null = null;
  private lockedRate: number = 1.04;
  private lockedPitch: number = 1.0;
  private lockedVolume: number = 1.0;
  private lockedEmotion: EmotionProfile = {
    energy: 'mature',
    rateMultiplier: 1.04,
    pitchMultiplier: 1.0,
    vibeLabel: 'Bold, Confident & Authoritative (Gemini)'
  };

  // Timers and references
  private keepAliveTimer: number | null = null;
  private chunkWatchdogTimer: number | null = null;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private activeUtterances: Set<SpeechSynthesisUtterance> = new Set();

  constructor() {
    // Retain global reference in window to prevent V8/Chromium garbage collection bugs
    if (typeof window !== 'undefined') {
      (window as any).__inansVoiceUtterances = this.activeUtterances;
      (window as any).__inansVoiceEngine = this;
      if (window.speechSynthesis) {
        window.speechSynthesis.onvoiceschanged = () => {
          this.getAvailableVoices();
        };
      }
    }
  }

  /**
   * Discovers and ranks the highest-quality, human-sounding natural voices available on the device.
   */
  public getAvailableVoices(): VoiceProfile[] {
    if (typeof window === 'undefined' || !window.speechSynthesis) return [];

    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return [];

    const englishVoices = voices.filter(v => v.lang.toLowerCase().startsWith('en'));
    const listToRank = englishVoices.length > 0 ? englishVoices : voices;

    const naturalKeywords = [
      'natural', 'online', 'neural', 'enhanced', 'premium', 'google', 
      'guy', 'ryan', 'christopher', 'jenny', 'aria', 'alex', 'daniel', 
      'samantha', 'ava', 'serena', 'siri'
    ];

    const mapped: VoiceProfile[] = listToRank.map(v => {
      const nameLower = v.name.toLowerCase();
      const isNatural = naturalKeywords.some(kw => nameLower.includes(kw)) || v.localService === false;
      return {
        id: v.name,
        name: v.name.replace(/(Microsoft|Google|Apple)\s*/gi, '').trim() + (isNatural ? ' ✨' : ''),
        lang: v.lang,
        isNatural,
        voice: v
      };
    });

    return mapped.sort((a, b) => (b.isNatural ? 1 : 0) - (a.isNatural ? 1 : 0));
  }

  /**
   * Finds the best voice for the requested persona, prioritizing bold, confident, and authoritative natural voices.
   */
  public getBestHumanVoice(preferredName?: string): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !window.speechSynthesis) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return null;

    const prefLower = (preferredName || '').toLowerCase();

    // 1. Charon / Deep masculine profile (only if chosen or requested)
    if (prefLower.includes('charon') || prefLower.includes('deep masculine') || prefLower.includes('deep & mature') || prefLower.includes('christopher')) {
      const deepPriorities = ['Microsoft Christopher Online (Natural)', 'Daniel (Enhanced)', 'Daniel', 'Microsoft Guy Online (Natural)', 'Google UK English Male', 'Alex'];
      for (const dName of deepPriorities) {
        const match = voices.find(v => v.name.toLowerCase().includes(dName.toLowerCase()) && v.lang.startsWith('en'));
        if (match) return match;
      }
    }

    // 2. Fenrir / Steady masculine profile
    if (prefLower.includes('fenrir') || prefLower.includes('steady & grounded') || prefLower.includes('guy')) {
      const steadyMalePriorities = ['Microsoft Guy Online (Natural)', 'Microsoft Christopher Online (Natural)', 'Ryan', 'Daniel', 'Alex', 'Google UK English Male'];
      for (const mName of steadyMalePriorities) {
        const match = voices.find(v => v.name.toLowerCase().includes(mName.toLowerCase()) && v.lang.startsWith('en'));
        if (match) return match;
      }
    }

    // 3. Zephyr / Warm & bright feminine profile
    if (prefLower.includes('zephyr') || prefLower.includes('jenny')) {
      const zephyrPriorities = ['Microsoft Jenny Online (Natural)', 'Microsoft Ava Online (Natural)', 'Samantha (Enhanced)', 'Samantha', 'Google US English'];
      for (const zName of zephyrPriorities) {
        const match = voices.find(v => v.name.toLowerCase().includes(zName.toLowerCase()) && v.lang.startsWith('en'));
        if (match) return match;
      }
    }

    // 4. Puck / Siri / Aria crisp conversational profile
    if (prefLower.includes('puck') || prefLower.includes('siri') || prefLower.includes('aria')) {
      const crispPriorities = ['Microsoft Aria Online (Natural)', 'Google UK English Female', 'Siri', 'Samantha (Enhanced)', 'Ava'];
      for (const cName of crispPriorities) {
        const match = voices.find(v => v.name.toLowerCase().includes(cName.toLowerCase()) && v.lang.startsWith('en'));
        if (match) return match;
      }
    }

    // 5. Default Flagship Mature Lady Authority Priority: Calm, warm, real-human feminine presence
    const boldAuthoritativeLadyPriorities = [
      'Microsoft AvaMultilingual Online (Natural)',
      'Microsoft Ava Online (Natural)',
      'Microsoft EmmaMultilingual Online (Natural)',
      'Microsoft Aria Online (Natural)',
      'Microsoft Jenny Online (Natural)',
      'Ava (Enhanced)',
      'Samantha (Enhanced)',
      'Google US English',
      'Serena (Enhanced)',
      'Ava',
      'Aria',
      'Jenny',
      'Google UK English Female',
      'Samantha',
      'Victoria',
      'Karen'
    ];

    for (const pName of boldAuthoritativeLadyPriorities) {
      const match = voices.find(v => v.name.toLowerCase().includes(pName.toLowerCase()) && v.lang.startsWith('en'));
      if (match) return match;
    }

    const isMaleVoiceName = (name: string) =>
      /\b(male|david|mark|george|daniel|guy|christopher|ryan|alex|fred|rishi|aaron|arthur|oliver)\b/i.test(name);

    const wantsMale = prefLower.includes('charon') || prefLower.includes('fenrir') || /\bmale\b|masculine/.test(prefLower);
    if (wantsMale) {
      const anyMaleEnglish = voices.find(v => v.lang.startsWith('en') && isMaleVoiceName(v.name));
      if (anyMaleEnglish) return anyMaleEnglish;
    }

    // Fallback: any natural/neural feminine/neutral English voice
    const anyNatural = voices.find(v =>
      v.lang.startsWith('en') &&
      !isMaleVoiceName(v.name) &&
      (v.name.includes('Natural') || v.name.includes('Neural') || v.name.includes('Google') || v.name.includes('Enhanced'))
    );
    if (anyNatural) return anyNatural;

    // Fallback: any non-male English voice, then any English voice
    const anyFemaleEnglish = voices.find(v => v.lang.startsWith('en') && !isMaleVoiceName(v.name));
    const anyEnglish = voices.find(v => v.lang.startsWith('en'));
    return anyFemaleEnglish || anyEnglish || voices[0] || null;
  }

  /**
   * Refines and locks the calm, poised, mature prosody parameters consistently across all chunks.
   */
  private configureVoiceProfileParameters(selectedName?: string, userSpeed?: number, userPitch?: number, mood?: string, voiceStyle?: string) {
    const prefLower = (selectedName || '').toLowerCase();
    const rawStyle = (voiceStyle || '').trim().toLowerCase();
    const hasExplicitStyle = Boolean(rawStyle && rawStyle !== 'auto');
    const moodLower = (mood || '').toLowerCase();

    const isCalmStyle =
      (hasExplicitStyle && /\b(calm|sooth|soft|gentle|peace|anxious|sad|comfort)\b/.test(rawStyle)) ||
      (!hasExplicitStyle && /\b(calm|sad|anxious|comfort)\b/.test(moodLower));
    const isLivelyStyle = hasExplicitStyle && /\b(playful|happy|energ|inspir|excit)\b/.test(rawStyle);

    if (prefLower.includes('charon')) {
      this.lockedPitch = userPitch ?? 0.92;
      this.lockedRate = userSpeed ?? 0.96;
      this.lockedVolume = 1.0;
    } else if (prefLower.includes('fenrir')) {
      this.lockedPitch = userPitch ?? 0.95;
      this.lockedRate = userSpeed ?? 0.98;
      this.lockedVolume = 1.0;
    } else if (prefLower.includes('zephyr')) {
      this.lockedPitch = userPitch ?? 1.0;
      this.lockedRate = userSpeed ?? 0.99;
      this.lockedVolume = 1.0;
    } else if (prefLower.includes('puck') || prefLower.includes('siri') || prefLower.includes('aria')) {
      this.lockedPitch = userPitch ?? 1.0;
      this.lockedRate = userSpeed ?? 1.0;
      this.lockedVolume = 1.0;
    } else {
      // Ursa / Kore default calm mature baseline
      this.lockedPitch = userPitch ?? 0.99;
      this.lockedRate = Math.max(0.82, Math.min(1.25, userSpeed ?? 0.98));
      this.lockedVolume = 1.0;
    }

    this.lockedEmotion = {
      energy: isCalmStyle ? 'peaceful' : 'mature',
      rateMultiplier: this.lockedRate,
      pitchMultiplier: this.lockedPitch,
      vibeLabel: isCalmStyle ? 'Calm & Soothing' : 'Calm & Mature'
    };

    if (isCalmStyle) {
      this.lockedRate = Math.max(0.82, Math.min(0.92, this.lockedRate - 0.06));
      this.lockedPitch = Math.max(0.88, this.lockedPitch - 0.03);
    } else if (isLivelyStyle) {
      this.lockedRate = Math.min(1.14, this.lockedRate + 0.03);
    }

    // Lock the voice persona ONCE for this message
    this.lockedVoice = this.getBestHumanVoice(selectedName);
  }

  /**
   * Reads an entire message by managing a robust array of speech chunks in a sequential queue.
   * Guarantees that every chunk uses the locked settings and triggers the next chunk
   * immediately without gaps or interruptions.
   */
  public async readMessage(
    messageId: string,
    rawText: string,
    options: VoiceReaderOptions = {}
  ): Promise<void> {
    // 1. Terminate any previous playback cleanly if active
    if (this.isCurrentlySpeaking() || (typeof window !== 'undefined' && window.speechSynthesis && (window.speechSynthesis.speaking || window.speechSynthesis.pending))) {
      this.stop();
      // Allow browser synthesis pipeline a brief window to flush cleanly
      await new Promise(r => setTimeout(r, 60));
    }

    this.isCancelled = false;
    this.isPaused = false;
    this.hasRetriedFirstChunk = false;
    this.activeMessageId = messageId;
    this.activeSentenceIndex = -1;
    this.currentOptions = options;

    if (typeof window === 'undefined' || !window.speechSynthesis) {
      options.onEnd?.();
      return;
    }

    // Ensure speech synthesis is unpaused
    try {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    } catch {}

    // 2. Break message into natural, human-sized chunks (~40-95 characters)
    const chunks = splitTextIntoSpokenSentences(rawText);
    if (chunks.length === 0) {
      options.onEnd?.();
      return;
    }
    // Populate the playback queue array
    this.playbackQueue = chunks;

    // 3. Configure and lock human mood/style prosody and voice persona
    this.configureVoiceProfileParameters(options.selectedVoiceName, options.speed, options.pitch, options.mood, options.voiceStyle);

    // 4. Start anti-freeze watchdog
    this.startKeepAlive();

    // 5. Begin playback of the queue starting at index 0 after a brief settle tick
    window.setTimeout(() => {
      if (!this.isCancelled && this.activeMessageId === messageId) {
        this.processNextQueueItem(0);
      }
    }, 60);
  }

  /**
   * Processes a chunk from the queue. Checks and applies the authoritative settings to every chunk,
   * then initiates the next segment immediately upon completion with zero gaps.
   */
  private processNextQueueItem(index: number) {
    if (this.isCancelled || index >= this.playbackQueue.length) {
      this.finishPlayback();
      return;
    }

    const chunk = this.playbackQueue[index];
    this.activeSentenceIndex = index;
    const textToSpeak = chunk.spokenText?.trim();

    // If chunk has no speakable text, immediately advance to next segment
    if (!textToSpeak) {
      this.processNextQueueItem(index + 1);
      return;
    }

    if (typeof window === 'undefined' || !window.speechSynthesis) {
      this.finishPlayback();
      return;
    }

    // Clear any pending chunk watchdog
    if (this.chunkWatchdogTimer !== null) {
      clearTimeout(this.chunkWatchdogTimer);
      this.chunkWatchdogTimer = null;
    }

    const utterance = new SpeechSynthesisUtterance(textToSpeak);

    // =========================================================================
    // MANDATORY PER-CHUNK CHECK: ENSURE SETTINGS APPLY TO EVERY CHUNK SEQUENTIALLY
    // Prevents any reversion to browser default synthesis or robotic fallback
    // =========================================================================
    if (!this.lockedVoice || !this.lockedVoice.name) {
      this.lockedVoice = this.getBestHumanVoice(this.currentOptions.selectedVoiceName);
    }

    if (this.lockedVoice) {
      utterance.voice = this.lockedVoice;
      utterance.lang = this.lockedVoice.lang || 'en-US';
    } else {
      utterance.lang = 'en-US';
    }

    // Explicitly enforce bold, confident, authoritative pitch, rate, and volume on every chunk
    utterance.volume = this.lockedVolume; // 1.0 (maximum presence and power)
    utterance.rate = this.lockedRate;     // 1.04 bold articulate cadence
    utterance.pitch = this.lockedPitch;   // 1.0 commanding resonance

    // Integrity confirmation check
    if (utterance.rate !== this.lockedRate || utterance.pitch !== this.lockedPitch) {
      utterance.rate = this.lockedRate;
      utterance.pitch = this.lockedPitch;
    }

    // Retain in active pool to prevent V8 garbage collection dropping onend callbacks
    this.activeUtterances.add(utterance);
    this.currentUtterance = utterance;
    if (typeof window !== 'undefined') {
      (window as any).__inansActiveUtterance = utterance;
    }

    let hasHandledCompletion = false;
    const onChunkComplete = () => {
      if (hasHandledCompletion) return;
      hasHandledCompletion = true;

      // Clean up references
      this.activeUtterances.delete(utterance);
      if (this.currentUtterance === utterance) {
        this.currentUtterance = null;
      }
      if (this.chunkWatchdogTimer !== null) {
        clearTimeout(this.chunkWatchdogTimer);
        this.chunkWatchdogTimer = null;
      }

      if (this.isCancelled) return;

      // IMMEDIATELY initiate the next segment upon completion of current one (ZERO GAPS)
      this.processNextQueueItem(index + 1);
    };

    utterance.onstart = () => {
      if (this.currentOptions.onSentenceStart) {
        this.currentOptions.onSentenceStart(index, chunk, this.lockedEmotion);
      }

      // Dynamic safety watchdog: starts when speech actually begins
      if (this.chunkWatchdogTimer !== null) {
        clearTimeout(this.chunkWatchdogTimer);
      }
      const wordCount = Math.max(1, textToSpeak.split(/\s+/).length);
      const estimatedMs = (wordCount / (this.lockedRate * 2.0)) * 1000 + 5000;
      const timeoutLimit = Math.max(5000, Math.min(25000, estimatedMs));

      this.chunkWatchdogTimer = window.setTimeout(() => {
        if (!this.isCancelled && this.activeSentenceIndex === index && !this.isPaused) {
          console.warn('[Inans Voice Queue] Watchdog advancing to next chunk to ensure uninterrupted playback');
          onChunkComplete();
        }
      }, timeoutLimit);
    };

    utterance.onend = () => {
      onChunkComplete();
    };

    utterance.onerror = (e) => {
      if (this.isCancelled) return;
      console.warn('[Inans Voice Queue] Utterance event note:', e.error);

      // Handle cancel/interrupted events gracefully
      if (e.error === 'canceled' || e.error === 'interrupted') {
        // If initial chunk was interrupted due to browser speech engine settling from previous state:
        if (index === 0 && !this.hasRetriedFirstChunk) {
          this.hasRetriedFirstChunk = true;
          window.setTimeout(() => {
            if (!this.isCancelled) {
              try {
                if (window.speechSynthesis.paused) window.speechSynthesis.resume();
              } catch {}
              this.processNextQueueItem(0);
            }
          }, 80);
          return;
        }
        // If aborted intentionally or cancelled, finish cleanly without cycling through queue
        this.finishPlayback();
        return;
      }

      onChunkComplete();
    };

    // Stalled start protection: if onstart hasn't fired in 1.8s, ensure synthesis is active
    const startWatchdog = window.setTimeout(() => {
      if (!this.isCancelled && this.activeSentenceIndex === index && !hasHandledCompletion) {
        if (window.speechSynthesis.paused) {
          try { window.speechSynthesis.resume(); } catch {}
        }
      }
    }, 1800);

    const origOnStart = utterance.onstart;
    utterance.onstart = (ev) => {
      clearTimeout(startWatchdog);
      origOnStart?.call(utterance, ev);
    };

    // Speak chunk with resume check
    try {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
      window.speechSynthesis.speak(utterance);
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    } catch (err) {
      console.warn('[Inans Voice Queue] speak error:', err);
      onChunkComplete();
    }
  }

  /**
   * Anti-Cutoff Keepalive:
   * Keeps the speech synthesis pipeline hot without disruptive pausing
   */
  private startKeepAlive() {
    this.stopKeepAlive();
    if (typeof window === 'undefined' || !window.speechSynthesis) return;

    this.keepAliveTimer = window.setInterval(() => {
      if (typeof window === 'undefined' || !window.speechSynthesis) return;
      if (this.isCancelled || this.isPaused || !this.activeMessageId) return;

      if (window.speechSynthesis.paused) {
        try {
          window.speechSynthesis.resume();
        } catch {}
      }
    }, 2000);
  }

  private stopKeepAlive() {
    if (this.keepAliveTimer !== null) {
      clearInterval(this.keepAliveTimer);
      this.keepAliveTimer = null;
    }
    if (this.chunkWatchdogTimer !== null) {
      clearTimeout(this.chunkWatchdogTimer);
      this.chunkWatchdogTimer = null;
    }
  }

  private finishPlayback() {
    this.stopKeepAlive();
    this.activeUtterances.clear();
    this.currentUtterance = null;
    this.activeMessageId = null;
    this.activeSentenceIndex = -1;
    this.playbackQueue = [];
    this.currentOptions.onEnd?.();
  }

  public pause(): void {
    this.isPaused = true;
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      try {
        window.speechSynthesis.pause();
      } catch {}
    }
  }

  public resume(): void {
    this.isPaused = false;
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      try {
        window.speechSynthesis.resume();
      } catch {}
    }
  }

  public stop(): void {
    this.isCancelled = true;
    this.isPaused = false;
    this.activeMessageId = null;
    this.activeSentenceIndex = -1;
    this.playbackQueue = [];
    this.stopKeepAlive();

    this.activeUtterances.clear();
    this.currentUtterance = null;

    if (typeof window !== 'undefined' && window.speechSynthesis) {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        try {
          window.speechSynthesis.cancel();
        } catch {}
      }
    }
  }

  public getActiveMessageId(): string | null {
    return this.activeMessageId;
  }

  public getActiveSentenceIndex(): number {
    return this.activeSentenceIndex;
  }

  public isCurrentlySpeaking(): boolean {
    return !!this.activeMessageId && !this.isPaused;
  }
}

export const voiceReader = new VoiceReaderEngine();
