//
//  WidgetTheme.swift
//  StepperWidgetExtension
//
//  Lightweight visual constants mirrored from src/theme/tokens.ts so the
//  widget reads as part of the same app rather than a generic system
//  widget. This is a good-faith visual match, not a full design-token
//  port — colors are dynamic (light/dark) via UITraitCollection so the
//  widget adapts automatically alongside the rest of the system UI.
//

import SwiftUI
import UIKit

extension Color {
  /// Builds a dynamic `Color` from separate light/dark hex strings, the way
  /// `src/theme/tokens.ts` defines `lightColors` and `darkColors`.
  init(light lightHex: String, dark darkHex: String) {
    self.init(
      UIColor { traits in
        traits.userInterfaceStyle == .dark ? UIColor(hex: darkHex) : UIColor(hex: lightHex)
      }
    )
  }

  /// tokens.ts: accent (#2E7DFF light / #5B9CFF dark)
  static let stepperAccent = Color(light: "#2E7DFF", dark: "#5B9CFF")

  /// tokens.ts: background (#F5F6F8 light / #0B0D12 dark)
  static let stepperBackground = Color(light: "#F5F6F8", dark: "#0B0D12")

  /// tokens.ts: textPrimary (#12141A light / #F5F7FA dark)
  static let stepperTextPrimary = Color(light: "#12141A", dark: "#F5F7FA")

  /// tokens.ts: ringTrack (#E7EAF0 light / #232838 dark)
  static let stepperRingTrack = Color(light: "#E7EAF0", dark: "#232838")
}

extension UIColor {
  /// Parses a `#RRGGBB` or `#RRGGBBAA` string. Falls back to opaque black
  /// for a malformed string rather than crashing — this only ever runs on
  /// the hardcoded literals above, but stays defensive on principle.
  convenience init(hex: String) {
    var hexString = hex.trimmingCharacters(in: .whitespacesAndNewlines)
    hexString = hexString.replacingOccurrences(of: "#", with: "")

    var rgbValue: UInt64 = 0
    Scanner(string: hexString).scanHexInt64(&rgbValue)

    let length = hexString.count
    let r, g, b, a: CGFloat
    if length == 8 {
      r = CGFloat((rgbValue & 0xFF00_0000) >> 24) / 255
      g = CGFloat((rgbValue & 0x00FF_0000) >> 16) / 255
      b = CGFloat((rgbValue & 0x0000_FF00) >> 8) / 255
      a = CGFloat(rgbValue & 0x0000_00FF) / 255
    } else {
      r = CGFloat((rgbValue & 0xFF0000) >> 16) / 255
      g = CGFloat((rgbValue & 0x00FF00) >> 8) / 255
      b = CGFloat(rgbValue & 0x0000FF) / 255
      a = 1.0
    }
    self.init(red: r, green: g, blue: b, alpha: a)
  }
}

/// A hand-drawn progress ring (rather than `Gauge`) so the stroke width,
/// cap style, and track/progress colors can match the app's own ring
/// component exactly. `progress` is expected in the 0...1 range for the
/// visible arc; values above 1.0 (goal exceeded) are clamped for drawing
/// but the percent text elsewhere is free to show e.g. "134%".
struct RingView: View {
  var progress: Double
  var lineWidth: CGFloat
  var trackColor: Color = .stepperRingTrack
  var progressColor: Color = .stepperAccent

  private var clampedProgress: Double {
    max(0, min(progress, 1.0))
  }

  var body: some View {
    ZStack {
      Circle()
        .stroke(trackColor, lineWidth: lineWidth)
      Circle()
        .trim(from: 0, to: clampedProgress)
        .stroke(progressColor, style: StrokeStyle(lineWidth: lineWidth, lineCap: .round))
        .rotationEffect(.degrees(-90))
        .animation(.easeOut, value: clampedProgress)
    }
  }
}
