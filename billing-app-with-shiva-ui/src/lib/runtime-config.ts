export type AppConfig = {
  apiBaseUrl: string;
};

let cachedConfig: AppConfig | null = null;

export async function getConfig(): Promise<AppConfig> {
  if (cachedConfig) return cachedConfig;

  try {
    const res = await fetch('/config.json');
    if (res.ok) {
      cachedConfig = (await res.json()) as AppConfig;
      return cachedConfig;
    }
  } catch {
    // ignore — fall through to empty base URL for relative API calls via proxy
  }

  cachedConfig = { apiBaseUrl: '' };
  return cachedConfig;
}

export function _setConfigForTest(config: AppConfig): void {
  cachedConfig = config;
}

export function _resetConfigCache(): void {
  cachedConfig = null;
}
