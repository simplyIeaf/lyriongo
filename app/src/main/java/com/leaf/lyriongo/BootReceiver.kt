package com.leaf.lyriongo

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val settings = Settings(context)
        val start = when (intent.action) {
            Intent.ACTION_BOOT_COMPLETED,
            "android.intent.action.QUICKBOOT_POWERON",
            "com.htc.intent.action.QUICKBOOT_POWERON" -> settings.startOnBoot
            Intent.ACTION_MY_PACKAGE_REPLACED -> settings.wanted
            else -> false
        }
        if (start) ServerService.send(context, ServerService.START)
    }
}
