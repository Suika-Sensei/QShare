plugins {
    id("com.android.library")
    id("org.jetbrains.kotlin.android")
}

// Where updates come from is settings, not code: it is kept in the one
// `.env` file at the root of the repository and compiled in from there, so
// the running app still cannot be pointed at another site (see UpdateSource)
val settings: Map<String, String> = run {
    val values = mutableMapOf<String, String>()
    val root = rootProject.projectDir.resolve("../../..")
    listOf(".env", ".env.local").forEach { name ->
        val file = root.resolve(name)
        if (!file.exists()) return@forEach
        file.readLines().forEach { line ->
            val match = Regex("""^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$""").find(line)
            if (match != null) {
                values[match.groupValues[1]] =
                    match.groupValues[2].trim().trim('"', '\'')
            }
        }
    }
    values
}

/** The address with exactly one slash at the end, or "" */
fun setting(name: String, fallback: String = "") = settings[name]?.takeIf { it.isNotBlank() } ?: fallback
val updateOrigin = setting("UPDATE_URL").trimEnd('/').let { if (it.isEmpty()) "" else "$it/" }

android {
    namespace = "app.qshare.update"
    compileSdk = 36

    defaultConfig {
        minSdk = 24
        consumerProguardFiles("consumer-rules.pro")

        buildConfigField("String", "UPDATE_ORIGIN", "\"$updateOrigin\"")
        buildConfigField("String", "UPDATE_PUBLIC_KEY", "\"${setting("UPDATE_PUBLIC_KEY")}\"")
        buildConfigField("long", "UPDATE_EVERY_HOURS", "${setting("UPDATE_EVERY_HOURS", "12")}L")
    }

    buildFeatures {
        buildConfig = true
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_1_8
        targetCompatibility = JavaVersion.VERSION_1_8
    }
    kotlinOptions {
        jvmTarget = "1.8"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.9.0")
    // the background check; it survives reboots and the app being closed
    implementation("androidx.work:work-runtime-ktx:2.9.1")
    // Ed25519 checking works out of the box only from Android 13 on, and the
    // app goes back to Android 7: this is the same maths in pure Java
    implementation("net.i2p.crypto:eddsa:0.3.0")
    implementation(project(":tauri-android"))
}
