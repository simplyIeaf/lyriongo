package com.leaf.lyriongo

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.net.wifi.WifiManager
import android.os.Build
import android.os.IBinder
import android.os.PowerManager

class ServerService : Service() {
    private var wakeLock: PowerManager.WakeLock? = null
    private var wifiLock: WifiManager.WifiLock? = null
    private var multicastLock: WifiManager.MulticastLock? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        getSystemService(NotificationManager::class.java).createNotificationChannel(
            NotificationChannel(CHANNEL, "Server", NotificationManager.IMPORTANCE_LOW)
        )
        Server.listener = {
            getSystemService(NotificationManager::class.java).notify(ID, notification())
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (Build.VERSION.SDK_INT >= 34) {
            startForeground(ID, notification(), ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
        } else {
            startForeground(ID, notification())
        }

        val settings = Settings(this)
        val action = intent?.action ?: if (settings.wanted) START else STOP
        if (action == STOP) {
            settings.wanted = false
            Server.stop(this) {
                if (stopSelfResult(startId)) {
                    Server.listener = null
                    stopForeground(STOP_FOREGROUND_REMOVE)
                }
            }
            return START_NOT_STICKY
        }

        settings.wanted = true
        lock()
        if (action == RESTART) Server.restart(this) else Server.start(this)
        return START_STICKY
    }

    override fun onDestroy() {
        Server.listener = null
        wakeLock?.takeIf { it.isHeld }?.release()
        wifiLock?.takeIf { it.isHeld }?.release()
        multicastLock?.takeIf { it.isHeld }?.release()
        super.onDestroy()
    }

    @Suppress("DEPRECATION")
    private fun lock() {
        if (wakeLock != null) return
        wakeLock = getSystemService(PowerManager::class.java)
            .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "LyrionGo:server")
            .apply { acquire() }
        val wifi = applicationContext.getSystemService(Context.WIFI_SERVICE) as WifiManager
        wifiLock = wifi.createWifiLock(WifiManager.WIFI_MODE_FULL_HIGH_PERF, "LyrionGo:wifi")
            .apply { acquire() }
        multicastLock = wifi.createMulticastLock("LyrionGo:discovery").apply { acquire() }
    }

    private fun notification(): Notification {
        val open = PendingIntent.getActivity(
            this, 0, Intent(this, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE
        )
        val stop = PendingIntent.getService(
            this, 1, Intent(this, ServerService::class.java).setAction(STOP), PendingIntent.FLAG_IMMUTABLE
        )
        val text = when (Server.state) {
            Server.State.RUNNING -> Server.address(Settings(this).port)
            Server.State.INSTALLING -> "Setting up for the first time"
            Server.State.STARTING -> "Starting"
            Server.State.STOPPING -> "Stopping"
            Server.State.FAILED -> Server.error
            Server.State.STOPPED -> "Stopped"
        }
        return Notification.Builder(this, CHANNEL)
            .setSmallIcon(R.drawable.ic_notification)
            .setContentTitle("Lyrion Go")
            .setContentText(text)
            .setContentIntent(open)
            .setOngoing(true)
            .addAction(Notification.Action.Builder(null, "Stop", stop).build())
            .build()
    }

    companion object {
        const val START = "start"
        const val STOP = "stop"
        const val RESTART = "restart"
        private const val CHANNEL = "server"
        private const val ID = 1

        fun send(context: Context, action: String) {
            context.startForegroundService(Intent(context, ServerService::class.java).setAction(action))
        }
    }
}
