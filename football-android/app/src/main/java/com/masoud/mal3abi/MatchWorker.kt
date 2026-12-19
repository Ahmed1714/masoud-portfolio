package com.masoud.mal3abi

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.text.SimpleDateFormat
import java.util.Locale
import java.util.TimeZone
import java.util.concurrent.TimeUnit

/**
 * يشتغل في الخلفية كل 15 دقيقة:
 * - ينبّهك قبل بداية مباراة أي فريق من فرقك بساعة تقريباً
 * - ينبّهك بالنتيجة النهائية بعد ما المباراة تخلص
 */
class MatchWorker(ctx: Context, params: WorkerParameters) : CoroutineWorker(ctx, params) {

    data class Match(val id: String, val lg: String, val start: Long, val home: String, val away: String,
                     val hs: String, val aws: String, val done: Boolean, val league: String)

    override suspend fun doWork(): Result {
        val prefs = applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val favs = runCatching { JSONObject(prefs.getString(KEY_FAVS, null) ?: return Result.success()).getJSONArray("teams") }
            .getOrNull() ?: return Result.success()
        val notified = prefs.getStringSet(KEY_SENT, emptySet())!!.toMutableSet()
        val now = System.currentTimeMillis()

        for (i in 0 until favs.length()) {
            val t = favs.getJSONObject(i)
            val id = t.optString("id"); val lg = t.optString("lg"); val name = t.optString("ar")
            if (id.isEmpty() || lg.isEmpty()) continue
            val matches = runCatching { if (id.startsWith("s")) tsdb(id.removePrefix("s")) else espn(lg, id) }.getOrDefault(emptyList())
            for (m in matches) {
                val mins = (m.start - now) / 60000
                val pre = "pre:${m.id}"
                if (!m.done && mins in 0..75 && pre !in notified) {
                    notify(m.id.hashCode(), "مباراة $name بعد $mins دقيقة",
                        "${m.home} × ${m.away} · ${m.league}", "#/match/${m.lg}/${m.id}")
                    notified += pre
                }
                val post = "post:${m.id}"
                if (m.done && now - m.start in 0..(6 * 3600_000L) && post !in notified) {
                    notify(m.id.hashCode() + 1, "انتهت: ${m.home} ${m.hs} - ${m.aws} ${m.away}",
                        m.league, "#/match/${m.lg}/${m.id}")
                    notified += post
                }
            }
        }
        // نحتفظ بآخر 200 تنبيه بس
        prefs.edit().putStringSet(KEY_SENT, notified.toList().takeLast(200).toSet()).apply()
        return Result.success()
    }

    private fun get(url: String): String {
        val c = URL(url).openConnection() as HttpURLConnection
        c.connectTimeout = 15000; c.readTimeout = 15000
        c.setRequestProperty("Accept", "application/json")
        return c.inputStream.bufferedReader().use { it.readText() }.also { c.disconnect() }
    }

    private val iso = listOf("yyyy-MM-dd'T'HH:mm'Z'", "yyyy-MM-dd'T'HH:mm:ss'Z'").map {
        SimpleDateFormat(it, Locale.US).apply { timeZone = TimeZone.getTimeZone("UTC") }
    }
    private fun parse(s: String): Long = iso.firstNotNullOfOrNull { runCatching { it.parse(s)!!.time }.getOrNull() } ?: 0L

    private fun score(o: JSONObject?): String = when (val s = o?.opt("score")) {
        is JSONObject -> s.optString("displayValue")
        null -> ""
        else -> s.toString()
    }

