import groovy.json.JsonSlurper
import java.io.File

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val versionManifest = JsonSlurper().parse(File(rootProject.projectDir.parentFile, "version.json")) as Map<*, *>
val currentRelease = (versionManifest["releases"] as List<*>).last() as Map<*, *>
val currentVersionName = requireNotNull(currentRelease["version"]) as String
val currentVersionCode = (requireNotNull(currentRelease["versionCode"]) as Number).toInt()

android {
    namespace = "io.github.tangfan852.poetry"
    compileSdk = 35

    defaultConfig {
        applicationId = "io.github.tangfan852.poetry"
        minSdk = 24
        targetSdk = 35
        versionCode = currentVersionCode
        versionName = currentVersionName
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }

    sourceSets {
        getByName("androidTest").assets.srcDir("../../contracts")
    }

    signingConfigs {
        create("releaseSign") {
            val ksPath = System.getenv("KEYSTORE_PATH")
            if (!ksPath.isNullOrBlank()) {
                storeFile = File(ksPath)
                storePassword = System.getenv("KEYSTORE_PASSWORD")
                    ?: error("KEYSTORE_PASSWORD is required for release signing")
                keyAlias = System.getenv("KEY_ALIAS")
                    ?: error("KEY_ALIAS is required for release signing")
                keyPassword = System.getenv("KEY_PASSWORD")
                    ?: error("KEY_PASSWORD is required for release signing")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            // Release builds must never silently fall back to a debug or temporary certificate.
            signingConfig = signingConfigs.getByName("releaseSign")
        }
    }

    buildFeatures {
        buildConfig = true
    }

    androidResources {
        noCompress += listOf("gzpart")
    }

    packaging {
        jniLibs {
            useLegacyPackaging = false
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.activity:activity-ktx:1.9.3")
    implementation("androidx.webkit:webkit:1.12.1")
    implementation("androidx.sqlite:sqlite:2.5.0")
    implementation("androidx.sqlite:sqlite-bundled:2.5.0")
    testImplementation("junit:junit:4.13.2")
    androidTestImplementation("androidx.test.ext:junit:1.2.1")
    androidTestImplementation("androidx.test:runner:1.6.2")
}
