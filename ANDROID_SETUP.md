# Deploy Browser Arcade to Your Samsung Phone

## Step 1: Install Android Studio

1. Download Android Studio from <https://developer.android.com/studio>
2. Run the installer
3. Accept all default SDK components during setup (Android SDK, Emulator, Platform Tools)
4. Let it finish downloading — this can take a while

## Step 2: Install Samsung USB Driver

1. Download the driver from <https://developer.samsung.com/android-usb-driver>
2. Extract the zip and run the installer
3. Restart your PC after installation (recommended)

## Step 3: Enable Developer Options on Your Samsung Phone

1. Open **Settings** > **About Phone** > **Software Information**
2. Tap **Build Number** 7 times rapidly
3. You'll see a toast message: *"You are now a developer!"*
4. Go back to **Settings** — you'll now see **Developer Options**
5. Open **Developer Options** and turn on **USB Debugging**

## Step 4: Connect Your Phone

1. Plug your Samsung into your PC with a USB cable
2. On your phone, a dialog will appear: **"Allow USB debugging?"**
3. Check **"Always allow from this computer"**
4. Tap **OK**
5. Verify the connection — open a terminal and run:

   ```
   adb devices
   ```

   You should see your device listed.

## Step 5: Create the Android Project

1. Open Android Studio
2. Select **New Project** > **Empty Activity** (Compose or Views, either works)
3. Set the project name (e.g., `BrowserArcade`)
4. Set the package name (e.g., `com.yourname.browserarcade`)
5. Language: **Kotlin**
6. Minimum SDK: **API 24** (Android 7.0) or higher
7. Click **Finish**

## Step 6: Add the Game Files

1. In the Project view, navigate to `app/src/main/`
2. Right-click `main` > **New** > **Directory** > name it `assets`
3. Copy these files into `app/src/main/assets/`:
   - `index.html`
   - `style.css`
   - `game.js`

## Step 7: Set Up the WebView

Replace the contents of your `MainActivity.kt` with:

```kotlin
package com.yourname.browserarcade  // <- match your actual package name

import android.os.Bundle
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.appcompat.app.AppCompatActivity

class MainActivity : AppCompatActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val webView = WebView(this)
        webView.settings.javaScriptEnabled = true
        webView.settings.domStorageEnabled = true
        webView.settings.useWideViewPort = true
        webView.settings.loadWithOverviewMode = true
        webView.webViewClient = WebViewClient()
        webView.loadUrl("file:///android_asset/index.html")

        setContentView(webView)
    }

    @Deprecated("Use onBackPressedDispatcher instead")
    override fun onBackPressed() {
        super.onBackPressed()
    }
}
```

> **Note:** If your project uses Jetpack Compose, delete the default Compose code and use the above instead. You may also need to change the parent class or theme depending on your template. If using a Compose template, add this dependency to `build.gradle.kts` (app-level):
>
> ```
> implementation("androidx.appcompat:appcompat:1.6.1")
> ```
>
> And change the theme in `AndroidManifest.xml` to:
>
> ```xml
> android:theme="@style/Theme.AppCompat.NoActionBar"
> ```

## Step 8: Make It Fullscreen (Optional)

Add this to `AndroidManifest.xml` inside the `<activity>` tag:

```xml
android:screenOrientation="landscape"
android:configChanges="orientation|screenSize|keyboardHidden"
```

Your `<activity>` tag should look something like:

```xml
<activity
    android:name=".MainActivity"
    android:exported="true"
    android:screenOrientation="landscape"
    android:configChanges="orientation|screenSize|keyboardHidden"
    android:theme="@style/Theme.AppCompat.NoActionBar">
    <intent-filter>
        <action android:name="android.intent.action.MAIN" />
        <category android:name="android.intent.category.LAUNCHER" />
    </intent-filter>
</activity>
```

## Step 9: Run on Your Phone

1. Make sure your Samsung is plugged in and USB debugging is authorized
2. Your device should appear in the **device dropdown** at the top of Android Studio
3. Click the **Run** button (green play triangle)
4. The app will build, install, and launch on your phone automatically

## Troubleshooting

- **Phone not showing up?** Try a different USB cable (some are charge-only). Also check that the Samsung USB driver is installed.
- **"USB debugging not authorized"?** Unplug and re-plug. Revoke USB debugging authorizations in Developer Options and re-authorize.
- **Connection Assistant:** In Android Studio, go to **Tools > Troubleshoot Device Connections** for guided help.
- **adb not found?** The `adb` tool is at `C:\Users\<you>\AppData\Local\Android\Sdk\platform-tools\adb.exe`. Add that folder to your system PATH.
