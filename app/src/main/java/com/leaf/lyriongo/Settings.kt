package com.leaf.lyriongo

import android.content.Context
import java.util.UUID

class Settings(context: Context) {
    private val prefs = context.getSharedPreferences("settings", Context.MODE_PRIVATE)

    var port: Int
        get() = prefs.getInt("port", 9000)
        set(value) = prefs.edit().putInt("port", value).apply()

    var musicFolder: String
        get() = prefs.getString("musicFolder", null) ?: Storage.music.path
        set(value) = prefs.edit().putString("musicFolder", value).putBoolean("musicPending", true).apply()

    var musicPending: Boolean
        get() = prefs.getBoolean("musicPending", true)
        set(value) = prefs.edit().putBoolean("musicPending", value).apply()

    var playlistsPending: Boolean
        get() = prefs.getBoolean("playlistsPending", true)
        set(value) = prefs.edit().putBoolean("playlistsPending", value).apply()

    var theme: String
        get() = prefs.getString("theme", null) ?: "black"
        set(value) = prefs.edit().putString("theme", value).apply()

    val token: String
        get() = prefs.getString("token", null)
            ?: UUID.randomUUID().toString().also { prefs.edit().putString("token", it).apply() }

    var startOnBoot: Boolean
        get() = prefs.getBoolean("startOnBoot", false)
        set(value) {
            prefs.edit().putBoolean("startOnBoot", value).commit()
        }

    var boot: Int
        get() = prefs.getInt("boot", -1)
        set(value) {
            prefs.edit().putInt("boot", value).commit()
        }

    var wanted: Boolean
        get() = prefs.getBoolean("wanted", false)
        set(value) {
            prefs.edit().putBoolean("wanted", value).commit()
        }

    var askedBattery: Boolean
        get() = prefs.getBoolean("askedBattery", false)
        set(value) = prefs.edit().putBoolean("askedBattery", value).apply()

    val url: String
        get() = "http://127.0.0.1:$port/"
}
