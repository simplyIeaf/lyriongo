package com.leaf.lyriongo

import android.content.Context
import android.os.Environment
import android.util.Base64
import org.json.JSONArray
import org.json.JSONObject
import java.io.IOException
import java.net.HttpURLConnection
import java.net.Inet4Address
import java.net.InetSocketAddress
import java.net.NetworkInterface
import java.net.ServerSocket
import java.net.URL
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import kotlin.concurrent.thread

object Server {
    enum class State { STOPPED, INSTALLING, STARTING, RUNNING, STOPPING, FAILED }

    @Volatile var state = State.STOPPED
        private set
    @Volatile var error = ""
        private set
    @Volatile var listener: (() -> Unit)? = null

    @Volatile private var process: Process? = null
    @Volatile var wanted = false
        private set
    @Volatile private var restarting = false
    private var crashes = 0
    private var since = 0L
    private val worker = Executors.newSingleThreadExecutor()

    @Synchronized
    fun start(context: Context) {
        if (wanted && (state == State.RUNNING || state == State.STARTING || state == State.INSTALLING)) return
        wanted = true
        request(context)
    }

    @Synchronized
    fun stop(context: Context, done: () -> Unit = {}) {
        wanted = false
        restarting = false
        request(context, done)
    }

    @Synchronized
    fun restart(context: Context) {
        if (restarting) return
        if (wanted && (state == State.STARTING || state == State.INSTALLING || state == State.STOPPING)) return
        wanted = true
        restarting = true
        request(context)
    }

    private fun request(context: Context, done: () -> Unit = {}) {
        val app = context.applicationContext
        worker.execute {
            reconcile(app)
            done()
        }
    }

    private fun reconcile(context: Context) {
        try {
            if (restarting) {
                restarting = false
                halt(Settings(context))
            }
            if (!wanted) {
                halt(Settings(context))
            } else if (process?.isAlive != true) {
                crashes = 0
                boot(context)
            }
        } catch (e: Exception) {
            process?.destroyForcibly()
            process = null
            update(State.FAILED, e.message ?: e.javaClass.simpleName)
        }
    }

    private fun interrupted() = !wanted || restarting

    private fun update(next: State, message: String = "") {
        state = next
        error = message
        listener?.invoke()
    }

    private fun boot(context: Context) {
        val settings = Settings(context)
        val runtime = ServerRuntime(context)
        update(State.STARTING)
        var waited = 0
        while (Environment.getExternalStorageState() != Environment.MEDIA_MOUNTED && waited++ < 60 && !interrupted()) {
            Thread.sleep(1000)
        }
        if (interrupted()) return
        if (!Storage.allowed(context)) {
            update(State.FAILED, "Allow file access, then press start")
            return
        }
        if (runtime.needsInstall) {
            update(State.INSTALLING)
            runtime.install()
        }
        if (interrupted()) return
        update(State.STARTING)
        if (!portFree(settings.port)) {
            update(State.FAILED, "Port ${settings.port} is already in use")
            return
        }
        val started = runtime.launch(settings.port)
        process = started
        since = System.currentTimeMillis()
        watch(context, started)
        val deadline = System.currentTimeMillis() + 300_000
        while (!interrupted() && started.isAlive) {
            if (rpc(settings, "serverstatus", 0, 0) != null) {
                configure(settings)
                update(State.RUNNING)
                return
            }
            if (System.currentTimeMillis() > deadline) {
                started.destroyForcibly()
                process = null
                update(State.FAILED, "Server did not respond on port ${settings.port}")
                return
            }
            Thread.sleep(500)
        }
        if (!interrupted() && !started.isAlive) {
            process = null
            update(State.FAILED, "Server exited with code ${started.exitValue()}, see Logs/output.log")
        }
    }

    private fun watch(context: Context, started: Process) {
        thread {
            val code = started.waitFor()
            worker.execute {
                if (process !== started || interrupted() || state != State.RUNNING) return@execute
                process = null
                if (System.currentTimeMillis() - since > 600_000) crashes = 0
                if (crashes < 3) {
                    crashes++
                    try {
                        boot(context)
                    } catch (e: Exception) {
                        update(State.FAILED, e.message ?: e.javaClass.simpleName)
                    }
                } else {
                    update(State.FAILED, "Server exited with code $code, see Logs/output.log")
                }
            }
        }
    }

    private fun portFree(port: Int): Boolean {
        repeat(10) {
            try {
                ServerSocket().use {
                    it.reuseAddress = true
                    it.bind(InetSocketAddress(port))
                }
                return true
            } catch (e: IOException) {
                Thread.sleep(500)
            }
        }
        return false
    }

    private fun halt(settings: Settings) {
        val running = process
        process = null
        if (running != null && running.isAlive) {
            val answering = state == State.RUNNING
            update(State.STOPPING)
            if (answering) rpc(settings, "stopserver") else running.destroy()
            if (!running.waitFor(if (answering) 15 else 5, TimeUnit.SECONDS)) running.destroyForcibly().waitFor()
        }
        update(State.STOPPED)
    }

    private fun configure(settings: Settings) {
        rpc(settings, "pref", "wizardDone", 1)
        rpc(settings, "pref", "checkVersion", 0)
        applyFolders(settings)
    }

    private fun applyFolders(settings: Settings) {
        if (settings.playlistsPending && rpc(settings, "pref", "playlistdir", Storage.playlists.path) != null) {
            settings.playlistsPending = false
        }
        if (settings.musicPending && rpc(settings, "pref", "mediadirs", JSONArray().put(settings.musicFolder)) != null) {
            rpc(settings, "rescan")
            settings.musicPending = false
        }
    }

    fun folderUpdated(context: Context) {
        val settings = Settings(context)
        worker.execute { if (state == State.RUNNING) applyFolders(settings) }
    }

    private fun rpc(settings: Settings, vararg command: Any): String? = try {
        val body = JSONObject()
            .put("id", 1)
            .put("method", "slim.request")
            .put("params", JSONArray().put("").put(JSONArray(command.toList())))
        val connection = URL("${settings.url}jsonrpc.js").openConnection() as HttpURLConnection
        connection.connectTimeout = 2000
        connection.readTimeout = 5000
        connection.doOutput = true
        val login = Base64.encodeToString("lyriongo:${settings.token}".toByteArray(), Base64.NO_WRAP)
        connection.setRequestProperty("Authorization", "Basic $login")
        connection.outputStream.use { it.write(body.toString().toByteArray()) }
        connection.inputStream.bufferedReader().use { it.readText() }
    } catch (e: Exception) {
        null
    }

    fun address(port: Int): String {
        val ip = NetworkInterface.getNetworkInterfaces()?.toList().orEmpty()
            .filter { it.isUp && !it.isLoopback }
            .sortedByDescending { it.name.startsWith("wlan") || it.name.startsWith("eth") }
            .flatMap { it.inetAddresses.toList() }
            .firstOrNull { it is Inet4Address }
            ?.hostAddress ?: "127.0.0.1"
        return "http://$ip:$port"
    }
}
