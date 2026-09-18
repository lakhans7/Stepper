# Stepper — Your Easy Daily Steps Tracker

A daily walking/steps tracker for iOS and Android, built with React Native + TypeScript. Stepper reads real step, distance, and active-energy data from Apple Health (iOS) and Health Connect (Android), stores it locally, and turns it into a daily ring, weekly/monthly/yearly stats, streaks, and plain-language insights — all computed deterministically on-device.

No step data is ever fabricated. Every screen either shows a real number from the platform health store or an explicit `--`.

## Tech stack

- **React Native 0.76 (bare workflow) + TypeScript** — chosen over Expo because two required features (a WidgetKit extension target and an Android home-screen widget) need direct native project control that's simpler in a bare RN project than through Expo config plugins.
- **Apple HealthKit** via `react-native-health`; **Health Connect** via `react-native-health-connect` — both wrap the platform's own aggregation APIs so cross-source deduplication (iPhone + Apple Watch, multiple Wear OS apps, etc.) happens at the OS level, never by summing raw samples ourselves. See `src/domain/dedup.ts` for the one place raw samples are still merged (a defensive fallback) and why.
- **SQLite** (`react-native-sqlite-storage`) for the local activity/goal/settings store — offline-first, no backend, no health data ever leaves the device.
- **Zustand** for lightweight global app state (user profile, settings, active goal, health connection state).
- **React Navigation 7** (native-stack + bottom-tabs), **react-native-svg** (hand-built progress ring / bar chart / heatmap — no chart library dependency), **react-native-reanimated** + **react-native-gesture-handler** for animation.
- **Notifee** for local notifications (goal reminders, achievement, inactivity nudge — all optional, at most one per day, see `src/services/notifications/`).
- **date-fns** plus a hand-written local-calendar-date layer (`src/domain/dates.ts`) — every "day" boundary in the app is the device's local calendar day, never UTC; see that file's header comment for the exact timezone-change tradeoff that was made.

## Architecture

```
src/
  domain/         pure, unit-tested business logic — calculations, dates, dedup, insights
                   (no I/O, no React, no platform code — this is the layer the spec calls
                   out as needing to be deterministic and testable)
  services/
    health/        HealthProvider interface + HealthKitProvider / HealthConnectProvider,
                    plus the sync orchestrator
    storage/        SQLite schema + repositories (one per entity)
    notifications/  local notification scheduling + the pure decision function behind it
    widgets/        JS-side bridge to the native iOS/Android widget snapshot
    export/         CSV export (pure builder + file/share I/O)
  store/          zustand app store (user, settings, active goal, health connection state)
  hooks/          React hooks that connect screens to storage + domain calculations
  components/     design-system primitives (ProgressRing, BarChart, Heatmap, Card, ...)
  screens/        all 20 screens from the product spec, incl. screens/onboarding/
  navigation/     RootNavigator / OnboardingNavigator / MainTabNavigator
  theme/          light + dark design tokens and ThemeProvider
  types/          shared domain models
  config/         dev/staging/production separation (src/config/env.ts)

ios/
  StepperHealthKit/   native bridge module that pushes today's snapshot to the widget
  StepperWidget/       WidgetKit extension (small/medium/large, SwiftUI)
scripts/ios/
  add_widget_extension.rb   programmatically wires the widget extension target into
                             Stepper.xcodeproj (xcodeproj gem) — run once after `pod install`

android/app/src/main/java/com/stepper/app/widget/
  StepperWidgetProvider.kt      home-screen widget (draws its own progress ring to a Bitmap,
                                 since RemoteViews can't run custom View code)
  WidgetDataBridgeModule.kt     native module the RN app calls after every health sync
```

### Why domain logic is separated from everything else

`src/domain/calculations.ts` and `src/domain/dates.ts` contain every number the app shows: daily/weekly/monthly/yearly totals and averages, goal percentage, streaks, month-over-month change. They're pure functions with no dependency on React, SQLite, or the health SDKs, and are covered by `__tests__/domain/` (90+ tests covering leap years, month/year boundaries, missing-data handling, streak edge cases, and duplicate-record prevention). Screens never compute a stat themselves — they call these functions through the hooks in `src/hooks/`.

### Timezone handling

A raw health sample's local day is resolved to a `YYYY-MM-DD` string **once**, at sync time, using the device's timezone at that moment, and that string is what's persisted. Day/week/month/year boundaries are never recomputed from raw UTC instants later. This means historical totals stay stable if the user travels and their device timezone changes — see the comment at the top of `src/domain/dates.ts` for the reasoning and the tradeoff it accepts.

### Health data deduplication

Every total the app displays is requested from the platform's own aggregation query (`HKStatisticsQuery`/`HKStatisticsCollectionQuery` on iOS, `aggregateRecord`/`aggregateGroupByPeriod` on Health Connect) — never computed by summing raw per-source samples in JS. `src/domain/dedup.ts` documents this and provides a defensive interval-merge fallback for the one raw-sample code path that remains, plus a "pick one authoritative source, don't sum" rule for the (currently unused) case of two platforms reporting for the same day.

### App icon

