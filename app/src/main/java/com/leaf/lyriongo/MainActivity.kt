package com.leaf.lyriongo

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.drawable.ColorDrawable
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.provider.DocumentsContract
import android.view.View
import android.webkit.CookieManager
import android.webkit.HttpAuthHandler
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import org.json.JSONObject
import java.io.File
import kotlin.concurrent.thread
import android.provider.Settings as AndroidSettings

class MainActivity : Activity() {
    private lateinit var web: WebView
    private lateinit var settings: Settings
    private val handler = Handler(Looper.getMainLooper())
    private var showingServer = false
    private var stale = false
    private var clearHistory = false
    private var pickField = ""
    private var servedPort = 0
    @Volatile private var tab = "library"
    private var pickFilter = ""
    @Volatile private var newer = ""

    private val watch = object : Runnable {
        override fun run() {
            sync()
            handler.postDelayed(this, 1000)
        }
    }

    private fun sync() {
        val running = Server.state == Server.State.RUNNING
        if (!running && showingServer) stale = true
        if (tab == "server") return
        if (running != showingServer || (running && (stale || servedPort != settings.port))) show(running)
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        settings = Settings(this)
        web = WebView(this)
        web.settings.javaScriptEnabled = true
        web.settings.useWideViewPort = true
        web.settings.loadWithOverviewMode = true
        web.settings.domStorageEnabled = true
        web.settings.javaScriptCanOpenWindowsAutomatically = true
        web.settings.allowFileAccess = false
        web.settings.allowContentAccess = false
        web.addJavascriptInterface(Bridge(), "LyrionHost")
        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val url = request.url
                if (local(url) || url.toString().startsWith("file:///android_asset/")) return false
                if (url.scheme in listOf("http", "https", "mailto")) open(Intent(Intent.ACTION_VIEW, url))
                return true
            }

            override fun onReceivedHttpAuthRequest(view: WebView, handler: HttpAuthHandler, host: String, realm: String) {
                if (local(Uri.parse(view.url ?: settings.url)) && host.startsWith("127.0.0.1") &&
                    handler.useHttpAuthUsernamePassword()
                ) {
                    handler.proceed("lyriongo", settings.token)
                } else {
                    handler.cancel()
                }
            }

