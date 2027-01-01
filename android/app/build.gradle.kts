plugins { id("com.android.application") }

val maps = rootProject.file("../VERSION").readText().trim()
val parts = maps.split(".").map(String::toInt)
val bundled = layout.buildDirectory.dir("thistle-assets")
val bundle = tasks.register<Sync>("bundleWeb") { from(rootProject.file("../web")) { into("web"); exclude("sw.js", "icons/card.png", "**/*.rbis", "manifest.webmanifest") }; into(bundled) }

android {
    namespace = "xyz.etworks.thistle.maps"
    compileSdk = 36
    defaultConfig {
        applicationId = "xyz.etworks.thistle.maps"
        minSdk = 26
        targetSdk = 36
        versionCode = parts[0] * 10000 + parts[1] * 100 + parts.getOrElse(2) { 0 }
        versionName = maps
    }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    sourceSets.getByName("main").assets.directories.add(bundled.get().asFile.path)
    val store = System.getenv("ANDROID_KEYSTORE")
    if (store != null) signingConfigs.create("release") {
        storeFile = file(store)
        storePassword = System.getenv("ANDROID_KEYSTORE_PASSWORD")
        keyAlias = System.getenv("ANDROID_KEY_ALIAS")
        keyPassword = System.getenv("ANDROID_KEYSTORE_PASSWORD")
    }
    buildTypes { release { isMinifyEnabled = false; signingConfig = signingConfigs.getByName(if (store != null) "release" else "debug") } }
    lint { checkReleaseBuilds = false }
}
tasks.configureEach { if (name.startsWith("merge") && name.endsWith("Assets")) dependsOn(bundle) }
