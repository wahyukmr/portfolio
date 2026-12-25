# 3D operator model attribution

## Selected source asset

**“Sci-Fi Cyborg Character”** by **HypJo**.

- Source: <https://sketchfab.com/3d-models/sci-fi-cyborg-character-91f2c3da0a0648b7b371b4d9ff584e9f>
- Creator profile: <https://sketchfab.com/HypJo>
- License: [Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/)

The source identity and license are also recorded in the GLB `asset.extras` metadata. The runtime hero credit links to both the original model listing and the license.

## Distributed asset

`public/models/nexus-operator.glb`

The checked-in binary is the optimized derivative used by the application. Its current inspected metrics are:

| Metric                           |            Value |
| -------------------------------- | ---------------: |
| File size                        |    527,316 bytes |
| Triangles                        |           10,328 |
| Meshes / primitives              |            1 / 1 |
| Materials                        |                1 |
| Textures / images                |            2 / 2 |
| Texture dimensions               | 1024 × 1024 each |
| Animation clips                  |                0 |
| Skinning data                    |             None |
| External buffer / image requests |             None |

The Sketchfab listing describes a rigged model, but the distributed optimized GLB contains no `skins` or `animations`. Treat the current asset as a static character mesh; do not implement or advertise skeletal animation without replacing it with a verified animated binary.

## Changes made in this project

- Converted the source material representation to glTF Metallic-Roughness with `gltf-transform metalrough`.
- Optimized geometry with Meshopt compression.
- Converted embedded textures to WebP and limited them to 1024 × 1024.
- Kept geometry and scene hierarchy separate (`--no-join --no-flatten`).
- Centered and scaled the model for the Nexus Operator hero composition at runtime.
- Applied only a subtle Rose Signal color bias; authored PBR roughness, metalness, and emissive properties are otherwise preserved.

The model is hosted locally. No Sketchfab viewer, remote model runtime, or remote texture request is used by the application.
