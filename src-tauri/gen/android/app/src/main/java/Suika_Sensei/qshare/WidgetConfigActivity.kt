package Suika_Sensei.qshare

import android.app.Activity
import android.appwidget.AppWidgetManager
import android.content.Intent
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.view.Gravity
import android.widget.LinearLayout
import android.widget.TextView

/** Asks which profile a new widget shows */
class WidgetConfigActivity : Activity() {
  private var widgetId = AppWidgetManager.INVALID_APPWIDGET_ID

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    setResult(RESULT_CANCELED)
    widgetId = intent?.extras?.getInt(
      AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID,
    ) ?: AppWidgetManager.INVALID_APPWIDGET_ID
    if (widgetId == AppWidgetManager.INVALID_APPWIDGET_ID) {
      finish()
      return
    }

    val profiles = WidgetStore.profiles(this)
    // nothing to choose yet: the widget follows the active profile
    if (profiles.size < 2) {
      done()
      return
    }

    val density = resources.displayMetrics.density
    fun dp(v: Int) = (v * density).toInt()

    val list = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      setPadding(dp(20), dp(24), dp(20), dp(24))
    }
    list.addView(TextView(this).apply {
      text = getString(R.string.widget_choose)
      textSize = 20f
      setPadding(dp(4), 0, 0, dp(12))
    })
    profiles.forEach { profile ->
      list.addView(TextView(this).apply {
        text = profile.label
        textSize = 17f
        gravity = Gravity.CENTER_VERTICAL
        setPadding(dp(20), 0, dp(20), 0)
        background = GradientDrawable().apply {
          cornerRadius = dp(28).toFloat()
          setColor(Color.argb(40, 120, 100, 180))
        }
        layoutParams = LinearLayout.LayoutParams(
          LinearLayout.LayoutParams.MATCH_PARENT, dp(56),
        ).apply { bottomMargin = dp(8) }
        setOnClickListener {
          WidgetStore.choose(this@WidgetConfigActivity, widgetId, profile.id)
          done()
        }
      })
    }
    setContentView(list)
  }

  private fun done() {
    val manager = AppWidgetManager.getInstance(this)
    QShareWidgetProvider.update(this, manager, intArrayOf(widgetId))
    setResult(RESULT_OK, Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widgetId))
    finish()
  }
}
