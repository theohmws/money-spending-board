// Optional: configure or set up a testing framework before each test.
// If you delete this file, remove `setupFilesAfterEnv` from `jest.config.js`
import '@testing-library/jest-dom/extend-expect';

// jsdom has no matchMedia and can't play media, which the landing page's demo
// video needs. "Prefers reduced motion" keeps the video still in tests.
window.matchMedia ??= ((query: string) => ({
  matches: query.includes('prefers-reduced-motion'),
})) as typeof window.matchMedia;
