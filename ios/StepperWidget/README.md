# StepperWidget — setup

This directory holds the source for the `StepperWidgetExtension` WidgetKit
target. The Xcode project checked into this repo does **not** yet contain
that target — it needs to be added once, on a machine with Xcode installed.

## 1. Install pods (if needed)

```
cd ios && bundle exec pod install
```

react-native-health and the rest of the JS-side native modules autolink as
usual; HealthKit itself is an Apple system framework, not a pod, so nothing
extra is required there.

## 2. Add the widget extension target

**Preferred: run the Ruby script.**

```
gem install xcodeproj   # if not already installed
ruby scripts/ios/add_widget_extension.rb
```

This programmatically adds the `StepperWidgetExtension` target to
`ios/Stepper.xcodeproj`, adds all files in this directory to it, adds
`ios/StepperHealthKit/` to the main `Stepper` target, wires up both targets'
`CODE_SIGN_ENTITLEMENTS`, and embeds the extension in the main app via an
"Embed App Extensions" build phase. Re-run it any time — it's written to be
idempotent (it checks for an existing target/file references before adding).

**Fallback: add it by hand in Xcode.**

If the script doesn't apply cleanly to your project state:

1. File > New > Target… > Widget Extension. Name it `StepperWidgetExtension`,
   uncheck "Include Configuration Intent" (this widget is a plain
   `TimelineProvider`, not App-Intent-configurable), and make sure "Embed in
   Application" targets `Stepper`.
2. Delete the placeholder files Xcode generates for the new target and add
   every `.swift` file in this directory to it instead (make sure "Copy items
   if needed" is off and the target membership checkbox for
   `StepperWidgetExtension` is checked).
3. Replace the generated `Info.plist` for the new target with the one in this
   directory, and set the target's `CODE_SIGN_ENTITLEMENTS` build setting to
   `ios/StepperWidget/StepperWidget.entitlements`.
4. Add `ios/StepperHealthKit/StepperWidgetBridge.swift` and `.m` to the main
   `Stepper` target (not the widget target), and set the `Stepper` target's
   `CODE_SIGN_ENTITLEMENTS` to `ios/Stepper/Stepper.entitlements`.

## 3. Enable capabilities in Signing & Capabilities

For **both** the `Stepper` target and the `StepperWidgetExtension` target:

- **App Groups** — enable, and check `group.com.stepper.app.shared` (create
  it in your Apple Developer account if it doesn't exist yet). Both targets
  must use the exact same group id — it's how the widget reads what the app
  writes.

For the `Stepper` target only:

- **HealthKit** — enable. Only read access is requested
  (`NSHealthShareUsageDescription` in `ios/Stepper/Info.plist`); this app
  never writes to Health, so there is no write/update capability or usage
  string to add.

## 4. How data actually gets to the widget

The widget is snapshot-based — `StepperWidget.swift`'s `TimelineProvider`
only ever reads whatever JSON is currently sitting in the shared App Group
UserDefaults suite (`group.com.stepper.app.shared`, key `"widgetSnapshot"`).
It does not call HealthKit and does not poll.

The main app is the only thing that writes that key, via
`ios/StepperHealthKit/StepperWidgetBridge.swift`, exposed to JS as
`NativeModules.StepperWidgetBridge.updateSnapshot(json)`. The TypeScript side
of this (`src/services/widgets/`) is responsible for assembling the
`WidgetSnapshot` JSON from HealthKit data and calling that bridge method
after each health sync — see `src/services/widgets/types.ts` for the exact
shape both sides agree on. If that call fails for any reason, the bridge
rejects its promise rather than throwing/crashing, so a widget sync failure
should never affect the rest of the app.

The widget's own `TimelineProvider` also schedules a refresh every 15
minutes as a safety net in case a `WidgetCenter.reloadAllTimelines()` push
is ever missed — see the comment in `StepperWidget.swift` for the reasoning.
