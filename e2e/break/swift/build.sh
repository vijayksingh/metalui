#!/bin/sh
# Compiles the breaking program against the library `swift build` last made. It doesn't build the library.
#   sh e2e/break/swift/build.sh [name]     writes work/<name>, "break" unless another is given
# A try that no longer compiles is left out and named, so one wrong line doesn't lose the rest.
set -u
here=$(cd "$(dirname "$0")" && pwd)
root=$(cd "$here/../../.." && pwd)
name=${1:-break}
work=$here/work/$name.build
rm -rf "$work"; mkdir -p "$work"
cp "$here/Break.swift" "$here/Cases.swift" "$work/"
built=$root/.build/out/Products/Debug
objects=$(find "$root/.build/out/Intermediates.noindex/MetalUI.build/Debug/MetalUI-t.build/Objects-normal/$(uname -m)" -name '*.o' 2>/dev/null)
[ -n "$objects" ] || { echo "run swift build first"; exit 1; }
round=0
while :; do
  round=$((round + 1))
  # shellcheck disable=SC2086
  xcrun swiftc -swift-version 5 -parse-as-library -Onone -target "$(uname -m)-apple-macos14.0" -sdk "$(xcrun --show-sdk-path)" \
    -I "$built" "$work/Break.swift" "$work/Cases.swift" $objects -o "$here/work/$name" > "$work/compile.log" 2>&1 && break
  lines=$(grep -oE 'Cases\.swift:[0-9]+:[0-9]+: error' "$work/compile.log" | cut -d: -f2 | sort -un)
  if [ -z "$lines" ] || [ $round -ge 6 ]; then echo "it doesn't compile:"; grep error "$work/compile.log" | head -30; exit 1; fi
  for n in $lines; do echo "left out: $(sed -n "${n}p" "$work/Cases.swift" | cut -c1-160)"; sed -i '' "${n}s|^|//|" "$work/Cases.swift"; done
  grep -E 'Cases\.swift.*error' "$work/compile.log" | cut -c1-240
done
ln -sfn "$built/MetalUI_MetalUI.bundle" "$here/work/MetalUI_MetalUI.bundle"
echo "compiled e2e/break/swift/work/$name"
