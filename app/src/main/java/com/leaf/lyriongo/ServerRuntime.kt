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
    val data = File(context.filesDir, "lyrion")
    val logs = File(data, "logs")
    val output = File(logs, "output.log")

    private val abi: String
        get() = when (val name = File(context.applicationInfo.nativeLibraryDir).name) {
            "arm64" -> "arm64-v8a"
            "arm" -> "armeabi-v7a"
            "x86", "x86_64" -> name
            else -> error("Unsupported architecture: $name")
        }

    private val bundledVersion: String
        get() = context.assets.open("rootfs-$abi.version").bufferedReader().use { it.readText().trim() }

    val needsInstall: Boolean
        get() {
            val marker = File(rootfs, ".version")
            return !marker.exists() || marker.readText() != bundledVersion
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
        File(rootfs, ".version").writeText(bundledVersion)
    }

    fun launch(port: Int): Process {
        listOf(libs, tmp, logs, File(data, "prefs"), File(data, "cache"), File(data, "playlists"))
            .forEach { it.mkdirs() }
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
            "-b", "${data.path}:/data/lyrion",
            "-b", "${tmp.path}:/tmp",
            "-w", "/opt/lyrion"
        )
        if (File("/storage/emulated/0").canRead()) command += listOf("-b", "/storage/emulated/0")
        command += listOf(
            "/usr/bin/perl", "slimserver.pl",
            "--prefsdir", "/data/lyrion/prefs",
            "--cachedir", "/data/lyrion/cache",
            "--logdir", "/data/lyrion/logs",
            "--httpport", port.toString(),
            "--norestart"
        )

        val builder = ProcessBuilder(command).redirectErrorStream(true).redirectOutput(output)
        builder.environment().apply {
            clear()
            put("PROOT_LOADER", "$native/libproot_loader.so")
            put("PROOT_TMP_DIR", tmp.path)
            put("LD_LIBRARY_PATH", "${libs.path}:$native")
            put("PATH", "/usr/sbin:/usr/bin:/sbin:/bin")
            put("HOME", "/data/lyrion")
            put("TMPDIR", "/tmp")
            put("LANG", "C.UTF-8")
            put("TZ", TimeZone.getDefault().id)
        }
        return builder.start()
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
            passwd.appendText("lyrion:x:$uid:$uid::/data/lyrion:/bin/sh\n")
        }
    }

    private fun remove(file: File) {
        if (file.exists()) ProcessBuilder("/system/bin/rm", "-rf", file.path).start().waitFor()
    }
}