    private fun espn(lg: String, id: String): List<Match> {
        val out = mutableListOf<Match>()
        for (q in listOf("", "?fixture=true")) {
            val evs = runCatching { JSONObject(get("$ESPN$lg/teams/$id/schedule$q")).getJSONArray("events") }.getOrNull() ?: continue
            for (i in 0 until evs.length()) {
                val e = evs.getJSONObject(i)
                val c = e.optJSONArray("competitions")?.optJSONObject(0) ?: continue
                val cs = c.optJSONArray("competitors") ?: continue
                var h: JSONObject? = null; var a: JSONObject? = null
                for (k in 0 until cs.length()) { val x = cs.getJSONObject(k); if (x.optString("homeAway") == "home") h = x else a = x }
                val st = (e.optJSONObject("status") ?: c.optJSONObject("status"))?.optJSONObject("type")
                val league = e.optJSONObject("league")?.optString("slug")?.takeIf { it.isNotEmpty() } ?: lg
                out += Match(e.optString("id"), league, parse(e.optString("date")),
                    h?.optJSONObject("team")?.optString("displayName") ?: "", a?.optJSONObject("team")?.optString("displayName") ?: "",
                    score(h), score(a), st?.optBoolean("completed") == true,
                    e.optJSONObject("league")?.optString("name") ?: "")
            }
        }
        return out.distinctBy { it.id }
    }

    private fun tsdb(id: String): List<Match> {
        val out = mutableListOf<Match>()
        for ((path, key) in listOf("eventsnext.php" to "events", "eventslast.php" to "results")) {
            val arr: JSONArray = runCatching { JSONObject(get("$TSDB$path?id=$id")).getJSONArray(key) }.getOrNull() ?: continue
            for (i in 0 until arr.length()) {
                val e = arr.getJSONObject(i)
                val ts = e.optString("strTimestamp").take(19).ifEmpty { e.optString("dateEvent") + "T" + e.optString("strTime").take(8) }
                val done = e.optString("strStatus").uppercase().let { it.contains("FT") || it.contains("AET") || it.contains("PEN") }
                val lg = if (e.optString("idLeague") == "4829") "egy.1" else "ts"
                out += Match("s" + e.optString("idEvent"), lg, parse(ts + "Z"), e.optString("strHomeTeam"), e.optString("strAwayTeam"),
                    e.optString("intHomeScore"), e.optString("intAwayScore"), done, e.optString("strLeague"))
            }
        }
        return out
    }

    private fun notify(id: Int, title: String, text: String, route: String) {
        val ctx = applicationContext
        if (Build.VERSION.SDK_INT >= 33 &&
            ContextCompat.checkSelfPermission(ctx, android.Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return
        val nm = ctx.getSystemService(NotificationManager::class.java)
        if (nm.getNotificationChannel(CHANNEL) == null) {
            nm.createNotificationChannel(NotificationChannel(CHANNEL, ctx.getString(R.string.channel_name), NotificationManager.IMPORTANCE_HIGH)
                .apply { description = ctx.getString(R.string.channel_desc) })
        }
        val open = PendingIntent.getActivity(ctx, id,
            Intent(ctx, MainActivity::class.java).putExtra(MainActivity.EXTRA_ROUTE, route).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val n = NotificationCompat.Builder(ctx, CHANNEL)
            .setSmallIcon(R.drawable.ic_notify)
            .setColor(0xFF0B5A34.toInt())
            .setContentTitle(title).setContentText(text)
            .setContentIntent(open).setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .build()
        NotificationManagerCompat.from(ctx).notify(id, n)
    }

    companion object {
        const val PREFS = "mal3abi"
        const val KEY_FAVS = "favs"
        const val KEY_SENT = "sent"
        const val CHANNEL = "matches"
        private const val ESPN = "https://site.api.espn.com/apis/site/v2/sports/soccer/"
        private const val TSDB = "https://www.thesportsdb.com/api/v1/json/123/"

        fun schedule(ctx: Context) {
            val req = PeriodicWorkRequestBuilder<MatchWorker>(15, TimeUnit.MINUTES)
                .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
                .build()
            WorkManager.getInstance(ctx).enqueueUniquePeriodicWork("matches", ExistingPeriodicWorkPolicy.KEEP, req)
        }
    }
}
