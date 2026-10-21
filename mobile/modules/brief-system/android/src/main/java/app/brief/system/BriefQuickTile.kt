package app.brief.system

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.service.quicksettings.Tile
import android.service.quicksettings.TileService

class BriefQuickTile : TileService() {
  override fun onStartListening() {
    val waiting = getSharedPreferences("brief-system", Context.MODE_PRIVATE).getInt("waiting", 0)
    qsTile?.apply { state = Tile.STATE_ACTIVE; label = "dump · brief"; if (Build.VERSION.SDK_INT >= 29) subtitle = if (waiting > 0) "$waiting needs you" else ""; updateTile() }
  }
  override fun onClick() {
    val launch = packageManager.getLaunchIntentForPackage(packageName)!!.apply { action = Intent.ACTION_VIEW; data = Uri.parse("brief://capture"); flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP }
    if (Build.VERSION.SDK_INT >= 34) startActivityAndCollapse(PendingIntent.getActivity(this, 0, launch, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
    else { @Suppress("DEPRECATION") startActivityAndCollapse(launch) }
  }
}
