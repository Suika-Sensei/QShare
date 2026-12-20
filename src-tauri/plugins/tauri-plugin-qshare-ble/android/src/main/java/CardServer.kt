package app.qshare.ble

import android.annotation.SuppressLint
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothGatt
import android.bluetooth.BluetoothGattCharacteristic
import android.bluetooth.BluetoothGattServer
import android.bluetooth.BluetoothGattServerCallback
import android.bluetooth.BluetoothGattService
import android.bluetooth.BluetoothManager
import android.bluetooth.le.AdvertiseCallback
import android.bluetooth.le.AdvertiseData
import android.bluetooth.le.AdvertiseSettings
import android.content.Context
import android.os.ParcelUuid
import java.util.UUID

/**
 * The side that shows a card: it advertises the QShare service so phones
 * nearby can see it, and serves the card to whoever asks.
 *
 * The card is longer than one Bluetooth packet, so it is handed over in
 * pieces: the asking phone writes the number of the piece it wants, then
 * reads it. The first piece is preceded by the number of pieces.
 */
@SuppressLint("MissingPermission")
class CardServer(private val context: Context) {

  private var server: BluetoothGattServer? = null
  private var advertiser: AdvertiseCallback? = null
  private var card: ByteArray = ByteArray(0)

  /** Which piece each asking phone wants next, by its address */
  private val wanted = mutableMapOf<String, Int>()

  var onTaken: ((String) -> Unit)? = null

  val advertising: Boolean
    get() = advertiser != null

  fun start(name: String, payload: ByteArray): String? {
    stop()
    card = payload
    val manager = context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
      ?: return "no bluetooth"
    val adapter = manager.adapter ?: return "no bluetooth"
    if (!adapter.isEnabled) return "bluetooth is off"
    val le = adapter.bluetoothLeAdvertiser ?: return "this phone cannot advertise"

    val gatt = manager.openGattServer(context, callback) ?: return "no gatt server"
    val service = BluetoothGattService(SERVICE, BluetoothGattService.SERVICE_TYPE_PRIMARY)
    service.addCharacteristic(
      BluetoothGattCharacteristic(
        CARD,
        BluetoothGattCharacteristic.PROPERTY_READ or BluetoothGattCharacteristic.PROPERTY_WRITE,
        BluetoothGattCharacteristic.PERMISSION_READ or BluetoothGattCharacteristic.PERMISSION_WRITE,
      )
    )
    gatt.addService(service)
    server = gatt

    val settings = AdvertiseSettings.Builder()
      .setAdvertiseMode(AdvertiseSettings.ADVERTISE_MODE_LOW_LATENCY)
      .setTxPowerLevel(AdvertiseSettings.ADVERTISE_TX_POWER_HIGH)
      .setConnectable(true)
      .setTimeout(0)
      .build()
    // the name goes in its own packet: a short name plus the service id
    // does not always fit in the 31 bytes of the first one
    val data = AdvertiseData.Builder()
      .addServiceUuid(ParcelUuid(SERVICE))
      .setIncludeDeviceName(false)
      .build()
    val scanResponse = AdvertiseData.Builder()
      .addServiceData(ParcelUuid(SERVICE), name.take(20).toByteArray(Charsets.UTF_8))
      .build()

    val cb = object : AdvertiseCallback() {
      override fun onStartFailure(errorCode: Int) {
        advertiser = null
      }
    }
    le.startAdvertising(settings, data, scanResponse, cb)
    advertiser = cb
    return null
  }

  fun stop() {
    val manager = context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
    advertiser?.let { manager?.adapter?.bluetoothLeAdvertiser?.stopAdvertising(it) }
    advertiser = null
    server?.close()
    server = null
    wanted.clear()
    card = ByteArray(0)
  }

  private val callback = object : BluetoothGattServerCallback() {
    override fun onCharacteristicWriteRequest(
      device: BluetoothDevice,
      requestId: Int,
      characteristic: BluetoothGattCharacteristic,
      preparedWrite: Boolean,
      responseNeeded: Boolean,
      offset: Int,
      value: ByteArray?,
    ) {
      // the only thing anybody writes is which piece they want next
      val index = value?.takeIf { it.size >= 2 }
        ?.let { ((it[0].toInt() and 0xFF) shl 8) or (it[1].toInt() and 0xFF) } ?: 0
      wanted[device.address] = index
      if (responseNeeded) {
        server?.sendResponse(device, requestId, BluetoothGatt.GATT_SUCCESS, 0, null)
      }
    }

    override fun onCharacteristicReadRequest(
      device: BluetoothDevice,
      requestId: Int,
      offset: Int,
      characteristic: BluetoothGattCharacteristic,
    ) {
      val index = wanted[device.address] ?: 0
      val piece = pieceOf(index)
      val from = minOf(offset, piece.size)
      server?.sendResponse(
        device,
        requestId,
        BluetoothGatt.GATT_SUCCESS,
        offset,
        piece.copyOfRange(from, piece.size),
      )
      if (index == pieces() - 1) onTaken?.invoke(device.address)
    }
  }

  private fun pieces() = maxOf(1, (card.size + PIECE - 1) / PIECE)

  /** Piece `index`, the first one preceded by how many there are */
  private fun pieceOf(index: Int): ByteArray {
    val total = pieces()
    if (index >= total) return ByteArray(0)
    val start = index * PIECE
    val body = card.copyOfRange(start, minOf(start + PIECE, card.size))
    return if (index == 0) {
      byteArrayOf((total ushr 8).toByte(), total.toByte()) + body
    } else {
      body
    }
  }

  companion object {
    /** QShare's own service and the one thing in it */
    val SERVICE: UUID = UUID.fromString("00007148-0000-1000-8000-00805f9b34fb")
    val CARD: UUID = UUID.fromString("00007149-0000-1000-8000-00805f9b34fb")

    /** Bytes per piece: fits a connection that never agreed a larger MTU */
    const val PIECE = 400
  }
}
