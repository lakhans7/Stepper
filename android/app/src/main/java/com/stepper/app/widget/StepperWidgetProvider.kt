package com.stepper.app.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import android.os.Bundle
import android.view.View
import android.widget.RemoteViews
import com.stepper.app.MainActivity
import com.stepper.app.R
import org.json.JSONObject
import kotlin.math.roundToInt

private const val PREFS_NAME = WidgetDataBridgeModule.PREFS_NAME
private const val PREFS_KEY_SNAPSHOT = WidgetDataBridgeModule.PREFS_KEY_SNAPSHOT

// Below this appwidget min-width, the widget is too narrow for the wide "full" layout
// (ring + steps + goal/distance/calories side by side), so the compact layout is used instead.
private const val COMPACT_MAX_WIDTH_DP = 180

/**
 * Home-screen widget showing today's steps, progress, goal, distance and calories.
 *
 * Data flow: [WidgetDataBridgeModule.updateSnapshot] (called from the RN widget sync service)
 * writes a JSON blob into SharedPreferences and then broadcasts an update; this provider only
 * ever reads that same SharedPreferences entry — it never talks to Health Connect itself.
 */
class StepperWidgetProvider : AppWidgetProvider() {

  override fun onUpdate(
      context: Context,
      appWidgetManager: AppWidgetManager,
      appWidgetIds: IntArray
  ) {
    for (appWidgetId in appWidgetIds) {
      updateWidget(context, appWidgetManager, appWidgetId)
    }
  }

  override fun onAppWidgetOptionsChanged(
      context: Context,
      appWidgetManager: AppWidgetManager,
      appWidgetId: Int,
      newOptions: Bundle
  ) {
    // Fires when the user resizes the widget - rebuild so the compact/full layout choice
    // stays correct for the new size.
    updateWidget(context, appWidgetManager, appWidgetId)
  }

  private fun updateWidget(context: Context, appWidgetManager: AppWidgetManager, appWidgetId: Int) {
    val views = buildRemoteViews(context, appWidgetManager, appWidgetId)
    appWidgetManager.updateAppWidget(appWidgetId, views)
  }
}

private data class WidgetSnapshotData(
    val steps: Int,
    val goal: Int,
    val goalPercent: Int,
    val distanceMeters: Double?,
    val calories: Double?,
    val distanceUnit: String
)

private fun buildRemoteViews(
    context: Context,
    appWidgetManager: AppWidgetManager,
    appWidgetId: Int
): RemoteViews {
  val minWidthDp = appWidgetManager
      .getAppWidgetOptions(appWidgetId)
      .getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0)
  val layoutRes =
      if (minWidthDp in 1 until COMPACT_MAX_WIDTH_DP) {
        R.layout.widget_stepper_compact
      } else {
        R.layout.widget_stepper_full
      }

  val views = RemoteViews(context.packageName, layoutRes)
  val snapshot = readSnapshot(context)

  if (snapshot == null) {
    showPlaceholder(views)
  } else {
    bindSnapshot(context, views, snapshot)
  }

  // Tapping the widget anywhere opens the app.
  val openAppIntent = Intent(context, MainActivity::class.java)
  val pendingIntent = PendingIntent.getActivity(
      context,
      appWidgetId,
      openAppIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
  )
  views.setOnClickPendingIntent(R.id.widget_root, pendingIntent)

  return views
}

/** Reads and parses the shared snapshot. Returns null on missing/corrupt data - never throws. */
private fun readSnapshot(context: Context): WidgetSnapshotData? {
  return try {
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    val json = prefs.getString(PREFS_KEY_SNAPSHOT, null) ?: return null
    val obj = JSONObject(json)

    WidgetSnapshotData(
        steps = obj.optInt("steps", 0),
        goal = obj.optInt("goal", 0),
        goalPercent = obj.optInt("goalPercent", 0),
        distanceMeters = if (obj.isNull("distanceMeters")) null else obj.optDouble("distanceMeters"),
        calories = if (obj.isNull("calories")) null else obj.optDouble("calories"),
        distanceUnit = obj.optString("distanceUnit", "km")
    )
  } catch (error: Exception) {
    // Corrupt/unexpected JSON must never crash the widget - fall back to the placeholder state.
    null
  }
}

