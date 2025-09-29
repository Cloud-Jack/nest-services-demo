export const HEALTH_CHECK_OPTIONS = Symbol('HEALTH_CHECK_OPTIONS');

export interface HealthCheckModuleOptions {
  serviceName: string;
  version?: string;
  includeMemory?: boolean;
  includeDatabase?: boolean;
  includeMessageQueue?: boolean;
  includeDependencies?: boolean;
  dependencies?: Record<string, () => Promise<'ok' | 'error' | 'unavailable'>>;
}
