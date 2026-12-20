package app.qshare.nfc

/**
 * The link the phone is handing out at the moment, as the bytes a reader
 * expects: two bytes of length, then one NDEF URI record.
 *
 * The plugin writes it, the host service reads it; they are separate
 * processes' worth of lifetime, so it lives here, in neither.
 */
object NdefPayload {
  @Volatile
  private var file: ByteArray = empty()

  /** Called after a reader has taken the card, for the UI to celebrate */
  @Volatile
  var onHandedOver: (() -> Unit)? = null

  @Synchronized
  fun set(url: String) {
    file = encode(url)
  }

  @Synchronized
  fun clear() {
    file = empty()
  }

  fun file(): ByteArray = file

  fun handedOver() {
    onHandedOver?.invoke()
  }

  /** A tag with nothing on it: an empty message of length zero */
  private fun empty() = byteArrayOf(0x00, 0x00)

  /**
   * One URI record. "https://" and "http://" have numbers of their own in
   * the format, which keeps the common case a few bytes shorter
   */
  private fun encode(url: String): ByteArray {
    val prefixes = listOf("https://www." to 0x01, "http://www." to 0x02, "https://" to 0x04, "http://" to 0x03)
    val found = prefixes.firstOrNull { url.startsWith(it.first) }
    val code = found?.second ?: 0x00
    val rest = found?.let { url.removePrefix(it.first) } ?: url
    val text = rest.toByteArray(Charsets.UTF_8)
    val payload = byteArrayOf(code.toByte()) + text

    val header = if (payload.size < 256) {
      // short record: message begin + end, well known type, one length byte
      byteArrayOf(0xD1.toByte(), 0x01, payload.size.toByte(), 0x55)
    } else {
      val len = payload.size
      byteArrayOf(
        0xC1.toByte(), 0x01,
        (len ushr 24).toByte(), (len ushr 16).toByte(), (len ushr 8).toByte(), len.toByte(),
        0x55,
      )
    }
    val message = header + payload
    return byteArrayOf((message.size ushr 8).toByte(), message.size.toByte()) + message
  }
}
