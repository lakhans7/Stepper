//
//  MediumWidgetView.swift
//  StepperWidgetExtension
//
//  systemMedium: "Today's steps" label, "7,842 / 10,000" text, a progress
//  ring, plus distance and calories.
//

import SwiftUI

struct MediumWidgetView: View {
  let snapshot: WidgetSnapshot?

  var body: some View {
    if let snapshot {
      HStack(spacing: 16) {
        ZStack {
          RingView(progress: snapshot.goalPercent / 100.0, lineWidth: 7)
            .frame(width: 72, height: 72)
          Text(WidgetSnapshotFormatter.percent(snapshot.goalPercent))
            .font(.system(size: 14, weight: .bold, design: .rounded))
            .foregroundStyle(Color.stepperTextPrimary)
        }

        VStack(alignment: .leading, spacing: 6) {
          Text("TODAY'S STEPS")
            .font(.system(size: 10, weight: .bold))
            .foregroundStyle(.secondary)

          Text("\(WidgetSnapshotFormatter.integer(snapshot.steps)) / \(WidgetSnapshotFormatter.integer(snapshot.goal))")
            .font(.system(size: 20, weight: .bold, design: .rounded))
            .foregroundStyle(Color.stepperTextPrimary)
            .lineLimit(1)
            .minimumScaleFactor(0.7)

          HStack(spacing: 14) {
            Label(WidgetSnapshotFormatter.distance(snapshot), systemImage: "figure.walk")
            Label(WidgetSnapshotFormatter.calories(snapshot), systemImage: "flame.fill")
          }
          .font(.system(size: 12, weight: .medium))
          .foregroundStyle(.secondary)
          .lineLimit(1)
        }

        Spacer(minLength: 0)
      }
      .padding(16)
      .frame(maxWidth: .infinity, maxHeight: .infinity)
      .background(Color.stepperBackground)
    } else {
      EmptyStateView(compact: false)
    }
  }
}
