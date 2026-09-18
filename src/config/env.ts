/**
 * Environment/configuration separation (spec section 39).
 *
 * Stepper has no backend and no per-environment API endpoints — health data
 * never leaves the device — so the only things that actually vary by
 * environment are dev-only conveniences (verbose logging, the mock health
 * provider used for simulator/screenshot work) and build metadata. `APP_ENV`
 * covers that with React Native's own `__DEV__` for the dev/prod split.
 *
 * A real staging distinction (e.g. a separate bundle id so QA can install it
 * alongside production) is a build-scheme concern, not a JS one — wire it up
 * via Xcode build configurations/schemes and Android product flavors, then
 * inject the result here via `react-native-config` or an Info.plist/
 * BuildConfig read, rather than adding a JS-only flag that the native build
 * doesn't actually honor.
 */

export type AppEnvironment = 'development' | 'staging' | 'production';

export const APP_ENV: AppEnvironment = __DEV__ ? 'development' : 'production';
export const IS_DEV = APP_ENV === 'development';

export const APP_VERSION = '1.0.0';
export const APP_BUILD = '1';
