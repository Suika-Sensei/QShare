package app.qshare.nfc

import android.app.Activity
import android.content.pm.PackageManager
import android.nfc.NfcAdapter
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.JSObject
import app.tauri.plugin.Plugin

@InvokeArg
class ShareArgs {
  lateinit var url: String
}

/**
 * Showing the QShare card over NFC. `share` puts the link into the tag the
 * phone pretends to be; `stop` takes it away again. The tap itself needs
 * nothing from the app: the other phone just reads a tag.
 */
@TauriPlugin
class QshareNfcPlugin(private val activity: Activity) : Plugin(activity) {

  override fun load(webView: android.webkit.WebView) {
    super.load(webView)
    // the reader has gone: tell the screen the card was taken
    NdefPayload.onHandedOver = { trigger("handedOver", JSObject()) }
  }

  /** Whether this phone can do it at all, and whether NFC is switched on */
  @Command
  fun status(invoke: Invoke) {
    val adapter = NfcAdapter.getDefaultAdapter(activity)
    val hce = activity.packageManager
      .hasSystemFeature(PackageManager.FEATURE_NFC_HOST_CARD_EMULATION)
    val result = JSObject()
    result.put("supported", adapter != null && hce)
    result.put("enabled", adapter?.isEnabled == true)
    invoke.resolve(result)
  }

  @Command
  fun share(invoke: Invoke) {
    val args = invoke.parseArgs(ShareArgs::class.java)
    NdefPayload.set(args.url)
    invoke.resolve()
  }

  @Command
  fun stop(invoke: Invoke) {
    NdefPayload.clear()
    invoke.resolve()
  }
}
