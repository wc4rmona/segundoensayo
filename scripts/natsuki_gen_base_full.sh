#!/bin/bash
# NATSUKI v2 — intento de cuerpo completo (pies visibles)
set -e
OUT=/home/z/my-project/public/natsuki/outfits/casual
mkdir -p "$OUT"

PROMPT='Ultra realistic photograph, WIDE FULL BODY SHOT from head to toe of a beautiful young Latina woman from Medellin Colombia, 23 years old, standing in a cozy bedroom at dusk, her entire body visible including both feet, standing centered with small space above her head and below her feet. She has jet-black hair in a sleek shoulder-length bob with soft face-framing strands, fair skin with delicate natural freckles across her nose and cheeks, large warm amber-brown eyes, full lips with natural pink lipstick, gentle warm smile with lips closed, small silver dangling earrings. Curvy hourglass figure with soft hips and waist. She wears an off-shoulder beige knit sweater and high-waisted black denim shorts, relaxed standing pose with arms resting naturally at her sides, slight weight shift on one hip. Background: bed with white rumpled sheets, wooden nightstand with lit candles glowing warm, table lamp, window showing deep blue evening sky, warm wooden floor. Warm cinematic candlelight, soft shadows, natural skin texture, DSLR photography, full body composition, high quality, detailed. Her skin is completely clean with NO tattoos, no markings, no body art.'

z-ai image --prompt "$PROMPT" --output "$OUT/base_full.png" --size 768x1344
echo "OK: $OUT/base_full.png"
