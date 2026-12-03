#!/bin/bash
# Genera assets de Natsuki (clon de la chica #18 de la referencia de Wil)
set -x
OUT=/tmp/natsuki
mkdir -p $OUT
REF=/home/z/my-project/upload/pasted_image_1794853420900.png

BASE_PROMPT='Full body character sheet of this exact anime girl. Keep her IDENTICAL: same face with large blue eyes, blonde long bob haircut with straight bangs and long side locks, same outfit (black cropped sport jacket with neon yellow-green zipper line and cuffs, black shorts, red thigh straps, black knee-high boots). She stands perfectly straight facing the camera, arms relaxed at her sides, entire body visible from head to boots, symmetrical pose. The background must be a FLAT SOLID PURE MAGENTA color #FF00FF everywhere with no scenery, no shadows, no props. Clean sharp character silhouette edges, crisp anime lineart, high quality.'

BLINK_PROMPT='Same exact anime girl in the same exact standing pose with the same outfit and same flat solid pure magenta #FF00FF background, but now her EYES ARE CLOSED (gentle closed eyelids, relaxed expression). Keep everything else pixel-identical: same blonde bob hair, same black jacket with neon yellow-green accents, same red thigh straps, same black boots, same full body head-to-boots framing. Clean anime lineart, high quality.'

DENIM_PROMPT='Same exact anime girl, same face (large blue eyes, blonde long bob with straight bangs), same standing pose facing camera with arms relaxed at her sides, full body head to boots, but change her outfit to: cropped blue denim jacket over a plain black fitted top, short blue denim skirt with a gold belt with round buckle, black tights, and brown ankle boots. Same flat solid pure magenta #FF00FF background everywhere, no scenery. Clean sharp silhouette, crisp anime lineart, high quality.'

CATSUIT_PROMPT='Same exact anime girl, same face (large blue eyes, blonde long bob with straight bangs), same standing pose facing camera with arms relaxed at her sides, full body head to boots, but change her outfit to: glossy black latex catsuit with thin red trim lines, a loose white jacket hanging open off her shoulders, and black high-heeled boots. Same flat solid pure magenta #FF00FF background everywhere, no scenery. Clean sharp silhouette, crisp anime lineart, high quality.'

BG_PROMPT='Cyberpunk night street background with vertical neon light tubes in cyan, yellow, pink, green and purple glowing against dark purple building walls, reflective dark wet floor, empty scene with NO people, NO characters, anime style, moody atmosphere, high quality. Vertical composition.'

z-ai image-edit -p "$BASE_PROMPT"    -i "$REF" -o $OUT/base_raw.png    -s 768x1344
z-ai image-edit -p "$BLINK_PROMPT"   -i $OUT/base_raw.png -o $OUT/blink_raw.png  -s 768x1344
z-ai image-edit -p "$DENIM_PROMPT"   -i $OUT/base_raw.png -o $OUT/denim_raw.png  -s 768x1344
z-ai image-edit -p "$CATSUIT_PROMPT" -i $OUT/base_raw.png -o $OUT/catsuit_raw.png -s 768x1344
z-ai image -p "$BG_PROMPT" -o $OUT/bg_neon.png -s 768x1344
echo "DONE_ALL"
