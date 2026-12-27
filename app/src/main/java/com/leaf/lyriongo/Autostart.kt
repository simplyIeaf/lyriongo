package com.leaf.lyriongo

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.job.JobInfo
import android.app.job.JobScheduler
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.provider.Settings.Global

object Autostart {
    private const val JOB = 1
    private const val CHANNEL = "alert"
    private const val ALERT = 2

    fun bootCount(context: Context) = Global.getInt(context.contentResolver, Global.BOOT_COUNT, 0)

    fun run(context: Context) {
        val settings = Settings(context)
        val start = if (settings.boot != bootCount(context)) settings.startOnBoot else settings.wanted
        sync(context)
        if (!start) return
        if (Server.state != Server.State.STOPPED && Server.state != Server.State.FAILED) return
        try {
            ServerService.send(context, ServerService.START)
        } catch (e: Exception) {
            settings.wanted = true
            settings.boot = bootCount(context)
            alert(context)
        }
    }

    fun sync(context: Context) {
        val settings = Settings(context)
        val jobs = context.getSystemService(JobScheduler::class.java)
        if (!settings.startOnBoot && !settings.wanted) {
            jobs.cancel(JOB)
        } else if (jobs.getPendingJob(JOB) == null) {
            jobs.schedule(
                JobInfo.Builder(JOB, ComponentName(context, WatchdogService::class.java))
                    .setPeriodic(15 * 60 * 1000L)
                    .setPersisted(true)
                    .build()
            )
        }
    }

    fun clear(context: Context) {
        context.getSystemService(NotificationManager::class.java).cancel(ALERT)
    }

    private fun alert(context: Context) {
        val manager = context.getSystemService(NotificationManager::class.java)
        manager.createNotificationChannel(
            NotificationChannel(CHANNEL, "Server alerts", NotificationManager.IMPORTANCE_DEFAULT)
        )
        val open = PendingIntent.getActivity(
            context, 0, Intent(context, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE
        )
        manager.notify(
            ALERT,
            Notification.Builder(context, CHANNEL)
                .setSmallIcon(R.drawable.ic_notification)
                .setContentTitle("Server not started")
                .setContentText("Android blocked it. Tap to start.")
                .setContentIntent(open)
                .setAutoCancel(true)
                .setOnlyAlertOnce(true)
                .build()
        )
    }
}
