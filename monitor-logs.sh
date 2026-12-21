adb logcat -c
adb logcat *:S ReactNative:V ReactNativeJS:V | grep -iE "alarm|audio|tasktimer|daycontroller|error|warn|exception"