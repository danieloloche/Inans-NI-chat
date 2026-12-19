import { useState } from 'react';
import { 
  ChevronDown, 
  ChevronUp, 
  Check,
  Info
} from 'lucide-react';
import { JobSourceId, JobSourceConfig } from '../types';

export const JOB_SOURCES: JobSourceConfig[] = [
  {
    id: 'auto',
    name: 'Smart Job Dispatch',
    shortName: 'Auto (Smart)',
    icon: '⚡',
    description: 'Inans seamlessly uses live search engines for current world events, news, or specialized reasoning tools based on your job.',
    badgeBg: 'bg-orange-50 text-orange-700 border-orange-200'
  },
  {
    id: 'all_sources',
    name: 'Live Situation & All Sources',
    shortName: 'Live All Sources',
    icon: '🌍',
    description: 'Active real-time search engines, breaking world news, live situation intelligence & verified multi-source facts.',
    badgeBg: 'bg-emerald-50 text-emerald-800 border-emerald-300'
  },
  {
    id: 'web_search',
    name: 'Targeted Web Search',
    shortName: 'Live Web Grounding',
    icon: '🌐',
    description: 'Real-time search citations and fresh web facts across modern search engines.',
    badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200'
  },
  {
    id: 'web_browser',
    name: 'Web Browser & Page Reader',
    shortName: 'Web Browser',
    icon: '🧭',
    description: 'Open public webpages safely to extract headings, readable text, links, and page controls.',
    badgeBg: 'bg-cyan-50 text-cyan-800 border-cyan-200'
  },
  {
    id: 'image_gen',
    name: 'Image Generation Studio (PNG / JPG)',
    shortName: 'Image Gen',
    icon: '🖼️',
    description: 'Generate original AI artwork, 3D renders, portraits, and illustrations as PNG or JPG.',
    badgeBg: 'bg-rose-50 text-rose-700 border-rose-200'
  },
  {
    id: 'image_search',
    name: 'Real Photograph Search',
    shortName: 'Image Search',
    icon: '📸',
    description: 'Retrieve verified real-world photographs with Wikimedia Commons / Wikipedia attribution.',
    badgeBg: 'bg-sky-50 text-sky-800 border-sky-200'
  },
  {
    id: 'python',
    name: 'Python 3.11 Interpreter',
    shortName: 'Python 3.11',
    icon: '🐍',
    description: 'Run real Python 3.11 scripts in an isolated sandboxed environment for data, STEM, and algorithms.',
    badgeBg: 'bg-emerald-50 text-emerald-800 border-emerald-200'
  },
  {
    id: 'files_context',
    name: 'Files, Docs & Personal Context',
    shortName: 'Files & Context',
    icon: '📂',
    description: 'Search and read attached/saved files (CSV, JSON, text) and read or update personal memories.',
    badgeBg: 'bg-indigo-50 text-indigo-800 border-indigo-200'
  },
  {
    id: 'workspace',
    name: 'Google Workspace (Gmail, Calendar, Contacts)',
    shortName: 'Workspace',
    icon: '📬',
    description: 'Check Gmail, Calendar events, and Contacts live — with explicit user confirmation before any send or change.',
    badgeBg: 'bg-rose-50 text-rose-800 border-rose-200'
  },
  {
    id: 'automations_plugins',
    name: 'Automations, Plugins & Function Calls',
    shortName: 'Auto & Plugins',
    icon: '⚙️',
    description: 'Manage recurring rules, run REST/webhook plugins, and inspect active Gemini function declarations.',
    badgeBg: 'bg-violet-50 text-violet-800 border-violet-200'
  },
  {
    id: 'computer_use',
    name: 'Computer Use & Workflow Inspector',
    shortName: 'Computer Use',
    icon: '🖥️',
    description: 'Inspect live page DOM controls, switch Inans panels, and plan transparent computer workflows.',
    badgeBg: 'bg-stone-100 text-stone-800 border-stone-300'
  },
  {
    id: 'artifact_studio',
    name: 'Interactive Artifact Studio',
    shortName: 'Artifact Studio',
    icon: '🪄',
    description: 'Build and launch live runnable HTML/CSS/JS apps, physics simulations, interactive charts, and calculators directly in chat.',
    badgeBg: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200'
  },
  {
    id: 'dialectical',
    name: 'Dialectical & Blind-Spot Engine',
    shortName: 'Dialectical',
    icon: '🔍',
    description: 'Steelman opposing sides of any debate or strategy, uncover hidden blind spots, and synthesize higher clarity.',
    badgeBg: 'bg-teal-50 text-teal-800 border-teal-200'
  },
  {
    id: 'phone_actions',
    name: 'Phone Apps & Task Bridge',
    shortName: 'Phone Apps',
    icon: '📱',
    description: 'Launch Phone, Messages, WhatsApp, Email, Maps, Calendar, YouTube, Spotify, Reminders & Inans Tasks.',
    badgeBg: 'bg-orange-50 text-orange-800 border-orange-300'
  },
  {
    id: 'reasoning',
    name: 'Pure Neural Reasoning',
    shortName: 'Pure Reasoning',
    icon: '🧠',
    description: 'Direct first-principles deliberation, logic, and insight. Zero search engines or web noise.',
    badgeBg: 'bg-purple-50 text-purple-700 border-purple-200'
  },
  {
    id: 'code_data',
    name: 'Code & Math Sandbox',
    shortName: 'Code Sandbox',
    icon: '💻',
    description: 'Execute JavaScript/Python in secure sandboxes, verify statistics, process tabular data, and test algorithms.',
    badgeBg: 'bg-blue-50 text-blue-700 border-blue-200'
  },
  {
    id: 'decision',
    name: 'Decision & Action Matrix',
    shortName: 'Decision Matrix',
    icon: '⚖️',
    description: 'Evaluate options, weigh trade-offs, score criteria, and formulate concrete step-by-step action plans.',
    badgeBg: 'bg-amber-50 text-amber-800 border-amber-200'
  },
  {
    id: 'scholarly_docs',
    name: 'Technical Docs & Standards',
    shortName: 'Tech Docs & RFCs',
    icon: '📚',
    description: 'Access authoritative MDN specs, IETF RFC protocols, W3C standards, and scientific reference data.',
    badgeBg: 'bg-sky-50 text-sky-700 border-sky-200'
  }
];

