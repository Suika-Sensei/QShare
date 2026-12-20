package app.qshare.ble

import android.annotation.SuppressLint
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothGatt
import android.bluetooth.BluetoothGattCallback
import android.bluetooth.BluetoothGattCharacteristic
import android.bluetooth.BluetoothManager
import android.bluetooth.le.ScanCallback
import android.bluetooth.le.ScanFilter
import android.bluetooth.le.ScanResult
import android.bluetooth.le.ScanSettings
import android.content.Context
import android.os.Handler
import android.os.Looper
import android.os.ParcelUuid

/**
 * The side that looks for cards: it watches for phones showing one, and
 * pulls the card off the one that was chosen, piece by piece
 */
@SuppressLint("MissingPermission")
class CardClient(private val context: Context) {

  private var scanner: ScanCallback? = null
  private val seen = mutableMapOf<String, BluetoothDevice>()

  /** address, name, how strong the signal is */
  var onFound: ((String, String, Int) -> Unit)? = null

  val scanning: Boolean
    get() = scanner != null

  fun startScan(): String? {
    stopScan()
    val manager = context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
      ?: return "no bluetooth"
    val adapter = manager.adapter ?: return "no bluetooth"
    if (!adapter.isEnabled) return "bluetooth is off"
    val le = adapter.bluetoothLeScanner ?: return "this phone cannot scan"

    val cb = object : ScanCallback() {
      override fun onScanResult(callbackType: Int, result: ScanResult) {
        val device = result.device ?: return
        seen[device.address] = device
        val named = result.scanRecord
          ?.getServiceData(ParcelUuid(CardServer.SERVICE))
          ?.toString(Charsets.UTF_8)
        onFound?.invoke(device.address, named ?: "", result.rssi)
      }
    }
    le.startScan(
      listOf(ScanFilter.Builder().setServiceUuid(ParcelUuid(CardServer.SERVICE)).build()),
      ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).build(),
      cb,
    )
    scanner = cb
    return null
  }

  fun stopScan() {
    val manager = context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
    scanner?.let { manager?.adapter?.bluetoothLeScanner?.stopScan(it) }
    scanner = null
  }

  /**
   * Connects to the phone at `address` and reads its card. `done` is
   * called with the card, or with null and why it failed
   */
  fun fetch(address: String, done: (String?, String?) -> Unit) {
    val manager = context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
    val adapter = manager?.adapter ?: return done(null, "no bluetooth")
    val device = seen[address]
      ?: runCatching { adapter.getRemoteDevice(address) }.getOrNull()
      ?: return done(null, "no such phone")

    val buffer = StringBuilder()
    var total = -1
    var index = 0
    var finished = false
    var gattRef: BluetoothGatt? = null

    val handler = Handler(Looper.getMainLooper())
    val give = { card: String?, error: String? ->
      if (!finished) {
        finished = true
        handler.post {
          runCatching { gattRef?.close() }
          done(card, error)
        }
      }
    }
    // a phone that goes away mid-card must not leave the screen waiting
    handler.postDelayed({ give(null, "took too long") }, 20_000)

    val callback = object : BluetoothGattCallback() {
      override fun onConnectionStateChange(gatt: BluetoothGatt, status: Int, newState: Int) {
        if (newState == BluetoothGatt.STATE_CONNECTED) {
          gatt.requestMtu(briefMtu)
        } else if (newState == BluetoothGatt.STATE_DISCONNECTED) {
          give(null, "the phone went away")
        }
      }

      override fun onMtuChanged(gatt: BluetoothGatt, mtu: Int, status: Int) {
        gatt.discoverServices()
      }

      override fun onServicesDiscovered(gatt: BluetoothGatt, status: Int) {
        val card = gatt.getService(CardServer.SERVICE)?.getCharacteristic(CardServer.CARD)
          ?: return give(null, "not a QShare phone")
        ask(gatt, card, 0)
      }

      override fun onCharacteristicWrite(
        gatt: BluetoothGatt,
        characteristic: BluetoothGattCharacteristic,
        status: Int,
      ) {
        gatt.readCharacteristic(characteristic)
      }

      @Deprecated("the newer form is Android 13 and up; this one covers both")
      override fun onCharacteristicRead(
        gatt: BluetoothGatt,
        characteristic: BluetoothGattCharacteristic,
        status: Int,
      ) {
        if (status != BluetoothGatt.GATT_SUCCESS) return give(null, "could not read")
        @Suppress("DEPRECATION")
        var bytes = characteristic.value ?: ByteArray(0)
        if (index == 0) {
          if (bytes.size < 2) return give(null, "nothing to read")
          total = ((bytes[0].toInt() and 0xFF) shl 8) or (bytes[1].toInt() and 0xFF)
          bytes = bytes.copyOfRange(2, bytes.size)
        }
        buffer.append(String(bytes, Charsets.UTF_8))
        index += 1
        if (index >= total) return give(buffer.toString(), null)
        ask(gatt, characteristic, index)
      }

      /** Says which piece is wanted, then reads it */
      private fun ask(gatt: BluetoothGatt, card: BluetoothGattCharacteristic, piece: Int) {
        val want = byteArrayOf((piece ushr 8).toByte(), piece.toByte())
        @Suppress("DEPRECATION")
        run {
          card.value = want
          card.writeType = BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT
          if (!gatt.writeCharacteristic(card)) give(null, "could not ask")
        }
      }
    }

    gattRef = device.connectGatt(context, false, callback)
  }

  private val briefMtu = CardServer.PIECE + 7
}
