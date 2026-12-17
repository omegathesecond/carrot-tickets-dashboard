// Preview routing uses the existing dev API boundary; no financial API adapter.
export const growthWalletPreviewEnabled =
  import.meta.env.DEV ||
  import.meta.env.VITE_API_URL?.replace(/\/$/, '') ===
    'https://dev-api.carrottickets.com/api';

export const growthWalletEnabled = growthWalletPreviewEnabled || import.meta.env.VITE_API_URL?.replace(/\/$/, '') === 'https://api.carrottickets.com/api';
