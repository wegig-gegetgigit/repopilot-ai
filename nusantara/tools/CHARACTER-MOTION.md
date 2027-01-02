# Lintas Jawa character motion preview (0.19)
The same procedural actors are retained in all existing modes. The player and residents use continuous indexed cloth surfaces over the elbow and knee; the original pivot groups remain usable by interactions, riding, static rider baking and silhouette rendering. The limb mesh is deformed after pose overrides. The wrist, fingers, shoes and soft garment profiles are separately modeled; material batches retain texture and shadow compatibility. Five walking/running/motion unit tests cover alternating planted/swing phases, continuity, reach and seam normals.

The ankle trajectory is driven by traveled-distance phase for the player and existing NPC phase. A two-bone analytical solve keeps the ankle within reach, compensating the pelvis vertically. It is not a terrain-specific, full-body physics or motion-capture system. Riding/passenger, gesture, reaction and idle paths remain; the original game collision and map are unchanged.

Six feathered facial portrait masks are derived from the original approved character concept artwork. Face details are UV projected on an authored head mesh; this is a stylized game model, not a scanned person or photorealistic character. Existing clothes, roles and compatible gameplay remain. The existing player character is retained; there is no new character selection UI.

QA: npm test 74 tests; npm run build. Render harness exercised idle/walk/run/ride and returned GL_NO_ERROR; actual browser entry point independently tested. Physical GPU FPS and full map traversal are not established by these checks.
