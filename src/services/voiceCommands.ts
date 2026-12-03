export interface VoiceCommandAction {
  type: 'navigate' | 'theme' | 'track' | 'complete_milestone';
  value: string;
  confirmation: string;
}

const ROUTE_SUGGESTIONS: Record<string, string[]> = {
  '/roadmap': [
    'What should I do next?',
    'How do I improve Eval Harnesses?',
    'Explain my readiness score',
  ],
  '/skills': [
    'What are my biggest gaps?',
    'How do I improve Latency & Caching?',
    'Which role fits me best?',
  ],
  '/opportunities': [
    'Am I ready for AI Systems Engineer?',
    'How should I pitch my profile?',
    'Which role fits me best?',
  ],
  '/career-dna': [
    'Which role fits me best?',
    'Sharpen my career statement',
    'Explain my readiness score',
  ],
};

const DEFAULT_SUGGESTIONS = [
  'What should I do next?',
  'What are my biggest gaps?',
  'Which role fits me best?',
];

/**
 * Returns context-aware quick-doubt prompts tailored to the active workspace route.
 */
export function getPageDoubtSuggestions(route: string): string[] {
  return ROUTE_SUGGESTIONS[route] ?? DEFAULT_SUGGESTIONS;
}

const NAVIGATION_RULES: Array<{ pattern: RegExp; path: string; label: string }> = [
  { pattern: /(overview|dashboard|home)/, path: '/dashboard', label: 'Overview Dashboard' },
  { pattern: /(career|carrier)\s*dna|\bdna\b/, path: '/career-dna', label: 'Career DNA' },
  { pattern: /(career|carrier)?\s*explorer|\btracks?\b/, path: '/explorer', label: 'Career Explorer' },
  { pattern: /\bskills?\b|skill\s*intelligence/, path: '/skills', label: 'Skill Intelligence' },
  { pattern: /road\s*map/, path: '/roadmap', label: 'My Roadmap' },
  { pattern: /opportunit|jobs|roles/, path: '/opportunities', label: 'Opportunity Discovery' },
  { pattern: /advisor|advise|ai\s*advisor/, path: '/advisor', label: 'AI Career Advisor' },
  { pattern: /settings?|preferences?|config/, path: '/settings', label: 'Settings' },
];

const TRACK_RULES: Array<{ pattern: RegExp; id: string; label: string }> = [
  { pattern: /(switch track to product|target product engineer)/, id: 'product-engineer', label: 'Product Engineer' },
  { pattern: /(switch track to ai|target ai systems)/, id: 'ai-systems-engineer', label: 'AI Systems Engineer' },
  { pattern: /(switch track to ml|target ml platform)/, id: 'ml-platform-architect', label: 'ML Platform Engineer' },
  { pattern: /(switch track to design|target design technologist)/, id: 'design-technologist', label: 'Design Technologist' },
];

/**
 * Parses spoken Web Speech API transcripts into workspace navigation, theme, track, or milestone actions.
 * Includes phonetic resilience for common speech-to-text homophones (e.g. "carrier" -> "career").
 */
export function parseVoiceCommand(transcript: string): VoiceCommandAction | null {
  const q = transcript.toLowerCase().replace(/[.,!?]/g, '').trim();
  if (!q) return null;

  const isNavVerb = /^(go to|open|show|navigate to|take me to|switch to|view)\b/.test(q);
  if (isNavVerb || q.split(/\s+/).length <= 3) {
    const matchedNav = NAVIGATION_RULES.find((rule) => rule.pattern.test(q));
    if (matchedNav) {
      return {
        type: 'navigate',
        value: matchedNav.path,
        confirmation: `Opened ${matchedNav.label}.`,
      };
    }
  }

  if (q.includes('dark mode') || q.includes('night mode') || q.includes('switch to dark')) {
    return { type: 'theme', value: 'dark', confirmation: 'Switched workspace to Dark Studio mode.' };
  }
  if (q.includes('light mode') || q.includes('day mode') || q.includes('switch to light')) {
    return { type: 'theme', value: 'light', confirmation: 'Switched workspace to Editorial Cream light mode.' };
  }

  const matchedTrack = TRACK_RULES.find((rule) => rule.pattern.test(q));
  if (matchedTrack) {
    return {
      type: 'track',
      value: matchedTrack.id,
      confirmation: `Target track switched to ${matchedTrack.label}.`,
    };
  }

  if (q.includes('complete active milestone') || q.includes('finish current milestone')) {
    return {
      type: 'complete_milestone',
      value: 'active',
      confirmation: 'Completed your active milestone and updated readiness.',
    };
  }

  return null;
}
