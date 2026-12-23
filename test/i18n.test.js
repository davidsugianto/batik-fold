import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LANGUAGE_NAMES, texts } from '../src/ui/i18n.js';

test('the title is the same in every language, as the portal listing requires', () => {
  for (const lang of Object.keys(LANGUAGE_NAMES)) assert.equal(texts(lang).title, 'Batik Fold');
});
