package io.github.tangfan852.poetry

import android.content.Context
import android.content.res.AssetManager
import android.os.StatFs
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import java.io.InputStream
import java.io.SequenceInputStream
import java.io.SyncFailedException
import java.security.MessageDigest
import java.util.Enumeration
import java.util.zip.GZIPInputStream

internal data class ManifestInfo(
    val version: Int,
    val dataVersion: String,
    val upstreamCommit: String,
    val totalBytes: Long,
    val sha256: String,
    val parts: List<String>
) {
    val dbName: String get() = "poetry_v${version}_${dataVersion.take(16)}.db"
    val readyName: String get() = "poetry_v${version}_${dataVersion.take(16)}.ready"
    val readyToken: String get() = listOf("ready-v1", dataVersion, totalBytes.toString(), sha256).joinToString("\n")
}

object DatabaseInstaller {

    @Volatile
    private var cachedManifest: ManifestInfo? = null

    class InsufficientSpaceException(val availableBytes: Long, val requiredBytes: Long) :
        IOException("Insufficient storage: available=${availableBytes / (1024 * 1024)}MB, required=${requiredBytes / (1024 * 1024)}MB")

    private fun getManifest(context: Context): ManifestInfo {
        cachedManifest?.let { return it }
        val text = context.assets.open("db/manifest.json").bufferedReader(Charsets.UTF_8).use { it.readText() }
        val obj = JSONObject(text)
        val partsJson = obj.getJSONArray("parts")
        val parts = List(partsJson.length()) { i -> partsJson.getString(i) }
        val sha256 = obj.getString("sha256").lowercase()
        val dataVersion = obj.getString("dataVersion").lowercase()
        require(Regex("^[0-9a-f]{64}$").matches(sha256)) { "Invalid database SHA-256" }
        require(dataVersion == sha256) { "Database dataVersion must match its SHA-256" }
        require(parts.isNotEmpty() && parts.all { Regex("^part_[0-9]{2}\\.gzpart$").matches(it) }) {
            "Invalid database part list"
        }
        return ManifestInfo(
            version = obj.getInt("version"),
            dataVersion = dataVersion,
            upstreamCommit = obj.getString("upstreamCommit"),
            totalBytes = obj.getLong("totalBytes"),
            sha256 = sha256,
            parts = parts
        ).also { cachedManifest = it }
    }

    /** Fast path: compare the small ready marker and file size, without re-hashing the database on every launch. */
    fun getInstalledDbOrNull(context: Context): File? {
        return try {
            val info = getManifest(context)
            val dbFile = context.getDatabasePath(info.dbName)
            val readyFile = File(dbFile.parentFile ?: context.filesDir, info.readyName)
            if (isInstalled(info, dbFile, readyFile)) dbFile else null
        } catch (_: Exception) {
            null
        }
    }

    internal fun isInstalled(info: ManifestInfo, dbFile: File, readyFile: File): Boolean =
        readyFile.isFile &&
            dbFile.isFile &&
            dbFile.length() == info.totalBytes &&
            readyFile.readText(Charsets.UTF_8) == info.readyToken

    fun clearInstalled(context: Context) {
        try {
            val parentDir = context.getDatabasePath("poetry_v1.db").parentFile ?: return
            parentDir.listFiles()?.forEach { f ->
                if (f.name.startsWith("poetry_v")) f.delete()
            }
        } catch (_: Exception) {
        }
    }

    fun ensureInstalled(
        context: Context,
        onProgress: (writtenBytes: Long, totalBytes: Long) -> Unit
    ): File {
        getInstalledDbOrNull(context)?.let { existing ->
            val total = getManifest(context).totalBytes
            onProgress(total, total)
            return existing
        }

        val info = getManifest(context)
        val dbFile = context.getDatabasePath(info.dbName)
        val parentDir = dbFile.parentFile ?: context.filesDir
        if (!parentDir.exists() && !parentDir.mkdirs()) {
            throw IOException("Failed to create database directory: ${parentDir.absolutePath}")
        }
        val readyFile = File(parentDir, info.readyName)
        val availableBytes = try {
            StatFs(parentDir.absolutePath).availableBytes
        } catch (_: Exception) {
            Long.MAX_VALUE
        }
        requireSpace(availableBytes, info.totalBytes)

        val partEnum = object : Enumeration<InputStream> {
            private var index = 0
            override fun hasMoreElements(): Boolean = index < info.parts.size
            override fun nextElement(): InputStream {
                val path = "db/${info.parts[index++]}"
                return context.assets.open(path, AssetManager.ACCESS_STREAMING)
            }
        }
        return installVerified(info, dbFile, readyFile, partEnum, onProgress)
    }

