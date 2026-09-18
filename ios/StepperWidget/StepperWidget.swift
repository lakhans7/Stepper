//
//  StepperWidget.swift
//  StepperWidgetExtension
//
//  The Widget definition, TimelineProvider, and the per-family view
//  dispatcher. This widget is snapshot-based: it never talks to HealthKit
//  itself. The RN app (via ios/StepperHealthKit/StepperWidgetBridge.swift)
//  writes a fresh WidgetSnapshot JSON blob into the shared App Group
//  UserDefaults suite and calls WidgetCenter.reloadAllTimelines() every time
//  it syncs — that push is the primary update path. The timeline refresh
//  policy below is only a battery-friendly safety net in case a reload
//  notification is ever missed.
//

import SwiftUI
import WidgetKit

struct SnapshotEntry: TimelineEntry {
  let date: Date
  let snapshot: WidgetSnapshot?
}

struct Provider: TimelineProvider {
  /// Shown briefly by the system while the real timeline loads (e.g. widget
  /// gallery preview). Uses representative sample data, never real user data.
  func placeholder(in context: Context) -> SnapshotEntry {
    SnapshotEntry(
      date: Date(),
      snapshot: WidgetSnapshot(
        date: "2026-01-01",
        steps: 7842,
        goal: 10000,
        goalPercent: 78,
        distanceMeters: 5800,
        calories: 320,
        distanceUnit: .km,
        lastUpdated: ISO8601DateFormatter().string(from: Date())
      )
    )
  }

  func getSnapshot(in context: Context, completion: @escaping (SnapshotEntry) -> Void) {
    if context.isPreview {
      completion(placeholder(in: context))
      return
    }
    completion(SnapshotEntry(date: Date(), snapshot: WidgetSnapshotStore.load()))
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<SnapshotEntry>) -> Void) {
    let entry = SnapshotEntry(date: Date(), snapshot: WidgetSnapshotStore.load())

    // Snapshot-based widget: the RN app pushes fresh data via
    // StepperWidgetBridge.updateSnapshot + WidgetCenter.reloadAllTimelines
    // whenever it syncs with HealthKit, which is the primary update path.
    // This timeline's own refresh is just a safety net in case a reload
    // notification is missed (e.g. the widget was added to the Home Screen
    // while the app was backgrounded) — refreshing every 15 minutes keeps
    // staleness bounded without waking the widget extension needlessly
    // often, which would cost battery for no real benefit since the data
    // underneath usually hasn't changed between app syncs anyway.
    let refreshDate = Date().addingTimeInterval(15 * 60)
    let timeline = Timeline(entries: [entry], policy: .after(refreshDate))
    completion(timeline)
  }
}

struct StepperWidgetEntryView: View {
  @Environment(\.widgetFamily) private var family
  var entry: Provider.Entry

  var body: some View {
    switch family {
    case .systemSmall:
      SmallWidgetView(snapshot: entry.snapshot)
    case .systemMedium:
      MediumWidgetView(snapshot: entry.snapshot)
    case .systemLarge:
      LargeWidgetView(snapshot: entry.snapshot)
    default:
      SmallWidgetView(snapshot: entry.snapshot)
    }
  }
}

struct StepperWidget: Widget {
  let kind: String = "StepperWidget"

  var body: some WidgetConfiguration {
    StaticConfiguration(kind: kind, provider: Provider()) { entry in
      StepperWidgetEntryView(entry: entry)
    }
    .configurationDisplayName("Steps")
    .description("See today's steps, goal progress, distance, and calories at a glance.")
    .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
  }
}