private fun showPlaceholder(views: RemoteViews) {
  views.setViewVisibility(R.id.widget_data_container, View.GONE)
  views.setViewVisibility(R.id.widget_placeholder_container, View.VISIBLE)
}

private fun bindSnapshot(context: Context, views: RemoteViews, snapshot: WidgetSnapshotData) {
  views.setViewVisibility(R.id.widget_placeholder_container, View.GONE)
  views.setViewVisibility(R.id.widget_data_container, View.VISIBLE)

  views.setTextViewText(R.id.widget_steps_value, formatCount(snapshot.steps))
  views.setTextViewText(
      R.id.widget_goal_value,
      context.getString(R.string.widget_goal_format, formatCount(snapshot.goal))
  )
  views.setTextViewText(R.id.widget_progress_percent, "${snapshot.goalPercent}%")

  val distanceText = snapshot.distanceMeters?.let { formatDistance(it, snapshot.distanceUnit) }
      ?: context.getString(R.string.widget_value_placeholder)
  views.setTextViewText(R.id.widget_distance_value, distanceText)

  val caloriesText = snapshot.calories?.let {
    context.getString(R.string.widget_calories_format, it.roundToInt())
  } ?: context.getString(R.string.widget_value_placeholder)
  views.setTextViewText(R.id.widget_calories_value, caloriesText)

  val ringBitmap = drawProgressRing(context, snapshot.goalPercent)
  views.setImageViewBitmap(R.id.widget_progress_ring, ringBitmap)
}

private fun formatCount(value: Int): String = String.format("%,d", value)

private fun formatDistance(meters: Double, unit: String): String {
  return if (unit == "mi") {
    String.format("%.2f mi", meters / 1609.344)
  } else {
    String.format("%.2f km", meters / 1000.0)
  }
}

/**
 * Draws a circular progress ring as a Bitmap using Canvas/Paint. RemoteViews cannot host
 * arbitrary custom Views, but this code runs in the widget provider's own process (not on the
 * home-screen surface itself), so full Canvas drawing is available here; the resulting Bitmap
 * is then handed to RemoteViews via setImageViewBitmap. This is the standard technique for
 * custom widget graphics beyond RemoteViews' built-in view set.
 */
private fun drawProgressRing(context: Context, goalPercent: Int): Bitmap {
  val density = context.resources.displayMetrics.density
  val sizePx = (56f * density).roundToInt()
  val strokePx = 6f * density

  val bitmap = Bitmap.createBitmap(sizePx, sizePx, Bitmap.Config.ARGB_8888)
  val canvas = Canvas(bitmap)

  val trackColor = context.getColor(R.color.widget_ring_track)
  val progressColor = context.getColor(R.color.widget_accent)

  val inset = strokePx / 2f
  val rect = RectF(inset, inset, sizePx - inset, sizePx - inset)

  val trackPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    style = Paint.Style.STROKE
    strokeWidth = strokePx
    strokeCap = Paint.Cap.ROUND
    color = trackColor
  }
  canvas.drawArc(rect, 0f, 360f, false, trackPaint)

  val clampedPercent = goalPercent.coerceIn(0, 100)
  if (clampedPercent > 0) {
    val progressPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      style = Paint.Style.STROKE
      strokeWidth = strokePx
      strokeCap = Paint.Cap.ROUND
      color = progressColor
    }
    val sweepAngle = (clampedPercent / 100f) * 360f
    canvas.drawArc(rect, -90f, sweepAngle, false, progressPaint)
  }

  return bitmap
}
