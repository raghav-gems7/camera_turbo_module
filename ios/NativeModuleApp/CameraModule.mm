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
