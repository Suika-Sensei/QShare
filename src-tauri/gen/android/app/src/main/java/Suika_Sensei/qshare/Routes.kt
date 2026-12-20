package Suika_Sensei.qshare

/**
 * Where the app was asked to open. The tile and the launcher shortcuts
 * start MainActivity with one of these actions; MainActivity hands the
 * name to the web part, which opens the matching tab
 * (see src/platform/routes.ts)
 */
object Routes {
  const val ACTION_SHARE = "Suika_Sensei.qshare.action.SHARE"
  const val ACTION_SCAN = "Suika_Sensei.qshare.action.SCAN"
  const val ACTION_CONTACTS = "Suika_Sensei.qshare.action.CONTACTS"

  /** The short name the web part knows, or null for an ordinary start */
  fun of(action: String?): String? = when (action) {
    ACTION_SHARE -> "share"
    ACTION_SCAN -> "scan"
    ACTION_CONTACTS -> "contacts"
    else -> null
  }
}
