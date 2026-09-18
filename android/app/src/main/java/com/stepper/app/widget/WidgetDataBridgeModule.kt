package com.stepper.app.widget

import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

/**
 * Bridges the RN-side widget sync service (src/services/widgets) to the native Android
 * home-screen widget. Exposed to JS as `NativeModules.StepperWidgetBridge` so the shared
 * TypeScript wrapper can call the same module name on both platforms.
 *
 * Storage contract: writes the raw JSON string (matching the `WidgetSnapshot` shape defined in
 * src/services/widgets/types.ts) into the SharedPreferences file "group.com.stepper.app.widgetdata"
 * under key "widgetSnapshot". StepperWidgetProvider reads from the exact same location.
 */
class WidgetDataBridgeModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

  companion object {
    const val PREFS_NAME = "group.com.stepper.app.widgetdata"
    const val PREFS_KEY_SNAPSHOT = "widgetSnapshot"
  }

  override fun getName(): String = "StepperWidgetBridge"

  @ReactMethod
  fun updateSnapshot(snapshotJson: String, promise: Promise) {
    try {
      val context = reactApplicationContext

      val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      prefs.edit().putString(PREFS_KEY_SNAPSHOT, snapshotJson).apply()

      requestWidgetRefresh(context)

      promise.resolve(true)
    } catch (error: Exception) {
      // Widget sync must never be able to crash the host app: catch broadly and reject
      // with a clear error code instead of letting anything propagate.
      promise.reject("WIDGET_UPDATE_FAILED", "Failed to update widget snapshot: ${error.message}", error)
    }
  }

  /**
   * Wakes any currently-placed StepperWidgetProvider instances so they redraw immediately
   * with the freshly written snapshot, instead of waiting on the periodic safety-net update.
   */
  private fun requestWidgetRefresh(context: Context) {
    val appWidgetManager = AppWidgetManager.getInstance(context)
    val componentName = ComponentName(context, StepperWidgetProvider::class.java)
    val appWidgetIds = appWidgetManager.getAppWidgetIds(componentName)

    if (appWidgetIds.isNotEmpty()) {
      val updateIntent = Intent(context, StepperWidgetProvider::class.java).apply {
        action = AppWidgetManager.ACTION_APPWIDGET_UPDATE
        putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, appWidgetIds)
      }
      context.sendBroadcast(updateIntent)
    }
  }
}
