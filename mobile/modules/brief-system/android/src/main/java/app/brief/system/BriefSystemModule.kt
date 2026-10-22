package app.brief.system

import android.app.StatusBarManager
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.graphics.drawable.Icon
import android.os.Build
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.functions.Queues
import org.json.JSONArray
import org.json.JSONObject
import java.security.MessageDigest

class BriefSystemModule : Module() {
  private val context: Context get() = requireNotNull(appContext.reactContext)

  override fun definition() = ModuleDefinition {
    Name("BriefSystem")
    View(BriefCaptureView::class) {
      Events("onEdit", "onSelection")
      Prop("document") { view: BriefCaptureView, document: Map<String, Any?> -> view.setDocument(document) }
      Prop("raw") { view: BriefCaptureView, raw: Boolean -> view.setRaw(raw) }
      Prop("editable") { view: BriefCaptureView, editable: Boolean -> view.setEditable(editable) }
      Prop("textScale") { view: BriefCaptureView, scale: Double -> view.setTextScale(scale.toFloat()) }
      AsyncFunction("focusEditor") { view: BriefCaptureView -> view.focusEditor() }.runOnQueue(Queues.MAIN)
    }
    OnCreate {
      val prefs = context.getSharedPreferences("brief-system", Context.MODE_PRIVATE)
      val previous = Thread.getDefaultUncaughtExceptionHandler()
      Thread.setDefaultUncaughtExceptionHandler { thread, error ->
        try {
          val stack = error.stackTraceToString().take(30000)
          val signature = MessageDigest.getInstance("SHA-256").digest(stack.toByteArray()).joinToString("") { "%02x".format(it) }
          val old = prefs.getString("crash", null)?.let { JSONObject(it) }
          val count = if (old?.optString("signature") == signature) old.optInt("count", 1) + 1 else 1
          prefs.edit().putString("crash", JSONObject().put("signature", signature).put("count", count).put("stack", stack).put("at", System.currentTimeMillis()).toString()).commit()
        } finally {
          previous?.uncaughtException(thread, error)
        }
      }
    }
    AsyncFunction("updateWidget") { snapshot: Map<String, Any?> ->
      context.getSharedPreferences("brief-system", Context.MODE_PRIVATE).edit()
        .putInt("unfiled", (snapshot["unfiled"] as? Number)?.toInt() ?: 0)
        .putInt("waiting", (snapshot["waiting"] as? Number)?.toInt() ?: 0)
        .putString("titles", JSONArray(snapshot["titles"] as? List<*> ?: emptyList<String>()).toString())
        .putString("questionId", snapshot["questionId"] as? String ?: "")
        .putBoolean("signedIn", snapshot["signedIn"] as? Boolean ?: false)
        .putString("questionTitle", snapshot["questionTitle"] as? String ?: "")
        .putString("questionProject", snapshot["questionProject"] as? String ?: "")
        .putLong("syncedAt", (snapshot["syncedAt"] as? Number)?.toLong() ?: 0).apply()
      BriefWidget.updateAll(context)
    }
    AsyncFunction("pinWidget") {
      val manager = AppWidgetManager.getInstance(context)
      if (Build.VERSION.SDK_INT >= 26 && manager.isRequestPinAppWidgetSupported) {
        manager.requestPinAppWidget(ComponentName(context, BriefWidget::class.java), null, null)
      } else false
    }
    AsyncFunction("addQuickTile") {
      val activity = appContext.currentActivity
      if (Build.VERSION.SDK_INT >= 33 && activity != null) {
        activity.getSystemService(StatusBarManager::class.java).requestAddTileService(
          ComponentName(context, BriefQuickTile::class.java), "dump · brief", Icon.createWithResource(context, R.drawable.brief_mark), activity.mainExecutor
        ) { }
        true
      } else false
    }
    AsyncFunction("readCrash") { context.getSharedPreferences("brief-system", Context.MODE_PRIVATE).getString("crash", null) }
    AsyncFunction("clearCrash") {
      val prefs = context.getSharedPreferences("brief-system", Context.MODE_PRIVATE)
      prefs.getString("crash", null)?.let { raw ->
        val crash = JSONObject(raw); crash.put("filedCount", crash.optInt("count", 1))
        prefs.edit().putString("crash", crash.toString()).apply()
      }
    }
  }
}