interface JobSourceSelectorProps {
  selectedSource: JobSourceId;
  onSelectSource: (source: JobSourceId) => void;
  className?: string;
}

export function JobSourceSelector({
  selectedSource,
  onSelectSource,
  className = ''
}: JobSourceSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const activeDef = JOB_SOURCES.find(s => s.id === selectedSource) || JOB_SOURCES[0];

  return (
    <div className={`relative ${className}`}>
      {/* Current Active Source / Tools Pill */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-sans font-semibold border transition-all cursor-pointer bg-white/95 hover:bg-stone-50 text-stone-700 border-stone-200 shadow-2xs hover:border-orange-300"
        title="Choose specialized sources & tools for this job (avoiding search engines when not needed)"
        aria-expanded={isOpen}
      >
        <span className="text-xs">{activeDef.icon}</span>
        <span className="text-stone-800 font-bold hidden sm:inline">{activeDef.shortName}</span>
        <span className="text-stone-800 font-bold sm:hidden">{activeDef.shortName.split(' ')[0]}</span>
        {isOpen ? (
          <ChevronUp className="w-3 h-3 text-stone-400" />
        ) : (
          <ChevronDown className="w-3 h-3 text-stone-400" />
        )}
      </button>

      {/* Dropdown Drawer */}
      {isOpen && (
        <>
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute bottom-full mb-2 left-0 w-72 sm:w-80 bg-white/98 dark:bg-stone-900 border border-stone-200/90 dark:border-stone-800 rounded-2xl shadow-xl p-2 z-50 animate-in fade-in zoom-in-95 backdrop-blur-md">
            <div className="px-2.5 py-1.5 border-b border-stone-100 dark:border-stone-800 mb-1 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-stone-900 dark:text-stone-100">
                  Specialized Tools & Sources
                </p>
                <p className="text-[10px] text-stone-500">
                  Select the exact engine for your particular job
                </p>
              </div>
              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-orange-100 text-orange-800 font-bold uppercase">
                Job Specific
              </span>
            </div>

            <div className="space-y-1 max-h-72 overflow-y-auto custom-scrollbar p-0.5">
              {JOB_SOURCES.map((source) => {
                const isSelected = source.id === selectedSource;
                return (
                  <button
                    key={source.id}
                    type="button"
                    onClick={() => {
                      onSelectSource(source.id);
                      setIsOpen(false);
                      if (window.navigator.vibrate) window.navigator.vibrate(10);
                    }}
                    className={`w-full text-left p-2 rounded-xl transition-all cursor-pointer flex items-start gap-2.5 ${
                      isSelected 
                        ? 'bg-orange-50/80 border border-orange-200 shadow-2xs' 
                        : 'hover:bg-stone-50 dark:hover:bg-stone-800/60 border border-transparent'
                    }`}
                  >
                    <span className="text-base shrink-0 mt-0.5">{source.icon}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <span className={`text-xs font-bold ${isSelected ? 'text-orange-950 font-serif' : 'text-stone-800 dark:text-stone-200'}`}>
                          {source.name}
                        </span>
                        {isSelected && (
                          <Check className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                        )}
                      </div>
                      <p className="text-[10px] text-stone-500 dark:text-stone-400 leading-tight mt-0.5">
                        {source.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-1 pt-1.5 border-t border-stone-100 dark:border-stone-800 px-2 py-1 text-[10px] text-stone-400 flex items-center gap-1.5">
              <Info className="w-3 h-3 text-stone-400 shrink-0" />
              <span>Inans avoids search engines unless real-time facts are needed.</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
