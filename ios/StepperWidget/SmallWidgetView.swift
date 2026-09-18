//
//  SmallWidgetView.swift
//  StepperWidgetExtension
//
//  systemSmall: big steps number + "Steps" label inside a ring, plus
//  percent-of-goal underneath.
//

import SwiftUI

struct SmallWidgetView: View {
  let snapshot: WidgetSnapshot?

  var body: some View {
    if let snapshot {
      VStack(spacing: 8) {
        ZStack {
          RingView(progress: snapshot.goalPercent / 100.0, lineWidth: 6)
            .frame(width: 64, height: 64)
          VStack(spacing: 0) {
            Text(WidgetSnapshotFormatter.integer(snapshot.steps))
              .font(.system(size: 17, weight: .bold, design: .rounded))
              .foregroundStyle(Color.stepperTextPrimary)
              .minimumScaleFactor(0.6)
              .lineLimit(1)
            Text("steps")
              .font(.system(size: 9, weight: .semibold))
              .foregroundStyle(.secondary)
          }
        }
        Text("\(WidgetSnapshotFormatter.percent(snapshot.goalPercent)) of goal")
          .font(.system(size: 11, weight: .semibold))
          .foregroundStyle(Color.stepperAccent)
          .lineLimit(1)
          .minimumScaleFactor(0.8)
      }
      .padding(12)
      .frame(maxWidth: .infinity, maxHeight: .infinity)
      .background(Color.stepperBackground)
    } else {
      EmptyStateView(compact: true)
    }
  }
}
