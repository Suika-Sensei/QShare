package Suika_Sensei.qshare

import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.graphics.BitmapFactory
import android.util.Base64
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

/** What the web part told the widgets: the profiles and their QR codes */
object WidgetStore {
  private const val PREFS = "qshare_widget"

  data class Profile(val id: String, val label: String)

  private fun prefs(context: Context) =
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

  private fun file(context: Context, profileId: String) =
    File(context.filesDir, "widget_" + profileId.replace(Regex("[^A-Za-z0-9_-]"), "_") + ".png")

  fun profiles(context: Context): List<Profile> {
    val json = prefs(context).getString("profiles", "[]") ?: "[]"
    val array = JSONArray(json)
    return (0 until array.length()).map {
      val item = array.getJSONObject(it)
      Profile(item.getString("id"), item.getString("label"))
    }
  }

  fun activeId(context: Context): String? = prefs(context).getString("active", null)

  /** Profile shown by one widget; until chosen it follows the active one */
  fun profileOf(context: Context, widgetId: Int): Profile? {
    val all = profiles(context)
    val chosen = prefs(context).getString("widget_$widgetId", null)
    return all.firstOrNull { it.id == chosen }
      ?: all.firstOrNull { it.id == activeId(context) }
      ?: all.firstOrNull()
  }

  fun choose(context: Context, widgetId: Int, profileId: String) {
    prefs(context).edit().putString("widget_$widgetId", profileId).apply()
  }

  fun bitmap(context: Context, profileId: String) =
    file(context, profileId).takeIf { it.exists() }
      ?.let { BitmapFactory.decodeFile(it.absolutePath) }

  /** json: {"active": id, "profiles": [{"id", "label", "png": base64}]} */
  fun save(context: Context, json: String) {
    val root = JSONObject(json)
    val profiles = root.getJSONArray("profiles")
    val keep = JSONArray()
    val names = HashSet<String>()
    for (i in 0 until profiles.length()) {
      val item = profiles.getJSONObject(i)
      val id = item.getString("id")
      file(context, id).writeBytes(Base64.decode(item.getString("png"), Base64.DEFAULT))
      names.add(file(context, id).name)
      keep.put(JSONObject().put("id", id).put("label", item.getString("label")))
    }
    // codes of deleted profiles
    context.filesDir.listFiles { f -> f.name.startsWith("widget_") && f.name.endsWith(".png") }
      ?.filter { it.name !in names }
      ?.forEach { it.delete() }

    prefs(context).edit()
      .putString("profiles", keep.toString())
      .putString("active", root.optString("active"))
      .apply()
    refreshAll(context)
  }

  fun refreshAll(context: Context) {
    val manager = AppWidgetManager.getInstance(context)
    val ids = manager.getAppWidgetIds(ComponentName(context, QShareWidgetProvider::class.java))
    if (ids.isNotEmpty()) QShareWidgetProvider.update(context, manager, ids)
  }
}