    internal fun requireSpace(availableBytes: Long, totalBytes: Long) {
        val requiredBytes = totalBytes + 32L * 1024L * 1024L
        if (availableBytes < requiredBytes) throw InsufficientSpaceException(availableBytes, requiredBytes)
    }

    /** Pure file/install logic shared by Android and local JVM tests. */
    internal fun installVerified(
        info: ManifestInfo,
        dbFile: File,
        readyFile: File,
        parts: Enumeration<InputStream>,
        onProgress: (writtenBytes: Long, totalBytes: Long) -> Unit
    ): File {
        val parentDir = dbFile.parentFile ?: throw IOException("Database has no parent directory")
        val tmpFile = File(parentDir, "${dbFile.name}.tmp")
        val readyTmpFile = File(parentDir, "${readyFile.name}.tmp")

        // Keep every previous valid database until the new one is fully verified and committed.
        tmpFile.delete()
        readyTmpFile.delete()

        var written = 0L
        var lastPct = -1
        val digest = MessageDigest.getInstance("SHA-256")

        try {
            SequenceInputStream(parts).use { seqIn ->
                GZIPInputStream(seqIn, 131072).use { gzipIn ->
                    FileOutputStream(tmpFile).use { fos ->
                        val buffer = ByteArray(512 * 1024)
                        while (true) {
                            val read = gzipIn.read(buffer)
                            if (read <= 0) break
                            fos.write(buffer, 0, read)
                            digest.update(buffer, 0, read)
                            written += read
                            if (info.totalBytes > 0) {
                                val pct = ((written * 100L) / info.totalBytes).toInt().coerceIn(0, 100)
                                if (pct != lastPct) {
                                    lastPct = pct
                                    onProgress(written, info.totalBytes)
                                }
                            }
                        }
                        fos.flush()
                        try {
                            fos.fd.sync()
                        } catch (_: SyncFailedException) {
                        }
                    }
                }
            }

            if (written != info.totalBytes) {
                throw IOException("Database extraction size mismatch: expected ${info.totalBytes}, got $written")
            }
            val actualSha256 = digest.digest().toHexString()
            if (actualSha256 != info.sha256) {
                throw IOException("Database SHA-256 mismatch: expected ${info.sha256}, got $actualSha256")
            }

            if (dbFile.exists() && !dbFile.delete()) {
                throw IOException("Failed to replace stale database: ${dbFile.absolutePath}")
            }
            if (!tmpFile.renameTo(dbFile)) {
                throw IOException("Failed to atomically install database: ${dbFile.absolutePath}")
            }

            writeReadyMarker(readyTmpFile, info.readyToken)
            if (readyFile.exists() && !readyFile.delete()) {
                throw IOException("Failed to replace stale ready marker: ${readyFile.absolutePath}")
            }
            if (!readyTmpFile.renameTo(readyFile)) {
                throw IOException("Failed to atomically commit ready marker: ${readyFile.absolutePath}")
            }
        } catch (e: Exception) {
            tmpFile.delete()
            readyTmpFile.delete()
            throw e
        }

        // Old versions are removed only after both the database and its hash marker are committed.
        val keep = setOf(dbFile.name, readyFile.name)
        parentDir.listFiles()?.forEach { f ->
            if (f.name.startsWith("poetry_v") && f.name !in keep) f.delete()
        }

        onProgress(info.totalBytes, info.totalBytes)
        return dbFile
    }

    private fun writeReadyMarker(file: File, token: String) {
        FileOutputStream(file).use { output ->
            output.write(token.toByteArray(Charsets.UTF_8))
            output.flush()
            try {
                output.fd.sync()
            } catch (_: SyncFailedException) {
            }
        }
    }

    private fun ByteArray.toHexString(): String {
        val digits = "0123456789abcdef"
        val out = CharArray(size * 2)
        for (i in indices) {
            val value = this[i].toInt() and 0xff
            out[i * 2] = digits[value ushr 4]
            out[i * 2 + 1] = digits[value and 0x0f]
        }
        return String(out)
    }
}
