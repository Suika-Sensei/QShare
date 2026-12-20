package app.qshare.update

import android.content.Context
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.atomic.AtomicBoolean

/**
 * Fetching the APK named in a signed manifest.
 *
 * The file lands in the app's own cache, where nothing else can swap it,
 * and is only kept if its SHA-256 is the one the manifest promised.
 */
object UpdateDownloader {

  private val cancelled = AtomicBoolean(false)

  /** Stops a download that is running; the part already written is thrown away */
  fun cancel() {
    cancelled.set(true)
  }

  fun fileFor(context: Context, release: Release): File =
    File(updateDir(context), "qshare-${release.versionCode}.apk")

  /** An APK already downloaded and still matching its manifest */
  fun ready(context: Context, release: Release): File? {
    val file = fileFor(context, release)
    if (!file.isFile) return null
    val good = file.inputStream().use { UpdateManifest.hashOf(it) } == release.sha256
    if (!good) file.delete()
    return if (good) file else null
  }

  /**
   * Downloads, checks and returns the file. `onProgress` gets how much of
   * it is here, from 0 to 1, as often as a block arrives
   */
  fun download(
    context: Context,
    release: Release,
    onProgress: (Double) -> Unit,
  ): Result<File> {
    ready(context, release)?.let { return Result.success(it) }
    cancelled.set(false)

    val target = fileFor(context, release)
    val part = File(target.path + ".part")
    part.delete()

    val url = URL(release.url)
    if (url.protocol != "https" || !release.url.startsWith(UpdateSource.DOWNLOAD_ORIGIN)) {
      return Result.failure(IllegalArgumentException("bad url"))
    }

    val connection = url.openConnection() as HttpURLConnection
    try {
      connection.connectTimeout = 20_000
      connection.readTimeout = 30_000
      connection.instanceFollowRedirects = false
      if (connection.responseCode != 200) {
        return Result.failure(IllegalStateException("http ${connection.responseCode}"))
      }
      val total = if (release.size > 0) release.size
      else connection.contentLength.toLong().coerceAtLeast(1)
      if (total > UpdateSource.MAX_APK_BYTES) {
        return Result.failure(IllegalStateException("too large"))
      }

      var written = 0L
      val buffer = ByteArray(128 * 1024)
      connection.inputStream.use { input ->
        part.outputStream().use { output ->
          while (true) {
            if (cancelled.get()) {
              part.delete()
              return Result.failure(InterruptedException("cancelled"))
            }
            val read = input.read(buffer)
            if (read <= 0) break
            output.write(buffer, 0, read)
            written += read
            if (written > UpdateSource.MAX_APK_BYTES) {
              part.delete()
              return Result.failure(IllegalStateException("too large"))
            }
            onProgress((written.toDouble() / total).coerceIn(0.0, 1.0))
          }
        }
      }

      // the manifest is signed, so its hash is the thing to trust
      val hash = part.inputStream().use { UpdateManifest.hashOf(it) }
      if (hash != release.sha256) {
        part.delete()
        return Result.failure(SecurityException("hash does not match"))
      }

      part.renameTo(target)
      onProgress(1.0)
      return Result.success(target)
    } catch (error: Throwable) {
      part.delete()
      return Result.failure(error)
    } finally {
      connection.disconnect()
    }
  }

  /** Older downloads are of no use once a new one is here */
  fun clearOld(context: Context, keep: File?) {
    updateDir(context).listFiles()?.forEach {
      if (it != keep) it.delete()
    }
  }

  private fun updateDir(context: Context): File =
    File(context.cacheDir, "updates").apply { mkdirs() }
}
