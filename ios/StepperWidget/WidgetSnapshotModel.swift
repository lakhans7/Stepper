//
//  WidgetSnapshotModel.swift
//  StepperWidgetExtension
//
//  Mirrors the WidgetSnapshot JSON shape defined in
//  src/services/widgets/types.ts exactly. Both sides must stay in lockstep;
//  if that TS interface changes, update this struct (and CodingKeys, if the
//  field names themselves diverge) to match.
//
//  Numeric fields are decoded as Double rather than Int: JS numbers are
//  always doubles, and while JSON.stringify of a whole number produces a
//  bare integer literal (which JSONDecoder can decode into Double just
//  fine), decoding as Double is strictly more permissive and avoids a
//  spurious decode failure if a future producer ever emits a fractional
//  value here.
//

import Foundation

enum DistanceUnit: String, Codable {
  case km
  case mi
}

struct WidgetSnapshot: Codable {
  let date: String
  let steps: Double
  let goal: Double
  let goalPercent: Double
  let distanceMeters: Double?
  let calories: Double?
  let distanceUnit: DistanceUnit
  let lastUpdated: String
}

/// Must match ios/StepperHealthKit/StepperWidgetBridge.swift's
/// `appGroupSuiteName` / `widgetSnapshotKey`, and the App Group configured
/// in both targets' .entitlements files.
private let appGroupSuiteName = "group.com.stepper.app.shared"
private let widgetSnapshotKey = "widgetSnapshot"

enum WidgetSnapshotStore {
  /// Reads and decodes the current snapshot from the shared App Group
  /// UserDefaults suite. Returns `nil` on any failure (suite unavailable,
  /// no value written yet, malformed JSON) so callers can fall back to a
  /// placeholder / empty state instead of crashing the widget extension.
  static func load() -> WidgetSnapshot? {
    guard
      let defaults = UserDefaults(suiteName: appGroupSuiteName),
      let jsonString = defaults.string(forKey: widgetSnapshotKey),
      let data = jsonString.data(using: .utf8)
    else {
      return nil
    }

    return try? JSONDecoder().decode(WidgetSnapshot.self, from: data)
  }
}

// MARK: - Formatting helpers shared by all widget family views

enum WidgetSnapshotFormatter {
  private static let integerFormatter: NumberFormatter = {
    let formatter = NumberFormatter()
    formatter.numberStyle = .decimal
    formatter.maximumFractionDigits = 0
    return formatter
  }()

  static func integer(_ value: Double) -> String {
    integerFormatter.string(from: NSNumber(value: value.rounded())) ?? "\(Int(value.rounded()))"
  }

  static func percent(_ value: Double) -> String {
    "\(Int(value.rounded()))%"
  }

  static func distance(_ snapshot: WidgetSnapshot) -> String {
    guard let meters = snapshot.distanceMeters else { return "--" }
    switch snapshot.distanceUnit {
    case .km:
      return String(format: "%.2f km", meters / 1000.0)
    case .mi:
      return String(format: "%.2f mi", meters / 1609.344)
    }
  }

  static func calories(_ snapshot: WidgetSnapshot) -> String {
    guard let calories = snapshot.calories else { return "--" }
    return "\(integer(calories)) cal"
  }

  static func lastUpdated(_ snapshot: WidgetSnapshot) -> String {
    let withFractional = ISO8601DateFormatter()
    withFractional.formatOptions = [.withInternetDateTime, .withFractionalSeconds]

    let withoutFractional = ISO8601DateFormatter()
    withoutFractional.formatOptions = [.withInternetDateTime]

    let resolvedDate = withFractional.date(from: snapshot.lastUpdated)
      ?? withoutFractional.date(from: snapshot.lastUpdated)

    guard let date = resolvedDate else {
      return "Updated recently"
    }

    let timeFormatter = DateFormatter()
    timeFormatter.dateStyle = .none
    timeFormatter.timeStyle = .short
    return "Updated \(timeFormatter.string(from: date))"
  }
}
