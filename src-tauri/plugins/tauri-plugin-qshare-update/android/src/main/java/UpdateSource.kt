package app.qshare.update

/**
 * Where updates come from and whose signature they must carry.
 *
 * The values are settings, kept in the one `.env` file at the root of the
 * repository, but they are compiled in: the web page can ask for a check,
 * yet it cannot point the updater at another site or at another key, so a
 * cross-site script or a tampered page still cannot make the app install
 * anything.
 *
 * `npm run sign:update -- keygen` prints the key, and `sign` writes the two
 * files this expects.
 */
object UpdateSource {
  /** `https://…/update/`, as UPDATE_URL says. Empty: no updating from a site */
  private val ORIGIN = BuildConfig.UPDATE_ORIGIN

  /** False when this build was made without an update source */
  val configured: Boolean
    get() = ORIGIN.startsWith("https://") && PUBLIC_KEY.isNotBlank()

  /** Where the signed manifest lives */
  val MANIFEST_URL get() = ORIGIN + "android.json"

  /** Its detached signature, over the bytes of the manifest as served */
  val SIGNATURE_URL get() = ORIGIN + "android.json.sig"

  /** Our Ed25519 public key, base64 of the raw 32 bytes */
  val PUBLIC_KEY: String = BuildConfig.UPDATE_PUBLIC_KEY

  /** The APK may only be fetched from here, whatever the manifest says */
  val DOWNLOAD_ORIGIN get() = ORIGIN

  /** How often the background subscription looks, unless told otherwise */
  val EVERY_HOURS: Long = BuildConfig.UPDATE_EVERY_HOURS

  /** A manifest is small; anything bigger is not one */
  const val MAX_MANIFEST_BYTES = 64 * 1024

  /** And an APK is not unlimited either */
  const val MAX_APK_BYTES = 200L * 1024 * 1024
}
