import { inject } from '@vercel/analytics';
import { injectSpeedInsights } from '@vercel/speed-insights';

// Vercel serves the scripts of both on the deployed site. The manager is the page that a visitor
// sees, and its URL changes with each story, so each story counts as a page view.
inject();
injectSpeedInsights();
