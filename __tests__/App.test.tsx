/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';

test('boots to the sign-in screen when no session is stored', async () => {
  let renderer: ReactTestRenderer.ReactTestRenderer | undefined;

  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(<App />);
  });

  expect(JSON.stringify(renderer?.toJSON())).toContain('SignIn Screen');

  await ReactTestRenderer.act(async () => {
    renderer?.unmount();
  });
});
