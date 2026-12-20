package app.qshare.update

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInstaller

/**
 * What Android made of the install session. The interesting one is
 * STATUS_PENDING_USER_ACTION: the system asks for confirmation and hands
 * back the dialog to start.
 */
class InstallReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val status = intent.getIntExtra(
      PackageInstaller.EXTRA_STATUS,
      PackageInstaller.STATUS_FAILURE,
    )
    val message = intent.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE)

    if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
      val confirm = if (android.os.Build.VERSION.SDK_INT >= 33) {
        intent.getParcelableExtra(Intent.EXTRA_INTENT, Intent::class.java)
      } else {
        @Suppress("DEPRECATION")
        intent.getParcelableExtra<Intent>(Intent.EXTRA_INTENT)
      }
      confirm?.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      confirm?.let { context.startActivity(it) }
      report("pending", message)
      return
    }

    when (status) {
      PackageInstaller.STATUS_SUCCESS -> report("installed", null)
      PackageInstaller.STATUS_FAILURE_ABORTED -> report("cancelled", message)
      else -> report("failed", message)
    }
  }

  private fun report(state: String, message: String?) {
    UpdateInstaller.lastStatus = state
    UpdateInstaller.onStatus?.invoke(state, message)
  }
}
