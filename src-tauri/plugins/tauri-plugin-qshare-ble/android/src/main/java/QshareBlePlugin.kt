package app.qshare.ble

import android.Manifest
import android.app.Activity
import android.bluetooth.BluetoothManager
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.Permission
import app.tauri.annotation.PermissionCallback
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.JSArray
import app.tauri.plugin.JSObject
import app.tauri.plugin.Plugin

@InvokeArg
class AdvertiseArgs {
  lateinit var payload: String
  var name: String = "QShare"
}

@InvokeArg
class FetchArgs {
  lateinit var address: String
}

private const val NEARBY = "nearby"

/**
 * Showing the card over Bluetooth, and finding the phones nearby showing
 * theirs. Everything that touches the radio lives in CardServer and
 * CardClient; this only hands things to and from the web part.
 */
@TauriPlugin(
  permissions = [
    Permission(
      strings = [
        Manifest.permission.BLUETOOTH_ADVERTISE,
        Manifest.permission.BLUETOOTH_SCAN,
        Manifest.permission.BLUETOOTH_CONNECT,
      ],
      alias = NEARBY,
    )
  ]
)
class QshareBlePlugin(private val activity: Activity) : Plugin(activity) {

  private val server by lazy { CardServer(activity.applicationContext) }
  private val client by lazy { CardClient(activity.applicationContext) }

  override fun load(webView: android.webkit.WebView) {
    super.load(webView)
    server.onTaken = { trigger("taken", JSObject()) }
    client.onFound = { address, name, rssi ->
      val found = JSObject()
      found.put("address", address)
      found.put("name", name)
      found.put("rssi", rssi)
      trigger("found", found)
    }
  }

  /** What this phone can do, and whether it is allowed to */
  @Command
  fun status(invoke: Invoke) {
    val manager = activity.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
    val adapter = manager?.adapter
    val result = JSObject()
    result.put(
      "supported",
      adapter != null &&
        activity.packageManager.hasSystemFeature(PackageManager.FEATURE_BLUETOOTH_LE),
    )
    result.put("enabled", adapter?.isEnabled == true)
    result.put("canAdvertise", adapter?.bluetoothLeAdvertiser != null)
    result.put("granted", granted())
    result.put("advertising", server.advertising)
    result.put("scanning", client.scanning)
    invoke.resolve(result)
  }

  @Command
  override fun requestPermissions(invoke: Invoke) {
    if (granted()) return invoke.resolve(JSObject().apply { put("granted", true) })
    requestPermissionForAlias(NEARBY, invoke, "permissionResult")
  }

  @PermissionCallback
  fun permissionResult(invoke: Invoke) {
    invoke.resolve(JSObject().apply { put("granted", granted()) })
  }

  @Command
  fun advertise(invoke: Invoke) {
    val args = invoke.parseArgs(AdvertiseArgs::class.java)
    if (!granted()) return invoke.reject("not allowed")
    val failed = server.start(args.name, args.payload.toByteArray(Charsets.UTF_8))
    if (failed != null) invoke.reject(failed) else invoke.resolve()
  }

  @Command
  fun stopAdvertising(invoke: Invoke) {
    server.stop()
    invoke.resolve()
  }

  @Command
  fun scan(invoke: Invoke) {
    if (!granted()) return invoke.reject("not allowed")
    val failed = client.startScan()
    if (failed != null) invoke.reject(failed) else invoke.resolve()
  }

  @Command
  fun stopScan(invoke: Invoke) {
    client.stopScan()
    invoke.resolve()
  }

  /** Pulls the card off the phone chosen from the list */
  @Command
  fun fetch(invoke: Invoke) {
    val args = invoke.parseArgs(FetchArgs::class.java)
    if (!granted()) return invoke.reject("not allowed")
    client.fetch(args.address) { card, error ->
      if (card == null) invoke.reject(error ?: "could not read the card")
      else invoke.resolve(JSObject().apply { put("payload", card) })
    }
  }

  /** Before Android 12 the old permissions covered all of this */
  private fun granted(): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return true
    return listOf(
      Manifest.permission.BLUETOOTH_ADVERTISE,
      Manifest.permission.BLUETOOTH_SCAN,
      Manifest.permission.BLUETOOTH_CONNECT,
    ).all {
      activity.checkSelfPermission(it) == PackageManager.PERMISSION_GRANTED
    }
  }
}
