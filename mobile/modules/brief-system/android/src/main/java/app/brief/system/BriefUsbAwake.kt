package app.brief.system

import android.app.Activity
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.Handler
import android.os.Looper
import android.view.WindowManager
import androidx.core.content.ContextCompat

internal class BriefUsbAwake(
  private val context: Context,
  private val activity: () -> Activity?,
  private val changed: (Map<String, Boolean>) -> Unit
) {
  private val usbStateAction = "android.hardware.usb.action.USB_STATE"
  private val prefs = context.getSharedPreferences("brief-system", Context.MODE_PRIVATE)
  private val main = Handler(Looper.getMainLooper())
  private var enabled = prefs.getBoolean("usbAwakeEnabled", false)
  private var usb = false
  private var foreground = true
  private var closed = false
  private val receiver = object : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
      usb = intent.getBooleanExtra("connected", false)
      update()
    }
  }

  init {
    // Charging classification can be AC even with a live USB data connection.
    val sticky = ContextCompat.registerReceiver(context, receiver, IntentFilter(usbStateAction), ContextCompat.RECEIVER_NOT_EXPORTED)
    usb = sticky?.getBooleanExtra("connected", false) ?: false
    update()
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
