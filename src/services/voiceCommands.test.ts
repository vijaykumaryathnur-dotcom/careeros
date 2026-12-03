import { describe, expect, it } from 'vitest';
import { getPageDoubtSuggestions, parseVoiceCommand } from './voiceCommands';

describe('voiceCommands parser', () => {
  it('handles phonetic speech-to-text variants like "Open carrier Explorer"', () => {
    const cmd = parseVoiceCommand('Open carrier Explorer');
    expect(cmd).toEqual({
      type: 'navigate',
      value: '/explorer',
      confirmation: 'Opened Career Explorer.',
    });
  });

  it('parses roadmap, skills, theme, track, and milestone commands', () => {
    expect(parseVoiceCommand('go to road map')?.value).toBe('/roadmap');
    expect(parseVoiceCommand('show skill intelligence')?.value).toBe('/skills');
    expect(parseVoiceCommand('switch to dark mode')).toMatchObject({ type: 'theme', value: 'dark' });
    expect(parseVoiceCommand('switch track to product engineer')).toMatchObject({
      type: 'track',
      value: 'product-engineer',
    });
    expect(parseVoiceCommand('complete active milestone')).toMatchObject({
      type: 'complete_milestone',
    });
  });

  it('returns null for normal conversational questions', () => {
    expect(parseVoiceCommand('How do I improve my Eval Harnesses skill?')).toBeNull();
  });

  it('returns route-specific quick-doubt suggestions', () => {
    expect(getPageDoubtSuggestions('/roadmap').length).toBeGreaterThan(0);
    expect(getPageDoubtSuggestions('/unknown-route')).toHaveLength(3);
  });
});
