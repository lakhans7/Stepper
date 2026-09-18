require('react-native-gesture-handler/jestSetup');

jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'));

// react-native-screens ships Fabric native components via codegen, which the
// default jest 'react-native' preset can't resolve. This app doesn't rely on
// react-native-screens' native optimizations under test (there is no real
// screen/window to optimize), so every export used by @react-navigation's
// native-stack/bottom-tabs is stubbed with a plain View here purely to make
// full-tree render tests (e.g. __tests__/App.test.tsx) possible.
jest.mock('react-native-screens', () => {
  const RN = require('react-native');
  const passthrough = (name) => {
    const Comp = React.forwardRef((props, ref) => React.createElement(RN.View, { ...props, ref }));
    Comp.displayName = name;
    return Comp;
  };
  const React = require('react');
  return {
    enableScreens: jest.fn(),
    enableFreeze: jest.fn(),
    screensEnabled: () => true,
    ScreenContainer: passthrough('ScreenContainer'),
    ScreenStack: passthrough('ScreenStack'),
    ScreenStackItem: passthrough('ScreenStackItem'),
    Screen: passthrough('Screen'),
    ScreenStackHeaderConfig: passthrough('ScreenStackHeaderConfig'),
    ScreenStackHeaderSubview: passthrough('ScreenStackHeaderSubview'),
    ScreenStackHeaderBackButtonImage: passthrough('ScreenStackHeaderBackButtonImage'),
    ScreenStackHeaderRightView: passthrough('ScreenStackHeaderRightView'),
    ScreenStackHeaderLeftView: passthrough('ScreenStackHeaderLeftView'),
    ScreenStackHeaderCenterView: passthrough('ScreenStackHeaderCenterView'),
    ScreenStackHeaderSearchBarView: passthrough('ScreenStackHeaderSearchBarView'),
    SearchBar: passthrough('SearchBar'),
    FullWindowOverlay: passthrough('FullWindowOverlay'),
    ScreenFooter: passthrough('ScreenFooter'),
    ScreenContentWrapper: passthrough('ScreenContentWrapper'),
    NativeScreen: passthrough('NativeScreen'),
    useTransitionProgress: () => ({ progress: { value: 1 }, closing: { value: 0 }, goingForward: { value: 1 } }),
    compatibilityFlags: {},
    featureFlags: {},
    isSearchBarAvailableForCurrentPlatform: false,
    gestureHandlerRootHOC: (c) => c,
  };
});

jest.mock('@notifee/react-native', () => ({
  __esModule: true,
  default: {
    createChannel: jest.fn().mockResolvedValue('stepper-default'),
    requestPermission: jest.fn().mockResolvedValue({ authorizationStatus: 1 }),
    displayNotification: jest.fn().mockResolvedValue('notification-id'),
    cancelAllNotifications: jest.fn().mockResolvedValue(undefined),
  },
  AndroidImportance: { NONE: 0, MIN: 1, LOW: 2, DEFAULT: 3, HIGH: 4 },
  AuthorizationStatus: { NOT_DETERMINED: -1, DENIED: 0, AUTHORIZED: 1, PROVISIONAL: 2 },
}));

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('react-native-fs', () => ({
  DocumentDirectoryPath: '/mock/documents',
  CachesDirectoryPath: '/mock/caches',
  writeFile: jest.fn().mockResolvedValue(undefined),
  readFile: jest.fn().mockResolvedValue(''),
  unlink: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('react-native-sqlite-storage', () => ({
  enablePromise: jest.fn(),
  openDatabase: jest.fn().mockResolvedValue({
    executeSql: jest.fn().mockResolvedValue([{ rows: { length: 0, item: () => null } }]),
    transaction: jest.fn(),
    close: jest.fn().mockResolvedValue(undefined),
  }),
}));
