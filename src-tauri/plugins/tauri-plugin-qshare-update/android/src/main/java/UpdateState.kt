package app.qshare.update

import android.content.Context
import android.os.Build

/**
 * The little the updater has to remember between runs: whether the
 * subscription is on, how often it looks, which version it has already
 * announced, and the words to put in that notification (they come from
 * the app, which is the side that knows the person's language).
 */
object UpdateState {
  private const val FILE = "qshare-update"

  private fun prefs(context: Context) =
    context.getSharedPreferences(FILE, Context.MODE_PRIVATE)

  fun subscribed(context: Context): Boolean =
    prefs(context).getBoolean("subscribed", false)

  fun everyHours(context: Context): Long =
    prefs(context).getLong("hours", 12)

  fun setSubscription(context: Context, on: Boolean, hours: Long) {
    prefs(context).edit()
      .putBoolean("subscribed", on)
      .putLong("hours", hours)
      .apply()
  }

  fun announced(context: Context): Long = prefs(context).getLong("announced", 0)

  fun setAnnounced(context: Context, code: Long) {
    prefs(context).edit().putLong("announced", code).apply()
  }

  fun setNotificationWords(context: Context, title: String, text: String) {
    prefs(context).edit().putString("title", title).putString("text", text).apply()
  }

  fun notificationTitle(context: Context): String =
    prefs(context).getString("title", null) ?: "QShare {version} is out"

  fun notificationText(context: Context): String =
    prefs(context).getString("text", null) ?: "Open the app to install it"

  /** What is installed right now */
  fun installedCode(context: Context): Long = try {
    val info = context.packageManager.getPackageInfo(context.packageName, 0)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) info.longVersionCode
    else @Suppress("DEPRECATION") info.versionCode.toLong()
  } catch (error: Throwable) {
    0
  }

  fun installedName(context: Context): String = try {
    context.packageManager.getPackageInfo(context.packageName, 0).versionName ?: ""
  } catch (error: Throwable) {
    ""
  }
}
