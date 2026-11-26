export * from './transport';
export { uiForgeDemoOfflineAdapter } from './demo-fixtures';

import { registerOfflineAdapter } from './transport';
import { uiForgeDemoOfflineAdapter } from './demo-fixtures';

// Wire default demo fallback only when no live VITE_API_URL / __HF_API_URL__ is injected.
// External consumers simply call `configureApiBaseUrl(...)` or `registerOfflineAdapter(null)`.
registerOfflineAdapter(uiForgeDemoOfflineAdapter);
