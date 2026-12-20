package app.qshare.update

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.work.Constraints
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.Worker
import androidx.work.WorkerParameters
import java.util.concurrent.TimeUnit

/**
 * The subscription: every so often, on a connection the phone is happy
 * with, ask the site what the newest build is and say so once if it is
 * newer than what is installed. Nothing is downloaded or installed
 * behind the person's back - they open the app and decide.
 */
class UpdateWorker(context: Context, params: WorkerParameters) : Worker(context, params) {

  override fun doWork(): Result {
    val context = applicationContext
    val release = UpdateManifest.fetch(language(context)) ?: return Result.success()
    if (release.versionCode <= UpdateState.installedCode(context)) return Result.success()
    if (release.minSdk > Build.VERSION.SDK_INT) return Result.success()
    // the same version is not announced twice
    if (UpdateState.announced(context) == release.versionCode) return Result.success()

    notify(context, release)
    UpdateState.setAnnounced(context, release.versionCode)
    return Result.success()
  }

  private fun language(context: Context): String =
    context.resources.configuration.locales[0]?.language ?: "en"

  private fun notify(context: Context, release: Release) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
      context.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) !=
      PackageManager.PERMISSION_GRANTED
    ) return

    val manager = context.getSystemService(NotificationManager::class.java)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      manager.createNotificationChannel(
        NotificationChannel(CHANNEL, "Updates", NotificationManager.IMPORTANCE_DEFAULT)
      )
    }

    val open = context.packageManager.getLaunchIntentForPackage(context.packageName)
    val flags = PendingIntent.FLAG_UPDATE_CURRENT or
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) PendingIntent.FLAG_IMMUTABLE else 0
    val pending = PendingIntent.getActivity(context, 0, open, flags)

    val icon = context.applicationInfo.icon
    val title = UpdateState.notificationTitle(context)
      .replace("{version}", release.version)
    val text = release.notes.ifBlank { UpdateState.notificationText(context) }

    NotificationManagerCompat.from(context).notify(
      NOTIFICATION_ID,
      NotificationCompat.Builder(context, CHANNEL)
        .setSmallIcon(icon)
        .setContentTitle(title)
        .setContentText(text)
        .setStyle(NotificationCompat.BigTextStyle().bigText(text))
        .setContentIntent(pending)
        .setAutoCancel(true)
        .build(),
    )
  }

  companion object {
    private const val CHANNEL = "qshare-updates"
    private const val NOTIFICATION_ID = 7301
    private const val WORK = "qshare-update-check"

    /** Starts (or re-times) the background check */
    fun subscribe(context: Context, hours: Long) {
      val every = hours.coerceIn(1, 24 * 7)
      val work = PeriodicWorkRequestBuilder<UpdateWorker>(every, TimeUnit.HOURS)
        .setConstraints(
          Constraints.Builder()
            .setRequiredNetworkType(NetworkType.CONNECTED)
            .build()
        )
        .build()
      WorkManager.getInstance(context).enqueueUniquePeriodicWork(
        WORK,
        ExistingPeriodicWorkPolicy.UPDATE,
        work,
      )
    }

    fun unsubscribe(context: Context) {
      WorkManager.getInstance(context).cancelUniqueWork(WORK)
      NotificationManagerCompat.from(context).cancel(NOTIFICATION_ID)
    }
  }
}
