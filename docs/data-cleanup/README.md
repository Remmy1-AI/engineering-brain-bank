# Production data cleanup, 2026-11-29

Reversible only: no rows were deleted. Applied with `scripts/data-cleanup/cleanup_2026_11_29.py apply`.

- Before snapshot (full rows): `before-snapshot-2026-11-29.json`
- Change log (before/after per row): `change-log-2026-11-29.json`
- Revert: `python3 scripts/data-cleanup/cleanup_2026_11_29.py revert` or run `revert-2026-11-29.sql`

Result: published rows 1465 -> 1447 (18 unpublished); 14 PDFs gained `.pdf` + `application/pdf`; 6 rows left category `videos`.

| id | course | file_path | change (before -> after) |
|---|---|---|---|
| `4635fbf3-7910-4ffd-814c-81ace8462b33` | extras 1ST SEM | materials/year-4/extras-1ST-SEM/notes/~$UST midsemster exams questions IC Engines.docx | `published`: true -> false |
| `c984d090-bb4e-48ed-ba4d-f9a1af9a63b0` | extras 2ND SEM | materials/year-4/extras-2ND-SEM/slides/~$AC UNIT 3.pptx | `published`: true -> false |
| `3e1cebcf-bc9a-458d-8f00-826dbdccddd2` | extras 2ND SEM | materials/year-4/extras-2ND-SEM/slides/~$Plc programming - LADDER LOGIC.pptx | `published`: true -> false |
| `3ffe6905-162d-4ea4-8ad9-94174854828d` | extras 2ND SEM | materials/year-4/extras-2ND-SEM/slides/~$Introduction to plc.pptx | `published`: true -> false |
| `7f468131-f045-4ba1-a7a3-05c54e3f1863` | extras 2ND SEM | materials/year-4/extras-2ND-SEM/slides/~$Unit_2_ State-space representation approach..pptx | `published`: true -> false |
| `c932a12b-475e-4b09-9d46-5014a5babbc8` | extras 2ND SEM | materials/year-4/extras-2ND-SEM/slides/~$AC UNIT 1.pptx | `published`: true -> false |
| `b197f00a-cf1b-4994-a303-1c9f203619b4` | extras 2ND SEM | materials/year-4/extras-2ND-SEM/slides/~$AC UNIT 2.pptx | `published`: true -> false |
| `bc55111a-6111-4bd7-93b5-e2f87ebf3d17` | extras 2ND SEM | materials/year-4/extras-2ND-SEM/slides/~$Introduction to Bode Plot and Root Locus.pptx | `published`: true -> false |
| `54e98650-d841-4ebc-a55b-1f5f77b41036` | extras 2ND SEM | materials/year-4/extras-2ND-SEM/slides/~$FREQUENCY RESPONSE ANALYSIS.pptx | `published`: true -> false |
| `e85eb997-5318-4756-8c21-ff40c2bc96b2` | extras 1ST SEM | materials/year-4/extras-1ST-SEM/notes/~$MY OWN.docx | `published`: true -> false |
| `cdb15e35-01f9-4303-ace4-9f8b69e1f99f` | extras 1ST SEM | materials/year-4/extras-1ST-SEM/notes/~$UST midsemster exams questions System Design.docx | `published`: true -> false |
| `a7144bf6-cd68-4e75-8b72-617c7890efbc` | extras 1ST SEM | materials/year-4/extras-1ST-SEM/notes/~$E 473 SOLUTION.docx | `published`: true -> false |
| `f41e5e70-d03b-4bce-96fa-92d462f3aeef` | ME 376 | materials/year-3/ME-376-Introduction-to-CAD-CAM/tutorials/~$torial 6.docx | `published`: true -> false |
| `e7b2f2c8-da09-4156-8ce8-ea72287e100c` | ME 376 | materials/year-3/ME-376-Introduction-to-CAD-CAM/tutorials/~$torial 1.docx | `published`: true -> false |
| `71b45aac-cab3-4a56-9ec2-0b460b0279b9` | ME 376 | materials/year-3/ME-376-Introduction-to-CAD-CAM/tutorials/~$torial 2.docx | `published`: true -> false |
| `7572fca0-6cc1-4693-9e7e-4950f606cbf9` | ME 376 | materials/year-3/ME-376-Introduction-to-CAD-CAM/tutorials/~$torial 8.docx | `published`: true -> false |
| `da44e70e-0806-4775-81d2-28a82fbe2e94` | MATH 251 | materials/year-2/MATH-251-Differential-Equations/notes/Differential Equations Complete - Paul Dawkins.pdf | `published`: true -> false |
| `7c130629-6f96-4c2d-ac37-41a3bc90a147` | MATH 152 | materials/year-1/MATH-152-Calculus-with-several-variables/notes/james_stewart_calculus_5_edition_answers.pdf | `published`: true -> false |
| `7d774629-24b9-4b35-b6d9-36073fbced28` | ME 252 | materials/year-2/extras-ME-252-FLUID-DYNAMICS/notes/ME 252_3. | `file_name`: "ME 252_3." -> "ME 252_3.pdf"; `mime_type`: "application/octet-stream" -> "application/pdf" |
| `8b87b255-5384-4f55-9569-beda059b2418` | ME 252 | materials/year-2/extras-ME-252-FLUID-DYNAMICS/notes/ME 252_2 | `file_name`: "ME 252_2" -> "ME 252_2.pdf"; `mime_type`: "application/octet-stream" -> "application/pdf" |
| `fb65e02c-40c7-4f48-ac1f-ad04750ad76a` | ME 252 | materials/year-2/extras-ME-252-FLUID-DYNAMICS/notes/ME 252_1 | `file_name`: "ME 252_1" -> "ME 252_1.pdf"; `mime_type`: "application/octet-stream" -> "application/pdf" |
| `03862822-e407-47b4-b678-0ca145e96b62` | MATHS 252 | materials/year-2/extras-MATHS-252-Calculus-with-Several-Variables/notes/PAUL DAWKINS CALCULUS III | `file_name`: "PAUL DAWKINS CALCULUS III" -> "PAUL DAWKINS CALCULUS III.pdf"; `mime_type`: "application/octet-stream" -> "application/pdf" |
| `56a035e3-5e9d-4ef1-ab9e-8db9b371610f` | MATHS 252 | materials/year-2/extras-MATHS-252-Calculus-with-Several-Variables/notes/252_2 | `file_name`: "252_2" -> "252_2.pdf"; `mime_type`: "application/octet-stream" -> "application/pdf" |
| `a9418b89-eab5-4be2-a860-ac499bbe2290` | MATHS 252 | materials/year-2/extras-MATHS-252-Calculus-with-Several-Variables/notes/252_4 | `file_name`: "252_4" -> "252_4.pdf"; `mime_type`: "application/octet-stream" -> "application/pdf" |
| `57a6408f-25e3-497f-a005-a6bc40bbcb41` | MATHS 252 | materials/year-2/extras-MATHS-252-Calculus-with-Several-Variables/notes/252_5 | `file_name`: "252_5" -> "252_5.pdf"; `mime_type`: "application/octet-stream" -> "application/pdf" |
| `71a336da-0051-4bf3-93b9-3981c62ad4fe` | MATHS 252 | materials/year-2/extras-MATHS-252-Calculus-with-Several-Variables/notes/252_1 | `file_name`: "252_1" -> "252_1.pdf"; `mime_type`: "application/octet-stream" -> "application/pdf" |
| `34c86c3e-1e39-4edd-b65c-e80151e67984` | MATHS 252 | materials/year-2/extras-MATHS-252-Calculus-with-Several-Variables/notes/252_3 | `file_name`: "252_3" -> "252_3.pdf"; `mime_type`: "application/octet-stream" -> "application/pdf" |
| `cc1fd930-5564-4395-b9ef-c8a836d8fd16` | ME 251 | materials/year-2/extras-Fluid-Mechanics-ME-251/notes/Fluid Mech | `file_name`: "Fluid Mech" -> "Fluid Mech.pdf"; `mime_type`: "application/octet-stream" -> "application/pdf" |
| `f7718f3c-0560-47f4-b37b-4f459fd3b294` | ME 259 | materials/year-2/ME-259-Applications-of-Computer-Graphics/past-questions/kofuridua Cad exams | `file_name`: "kofuridua Cad exams" -> "kofuridua Cad exams.pdf"; `mime_type`: "application/octet-stream" -> "application/pdf" |
| `68e8688a-1ef0-4f44-9ade-c6bda3b3bccc` | MATH 151 | materials/year-1/MATH-151-Algebra/past-questions/Algebra Past questions | `file_name`: "Algebra Past questions" -> "Algebra Past questions.pdf"; `mime_type`: "application/octet-stream" -> "application/pdf" |
| `c633199d-2f9d-48dd-8dd5-3955c271268e` | MATH 151 | materials/year-1/MATH-151-Algebra/notes/Document from Ibrahim | `file_name`: "Document from Ibrahim" -> "Document from Ibrahim.pdf"; `mime_type`: "application/octet-stream" -> "application/pdf" |
| `5faaface-7cb0-4aa2-aed9-4cb62b2f4316` | ME 160 | materials/year-1/ME-160-Engineering-Drawing/past-questions/2023 past questions | `file_name`: "2023 past questions" -> "2023 past questions.pdf"; `mime_type`: "application/octet-stream" -> "application/pdf" |
| `95723b78-1075-4a14-9698-85178dc6273f` | MATH 251 | materials/year-2/MATH-251-Differential-Equations/videos/DiffereNtial eqn Tutorial list.txt | `material_type`: "videos" -> "notes" |
| `9bbf976b-eb9d-4cff-81c9-167067ab8fce` | MATH 252 | materials/year-2/MATH-252-Calculus-with-Analysis/videos/multivariable calculus.txt | `material_type`: "videos" -> "notes" |
| `1b4dda44-ebff-4d0e-872c-8a427371ff22` | AE 158 | materials/year-1/AE-158-Introduction-to-Information-Technology/videos/Intro to I.T.txt | `material_type`: "videos" -> "notes" |
| `ee4f3114-86c4-4c55-addd-f1408c083df6` | ME 259 | materials/year-2/ME-259-Applications-of-Computer-Graphics/videos/Square thread drawing for BTech Auto 2 _controller.swf | `material_type`: "videos" -> "tutorials" |
| `fb42f3eb-14cf-4ed2-bea0-850ffceb6df2` | ME 259 | materials/year-2/ME-259-Applications-of-Computer-Graphics/videos/20220510_video_for_Cantilever_First_Frame.png | `material_type`: "videos" -> "tutorials" |
| `397ca2e3-5276-4b1f-b07d-f397e2a55650` | ME 259 | materials/year-2/ME-259-Applications-of-Computer-Graphics/videos/20220510 Simulation for Cantilever.camrec | `material_type`: "videos" -> "tutorials" |
