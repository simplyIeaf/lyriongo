package com.leaf.lyriongo

import android.content.Context
import android.os.Environment

class Settings(context: Context) {
    private val prefs = context.getSharedPreferences("settings", Context.MODE_PRIVATE)

    var port: Int
        get() = prefs.getInt("port", 9000)
        set(value) = prefs.edit().putInt("port", value).apply()

    var musicFolder: String
        get() = prefs.getString("musicFolder", null)
            ?: Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_MUSIC).absolutePath
        set(value) = prefs.edit().putString("musicFolder", value).putBoolean("folderChanged", true).apply()

    var folderChanged: Boolean
        get() = prefs.getBoolean("folderChanged", true)
        set(value) = prefs.edit().putBoolean("folderChanged", value).apply()

    var startOnBoot: Boolean
        get() = prefs.getBoolean("startOnBoot", false)
        set(value) = prefs.edit().putBoolean("startOnBoot", value).apply()

    var wanted: Boolean
        get() = prefs.getBoolean("wanted", false)
        set(value) = prefs.edit().putBoolean("wanted", value).apply()

    var askedBattery: Boolean
        get() = prefs.getBoolean("askedBattery", false)
        set(value) = prefs.edit().putBoolean("askedBattery", value).apply()

    val url: String
        get() = "http://127.0.0.1:$port/"
}
