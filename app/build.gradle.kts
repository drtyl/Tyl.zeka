plugins { id("com.android.application") }

val anahtar: String? = System.getenv("ANAHTAR_YOLU")
val surum = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()

android {
    namespace = "com.drtyl.kabuk"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.drtyl.kabuk"
        minSdk = 29
        targetSdk = 34
        versionCode = surum
        versionName = "1.$surum"
    }

    signingConfigs {
        if (anahtar != null) create("sabit") {
            storeFile = file(anahtar)
            storePassword = System.getenv("ANAHTAR_SIFRESI")
            keyAlias = "kabuk"
            keyPassword = System.getenv("ANAHTAR_SIFRESI")
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            if (anahtar != null) signingConfig = signingConfigs.getByName("sabit")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    packaging { jniLibs { useLegacyPackaging = true } }
    lint { checkReleaseBuilds = false; abortOnError = false }
}

// Tek kütüphane: sayfa ile telefon arasındaki köprünün güvenli yolu
dependencies { implementation("androidx.webkit:webkit:1.12.1") }
