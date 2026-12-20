package app.qshare.nfc

import android.nfc.cardemulation.HostApduService
import android.os.Bundle

/**
 * The phone as an NDEF tag. While a card is being shown, any reader - the
 * other person's phone, a tag reader - gets the share link out of it and
 * opens it, with no app of its own.
 *
 * Only the handful of commands a type 4 tag has to answer are implemented:
 * select the application, select a file, read from it.
 */
class NdefHostService : HostApduService() {

  /** The file the reader selected last; files are chosen by their id */
  private var selected: File = File.NONE

  private enum class File { NONE, CC, NDEF }

  override fun processCommandApdu(apdu: ByteArray?, extras: Bundle?): ByteArray {
    if (apdu == null || apdu.size < 4) return FAIL

    // SELECT by name: the NDEF application itself
    if (apdu.startsWith(SELECT_APPLICATION)) {
      selected = File.NONE
      // nothing to hand over: answer as a tag that holds no message
      return OK
    }

    // SELECT by file id: the capability container, or the message itself
    if (apdu[0] == 0x00.toByte() && apdu[1] == 0xA4.toByte() && apdu[2] == 0x00.toByte()) {
      val id = apdu.copyOfRange(5, minOf(5 + (apdu[4].toInt() and 0xFF), apdu.size))
      selected = when {
        id.contentEquals(CC_FILE_ID) -> File.CC
        id.contentEquals(NDEF_FILE_ID) -> File.NDEF
        else -> return FAIL
      }
      return OK
    }

    // READ BINARY: a window of the selected file, by offset and length
    if (apdu[0] == 0x00.toByte() && apdu[1] == 0xB0.toByte()) {
      val offset = ((apdu[2].toInt() and 0xFF) shl 8) or (apdu[3].toInt() and 0xFF)
      val length = apdu[4].toInt() and 0xFF
      val file = when (selected) {
        File.CC -> CAPABILITY_CONTAINER
        File.NDEF -> NdefPayload.file()
        File.NONE -> return FAIL
      }
      if (offset > file.size) return FAIL
      val end = minOf(offset + length, file.size)
      return file.copyOfRange(offset, end) + OK
    }

    return FAIL
  }

  override fun onDeactivated(reason: Int) {
    selected = File.NONE
    NdefPayload.handedOver()
  }

  private fun ByteArray.startsWith(prefix: ByteArray) =
    size >= prefix.size && copyOfRange(0, prefix.size).contentEquals(prefix)

  private companion object {
    /** 00 A4 04 00 07 D2760000850101 00 */
    val SELECT_APPLICATION = byteArrayOf(
      0x00, 0xA4.toByte(), 0x04, 0x00, 0x07,
      0xD2.toByte(), 0x76, 0x00, 0x00, 0x85.toByte(), 0x01, 0x01,
    )
    val CC_FILE_ID = byteArrayOf(0xE1.toByte(), 0x03)
    val NDEF_FILE_ID = byteArrayOf(0xE1.toByte(), 0x04)

    /** 9000: understood and done */
    val OK = byteArrayOf(0x90.toByte(), 0x00)

    /** 6A82: no such file */
    val FAIL = byteArrayOf(0x6A, 0x82.toByte())

    /**
     * What a type 4 tag says about itself: mapping version 2.0, 59 bytes
     * at a time to the reader, 52 from it, and one NDEF file, E104,
     * at most 32 KiB, readable and not writable (FF)
     */
    val CAPABILITY_CONTAINER = byteArrayOf(
      0x00, 0x0F,
      0x20,
      0x00, 0x3B,
      0x00, 0x34,
      0x04, 0x06,
      0xE1.toByte(), 0x04,
      0x7F, 0xFF.toByte(),
      0x00,
      0xFF.toByte(),
    )
  }
}
