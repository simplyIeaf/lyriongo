package com.leaf.lyriongo

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.provider.DocumentsContract
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import org.json.JSONObject
import android.provider.Settings as AndroidSettings

class MainActivity : Activity() {
    private lateinit var web: WebView
    private lateinit var settings: Settings
    private val handler = Handler(Looper.getMainLooper())
    private var showingServer = false
    private var clearHistory = false

    private val watch = object : Runnable {
        override fun run() {
            val running = Server.state == Server.State.RUNNING
            if (running != showingServer) show(running)
            handler.postDelayed(this, 1000)
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        settings = Settings(this)
        web = WebView(this)
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true
        web.settings.javaScriptCanOpenWindowsAutomatically = true
        web.addJavascriptInterface(Bridge(), "LyrionHost")
        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val url = request.url
                if (url.scheme == "file" || url.host == "127.0.0.1") return false
                open(Intent(Intent.ACTION_VIEW, url))
                return true
            }

            override fun onPageFinished(view: WebView, url: String) {
                if (clearHistory) {
                    view.clearHistory()
                    clearHistory = false
                }
                if (url.startsWith("http://127.0.0.1")) {
                    for (script in listOf("panel.js", "web.js")) {
                        view.evaluateJavascript(assets.open(script).bufferedReader().use { it.readText() }, null)
                    }
                }
            }
        }
        setContentView(web)
        show(Server.state == Server.State.RUNNING)

        if (Build.VERSION.SDK_INT >= 33 &&
            checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) {
            requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 1)
        } else {
            askBatteryOnce()
        }
        if (settings.wanted && Server.state == Server.State.STOPPED) {
            ServerService.send(this, ServerService.START)
        }
    }

    override fun onStart() {
        super.onStart()
        handler.post(watch)
    }

    override fun onStop() {
        handler.removeCallbacks(watch)
        super.onStop()
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        web.evaluateJavascript("Boolean(window.lyrionGoBack && window.lyrionGoBack())") { handled ->
            if (handled != "true") {
                if (web.canGoBack()) web.goBack() else moveTaskToBack(true)
            }
        }
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        if (requestCode == 1) askBatteryOnce()
    }

    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        val uri = data?.data
        if (requestCode != PICK_FOLDER || resultCode != RESULT_OK || uri == null) return
        val path = pathOf(uri)
        if (path == null) {
            Toast.makeText(this, "Pick a folder on internal storage or an SD card", Toast.LENGTH_LONG).show()
            return
        }
        settings.musicFolder = path
        Server.folderUpdated(this)
    }

    private fun pathOf(uri: Uri): String? {
        if (uri.authority != "com.android.externalstorage.documents") return null
        val (volume, relative) = DocumentsContract.getTreeDocumentId(uri).split(":", limit = 2)
            .let { it[0] to it.getOrElse(1) { "" } }
        val root = if (volume == "primary") Environment.getExternalStorageDirectory().path else "/storage/$volume"
        return if (relative.isEmpty()) root else "$root/$relative"
    }

    private fun show(server: Boolean) {
        showingServer = server
        clearHistory = true
        web.loadUrl(if (server) settings.url else "file:///android_asset/host.html")
    }

    private fun open(intent: Intent) {
        try {
            startActivity(intent)
        } catch (e: ActivityNotFoundException) {
            Toast.makeText(this, "No app can open this", Toast.LENGTH_SHORT).show()
        }
    }

    private fun batteryUnrestricted() =
        getSystemService(PowerManager::class.java).isIgnoringBatteryOptimizations(packageName)

    @SuppressLint("BatteryLife")
    private fun askBattery() {
        open(Intent(AndroidSettings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:$packageName")))
    }

    private fun askBatteryOnce() {
        if (!settings.askedBattery && !batteryUnrestricted()) {
            settings.askedBattery = true
            askBattery()
        }
    }

    private fun hasFiles() = if (Build.VERSION.SDK_INT >= 30) {
        Environment.isExternalStorageManager()
    } else {
        checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) == PackageManager.PERMISSION_GRANTED
    }

    private fun askFiles() {
        if (Build.VERSION.SDK_INT >= 30) {
            open(Intent(AndroidSettings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION, Uri.parse("package:$packageName")))
        } else {
            requestPermissions(arrayOf(Manifest.permission.WRITE_EXTERNAL_STORAGE), 2)
        }
    }

    inner class Bridge {
        @JavascriptInterface
        fun status(): String = JSONObject()
            .put("state", Server.state.name)
            .put("error", Server.error)
            .put("address", Server.address(settings.port))
            .put("port", settings.port)
            .put("folder", settings.musicFolder)
            .put("boot", settings.startOnBoot)
            .put("files", hasFiles())
            .put("battery", batteryUnrestricted())
            .toString()

        @JavascriptInterface
        fun start() = runOnUiThread { ServerService.send(this@MainActivity, ServerService.START) }

        @JavascriptInterface
        fun stop() = runOnUiThread { ServerService.send(this@MainActivity, ServerService.STOP) }

        @JavascriptInterface
        fun restart() = runOnUiThread { ServerService.send(this@MainActivity, ServerService.RESTART) }

        @JavascriptInterface
        fun pickFolder() = runOnUiThread {
            startActivityForResult(Intent(Intent.ACTION_OPEN_DOCUMENT_TREE), PICK_FOLDER)
        }

        @JavascriptInterface
        fun setPort(port: Int) {
            if (port in 1024..65535 && port != 3483 && port != 9090) settings.port = port
        }

        @JavascriptInterface
        fun setBoot(enabled: Boolean) {
            settings.startOnBoot = enabled
        }

        @JavascriptInterface
        fun allowFiles() = runOnUiThread { askFiles() }

        @JavascriptInterface
        fun toggleBattery() = runOnUiThread {
            if (batteryUnrestricted()) {
                open(Intent(AndroidSettings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS))
            } else {
                askBattery()
            }
        }
    }

    companion object {
        private const val PICK_FOLDER = 10
    }
}
