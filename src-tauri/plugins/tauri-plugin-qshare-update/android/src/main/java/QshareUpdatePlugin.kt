package app.qshare.update

import android.app.Activity
import android.webkit.WebView
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.JSObject
import app.tauri.plugin.Plugin
import java.util.concurrent.Executors

@InvokeArg
class CheckArgs {
  /** Which language the release notes should be in */
  var language: String? = null
}

@InvokeArg
class SubscribeArgs {
  /** 0: as often as UPDATE_EVERY_HOURS in .env says */
  var hours: Long = 0
  /** Words for the notification; "{version}" is replaced by the new version */
  var title: String? = null
  var text: String? = null
}

/**
 * Updating the app from the website.
 *
 * The page may ask for a check, start a download and ask to install, and
 * it may turn the background subscription on and off. It may not say
 * where to download from or whose signature counts - that is in
 * [UpdateSource], compiled into the app.
 */
@TauriPlugin
class QshareUpdatePlugin(private val activity: Activity) : Plugin(activity) {

  private val work = Executors.newSingleThreadExecutor()
  private var latest: Release? = null

  override fun load(webView: WebView) {
    super.load(webView)
    UpdateInstaller.onStatus = { state, message ->
      val event = JSObject()
      event.put("state", state)
      event.put("message", message ?: "")
      trigger("install", event)
    }
  }

  /** What is installed, and whether this phone may install anything at all */
  @Command
  fun current(invoke: Invoke) {
    val result = JSObject()
    result.put("version", UpdateState.installedName(activity))
    result.put("versionCode", UpdateState.installedCode(activity))
    result.put("canInstall", UpdateInstaller.allowed(activity))
    result.put("lastInstall", UpdateInstaller.lastStatus ?: "")
    // false when this build carries no update source at all (.env)
    result.put("configured", UpdateSource.configured)
    invoke.resolve(result)
  }

  /** Asks the site. Resolves with `available: false` when there is nothing new */
  @Command
  fun check(invoke: Invoke) {
    val args = invoke.parseArgs(CheckArgs::class.java)
    work.execute {
      val release = UpdateManifest.fetch(args.language ?: "en")
      val result = JSObject()
      if (release == null) {
        // no manifest, or one that is not ours: say nothing is on offer
        result.put("available", false)
        result.put("reachable", false)
        invoke.resolve(result)
        return@execute
      }
      latest = release
      val newer = release.versionCode > UpdateState.installedCode(activity)
      result.put("reachable", true)
      result.put("available", newer)
      result.put("version", release.version)
      result.put("versionCode", release.versionCode)
      result.put("notes", release.notes)
      result.put("size", release.size)
      result.put("ready", UpdateDownloader.ready(activity, release) != null)
      invoke.resolve(result)
    }
  }

  /** Downloads the APK of the release the last check found */
  @Command
  fun download(invoke: Invoke) {
    val release = latest
    if (release == null) {
      invoke.reject("nothing checked yet")
      return
    }
    work.execute {
      var last = -1
      val file = UpdateDownloader.download(activity, release) { done ->
        // one event per per cent is enough for a progress bar
        val step = (done * 100).toInt()
        if (step != last) {
          last = step
          val event = JSObject()
          event.put("progress", done)
          trigger("download", event)
        }
      }
      file.fold(
        onSuccess = {
          UpdateDownloader.clearOld(activity, it)
          val result = JSObject()
          result.put("ready", true)
          invoke.resolve(result)
        },
        onFailure = { invoke.reject(it.message ?: "download failed") },
      )
    }
  }

  /**
   * Hands the downloaded file to Android. Without permission to install,
   * opens the system page that grants it instead
   */
  @Command
  fun install(invoke: Invoke) {
    val release = latest
    if (release == null) {
      invoke.reject("nothing checked yet")
      return
    }
    if (!UpdateInstaller.allowed(activity)) {
      UpdateInstaller.askForPermission(activity)
      val result = JSObject()
      result.put("asked", true)
      invoke.resolve(result)
      return
    }
    val apk = UpdateDownloader.ready(activity, release)
    if (apk == null) {
      invoke.reject("not downloaded")
      return
    }
    UpdateInstaller.install(activity, apk).fold(
      onSuccess = {
        val result = JSObject()
        result.put("asked", false)
        invoke.resolve(result)
      },
      onFailure = { invoke.reject(it.message ?: "install failed") },
    )
  }

  @Command
  fun cancel(invoke: Invoke) {
    UpdateDownloader.cancel()
    invoke.resolve()
  }

  /** Turns the background check on and sets how often it looks */
  @Command
  fun subscribe(invoke: Invoke) {
    val args = invoke.parseArgs(SubscribeArgs::class.java)
    val hours = if (args.hours > 0) args.hours else UpdateSource.EVERY_HOURS
    UpdateState.setSubscription(activity, true, hours)
    UpdateState.setNotificationWords(
      activity,
      args.title ?: "QShare {version} is out",
      args.text ?: "Open the app to install it",
    )
    UpdateWorker.subscribe(activity, hours)
    invoke.resolve()
  }

  @Command
  fun unsubscribe(invoke: Invoke) {
    UpdateState.setSubscription(activity, false, UpdateState.everyHours(activity))
    UpdateWorker.unsubscribe(activity)
    invoke.resolve()
  }

  @Command
  fun subscription(invoke: Invoke) {
    val result = JSObject()
    result.put("on", UpdateState.subscribed(activity))
    result.put("hours", UpdateState.everyHours(activity))
    invoke.resolve(result)
  }
}
