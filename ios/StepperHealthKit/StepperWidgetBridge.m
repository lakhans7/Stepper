//
//  StepperWidgetBridge.m
//  StepperHealthKit
//
//  Objective-C bridging file that exposes the Swift StepperWidgetBridge class
//  (see StepperWidgetBridge.swift) to React Native as NativeModules.StepperWidgetBridge.
//  RN's old-architecture macro bridging (RCT_EXTERN_MODULE / RCT_EXTERN_METHOD)
//  is used here rather than annotating the Swift class directly, since that
//  is the most reliable way to bridge a Swift-implemented native module in
//  RN 0.76's default (non-Turbo) module registration path.
//

#import <React/RCTBridgeModule.h>

@interface RCT_EXTERN_MODULE(StepperWidgetBridge, NSObject)

RCT_EXTERN_METHOD(updateSnapshot:(NSString *)snapshotJson
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)

@end
