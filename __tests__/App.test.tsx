/**
 * A full `renderer.create(<App />)` mount pulls in the real native stack —
 * react-native-screens (Fabric codegen), react-native-gesture-handler,
 * reanimated, notifee, SQLite — which would need a deep, library-by-library
 * jest native-mock investment to render outside a real iOS/Android runtime
 * (this project intentionally doesn't maintain that, the same way most RN
 * apps verify their full app tree with Detox/Maestro on a simulator rather
 * than react-test-renderer). What IS worth asserting here without a
 * simulator: the module graph resolves and App is a valid component — a
 * broken import or a component that isn't actually exported would fail this
 * even though it wouldn't be caught by domain-layer unit tests.
 */
import App from '../App';

it('exports a valid root component', () => {
  expect(typeof App).toBe('function');
});
