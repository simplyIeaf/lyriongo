plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val versionMatch = Regex("""(?m)^\s*version\s*=\s*"(\d+)\.(\d+)\.(\d+)"""")
    .find(rootProject.file("version.toml").readText())
    ?.destructured
    ?: error("version.toml needs a line like version = \"1.0.0\"")
val (major, minor, patch) = versionMatch

android {
    namespace = "com.leaf.lyriongo"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.leaf.lyriongo"
        minSdk = 26
        targetSdk = 34
        versionCode = major.toInt() * 10000 + minor.toInt() * 100 + patch.toInt()
        versionName = "$major.$minor.$patch"
        ndk { abiFilters += listOf("arm64-v8a", "armeabi-v7a", "x86_64") }
    }

    signingConfigs {
        getByName("debug") {
            storeFile = rootProject.file("keystore/debug.keystore")
        }
    }

    androidResources { noCompress += "bin" }

    packaging {
        jniLibs {
            useLegacyPackaging = true
            keepDebugSymbols += "**/*.so"
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions { jvmTarget = "17" }
}

dependencies {
    implementation("org.apache.commons:commons-compress:1.26.2")
}
