package com.leaf.lyriongo

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.os.Environment
import java.io.File

object Storage {
    val root = File(Environment.getExternalStorageDirectory(), "LyrionGo")
    val music = File(root, "Music")
    val playlists = File(root, "Playlists")
    val prefs = File(root, "Preferences")
    val logs = File(root, "Logs")

    fun allowed(context: Context) = if (Build.VERSION.SDK_INT >= 30) {
        Environment.isExternalStorageManager()
    } else {
        context.checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) == PackageManager.PERMISSION_GRANTED
    }

    fun prepare(context: Context) {
        listOf(music, playlists, prefs, logs).forEach {
            if (!it.isDirectory && !it.mkdirs()) error("Could not create ${it.path}")
        }
        val old = File(context.filesDir, "lyrion/playlists")
        old.listFiles()?.filter { it.isFile }?.forEach {
            val target = File(playlists, it.name)
            if (!target.exists()) it.copyTo(target)
        }
    }
}
