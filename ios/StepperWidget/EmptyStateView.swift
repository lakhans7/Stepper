//
//  EmptyStateView.swift
//  StepperWidgetExtension
//
//  Shown whenever there is no snapshot yet (fresh install, App Group not
//  yet populated, or a decode failure) — never fabricate numbers, just
//  point the user back to the app.
//

import SwiftUI

struct EmptyStateView: View {
  var compact: Bool

  var body: some View {
    VStack(spacing: compact ? 6 : 10) {
      Image(systemName: "figure.walk.circle")
        .font(.system(size: compact ? 26 : 34, weight: .semibold))
        .foregroundStyle(Color.stepperAccent)
      Text("Open Stepper to connect your health data")
        .font(.system(size: compact ? 11 : 13, weight: .medium))
        .multilineTextAlignment(.center)
        .foregroundStyle(.secondary)
        .lineLimit(compact ? 3 : 2)
    }
    .padding(16)
    .frame(maxWidth: .infinity, maxHeight: .infinity)
    .background(Color.stepperBackground)
  }
}
