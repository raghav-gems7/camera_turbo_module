# Native Camera Module Implementation Guide

This document explains the native camera module implementation in this React Native project, step by step.

The goal of the module is simple:

- Define a JavaScript contract for a native module.
- Implement the module on Android.
- Implement the module on iOS.
- Register everything correctly so React Native can call it from JS.

Important note:

- This project uses React Native `0.85.2` with the new architecture enabled.
- The JavaScript side is written as a TurboModule spec.
- Android follows the TurboModule codegen pattern directly.
- iOS currently uses a standard native module export with `RCTBridgeModule` and `RCT_EXPORT_MODULE`, while still matching the same JS module name (`CameraModule`).
- So the JS contract is shared, but the iOS wiring is simpler than a fully generated iOS TurboModule class.

## 1. What We Built

We added a native module called `CameraModule` that exposes one function:

```ts
openCamera(): Promise<string>
```

From JavaScript, the app can call this function, and the native side will:

- Android: launch the camera intent.
- iOS: present the camera picker UI.

At the moment, the module resolves the promise after opening the camera UI. It does not yet return a captured image back to JS.

## 2. JS Contract

File: `src/native/NativeCamera.ts`

```ts
// Why this matters:
// This is your contract
// Codegen reads this file and generates native code

import { TurboModule, TurboModuleRegistry } from 'react-native';

export interface Spec extends TurboModule {
  openCamera(): Promise<string>;
}

export default TurboModuleRegistry.getEnforcing<Spec>('CameraModule');
```

Line by line:

  React Native codegen uses this file to understand the module name and the method signatures.

- `import { TurboModule, TurboModuleRegistry } from 'react-native';`  
  - `TurboModule` is the base interface for new-architecture modules.
  - `TurboModuleRegistry` is how JS looks up a native module by name.

- `export interface Spec extends TurboModule { ... }`  
  This defines the shape of the module.

- `openCamera(): Promise<string>;`  
  This says:
  - the module has a method called `openCamera`
  - it returns a promise
  - the resolved value is a string

- `export default TurboModuleRegistry.getEnforcing<Spec>('CameraModule');`  
  This creates a JS wrapper around the native module named `CameraModule`.
  - `getEnforcing` means the app will throw if the module is missing.
  - The string `'CameraModule'` must match the native registration name on Android and iOS.

## 3. Why the JS Name Matters

The string `CameraModule` is the bridge between JS and native.

If you change the JS lookup name:

```ts
TurboModuleRegistry.getEnforcing<Spec>('CameraModule')
```

then the native code must register the same name.

That is why the Android annotation and the iOS export both use `CameraModule`.

## 4. Android Implementation

File: `android/app/src/main/java/com/nativemoduleapp/CameraModule.kt`

```kt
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
```

Line by line:

- `package com.nativemoduleapp`  
  Declares the Kotlin package for the module.

- `import android.content.Intent`  
  Used to create the camera intent.

- `import android.provider.MediaStore`  
  Provides the `ACTION_IMAGE_CAPTURE` action constant.

- `import com.facebook.proguard.annotations.DoNotStrip`  
  Prevents code shrinking tools from stripping the module class.

- `import com.facebook.react.bridge.Promise`  
  Promise type used by React Native native modules.

- `import com.facebook.react.bridge.ReactApplicationContext`  
  The React Native application context passed to the module.

- `import com.facebook.react.module.annotations.ReactModule`  
  Annotation used by React Native codegen / module registration.

- `import com.facebook.fbreact.specs.NativeCameraSpec`  
  The generated base class from the JS spec.

- `@DoNotStrip`  
  Protects the class from minification / stripping.

- `@ReactModule(name = "CameraModule")`  
  Registers the module under the same name used in JS.

- `class CameraModule(reactContext: ReactApplicationContext) : NativeCameraSpec(reactContext)`  
  Creates the module class and extends the generated spec base class.

- `override fun openCamera(promise: Promise)`  
  Implements the JS method defined in `NativeCamera.ts`.

- `try { ... } catch (e: Exception)`  
  Basic exception protection so failures are returned through the promise instead of crashing.

- `val activity = currentActivity`  
  Gets the current foreground Android activity.

- `if (activity == null) { ... }`  
  If the app is not currently attached to an activity, we cannot launch the camera UI.

- `promise.reject("NO_ACTIVITY", "No active Android activity")`  
  Rejects the JS promise with a clear error code and message.

- `val intent = Intent(MediaStore.ACTION_IMAGE_CAPTURE)`  
  Creates an intent that asks Android to open the system camera app.

- `if (intent.resolveActivity(activity.packageManager) == null) { ... }`  
  Checks whether the device has any app that can handle the camera intent.

- `activity.startActivity(intent)`  
  Launches the camera app.

