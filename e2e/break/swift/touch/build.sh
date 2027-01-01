#!/bin/sh
# Makes a small iPhone program of everything a finger can turn, drag or type in.
#   sh e2e/break/swift/touch/build.sh             writes work/Touch.app for a real iPhone, unsigned
#   sh e2e/break/swift/touch/build.sh simulator   the same for the iOS Simulator, which needs no signing
# It compiles the library's sources and Touch.swift as one program, so it needs no project.
set -u
case ${1:-phone} in
  simulator) sdk=iphonesimulator; target=$(uname -m)-apple-ios17.0-simulator ;;
  *) sdk=iphoneos; target=arm64-apple-ios17.0 ;;
esac
here=$(cd "$(dirname "$0")" && pwd)
root=$(cd "$here/../../../.." && pwd)
app=$here/../work/Touch.app
work=$here/../work/touch.build
rm -rf "$app" "$work"; mkdir -p "$app/MetalUI_MetalUI.bundle" "$work"
res=$root/swift/Sources/MetalUI/Resources
# What SwiftPM would put in the package's own bundle.
for one in "$res"/*; do case $one in *.xcassets) ;; *) cp -R "$one" "$app/MetalUI_MetalUI.bundle/" ;; esac; done
xcrun actool "$res/MetalIcons.xcassets" --compile "$app/MetalUI_MetalUI.bundle" --platform "$sdk" --minimum-deployment-target 17.0 \
  --target-device iphone --output-format human-readable-text > "$work/actool.log" 2>&1 || { tail -5 "$work/actool.log"; exit 1; }
cat > "$work/Bundle.swift" <<'S'
import Foundation
extension Foundation.Bundle {
    static let module: Bundle = Bundle(url: Bundle.main.bundleURL.appendingPathComponent("MetalUI_MetalUI.bundle")) ?? .main
}
S
cat > "$app/MetalUI_MetalUI.bundle/Info.plist" <<'P'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict><key>CFBundleIdentifier</key><string>dev.metalui.resources</string><key>CFBundlePackageType</key><string>BNDL</string></dict></plist>
P
cat > "$app/Info.plist" <<'P'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleIdentifier</key><string>dev.metalui.touch</string>
<key>CFBundleName</key><string>Touch</string>
<key>CFBundleExecutable</key><string>Touch</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleShortVersionString</key><string>1.0</string>
<key>CFBundleVersion</key><string>1</string>
<key>LSRequiresIPhoneOS</key><true/>
<key>MinimumOSVersion</key><string>17.0</string>
<key>UIDeviceFamily</key><array><integer>1</integer></array>
<key>UILaunchScreen</key><dict/>
<key>UIApplicationSceneManifest</key><dict><key>UIApplicationSupportsMultipleScenes</key><false/></dict>
</dict></plist>
P
# shellcheck disable=SC2046
xcrun --sdk "$sdk" swiftc -swift-version 5 -parse-as-library -Onone -j 2 -module-name Touch \
  -target "$target" -sdk "$(xcrun --sdk "$sdk" --show-sdk-path)" \
  $(find "$root/swift/Sources/MetalUI" -name '*.swift') "$work/Bundle.swift" "$here/Touch.swift" -o "$app/Touch" > "$work/compile.log" 2>&1
code=$?
grep -E 'error:' "$work/compile.log" | sort -u | head -60
[ $code -eq 0 ] && echo "made e2e/break/swift/work/Touch.app"
exit $code
