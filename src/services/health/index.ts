import { Platform } from 'react-native';
import type { HealthProvider } from './HealthProvider';
import { UnavailableHealthProvider } from './HealthProvider';
import { HealthKitProvider } from './providers/HealthKitProvider';
import { HealthConnectProvider } from './providers/HealthConnectProvider';

let cachedProvider: HealthProvider | null = null;

/**
 * Returns the single health provider for the current platform. The
 * abstraction (HealthProvider) is platform-agnostic on purpose so a future
 * provider — a third-party wearable SDK, a generic "device sensor" fallback
 * — can be added without touching any screen or domain code; see
 * src/services/health/HealthProvider.ts.
 */
export function getHealthProvider(): HealthProvider {
  if (cachedProvider) {return cachedProvider;}
  if (Platform.OS === 'ios') {
    cachedProvider = new HealthKitProvider();
  } else if (Platform.OS === 'android') {
    cachedProvider = new HealthConnectProvider();
  } else {
    cachedProvider = new UnavailableHealthProvider('manual', 'Health data');
  }
  return cachedProvider;
}

export type { HealthProvider } from './HealthProvider';
export { UnavailableHealthProvider } from './HealthProvider';
