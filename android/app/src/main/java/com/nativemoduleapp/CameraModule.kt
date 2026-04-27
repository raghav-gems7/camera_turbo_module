package com.nativemoduleapp

import android.content.Intent
import android.provider.MediaStore
import com.facebook.proguard.annotations.DoNotStrip
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.annotations.ReactModule
import com.facebook.fbreact.specs.NativeCameraSpec

@DoNotStrip
@ReactModule(name = "CameraModule")
class CameraModule(reactContext: ReactApplicationContext) :
  NativeCameraSpec(reactContext) {

  override fun openCamera(promise: Promise) {
    try {
      val activity = currentActivity
      if (activity == null) {
        promise.reject("NO_ACTIVITY", "No active Android activity")
        return
      }

      val intent = Intent(MediaStore.ACTION_IMAGE_CAPTURE)
      if (intent.resolveActivity(activity.packageManager) == null) {
        promise.reject("NO_CAMERA_APP", "No camera app found on device")
        return
      }

      activity.startActivity(intent)
      promise.resolve("Camera intent launched")
    } catch (e: Exception) {
      promise.reject("ERROR", e)
    }
  }
}
