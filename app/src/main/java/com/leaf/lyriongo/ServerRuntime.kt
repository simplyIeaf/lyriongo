package com.leaf.lyriongo

import android.content.Context
import android.net.ConnectivityManager
import android.system.Os
import org.apache.commons.compress.archivers.tar.TarArchiveInputStream
import java.io.File
import java.util.TimeZone
import java.util.zip.GZIPInputStream

class ServerRuntime(private val context: Context) {
    private val rootfs = File(context.filesDir, "rootfs")
    private val libs = File(context.filesDir, "lib")
    private val tmp = File(context.cacheDir, "tmp")

    private val abi: String
        get() = when (val name = File(context.applicationInfo.nativeLibraryDir).name) {
            "arm64" -> "arm64-v8a"
            "arm" -> "armeabi-v7a"
            "x86_64" -> name
            else -> error("Unsupported architecture: $name")
        }

    private val bundledVersion: String
        get() = context.assets.open("rootfs-$abi.version").bufferedReader().use { it.readText().trim() }

    val needsInstall: Boolean
        get() {
            val marker = File(rootfs, ".version")
            return !marker.exists() || marker.readText() != bundledVersion ||
                File(rootfs, "usr/bin/perl").length() == 0L
        }

    fun install() {
        remove(rootfs)
        rootfs.mkdirs()
        val root = rootfs.canonicalPath + "/"
        TarArchiveInputStream(GZIPInputStream(context.assets.open("rootfs-$abi.bin"), 65536)).use { tar ->
            val links = mutableListOf<Pair<File, File>>()
            while (true) {
                val entry = tar.nextEntry ?: break
                val file = File(rootfs, entry.name)
                val parent = file.parentFile ?: continue
                parent.mkdirs()
                if (!(parent.canonicalPath + "/").startsWith(root)) continue
                when {
                    entry.isDirectory -> {
                        file.mkdirs()
                        Os.chmod(file.path, entry.mode and 511 or 448)
                    }
                    entry.isSymbolicLink -> Os.symlink(entry.linkName, file.path)
                    entry.isLink -> links.add(File(rootfs, entry.linkName) to file)
                    entry.isFile -> {
                        file.outputStream().use { tar.copyTo(it) }
                        Os.chmod(file.path, entry.mode and 511 or 384)
                    }
                }
            }
            for ((source, target) in links) {
                source.copyTo(target, true)
                target.setExecutable(source.canExecute())
            }
        }
        ProcessBuilder("/system/bin/sync").start().waitFor()
        File(rootfs, ".version").writeText(bundledVersion)
    }

    fun repair() {
        File(rootfs, ".version").delete()
        File(context.filesDir, "lyrion/cache").listFiles().orEmpty()
            .filter { file -> listOf("library.db", "cache.db", "artwork.db").any { file.name.startsWith(it) } }
            .forEach { it.delete() }
    }

    fun reap() {
        val native = context.applicationInfo.nativeLibraryDir
        val own = android.os.Process.myPid()
        File("/proc").listFiles().orEmpty().forEach { entry ->
            val pid = entry.name.toIntOrNull() ?: return@forEach
            if (pid == own) return@forEach
            val line = runCatching { File(entry, "cmdline").readText() }.getOrNull() ?: return@forEach
            if (line.startsWith("$native/libproot") || line.contains("slimserver.pl") || line.contains("scanner.pl")) {
                android.os.Process.killProcess(pid)
            }
        }
    }

    fun launch(port: Int): Process {
        Storage.prepare(context)
        val cache = File(context.filesDir, "lyrion/cache")
        listOf(libs, tmp, cache).forEach { it.mkdirs() }
        installPlugin("plugin", File(rootfs, "opt/lyrion/Slim/Plugin/LyrionGo"))
        val native = context.applicationInfo.nativeLibraryDir
        val talloc = File(libs, "libtalloc.so.2")
        talloc.delete()
        Os.symlink("$native/libtalloc.so", talloc.path)
        writeSystemFiles()

        val command = mutableListOf(
            "$native/libproot.so",
            "--kill-on-exit",
            "--link2symlink",
            "-r", rootfs.path,
            "-b", "/dev",
            "-b", "/proc",
            "-b", "/sys",
            "-b", "/storage",
            "-b", "${tmp.path}:/tmp",
            "-w", "/opt/lyrion"
        )
        command += listOf("-b", "/storage/emulated/0", "-b", "${cache.path}:/data/cache")
        command += listOf(
            "/usr/bin/perl", "slimserver.pl",
            "--prefsdir", Storage.prefs.path,
            "--cachedir", "/data/cache",
            "--cliaddr", "127.0.0.1",
            "--logdir", Storage.logs.path,
            "--httpport", port.toString(),
            "--norestart"
        )

        val output = File(Storage.logs, "output.log")
        if (output.length() > 0) {
            val previous = File(Storage.logs, "output.previous.log")
            previous.delete()
            output.renameTo(previous)
        }
        val builder = ProcessBuilder(command).redirectErrorStream(true).redirectOutput(output)
        builder.environment().apply {
            clear()
            put("PROOT_LOADER", "$native/libproot_loader.so")
            put("PROOT_TMP_DIR", tmp.path)
            put("LD_LIBRARY_PATH", "${libs.path}:$native")
            put("PATH", "/usr/sbin:/usr/bin:/sbin:/bin")
            put("HOME", Storage.root.path)
            put("TMPDIR", "/tmp")
            put("LANG", "C.UTF-8")
            put("TZ", TimeZone.getDefault().id)
            put("LYRIONGO_TOKEN", Settings(context).token)
        }
        return builder.start()
    }

    private fun installPlugin(source: String, target: File) {
        val children = context.assets.list(source).orEmpty()
        if (children.isEmpty()) {
            target.parentFile?.mkdirs()
            context.assets.open(source).use { input -> target.outputStream().use { input.copyTo(it) } }
        } else {
            children.forEach { installPlugin("$source/$it", File(target, it)) }
        }
    }

    private fun writeSystemFiles() {
        val connectivity = context.getSystemService(ConnectivityManager::class.java)
        val servers = connectivity.activeNetwork
            ?.let { connectivity.getLinkProperties(it) }
            ?.dnsServers?.mapNotNull { it.hostAddress }.orEmpty()
        File(rootfs, "etc/resolv.conf").apply {
            delete()
            writeText((servers + "1.1.1.1").joinToString("") { "nameserver $it\n" })
        }
        File(rootfs, "etc/hosts").apply {
            delete()
            writeText("127.0.0.1 localhost\n::1 localhost\n")
        }
        val passwd = File(rootfs, "etc/passwd")
        val uid = Os.getuid()
        if (passwd.readLines().none { it.startsWith("lyrion:") }) {
            passwd.appendText("lyrion:x:$uid:$uid::${Storage.root.path}:/bin/sh\n")
        }
    }

    private fun remove(file: File) {
        if (file.exists()) ProcessBuilder("/system/bin/rm", "-rf", file.path).start().waitFor()
    }
}