An original mark — four ascending rounded bars with a leading dot, on a blue→teal gradient — not derived from any existing brand's icon. Generated as a master SVG and rasterized into the full iOS `AppIcon.appiconset` (all idiom/scale combinations, including the 1024 App Store icon) and the full Android mipmap set (legacy `ic_launcher`/`ic_launcher_round` at all 5 densities, plus an adaptive icon foreground/background pair and the `mipmap-anydpi-v26` XML). Both are already in place under `ios/Stepper/Images.xcassets/AppIcon.appiconset` and `android/app/src/main/res/mipmap-*`.

## Screens

Splash, 5-step onboarding (Welcome, Track Automatically, See Your Progress, Set Your Goal, Connect Health Data), Health Permission, Home, Daily Detail, Stats (Day/Week/Month/Year via one screen + a segmented control), Insights (incl. month-over-month comparison), Goals, Streak, Profile, Connected Health, Settings, Notifications, Privacy, Export Data. Empty and error states are handled inline within the relevant screens (`EmptyState`/`ErrorState` components) rather than as separate routes — a day/period with no data is a state a screen can be in, not a destination you navigate to.

## Setup

```bash
npm install
```

### iOS

Requires a Mac with Xcode 15+ and CocoaPods.

```bash
cd ios
bundle install        # first time only
bundle exec pod install
cd ..
```

Then, one-time, wire the WidgetKit extension target into the Xcode project:

```bash
gem install xcodeproj   # if not already installed
ruby scripts/ios/add_widget_extension.rb
```

Open `ios/Stepper.xcworkspace` in Xcode and enable the **HealthKit** and **App Groups** (`group.com.stepper.app.shared`) capabilities under Signing & Capabilities for **both** the `Stepper` and `StepperWidgetExtension` targets (this step needs a real Apple Developer account and can't be scripted). Full details in `ios/StepperWidget/README.md`.

```bash
npm run ios
```

### Android

Requires Android Studio (SDK + a JDK 17) with an emulator or device running **API 26+** (Health Connect's minimum).

```bash
npm run android
```

Health Connect itself must be installed on the device/emulator (it ships as a system app on Android 14+, and is available from the Play Store on earlier versions).

### Tests, types, lint

```bash
npm test        # domain + notification-decision unit tests
npm run typecheck
npm run lint
```

## What was verified in this build, and what wasn't

This project was built in an environment **without Xcode, Android Studio, a JDK, or `adb` installed** — only Node/npm and Ruby were available. That materially shaped what could be checked directly:

**Verified here:**
- `npm run typecheck` — 0 TypeScript errors across the entire app (App.tsx, all 175+ source files, both native-side TypeScript definitions)
- `npm run lint` — 0 ESLint errors (the ~100 remaining warnings are all `react-native/no-inline-styles`, which is inherent to theme-driven styling — `useTheme()` colors can't be baked into static `StyleSheet.create` objects — and one deliberate style choice, not a correctness issue)
- `npm test` — 83 tests passing across 7 suites: daily/weekly/monthly/yearly aggregation, streaks, MoM %, goal completion, duplicate-record prevention, date/timezone/month/leap-year boundaries, notification decision logic, and CSV export
- The iOS `scripts/ios/add_widget_extension.rb` script was actually run against the real `Stepper.xcodeproj` (Ruby + the `xcodeproj` gem don't need Xcode itself), three times, and confirmed idempotent each time — it also caught and fixed a real bug (a missing `SWIFT_OBJC_BRIDGING_HEADER` build setting that would have failed to compile)

**A note on `__tests__/App.test.tsx`:** a full `renderer.create(<App />)` mount needs `react-native-screens` (Fabric codegen), `react-native-gesture-handler`, and reanimated all working under Jest, which — like most RN apps using these libraries — this project doesn't maintain deep mocks for (that's what Detox/Maestro on a real simulator are for). The test instead asserts the module graph resolves and `App` is a valid component; the 83 domain/logic tests are where real correctness coverage lives.

**Not verified here, needs a real Mac/Android machine:**
- `pod install` and an actual Xcode build/run
- An actual Gradle build/run on Android
- The WidgetKit and Android widgets rendering on a real home screen
- HealthKit/Health Connect permission prompts and real device data end-to-end

Every native file (Swift, Kotlin, Xcode project, Gradle/manifest) was written and hand-reviewed for correctness against the actual installed library versions and platform documentation, but "written and self-reviewed" is not the same claim as "built and run" — that final step is yours to do locally.

## Known v1 simplifications

- **CSV export sharing on Android** shares the CSV as plain text (works with any text-accepting app) rather than a proper file attachment, to avoid adding a FileProvider manifest entry; the real `.csv` file is still written to app storage. iOS shares the actual file.
- **Only a daily steps goal** is implemented end-to-end. The `Goal` model already supports weekly/monthly/distance goals for a future release, but the UI only exposes what actually persists and does something today.
- **Disconnecting a health source** can't be done programmatically — neither HealthKit nor Health Connect let an app revoke its own permission; the Connected Health screen explains this and links out to the OS settings instead of faking a "disconnect" button.
