package app.qshare.update

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInstaller
import android.os.Build
import java.io.File

/**
 * Handing a downloaded APK to Android's own installer.
 *
 * `PackageInstaller` is used rather than an "open the file" intent: no
 * FileProvider, no world-readable copy of the APK, and Android itself
 * refuses the file unless it is signed with the same key as the app that
 * is already installed. So even a build that somehow got past the
 * manifest signature cannot replace ours.
 */
object InstallReceiverAction {
  const val NAME = "app.qshare.update.INSTALL_STATUS"
}

object UpdateInstaller {

  /** What the last session came to, for the screen to show */
  @Volatile
  var lastStatus: String? = null

  @Volatile
  var onStatus: ((String, String?) -> Unit)? = null

  /** True when this phone lets the app ask to install at all */
  fun allowed(context: Context): Boolean =
    Build.VERSION.SDK_INT < Build.VERSION_CODES.O ||
      context.packageManager.canRequestPackageInstalls()

  /** Opens the system page where that permission is given */
  fun askForPermission(context: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val intent = Intent(android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES)
      .setData(android.net.Uri.parse("package:${context.packageName}"))
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    context.startActivity(intent)
  }

  /**
   * Starts the install. Android shows its own dialog; the person decides.
   * The result arrives at [InstallReceiver]
   */
  fun install(context: Context, apk: File): Result<Unit> = try {
    val installer = context.packageManager.packageInstaller
    val params = PackageInstaller.SessionParams(
      PackageInstaller.SessionParams.MODE_FULL_INSTALL
    )
    params.setAppPackageName(context.packageName)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      params.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_UNSPECIFIED)
    }
    val sessionId = installer.createSession(params)
    installer.openSession(sessionId).use { session ->
      apk.inputStream().use { input ->
        session.openWrite("qshare", 0, apk.length()).use { output ->
          input.copyTo(output, 256 * 1024)
          session.fsync(output)
        }
      }
      val intent = Intent(context, InstallReceiver::class.java)
        .setAction(InstallReceiverAction.NAME)
      val flags = PendingIntent.FLAG_UPDATE_CURRENT or
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) PendingIntent.FLAG_MUTABLE else 0
      val pending = PendingIntent.getBroadcast(context, sessionId, intent, flags)
      session.commit(pending.intentSender)
    }
    Result.success(Unit)
  } catch (error: Throwable) {
    Result.failure(error)
  }
}
