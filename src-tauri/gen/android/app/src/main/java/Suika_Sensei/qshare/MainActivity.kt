package Suika_Sensei.qshare

import android.content.Intent
import android.os.Bundle
import android.view.WindowManager
import android.webkit.WebView
import androidx.activity.enableEdgeToEdge

class MainActivity : TauriActivity() {
  private lateinit var wv: WebView

  // Profile of the widget that opened the app. The web part takes it once
  // (cold start) or gets an event (the app was already running)
  private var pendingProfile: String? = null

  // Tab the tile or a launcher shortcut asked for, taken the same way
  private var pendingRoute: String? = null

  companion object {
    const val EXTRA_PROFILE = "qshare_profile"
  }

  fun takePendingProfile(): String? {
    val id = pendingProfile
    pendingProfile = null
    return id
  }

  fun takePendingRoute(): String? {
    val route = pendingRoute
    pendingRoute = null
    return route
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)
    // the screen must not go dark while someone is scanning the code
    window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    pendingProfile = intent?.getStringExtra(EXTRA_PROFILE)
    pendingRoute = Routes.of(intent?.action)
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    intent.getStringExtra(EXTRA_PROFILE)?.let { id ->
      pendingProfile = null
      if (::wv.isInitialized) tell("qshare:profile", id) else pendingProfile = id
    }
    Routes.of(intent.action)?.let { route ->
      pendingRoute = null
      if (::wv.isInitialized) tell("qshare:route", route) else pendingRoute = route
    }
  }

  /** An event for the web part, with a string of its own */
  private fun tell(event: String, detail: String) {
    val quoted = org.json.JSONObject.quote(detail)
    wv.post {
      wv.evaluateJavascript(
        "window.dispatchEvent(new CustomEvent('$event', { detail: $quoted }))",
        null,
      )
    }
  }

  override fun onWebViewCreate(webView: WebView) {
    wv = webView
    webView.addJavascriptInterface(WidgetBridge(applicationContext, this), "QShareWidget")
  }
}