- `promise.resolve("Camera intent launched")`  
  Resolves the promise once the intent is fired.

- `promise.reject("ERROR", e)`  
  Returns unexpected errors to JS.

### Android behavior note

This module launches the camera app, but it does not yet capture the returned photo or URI. If you want real photo output, the next step would be:

- use `ActivityResultLauncher`, or
- launch a camera capture flow with a file URI,
- then resolve the promise with the captured image path.

## 5. iOS Implementation

Files:

- `ios/NativeModuleApp/CameraModule.h`
- `ios/NativeModuleApp/CameraModule.mm`

### Header file

```objc
#import <React/RCTBridgeModule.h>

@interface CameraModule : NSObject <RCTBridgeModule>
@end
```

Line by line:

- `#import <React/RCTBridgeModule.h>`  
  Imports the React Native protocol that lets Objective-C classes expose methods to JS.

- `@interface CameraModule : NSObject <RCTBridgeModule>`  
  Declares a native module class named `CameraModule`.

- `@end`  
  Ends the interface declaration.

### Implementation file

```objc
#import "CameraModule.h"

#import <React/RCTUtils.h>
#import <UIKit/UIKit.h>

@implementation CameraModule

RCT_EXPORT_MODULE(CameraModule)

- (dispatch_queue_t)methodQueue
{
  return dispatch_get_main_queue();
}

RCT_EXPORT_METHOD(openCamera:(RCTPromiseResolveBlock)resolve rejecter:(RCTPromiseRejectBlock)reject)
{
  dispatch_async(dispatch_get_main_queue(), ^{
    if (![UIImagePickerController isSourceTypeAvailable:UIImagePickerControllerSourceTypeCamera]) {
      reject(@"NO_CAMERA", @"Camera is not available on this device", nil);
      return;
    }

    UIViewController *presentingViewController = RCTPresentedViewController();
    if (presentingViewController == nil) {
      reject(@"NO_VIEW_CONTROLLER", @"Unable to find a view controller to present from", nil);
      return;
    }

    UIImagePickerController *picker = [UIImagePickerController new];
    picker.sourceType = UIImagePickerControllerSourceTypeCamera;
    picker.cameraCaptureMode = UIImagePickerControllerCameraCaptureModePhoto;
    picker.allowsEditing = NO;

    [presentingViewController presentViewController:picker animated:YES completion:nil];
    resolve(@"Camera presented");
  });
}

@end
```

Line by line:

- `#import "CameraModule.h"`  
  Includes the module declaration.

- `#import <React/RCTUtils.h>`  
  Gives access to React Native helper utilities such as `RCTPresentedViewController()`.

- `#import <UIKit/UIKit.h>`  
  Required for UIKit UI components like `UIImagePickerController`.

- `@implementation CameraModule`  
  Starts the class implementation.

- `RCT_EXPORT_MODULE(CameraModule)`  
  Exposes this class to React Native under the module name `CameraModule`.

- `- (dispatch_queue_t)methodQueue`  
  Tells React Native which queue to run module methods on.

- `return dispatch_get_main_queue();`  
  Camera UI must run on the main thread, so we force that here.

- `RCT_EXPORT_METHOD(openCamera:(RCTPromiseResolveBlock)resolve rejecter:(RCTPromiseRejectBlock)reject)`  
  Exposes an asynchronous method to JS that uses promise resolve/reject callbacks.

- `dispatch_async(dispatch_get_main_queue(), ^{ ... });`  
  Ensures the UI presentation happens on the main thread.

- `if (![UIImagePickerController isSourceTypeAvailable:UIImagePickerControllerSourceTypeCamera]) { ... }`  
  Checks whether the device supports camera capture.

- `reject(@"NO_CAMERA", @"Camera is not available on this device", nil);`  
  Returns a structured error back to JS.

- `UIViewController *presentingViewController = RCTPresentedViewController();`  
  Finds the currently visible view controller from which we can present the camera UI.

- `if (presentingViewController == nil) { ... }`  
  Protects against presentation failure when there is no active view controller.

- `UIImagePickerController *picker = [UIImagePickerController new];`  
  Creates the built-in iOS camera picker controller.

- `picker.sourceType = UIImagePickerControllerSourceTypeCamera;`  
  Tells the picker to use the camera, not the photo library.

- `picker.cameraCaptureMode = UIImagePickerControllerCameraCaptureModePhoto;`  
  Sets the mode to still photo capture.

- `picker.allowsEditing = NO;`  
  Disables post-capture editing UI.

- `[presentingViewController presentViewController:picker animated:YES completion:nil];`  
  Presents the camera interface.

- `resolve(@"Camera presented");`  
  Resolves the promise after presentation succeeds.

- `@end`  
  Ends the class implementation.

