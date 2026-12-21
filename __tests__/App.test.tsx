import React from 'react';
import ReactTestRenderer from 'react-test-renderer';

jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return { SafeAreaProvider: View, SafeAreaView: View };
});

jest.mock('react-native-pqc-connection', () => ({
  usePqcConnection: (url: string = 'https://www.cloudflare.com/cdn-cgi/trace') => {
    const status = url.includes('cloudflare')
      ? 'compatible'
      : url.includes('genius')
        ? 'not-compatible'
        : 'unknown';
    return {
      status,
      info: {
        url,
        status,
        kex: status === 'compatible' ? 'X25519MLKEM768' : status === 'not-compatible' ? 'X25519' : null,
        tls: status === 'compatible' ? 'TLSv1.3' : status === 'not-compatible' ? 'TLSv1.2' : null,
        checkedAt: status === 'unknown' ? null : '2026-12-21T00:00:00.000Z',
        reason: status === 'unknown' ? 'http-error' : undefined,
      },
      isChecking: false,
      refresh: () => {},
    };
  },
}));

import App from '../App';

test('uses the default Cloudflare URL and renders all three states', async () => {
  let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
  await ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(<App />);
  });
  const text = JSON.stringify(renderer!.toJSON());
  expect(text).toContain('https://www.cloudflare.com/cdn-cgi/trace');
  expect(text).toContain('https://www.genius.com/cdn-cgi/trace');
  expect(text).toContain('https://github.com/cdn-cgi/trace');
  expect(text).toContain('PQC compatible');
  expect(text).toContain('Not compatible');
  expect(text).toContain('Unknown');
  expect(text).toContain('X25519MLKEM768');
  expect(text).toContain('X25519');
});
