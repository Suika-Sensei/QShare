package Suika_Sensei.qshare

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.view.View
import android.widget.RemoteViews

/** The widget: the QR code of one profile. A tap opens the app on it */
class QShareWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    update(context, manager, ids)
  }

  override fun onDeleted(context: Context, ids: IntArray) {
    val editor = context.getSharedPreferences("qshare_widget", Context.MODE_PRIVATE).edit()
    ids.forEach { editor.remove("widget_$it") }
    editor.apply()
  }

  companion object {
    fun update(context: Context, manager: AppWidgetManager, ids: IntArray) {
      for (id in ids) {
        val profile = WidgetStore.profileOf(context, id)
        val bitmap = profile?.let { WidgetStore.bitmap(context, it.id) }
        val views = RemoteViews(context.packageName, R.layout.widget_qr)

        if (profile != null && bitmap != null) {
          views.setImageViewBitmap(R.id.widget_qr, bitmap)
          views.setTextViewText(R.id.widget_label, profile.label)
          views.setViewVisibility(R.id.widget_qr, View.VISIBLE)
          views.setViewVisibility(R.id.widget_empty, View.GONE)
        } else {
          // the app has not drawn a code yet
          views.setViewVisibility(R.id.widget_qr, View.GONE)
          views.setViewVisibility(R.id.widget_empty, View.VISIBLE)
          views.setTextViewText(R.id.widget_label, "QShare")
        }

        val open = Intent(context, MainActivity::class.java).apply {
          flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP
          profile?.let { putExtra(MainActivity.EXTRA_PROFILE, it.id) }
        }
        views.setOnClickPendingIntent(
          R.id.widget_root,
          PendingIntent.getActivity(
            context, id, open,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
          ),
        )
        manager.updateAppWidget(id, views)
      }
    }
  }
}
