//
//  LargeWidgetView.swift
//  StepperWidgetExtension
//
//  systemLarge: fuller daily summary — steps, ring, goal, distance,
//  calories, and last-updated time.
//

import SwiftUI

struct LargeWidgetView: View {
  let snapshot: WidgetSnapshot?

  var body: some View {
    if let snapshot {
      VStack(alignment: .leading, spacing: 18) {
        HStack {
          Text("TODAY'S ACTIVITY")
            .font(.system(size: 11, weight: .bold))
            .foregroundStyle(.secondary)
          Spacer()
          Text(WidgetSnapshotFormatter.lastUpdated(snapshot))
            .font(.system(size: 10, weight: .medium))
            .foregroundStyle(.secondary)
        }

        HStack(spacing: 22) {
          ZStack {
            RingView(progress: snapshot.goalPercent / 100.0, lineWidth: 10)
              .frame(width: 110, height: 110)
            VStack(spacing: 2) {
              Text(WidgetSnapshotFormatter.integer(snapshot.steps))
                .font(.system(size: 26, weight: .bold, design: .rounded))
                .foregroundStyle(Color.stepperTextPrimary)
                .minimumScaleFactor(0.7)
                .lineLimit(1)
              Text("of \(WidgetSnapshotFormatter.integer(snapshot.goal))")
                .font(.system(size: 11, weight: .medium))
                .foregroundStyle(.secondary)
            }
          }

          VStack(alignment: .leading, spacing: 12) {
            statRow(icon: "target", label: "Goal", value: WidgetSnapshotFormatter.percent(snapshot.goalPercent))
            statRow(icon: "figure.walk", label: "Distance", value: WidgetSnapshotFormatter.distance(snapshot))
            statRow(icon: "flame.fill", label: "Calories", value: WidgetSnapshotFormatter.calories(snapshot))
          }

          Spacer(minLength: 0)
        }

        Spacer(minLength: 0)
      }
      .padding(18)
      .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
      .background(Color.stepperBackground)
    } else {
      EmptyStateView(compact: false)
    }
  }

  @ViewBuilder
  private func statRow(icon: String, label: String, value: String) -> some View {
    HStack(spacing: 8) {
      Image(systemName: icon)
        .foregroundStyle(Color.stepperAccent)
        .frame(width: 16)
      Text(label)
        .font(.system(size: 12, weight: .medium))
        .foregroundStyle(.secondary)
      Spacer(minLength: 4)
      Text(value)
        .font(.system(size: 13, weight: .semibold))
        .foregroundStyle(Color.stepperTextPrimary)
    }
  }
}