            override fun onPageFinished(view: WebView, url: String) {
                if (clearHistory) {
                    view.clearHistory()
                    clearHistory = false
                }
                if (local(Uri.parse(url))) {
                    view.evaluateJavascript(assets.open("panel.js").bufferedReader().use { it.readText() }, null)
                }
            }
        }
        paint(settings.theme)
        web.clearCache(true)
        thread { newer = Updates.newer(this) }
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

    @Suppress("DEPRECATION")
    private fun paint(theme: String) {
        val white = theme == "white"
        val color = if (white) Color.WHITE else Color.BLACK
        web.setBackgroundColor(color)
        window.setBackgroundDrawable(ColorDrawable(color))
        window.statusBarColor = color
        window.navigationBarColor = if (white && Build.VERSION.SDK_INT < 27) Color.BLACK else color
        var flags = window.decorView.systemUiVisibility and
            (View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR or View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR).inv()
        if (white) flags = flags or View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR or View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
        window.decorView.systemUiVisibility = flags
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
        web.evaluateJavascript(
            "Boolean((window.lyrionGoBack && window.lyrionGoBack()) || (window.lyrionWebBack && window.lyrionWebBack()))"
        ) { handled ->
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
        if (resultCode != RESULT_OK || uri == null) return
        if (requestCode != PICK_FOLDER && requestCode != PICK_SETTING_FOLDER && requestCode != PICK_SETTING_FILE) return
        val path = pathOf(uri, requestCode != PICK_SETTING_FILE)
        if (path == null) {
            toast("Pick something on internal storage or an SD card")
            return
        }
        if (requestCode == PICK_FOLDER) {
            settings.musicFolder = path
            Server.folderUpdated(this)
            return
        }
        val types = pickFilter.substringAfter("filetype:", "")
        if (requestCode == PICK_SETTING_FILE && types.isNotEmpty() &&
            File(path).extension.lowercase() !in types.split(",", "|")
        ) {
            toast("Pick a .$types file")
            return
        }
        web.evaluateJavascript(
            "window.lyrionPicked && window.lyrionPicked(${JSONObject.quote(pickField)}, ${JSONObject.quote(path)})",
            null
        )
    }

    private fun pathOf(uri: Uri, tree: Boolean): String? {
        val id = if (tree) DocumentsContract.getTreeDocumentId(uri) else DocumentsContract.getDocumentId(uri)
        if (uri.authority == "com.android.providers.downloads.documents" && id.startsWith("raw:")) {
            return id.removePrefix("raw:")
        }
        if (uri.authority != "com.android.externalstorage.documents") return null
        val volume = id.substringBefore(":")
        val relative = id.substringAfter(":", "")
        val root = if (volume == "primary") Environment.getExternalStorageDirectory().path else "/storage/$volume"
        return if (relative.isEmpty()) root else "$root/$relative"
    }

    private fun documentOf(path: String): Uri? {
        val primary = Environment.getExternalStorageDirectory().path
        if (path != primary && !path.startsWith("$primary/")) return null
        return DocumentsContract.buildDocumentUri(
            "com.android.externalstorage.documents",
            "primary:" + path.removePrefix(primary).trim('/')
        )
    }

    private fun toast(message: String) = Toast.makeText(this, message, Toast.LENGTH_LONG).show()

    private fun local(url: Uri) = url.scheme == "http" && url.host == "127.0.0.1" && url.port == servedPort

    private fun show(server: Boolean) {
        showingServer = server
        stale = false
        clearHistory = true
        servedPort = settings.port
        if (server) CookieManager.getInstance().setCookie(settings.url, "lyriongo=${settings.token}; path=/; HttpOnly; SameSite=Strict")
        web.loadUrl(if (server) settings.url else "file:///android_asset/host.html")
    }

    private fun open(intent: Intent) {
        try {
            startActivity(intent)
        } catch (e: ActivityNotFoundException) {
            toast("No app can open this")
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

    private fun hasFiles() = Storage.allowed(this)

    private fun askFiles() {
        if (Build.VERSION.SDK_INT >= 30) {
            open(Intent(AndroidSettings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION, Uri.parse("package:$packageName")))
        } else {
            requestPermissions(arrayOf(Manifest.permission.WRITE_EXTERNAL_STORAGE), 2)
        }
    }

    inner class Bridge {
        @JavascriptInterface
        fun theme(): String = settings.theme

        @JavascriptInterface
        fun setTheme(name: String) {
            settings.theme = if (name == "white") "white" else "black"
            runOnUiThread { paint(settings.theme) }
        }

        @JavascriptInterface
        fun update(): String = newer

        @JavascriptInterface
        fun answerUpdate(accepted: Boolean) {
            newer = ""
            if (accepted) runOnUiThread { open(Intent(Intent.ACTION_VIEW, Uri.parse(Updates.PAGE))) }
        }

        @JavascriptInterface
        fun tab(): String = tab

        @JavascriptInterface
        fun setTab(name: String) {
            tab = name
            runOnUiThread { sync() }
        }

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
        fun start() = runOnUiThread {
            if (hasFiles()) ServerService.send(this@MainActivity, ServerService.START) else askFiles()
        }

        @JavascriptInterface
        fun pick(field: String, filter: String, current: String) = runOnUiThread {
            if (!hasFiles()) {
                askFiles()
                return@runOnUiThread
            }
            pickField = field
            pickFilter = filter
            val folder = filter == "foldersonly"
            val intent = if (folder) {
                Intent(Intent.ACTION_OPEN_DOCUMENT_TREE)
            } else {
                Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*")
            }
            documentOf(current)?.let { intent.putExtra(DocumentsContract.EXTRA_INITIAL_URI, it) }
            startActivityForResult(intent, if (folder) PICK_SETTING_FOLDER else PICK_SETTING_FILE)
        }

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
            if (settings.boot != Autostart.bootCount(this@MainActivity)) {
                settings.wanted = false
                settings.boot = Autostart.bootCount(this@MainActivity)
            }
            settings.startOnBoot = enabled
            Autostart.sync(this@MainActivity)
            if (enabled) runOnUiThread { if (!batteryUnrestricted()) askBattery() }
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
        private const val PICK_SETTING_FOLDER = 11
        private const val PICK_SETTING_FILE = 12
    }
}
