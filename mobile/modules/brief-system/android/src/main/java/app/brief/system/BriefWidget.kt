package app.brief.system

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.view.View
import android.widget.RemoteViews
import org.json.JSONArray

class BriefWidget : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) { ids.forEach { update(context, manager, it) } }
  override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, options: Bundle) { update(context, manager, id) }
  companion object {
    fun updateAll(context: Context) {
      val manager = AppWidgetManager.getInstance(context)
      manager.getAppWidgetIds(ComponentName(context, BriefWidget::class.java)).forEach { update(context, manager, it) }
    }
    private fun open(context: Context, uri: String, request: Int): PendingIntent {
      val launch = context.packageManager.getLaunchIntentForPackage(context.packageName)!!.apply { action = Intent.ACTION_VIEW; data = Uri.parse(uri); flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP }
      return PendingIntent.getActivity(context, request, launch, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }
    fun update(context: Context, manager: AppWidgetManager, id: Int) {
      val prefs = context.getSharedPreferences("brief-system", Context.MODE_PRIVATE)
      val views = RemoteViews(context.packageName, R.layout.brief_widget)
      val medium = manager.getAppWidgetOptions(id).getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT) > 80
      views.setViewVisibility(R.id.brief_widget_details, if (medium) View.VISIBLE else View.GONE)
      views.setTextViewText(R.id.brief_widget_counts, "${prefs.getInt("waiting", 0)} needs you · ${prefs.getInt("unfiled", 0)} to brief")
      val titles = JSONArray(prefs.getString("titles", "[]"))
      views.setTextViewText(R.id.brief_widget_lately, (0 until minOf(3, titles.length())).joinToString("\n") { titles.optString(it) })
      val age = (System.currentTimeMillis() - prefs.getLong("syncedAt", 0)) / 60000
      views.setTextViewText(R.id.brief_widget_age, if (age > 5) "last synced ${age}m ago" else "")
      views.setOnClickPendingIntent(R.id.brief_widget_capture, open(context, "brief://capture", id))
      val question = prefs.getString("questionId", "")
      views.setOnClickPendingIntent(R.id.brief_widget_counts, open(context, if (question.isNullOrEmpty()) "brief://inbox" else "brief://question/$question", id + 100000))
      manager.updateAppWidget(id, views)
    }
  }
}
