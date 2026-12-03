#!/bin/bash
# NATSUKI v2 — imagen base: cuerpo completo, cabello negro, pecas, curvas, SIN tatuajes.
# Escenario: habitación al atardecer (igual que la UI que Wil vio).
set -e
OUT=/home/z/my-project/public/natsuki/outfits/casual
mkdir -p "$OUT"

PROMPT='Ultra realistic photograph, full body shot of a beautiful young Latina woman from Medellin Colombia, 23 years old, standing naturally in a cozy bedroom at dusk. She has jet-black hair in a sleek shoulder-length bob with soft face-framing strands, fair skin with delicate natural freckles across her nose and cheeks, large warm amber-brown eyes, long soft eyelashes, full lips with natural pink lipstick, gentle warm smile with lips closed, small silver dangling earrings. Curvy hourglass figure with soft hips and waist. She wears an off-shoulder beige knit sweater and high-waisted black denim shorts, barefoot relaxed standing pose with arms resting naturally at her sides, slight weight shift on one hip. Background: bed with white rumpled sheets, wooden nightstand with lit candles glowing warm, small table lamp on the left, window showing deep blue evening sky. Warm cinematic candlelight, soft shadows, natural skin texture with pores, DSLR photography, 50mm lens, shallow depth of field, high quality, detailed. Her skin is completely clean with NO tattoos, no markings, no body art.'

z-ai image --prompt "$PROMPT" --output "$OUT/base.png" --size 768x1344
echo "OK: $OUT/base.png"
