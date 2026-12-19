import { describe, expect, it } from 'vitest';
import { chooseLanguage } from '../src/ui/i18n';

describe('language preference', () => {
  it('respects a saved choice over browser preferences', () => {
    expect(chooseLanguage('en', ['de-AT'])).toBe('en');
  });

  it('ignores stale settings and uses the first supported browser language', () => {
    expect(chooseLanguage('fr', ['fr-CH', 'it-CH', 'de'])).toBe('it');
    expect(chooseLanguage(null, ['DE-at'])).toBe('de');
  });

  it('defaults to English with no matching language', () => {
    expect(chooseLanguage(null, ['ja'])).toBe('en');
    expect(chooseLanguage(null, [])).toBe('en');
  });
});
