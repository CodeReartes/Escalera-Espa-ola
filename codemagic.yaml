workflows:
name: Android Build
instance_type: mac_mini
triggering:
events:
- push
scripts:
- name: Build Android Release
script: ./gradlew assembleRelease
artifacts:
- build/outputs/apk/release/*.isApkWithoutServerUrl