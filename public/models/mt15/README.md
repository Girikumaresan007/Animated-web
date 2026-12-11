# MT-15 V2 Authentic 3D Model Slot

Place an authentic, properly licensed Yamaha MT-15 V2 model here at:

`public/models/mt15/mt15.glb`

## Why no bundled GLB is included by default
Publicly accessible free 3D repositories (Sketchfab downloadable catalog, GrabCAD, TurboSquid free tier, GitHub) were audited and contained no downloadable, license-compliant full Yamaha MT-15 V2 `.glb` / `.gltf` mesh. Per strict accuracy rules, generic naked motorcycles and unrelated models were not substituted.

## Automatic Material Recoloring Contract
When `public/models/mt15/mt15.glb` is present, `ThreeShowroomStage` validates its `glTF` binary header, loads it with Draco support, enables full 360° `OrbitControls`, and maps colorway swatches live onto separated PBR materials matching these case-insensitive keywords:

- **Primary Paint (`primaryHex`)**: `tank`, `fuel`, `body`, `cowl`, `mask`, `headlight_cowl`, `fairing`
- **Secondary Trim (`secondaryHex`)**: `shroud`, `scoop`, `side_panel`, `fender`, `mudguard`, `tail`
- **Wheel Alloy Accents (`rimHex`)**: `rim`, `wheel_paint`, `alloy` (only tinted when the colorway uses painted rims; tires remain factory rubber black)
- **Fork Anodizing (`forkHex`)**: `fork`, `stanchion`, `usd`
- **Preserved Mechanical Components**: Engine block, crankcase, exhaust, Deltabox frame spars, tires, brake discs, and seat remain unaltered.
