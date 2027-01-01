# Design sources

The life-icon stroke-tint study and the earlier hue/valence, saturation/energy model came from the Kamui design specification, section 02 §3. MetalUI's color foundation revises that model: hue names the kind of feeling, shape carries its strength, and the token palette sets readable stroke pigments for Bone and Graphite.

The gold hairline ring also came from that source vocabulary. Product documentation uses the material's name; this file retains the source attribution.

The life icons' geometry, motion engine and static bake came from the Kamui life-icon builder (design/medium-icons/src/build.mjs). `scripts/lib/life-icons.mjs` keeps them verbatim under MetalUI class names.

The frosted icons were drawn and animated for [Crafting UI](https://craftingui.com). Their drawings and acts are unchanged here; the names, the search words, the React wrapper and the SwiftUI version are MetalUI's. SwiftUI draws the same poses and springs between them.
