package app.qshare.update

import android.util.Base64
import net.i2p.crypto.eddsa.EdDSAEngine
import net.i2p.crypto.eddsa.EdDSAPublicKey
import net.i2p.crypto.eddsa.spec.EdDSANamedCurveTable
import net.i2p.crypto.eddsa.spec.EdDSAPublicKeySpec
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.InputStream
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest

/** What the website says the newest build is */
data class Release(
  val version: String,
  val versionCode: Long,
  val url: String,
  val sha256: String,
  val size: Long,
  val minSdk: Int,
  val notes: String,
)

/**
 * Reading the release manifest off the website and proving it is ours.
 *
 * Nothing here trusts the network: the manifest only counts once its
 * detached signature checks out against the key built into the app, and
 * the APK it names only counts once its SHA-256 matches what the signed
 * manifest promised. A man in the middle with a valid TLS certificate for
 * the site still cannot get a build installed.
 */
object UpdateManifest {

  /** Null when the site has nothing for us or the signature does not hold */
  fun fetch(language: String): Release? {
    // a build made without an update source never asks anybody
    if (!UpdateSource.configured) return null
    val manifest = get(UpdateSource.MANIFEST_URL, UpdateSource.MAX_MANIFEST_BYTES.toLong())
      ?: return null
    val signature = get(UpdateSource.SIGNATURE_URL, 4096) ?: return null

    if (!verify(manifest, String(signature).trim())) return null
    return parse(String(manifest, Charsets.UTF_8), language)
  }

  /** Ed25519 over the manifest exactly as it was served, byte for byte */
  fun verify(message: ByteArray, signatureBase64: String): Boolean = try {
    val spec = EdDSANamedCurveTable.getByName(EdDSANamedCurveTable.ED_25519)
    val key = EdDSAPublicKey(
      EdDSAPublicKeySpec(Base64.decode(UpdateSource.PUBLIC_KEY, Base64.DEFAULT), spec)
    )
    val engine = EdDSAEngine(MessageDigest.getInstance(spec.hashAlgorithm))
    engine.initVerify(key)
    engine.update(message)
    engine.verify(Base64.decode(signatureBase64, Base64.DEFAULT))
  } catch (error: Throwable) {
    false
  }

  private fun parse(text: String, language: String): Release? = try {
    val json = JSONObject(text)
    val url = json.getString("url")
    // the manifest is signed, but a typo in it must not turn into a
    // download from somewhere else
    if (!url.startsWith(UpdateSource.DOWNLOAD_ORIGIN)) null
    else Release(
      version = json.getString("version"),
      versionCode = json.getLong("versionCode"),
      url = url,
      sha256 = json.getString("sha256").lowercase(),
      size = json.optLong("size", 0),
      minSdk = json.optInt("minSdk", 24),
      notes = json.optJSONObject("notes")?.let {
        it.optString(language, it.optString("en", ""))
      } ?: "",
    )
  } catch (error: Throwable) {
    null
  }

  /** SHA-256 of a file, as lowercase hex */
  fun hashOf(stream: InputStream): String {
    val digest = MessageDigest.getInstance("SHA-256")
    val buffer = ByteArray(64 * 1024)
    stream.use {
      while (true) {
        val read = it.read(buffer)
        if (read <= 0) break
        digest.update(buffer, 0, read)
      }
    }
    return digest.digest().joinToString("") { "%02x".format(it) }
  }

  private fun get(address: String, limit: Long): ByteArray? {
    val url = URL(address)
    if (url.protocol != "https") return null
    val connection = url.openConnection() as HttpURLConnection
    return try {
      connection.connectTimeout = 15_000
      connection.readTimeout = 15_000
      connection.instanceFollowRedirects = false // a redirect could leave https
      if (connection.responseCode != 200) return null
      val out = ByteArrayOutputStream()
      val buffer = ByteArray(8 * 1024)
      connection.inputStream.use {
        while (out.size() <= limit) {
          val read = it.read(buffer)
          if (read <= 0) break
          out.write(buffer, 0, read)
        }
      }
      if (out.size() > limit) null else out.toByteArray()
    } catch (error: Throwable) {
      null
    } finally {
      connection.disconnect()
    }
  }
}
