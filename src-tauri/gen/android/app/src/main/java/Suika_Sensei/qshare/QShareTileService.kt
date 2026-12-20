package Suika_Sensei.qshare

import android.app.PendingIntent
import android.content.Intent
import android.os.Build
import android.service.quicksettings.Tile
import android.service.quicksettings.TileService

/**
 * The QShare tile in the notification shade: one tap and the code is on
 * screen, from anywhere, the lock screen included. See Routes.kt for how
 * the web part is told where to go
 */
class QShareTileService : TileService() {

  override fun onStartListening() {
    super.onStartListening()
    qsTile?.apply {
      state = Tile.STATE_INACTIVE
      label = getString(R.string.tile_label)
      updateTile()
    }
  }

  override fun onClick() {
    super.onClick()
    val open = Intent(this, MainActivity::class.java).apply {
      action = Routes.ACTION_SHARE
      flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP
    }

    // the phone may be locked: let the system ask for the PIN first, then open
    unlockAndRun {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
        // since Android 14 only the PendingIntent form is allowed
        startActivityAndCollapse(
          PendingIntent.getActivity(
            this,
            0,
            open,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
          )
        )
      } else {
        @Suppress("DEPRECATION")
        startActivityAndCollapse(open)
      }
    }
  }
}
