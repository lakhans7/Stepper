//
//  StepperWidgetBridge.swift
//  StepperHealthKit
//
//  A small React Native native module that hands the widget's shared
//  snapshot storage a fresh JSON payload and asks WidgetKit to refresh.
//
//  This module does NOT talk to HealthKit itself — the JS side (see
//  src/services/widgets/) already assembles the WidgetSnapshot JSON from
//  HealthKit data and calls `NativeModules.StepperWidgetBridge.updateSnapshot`
//  after each sync. All this module does is:
//    1. Persist the raw JSON string into the shared App Group UserDefaults
//       suite so the WidgetKit extension (which runs as a separate process
//       and cannot access the host app's normal UserDefaults/AsyncStorage)
//       can read it.
//    2. Ask WidgetKit to reload timelines so the change shows up promptly
//       instead of waiting for the next scheduled timeline refresh.
//
//  Every failure path rejects the promise with a clear error code/message
//  instead of throwing or crashing — a failure to sync the widget must never
//  take down the main app.
//

import Foundation
import WidgetKit

/// Must match the App Group configured in both targets' entitlements files
/// (ios/Stepper/Stepper.entitlements and ios/StepperWidget/StepperWidget.entitlements)
/// and the suite name documented in src/services/widgets/types.ts.
private let appGroupSuiteName = "group.com.stepper.app.shared"

/// Must match the key the WidgetKit timeline provider reads from.
private let widgetSnapshotKey = "widgetSnapshot"

@objc(StepperWidgetBridge)
final class StepperWidgetBridge: NSObject {

  /// This module does no UI work and touches only UserDefaults + WidgetKit,
  /// both of which are safe to use off the main thread.
  @objc static func requiresMainQueueSetup() -> Bool {
    return false
  }

  @objc(updateSnapshot:resolver:rejecter:)
  func updateSnapshot(
    _ snapshotJson: NSString,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    let jsonString = snapshotJson as String

    // Validate the payload is at least syntactically valid JSON before we
    // hand it to the widget process. A malformed write here would otherwise
    // only surface as a silent widget-side decode failure much later.
    guard let jsonData = jsonString.data(using: .utf8) else {
      reject(
        "E_INVALID_ENCODING",
        "updateSnapshot received a string that could not be encoded as UTF-8.",
        nil
      )
      return
    }

    do {
      _ = try JSONSerialization.jsonObject(with: jsonData, options: [])
    } catch {
      reject(
        "E_INVALID_JSON",
        "updateSnapshot was called with a value that is not valid JSON: \(error.localizedDescription)",
        error
      )
      return
    }

    guard let defaults = UserDefaults(suiteName: appGroupSuiteName) else {
      reject(
        "E_APP_GROUP_UNAVAILABLE",
        "Could not open the shared App Group UserDefaults suite '\(appGroupSuiteName)'. " +
          "Check that the 'App Groups' capability is enabled for this target in Signing & Capabilities " +
          "and that the group identifier matches on both the app and widget extension targets.",
        nil
      )
      return
    }

    defaults.set(jsonString, forKey: widgetSnapshotKey)

    // Ask WidgetKit to reload timelines so the change is reflected promptly.
    // This is best-effort: WidgetKit is unavailable on iOS < 14, and even on
    // supported versions the system may rate-limit reloads, but the periodic
    // timeline refresh policy (see StepperWidget.swift) acts as a safety net
    // either way, so a reload failure here should never fail the promise.
    if #available(iOS 14.0, *) {
      WidgetCenter.shared.reloadAllTimelines()
    }

    resolve(true)
  }
}
