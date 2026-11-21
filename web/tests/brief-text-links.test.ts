import assert from 'node:assert/strict';
import { test } from 'node:test';
import { textLinks } from '@brief/core';

test('links bare URLs and leaves surrounding punctuation and line breaks in place', () => {
  assert.deepEqual(textLinks('See (https://example.com/a_(b)).\nThen http://[::1]/test?x=a&y=b!'), [
    { text: 'See (' },
    { text: 'https://example.com/a_(b)', href: 'https://example.com/a_(b)' },
    { text: ').\nThen ' },
    { text: 'http://[::1]/test?x=a&y=b', href: 'http://[::1]/test?x=a&y=b' },
    { text: '!' },
  ]);
});

test('links Markdown labels to their HTTP destinations', () => {
  assert.deepEqual(textLinks('[Reference](HTTPS://example.com/a_(b)) and [docs](https://example.org).'), [
    { text: 'Reference', href: 'https://example.com/a_(b)' },
    { text: ' and ' },
    { text: 'docs', href: 'https://example.org/' },
    { text: '.' },
  ]);
});

test('leaves invalid URLs, repository paths, and other schemes as text', () => {
  const text = 'https://%invalid [code](javascript:alert(1)) file:///notes.txt src/notes.ts';
  assert.deepEqual(textLinks(text), [{ text }]);
  assert.deepEqual(textLinks(''), []);
});
