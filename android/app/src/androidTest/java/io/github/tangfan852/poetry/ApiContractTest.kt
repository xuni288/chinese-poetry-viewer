package io.github.tangfan852.poetry

import android.net.Uri
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class ApiContractTest {

    @Test
    fun randomFiltersMatchSharedContract() {
        val instrumentation = InstrumentationRegistry.getInstrumentation()
        val context = instrumentation.targetContext
        val contract = JSONObject(instrumentation.context.assets.open("api-contract.json").bufferedReader().use { it.readText() })
        val cases = contract.getJSONArray("cases")
        val dbFile = DatabaseInstaller.ensureInstalled(context) { _, _ -> }

        PoetryApiServer(dbFile).use { server ->
            for (i in 0 until cases.length()) {
                val testCase = cases.getJSONObject(i)
                val response = server.handle(Uri.parse("https://appassets.androidplatform.net${testCase.getString("path")}"))
                assertEquals(testCase.getString("name"), testCase.getInt("status"), response.statusCode)
                if (!testCase.has("poem")) continue
                val body = JSONObject(response.data!!.bufferedReader().use { it.readText() })
                val expected = testCase.getJSONObject("poem")
                for (field in expected.keys()) {
                    assertEquals(testCase.getString("name"), expected.getString(field), body.getJSONObject("poem").getString(field))
                }
            }
        }
    }

    @Test
    fun traditionalSourceIsPreserved() {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val dbFile = DatabaseInstaller.ensureInstalled(context) { _, _ -> }
        PoetryApiServer(dbFile).use { server ->
            val response = server.handle(Uri.parse("https://appassets.androidplatform.net/api/poems/345288?script=trad"))
            val poem = JSONObject(response.data!!.bufferedReader().use { it.readText() }).getJSONObject("poem")
            assertEquals("trad", poem.getString("sourceScript"))
            assertEquals("牀前明月光，疑是地上霜。", poem.getJSONObject("original").getJSONArray("paragraphs").getString(0))
        }
    }
}
