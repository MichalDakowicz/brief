package app.brief.system

import android.app.Activity
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.BatteryManager
import android.os.Handler
import android.os.Looper
import android.view.WindowManager
import androidx.core.content.ContextCompat

internal class BriefUsbAwake(
  private val context: Context,
  private val activity: () -> Activity?,
  private val changed: (Map<String, Boolean>) -> Unit
) {
  private val prefs = context.getSharedPreferences("brief-system", Context.MODE_PRIVATE)
  private val main = Handler(Looper.getMainLooper())
  private var enabled = prefs.getBoolean("usbAwakeEnabled", false)
  private var usb = false
  private var foreground = true
  private var closed = false
  private val receiver = object : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
      usb = (intent.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0) and BatteryManager.BATTERY_PLUGGED_USB) != 0
      update()
    }
  }

  init {
    ContextCompat.registerReceiver(context, receiver, IntentFilter(Intent.ACTION_BATTERY_CHANGED), ContextCompat.RECEIVER_NOT_EXPORTED)
  }

  fun state() = mapOf("enabled" to enabled, "usbConnected" to usb, "active" to (enabled && usb && foreground && !closed))

  fun setEnabled(value: Boolean): Map<String, Boolean> {
    enabled = value
    prefs.edit().putBoolean("usbAwakeEnabled", value).apply()
    update()
    return state()
  }

  fun setForeground(value: Boolean) { foreground = value; update() }

  private fun update() {
    main.post {
      val active = enabled && usb && foreground && !closed
      activity()?.window?.let { window ->
        if (active) window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        else window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
      }
      if (!closed) changed(state())
    }
  }

  fun close() {
    closed = true
    context.unregisterReceiver(receiver)
    update()
  }
}
