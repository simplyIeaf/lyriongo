package com.leaf.lyriongo

import android.content.Context
import android.util.Base64
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.Inet4Address
import java.net.NetworkInterface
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
    @Volatile private var stopping = false
    @Volatile private var crashes = 0
    private val worker = Executors.newSingleThreadExecutor()

    fun start(context: Context) {
        stopping = false
        crashes = 0
        worker.execute { boot(context.applicationContext) }
    }

    fun stop(context: Context, done: () -> Unit = {}) {
        stopping = true
        worker.execute {
            halt(Settings(context))
            done()
        }
    }

    fun restart(context: Context) {
        stop(context)
        start(context)
    }

    private fun update(next: State, message: String = "") {
        state = next
        error = message
        listener?.invoke()
    }

    private fun boot(context: Context) {
        if (stopping || process?.isAlive == true) return
        val settings = Settings(context)
        val runtime = ServerRuntime(context)
        try {
            if (!Storage.allowed(context)) {
                update(State.FAILED, "Allow file access, then press start")
                return
            }
            if (runtime.needsInstall) {
                update(State.INSTALLING)
                runtime.install()
            }
            if (stopping) return
            update(State.STARTING)
            val started = runtime.launch(settings.port)
            process = started
            val since = System.currentTimeMillis()
            thread {
                val code = started.waitFor()
                if (process !== started || stopping) return@thread
                if (System.currentTimeMillis() - since > 600_000) crashes = 0
                if (state == State.RUNNING && crashes < 3) {
                    crashes++
                    update(State.STARTING)
                    worker.execute { boot(context) }
                } else {
                    update(State.FAILED, "Server exited with code $code")
                }
            }
            val deadline = System.currentTimeMillis() + 300_000
            while (!stopping && started.isAlive) {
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
                Thread.sleep(1000)
            }
        } catch (e: Exception) {
            process?.destroyForcibly()
            process = null
            update(State.FAILED, e.message ?: e.javaClass.simpleName)
        }
    }

    private fun halt(settings: Settings) {
        val running = process
        process = null
        if (running != null && running.isAlive) {
            update(State.STOPPING)
            rpc(settings, "stopserver")
            if (!running.waitFor(15, TimeUnit.SECONDS)) running.destroyForcibly().waitFor()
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
