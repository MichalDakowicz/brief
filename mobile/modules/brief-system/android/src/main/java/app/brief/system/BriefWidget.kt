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
      val medium = manager.getAppWidgetOptions(id).getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT) > 80
      val views = RemoteViews(context.packageName, if (medium) R.layout.brief_widget_medium else R.layout.brief_widget)
      val signedIn = prefs.getBoolean("signedIn", false)
      val waiting = prefs.getInt("waiting", 0)
      views.setTextViewText(R.id.brief_widget_prompt, if (signedIn) "what just hit you?" else "sign in to brief")
      views.setOnClickPendingIntent(R.id.brief_widget_capture, open(context, "brief://capture", id))
      if (medium) {
        views.setTextViewText(R.id.brief_widget_counts, if (!signedIn) "" else if (waiting > 0) "$waiting needs you" else "all clear")
        views.setTextColor(R.id.brief_widget_counts, if (waiting > 0) 0xFFFBBF24.toInt() else 0xFF9B9FA6.toInt())
        views.setViewVisibility(R.id.brief_widget_details, if (signedIn && waiting > 0) View.VISIBLE else View.GONE)
        views.setTextViewText(R.id.brief_widget_question, prefs.getString("questionTitle", ""))
        views.setTextViewText(R.id.brief_widget_project, prefs.getString("questionProject", ""))
        views.setTextViewText(R.id.brief_widget_unfiled, if (signedIn) "to brief  ${prefs.getInt("unfiled", 0)}" else "your widget fills in once you're in")
        val syncedAt = prefs.getLong("syncedAt", 0)
        val age = (System.currentTimeMillis() - syncedAt) / 60000
        views.setTextViewText(R.id.brief_widget_age, if (signedIn && syncedAt > 0 && age > 5) "as of ${age}m ago" else "")
        val question = prefs.getString("questionId", "")
        val questionLink = open(context, if (question.isNullOrEmpty()) "brief://inbox" else "brief://question/$question", id + 100000)
        views.setOnClickPendingIntent(R.id.brief_widget_counts, questionLink)
        views.setOnClickPendingIntent(R.id.brief_widget_details, questionLink)
        views.setOnClickPendingIntent(R.id.brief_widget_unfiled, open(context, "brief://inbox", id + 200000))
      }
      manager.updateAppWidget(id, views)
    }
  }
}
