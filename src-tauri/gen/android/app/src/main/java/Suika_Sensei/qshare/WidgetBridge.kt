package Suika_Sensei.qshare

import android.app.StatusBarManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.drawable.Icon
import android.os.Build
import android.util.Base64
import android.webkit.JavascriptInterface
import androidx.core.content.FileProvider
import java.io.File

/** `window.QShareWidget` in the web part, see src/platform/widget.ts */
class WidgetBridge(private val context: Context, private val activity: MainActivity) {
  @JavascriptInterface
  fun update(json: String) {
    try {
      WidgetStore.save(context, json)
    } catch (_: Exception) {
      // a broken message must not crash the app
    }
  }

  /** The profile of the widget the app was opened by, once */
  @JavascriptInterface
  fun takePendingProfile(): String = activity.takePendingProfile() ?: ""

  /** The tab the tile or a launcher shortcut asked for, once */
  @JavascriptInterface
  fun takePendingRoute(): String = activity.takePendingRoute() ?: ""

  /** Whether the phone can be asked to put the tile in the shade itself */
  @JavascriptInterface
  fun canAddTile(): Boolean =
    Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU

  /**
   * Android 13 and up: the system asks "add QShare to Quick Settings?".
   * Below that the tile is there to be dragged in by hand, and Settings
   * only tells people where to find it
   */
  @JavascriptInterface
  fun requestAddTile() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) return
    val manager = context.getSystemService(StatusBarManager::class.java) ?: return
    activity.runOnUiThread {
      try {
        manager.requestAddTileService(
          ComponentName(context, QShareTileService::class.java),
          context.getString(R.string.tile_label),
          Icon.createWithResource(context, R.drawable.ic_tile_qshare),
          { it.run() },
          {},
        )
      } catch (_: Exception) {
        // the maker's shade may refuse: nothing to do about it
      }
    }
  }

  /** The system's "Share" list, see src/platform/files.ts */
  @JavascriptInterface
  fun shareText(text: String) {
    val intent = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text)
    start(Intent.createChooser(intent, null))
  }

  /** A file written by the app, sent on or opened: a contact, a backup */
  @JavascriptInterface
  fun openFile(name: String, mime: String, content: String, share: Boolean) {
    try {
      val dir = File(context.cacheDir, "shared").apply { mkdirs() }
      val file = File(dir, File(name).name)
      file.writeText(content)
      val uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", file)
      val intent = if (share) {
        Intent(Intent.ACTION_SEND).setType(mime).putExtra(Intent.EXTRA_STREAM, uri)
      } else {
        Intent(Intent.ACTION_VIEW).setDataAndType(uri, mime)
      }
      intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
      start(Intent.createChooser(intent, null))
    } catch (_: Exception) {
      // a full disk must not crash the app
    }
  }

  /** A picture or any other file that is not text, handed over as base64 */
  @JavascriptInterface
  fun openBinaryFile(name: String, mime: String, base64: String, share: Boolean) {
    try {
      val dir = File(context.cacheDir, "shared").apply { mkdirs() }
      val file = File(dir, File(name).name)
      file.writeBytes(Base64.decode(base64, Base64.DEFAULT))
      val uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", file)
      val intent = if (share) {
        Intent(Intent.ACTION_SEND).setType(mime).putExtra(Intent.EXTRA_STREAM, uri)
      } else {
        Intent(Intent.ACTION_VIEW).setDataAndType(uri, mime)
      }
      intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
      start(Intent.createChooser(intent, null))
    } catch (_: Exception) {
      // a broken picture or a full disk must not crash the app
    }
  }

  private fun start(intent: Intent) {
    activity.runOnUiThread {
      try {
        activity.startActivity(intent)
      } catch (_: Exception) {
        // no app for it
      }
    }
  }
}
