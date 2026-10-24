package app.brief.system

import android.content.Context
import android.content.pm.ApplicationInfo
import android.os.Build
import org.json.JSONObject
import java.security.MessageDigest

object BriefCrashRecorder {
  private var installed = false

  @Suppress("DEPRECATION")
  fun buildContext(context: Context): Map<String, Any> {
    val info = context.packageManager.getPackageInfo(context.packageName, 0)
    val version = info.versionName ?: "unknown"
    val code = if (Build.VERSION.SDK_INT >= 28) info.longVersionCode else info.versionCode.toLong()
    return mapOf("buildId" to "${context.packageName}:$version:$code:${info.lastUpdateTime}", "version" to version, "installedAt" to info.lastUpdateTime)
  }

  @Synchronized
  fun install(context: Context) {
    if (installed) return
    val app = context.applicationContext
    val build = buildContext(app)
    val development = app.applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE != 0
    val prefs = app.getSharedPreferences("brief-system", Context.MODE_PRIVATE)
    val previous = Thread.getDefaultUncaughtExceptionHandler()
    Thread.setDefaultUncaughtExceptionHandler { thread, error ->
      try {
        val stack = error.stackTraceToString().take(30000)
        val signature = MessageDigest.getInstance("SHA-256").digest(stack.toByteArray()).joinToString("") { "%02x".format(it) }
        val old = runCatching { prefs.getString("crash", null)?.let { JSONObject(it) } }.getOrNull()
        val same = old?.optString("signature") == signature && old.optString("buildId") == build["buildId"]
        val count = if (same) old!!.optInt("count", 0) + 1 else 1
        val record = JSONObject().put("signature", signature).put("count", count).put("stack", stack).put("at", System.currentTimeMillis())
          .put("buildId", build["buildId"]).put("version", build["version"]).put("development", development)
          .put("filedCount", if (same) old!!.optInt("filedCount", 0) else 0)
        prefs.edit().putString("crash", record.toString()).commit()
      } catch (_: Exception) {
        // Reporting must never prevent Android's real fatal-error handler from running.
      } finally {
        previous?.uncaughtException(thread, error)
      }
    }
    installed = true
  }
}
