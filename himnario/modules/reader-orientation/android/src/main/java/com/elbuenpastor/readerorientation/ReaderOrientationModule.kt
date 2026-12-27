package com.elbuenpastor.readerorientation

import android.content.pm.ActivityInfo
import android.content.res.Configuration
import android.view.Surface
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class ReaderOrientationModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("ReaderOrientation")

    Function("getCurrentOrientation") {
      val activity = appContext.currentActivity ?: return@Function "portrait"
      val orientation = activity.resources.configuration.orientation
      if (orientation != Configuration.ORIENTATION_LANDSCAPE) {
        return@Function "portrait"
      }
      @Suppress("DEPRECATION")
      val rotation = activity.display?.rotation ?: activity.windowManager.defaultDisplay.rotation
      return@Function when (rotation) {
        Surface.ROTATION_270 -> "landscapeLeft"
        else -> "landscapeRight"
      }
    }

    AsyncFunction("setMode") { mode: String ->
      val activity = appContext.currentActivity ?: return@AsyncFunction false
      val target = when (mode) {
        "auto" -> ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
        "landscape" -> ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
        "landscapeLeft" -> ActivityInfo.SCREEN_ORIENTATION_REVERSE_LANDSCAPE
        "landscapeRight" -> ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE
        else -> ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
      }
      activity.runOnUiThread {
        activity.requestedOrientation = target
      }
      return@AsyncFunction true
    }
  }
}