### iOS behavior note

This implementation opens the camera UI, but it does not yet implement `UIImagePickerControllerDelegate` to receive the actual captured image. That means:

- JS gets confirmation that the camera was presented.
- JS does not yet get the captured photo data.

To return the photo later, the module would need delegate methods like:

- `imagePickerController:didFinishPickingMediaWithInfo:`
- `imagePickerControllerDidCancel:`

## 6. iOS Permission

File: `ios/NativeModuleApp/Info.plist`

We added:

```xml
<key>NSCameraUsageDescription</key>
<string>This app needs camera access to take photos.</string>
```

Why this matters:

- iOS requires every app that uses the camera to declare a human-readable usage description.
- If this key is missing, the app will crash or fail when trying to access the camera.

The message is what the user sees in the iOS system permission prompt.

## 7. Xcode Project Registration

File: `ios/NativeModuleApp.xcodeproj/project.pbxproj`

We added the camera files to the Xcode project so Xcode knows they exist and compiles them.

The important parts are:

- `PBXFileReference` entries for `CameraModule.h` and `CameraModule.mm`
- `PBXBuildFile` entry for `CameraModule.mm`
- The `NativeModuleApp` group includes both files
- The `Sources` build phase compiles `CameraModule.mm`

Why this matters:

- Simply creating the file on disk is not enough for Xcode.
- Xcode must also know the file is part of the app target.
- If the file is not in the Sources build phase, it will not compile into the app.

## 8. How JS Finds the Native Module

The complete lookup path is:

1. JS imports `src/native/NativeCamera.ts`.
2. That file calls `TurboModuleRegistry.getEnforcing('CameraModule')`.
3. React Native looks for a native module registered as `CameraModule`.
4. Android finds `@ReactModule(name = "CameraModule")`.
5. iOS finds `RCT_EXPORT_MODULE(CameraModule)`.

This name matching is the core requirement for the bridge to work.

## 9. Why `Promise` Is Used

Both platforms use promise-based async methods because camera launch is not a synchronous operation.

In JS, this gives a simple API:

```ts
await NativeCamera.openCamera();
```

If something fails, the promise rejects and JS can handle the error with `try/catch`.

## 10. What Codegen Does Here

The `codegenConfig` in `package.json` says:

```json
"codegenConfig": {
  "name": "CameraModuleSpec",
  "type": "modules",
  "jsSrcsDir": "src/native"
}
```

This tells React Native:

- look in `src/native`
- treat the files there as native module specs
- generate native typing/scaffolding from those specs

In this project:

- Android is directly using the generated spec class `NativeCameraSpec`.
- iOS is manually exported, but still uses the same public contract.

## 11. Current End-to-End Flow

Here is the full path when the JS method is called:

1. JS calls `NativeCamera.openCamera()`.
2. The TurboModule registry resolves the module by name.
3. The Android or iOS native code handles the call.
4. The native code checks for camera availability.
5. The camera UI is launched.
6. The promise resolves with a status string.

## 12. Important Limitations of the Current Implementation

This implementation is a good learning foundation, but there are a few limitations:

- It does not return an image file path yet.
- It does not save the photo to disk.
- It does not handle camera cancellation on iOS.
- It does not handle Android photo result callbacks.
- It launches the camera UI, but it is not yet a full photo capture pipeline.

## 13. How You Would Extend It Later

If you want to evolve this into a real photo capture feature, the next improvements would be:

- return the captured image URI to JS
- save the image to a temporary file
- add a shared error model for both platforms
- handle cancel actions cleanly
- add a small JS wrapper like:

```ts
export async function openCamera() {
  try {
    return await NativeCamera.openCamera();
  } catch (error) {
    console.error(error);
    throw error;
  }
}
```

## 14. Practical Learning Summary

The key idea to remember is:

- JS defines the API.
- Native code must match the API name and method signature.
- Android and iOS can implement the same feature differently internally.
- The module name must be identical everywhere.

If you understand the flow below, you understand the whole feature:

`JS spec -> module name -> native registration -> native implementation -> promise result`

## 15. Files Changed in This Implementation

- `src/native/NativeCamera.ts`
- `android/app/src/main/java/com/nativemoduleapp/CameraModule.kt`
- `ios/NativeModuleApp/CameraModule.h`
- `ios/NativeModuleApp/CameraModule.mm`
- `ios/NativeModuleApp/Info.plist`
- `ios/NativeModuleApp.xcodeproj/project.pbxproj`

## 16. Final Takeaway

This project is now a working reference for how a React Native native module is wired across:

- the JS contract
- Android native code
- iOS native code
- app permissions
- Xcode and Gradle registration

If you reread this document after a few days, the most important mental model is:

the JS file is the contract, and the native files are the platform-specific implementations of that contract.
