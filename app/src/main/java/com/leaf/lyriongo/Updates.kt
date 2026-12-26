package com.leaf.lyriongo

import android.content.Context
import org.json.JSONArray
import java.net.HttpURLConnection
import java.net.URL

object Updates {
    const val PAGE = "https://github.com/simplyIeaf/lyriongo/releases/"
    private const val API = "https://api.github.com/repos/simplyIeaf/lyriongo/releases?per_page=50"
    private val pattern = Regex("""(\d+)\.(\d+)\.(\d+)""")

    fun newer(context: Context): String = try {
        val current = parse(context.packageManager.getPackageInfo(context.packageName, 0).versionName.orEmpty())
        val connection = URL(API).openConnection() as HttpURLConnection
        connection.connectTimeout = 8000
        connection.readTimeout = 8000
        connection.setRequestProperty("Accept", "application/vnd.github+json")
        connection.setRequestProperty("User-Agent", "LyrionGo")
        val releases = JSONArray(connection.inputStream.bufferedReader().use { it.readText() })
        var best = current
        for (index in 0 until releases.length()) {
            val release = releases.getJSONObject(index)
            if (release.optBoolean("draft") || release.optBoolean("prerelease")) continue
            val found = parse(release.optString("name")) ?: parse(release.optString("tag_name")) ?: continue
            if (best != null && compare(found, best) > 0) best = found
        }
        if (best != null && best != current) best.joinToString(".") else ""
    } catch (e: Exception) {
        ""
    }

    private fun parse(text: String): List<Int>? =
        pattern.find(text)?.groupValues?.drop(1)?.map { it.toInt() }

    private fun compare(first: List<Int>, second: List<Int>): Int {
        for (index in 0..2) {
            if (first[index] != second[index]) return first[index].compareTo(second[index])
        }
        return 0
    }
}
