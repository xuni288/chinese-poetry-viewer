package io.github.tangfan852.poetry

import org.junit.After
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.InputStream
import java.security.MessageDigest
import java.util.Collections
import java.util.Enumeration
import java.util.zip.GZIPOutputStream

class DatabaseInstallerTest {

    private lateinit var directory: File

    @Before
    fun setUp() {
        directory = File.createTempFile("poetry-installer", "").apply {
            delete()
            mkdirs()
        }
    }

    @After
    fun tearDown() {
        directory.listFiles()?.forEach { it.delete() }
        directory.delete()
    }

    @Test
    fun firstInstallCommitsVerifiedDatabaseAndReadyMarker() {
        val content = "verified database content".toByteArray()
        val info = manifest(content)
        val dbFile = File(directory, info.dbName)
        val readyFile = File(directory, info.readyName)

        val installed = DatabaseInstaller.installVerified(info, dbFile, readyFile, gzipParts(content), noProgress)

        assertEquals(dbFile, installed)
        assertArrayEquals(content, dbFile.readBytes())
        assertTrue(DatabaseInstaller.isInstalled(info, dbFile, readyFile))
        assertFalse(File(directory, "${info.dbName}.tmp").exists())
    }

    @Test
    fun failedUpgradeKeepsPreviousDatabase() {
        val oldDb = File(directory, "poetry_v1_old.db").apply { writeText("old database") }
        val oldReady = File(directory, "poetry_v1_old.ready").apply { writeText("old ready") }
        val expected = "new database".toByteArray()
        val info = manifest(expected)
        val dbFile = File(directory, info.dbName)
        val readyFile = File(directory, info.readyName)

        assertThrows(java.io.IOException::class.java) {
            DatabaseInstaller.installVerified(info, dbFile, readyFile, gzipParts("corrupted".toByteArray()), noProgress)
        }

        assertEquals("old database", oldDb.readText())
        assertEquals("old ready", oldReady.readText())
        assertFalse(dbFile.exists())
        assertFalse(readyFile.exists())
    }

    @Test
    fun successfulUpgradeRemovesOldDatabaseOnlyAfterCommit() {
        val oldDb = File(directory, "poetry_v1_old.db").apply { writeText("old database") }
        val oldReady = File(directory, "poetry_v1_old.ready").apply { writeText("old ready") }
        val content = "new database".toByteArray()
        val info = manifest(content)
        val dbFile = File(directory, info.dbName)
        val readyFile = File(directory, info.readyName)

        DatabaseInstaller.installVerified(info, dbFile, readyFile, gzipParts(content), noProgress)

        assertArrayEquals(content, dbFile.readBytes())
        assertFalse(oldDb.exists())
        assertFalse(oldReady.exists())
    }

    @Test
    fun changedReadyMarkerRequiresReinstall() {
        val content = "database".toByteArray()
        val info = manifest(content)
        val dbFile = File(directory, info.dbName)
        val readyFile = File(directory, info.readyName)
        DatabaseInstaller.installVerified(info, dbFile, readyFile, gzipParts(content), noProgress)

        readyFile.writeText("stale marker")

        assertFalse(DatabaseInstaller.isInstalled(info, dbFile, readyFile))
    }

    @Test
    fun insufficientSpaceIsRejectedBeforeExtraction() {
        val error = assertThrows(DatabaseInstaller.InsufficientSpaceException::class.java) {
            DatabaseInstaller.requireSpace(32L * 1024L * 1024L, 1024L)
        }
        assertEquals(32L * 1024L * 1024L + 1024L, error.requiredBytes)
    }

    private val noProgress: (Long, Long) -> Unit = { _, _ -> }

    private fun manifest(content: ByteArray) = ManifestInfo(
        version = 2,
        dataVersion = sha256(content),
        upstreamCommit = "b8594f81a89752241442f2ce267d6f66f96704ee",
        totalBytes = content.size.toLong(),
        sha256 = sha256(content),
        parts = listOf("part_00.gzpart", "part_01.gzpart")
    )

    private fun gzipParts(content: ByteArray): Enumeration<InputStream> {
        val compressed = ByteArrayOutputStream().also { output ->
            GZIPOutputStream(output).use { it.write(content) }
        }.toByteArray()
        val split = compressed.size / 2
        return Collections.enumeration(
            listOf(
                ByteArrayInputStream(compressed.copyOfRange(0, split)),
                ByteArrayInputStream(compressed.copyOfRange(split, compressed.size))
            )
        )
    }

    private fun sha256(content: ByteArray): String =
        MessageDigest.getInstance("SHA-256").digest(content).joinToString("") { "%02x".format(it.toInt() and 0xff) }
}
