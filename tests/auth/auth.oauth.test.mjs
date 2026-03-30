import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createOAuthState,
  parseOAuthProvider,
  sanitizeRedirectTo,
  verifyOAuthState,
} from '../../dist/modules/auth/auth.oauth.js';

test('sanitizeRedirectTo only allows internal paths', () => {
  assert.equal(sanitizeRedirectTo('/profile'), '/profile');
  assert.equal(sanitizeRedirectTo('https://evil.example.com'), '/');
  assert.equal(sanitizeRedirectTo('//evil.example.com'), '/');
});

test('createOAuthState and verifyOAuthState round-trip safely', () => {
  const state = createOAuthState({
    provider: 'google',
    intent: 'login',
    redirectTo: '/profile',
  });

  const payload = verifyOAuthState(state);

  assert.equal(payload.provider, 'google');
  assert.equal(payload.intent, 'login');
  assert.equal(payload.redirectTo, '/profile');
});

test('parseOAuthProvider rejects unsupported providers', () => {
  assert.throws(
    () => parseOAuthProvider('discord'),
    /지원하지 않는 OAuth provider/
  );
});
