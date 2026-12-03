#!/usr/bin/env python3
"""Convierte fill/stroke="var(...)" de atributos SVG a style={{}} (var() solo vale en CSS)."""
import re, pathlib

base = pathlib.Path('/home/z/my-project/src/components/sakura')

# ---- view-midask.tsx (AnatomiaSenal) ----
p = base / 'view-midask.tsx'
s = p.read_text()
s = re.sub(r'fill="(var\(--sk-[a-z-]+\))"', r"style={{ fill: '\1' }}", s)
s = re.sub(r'stroke="(var\(--sk-[a-z-]+\))"', r"style={{ stroke: '\1' }}", s)
# el motion.circle de la señal recibió dos style props: fusionar
s = s.replace(
    "        style={{ fill: 'var(--sk-card)' }}\n        style={{ stroke: 'var(--sk-green)' }}",
    "        style={{ fill: 'var(--sk-card)', stroke: 'var(--sk-green)' }}"
)
p.write_text(s)

# ---- anim.tsx (SakuraFlower) ----
p = base / 'anim.tsx'
s = p.read_text()
# elipse: quitar fill de atributo y meterlo en el style existente (transformOrigin)
s = s.replace('          fill="var(--sk-pink)"\n          opacity={0.92}', '          opacity={0.92}')
s = s.replace(
    "          style={{ transformOrigin: '24px 24px' }}",
    "          style={{ transformOrigin: '24px 24px', fill: 'var(--sk-pink)' }}"
)
s = s.replace(
    '<circle cx="24" cy="24" r="1.5" fill="var(--sk-pink)" />',
    '<circle cx="24" cy="24" r="1.5" style={{ fill: \'var(--sk-pink)\' }} />'
)
# LiveValue: flashes con variables de tema
s = s.replace(
    "flash?.dir === 'up' && 'bg-emerald-400/15 text-emerald-300',",
    "flash?.dir === 'up' && 'bg-[var(--sk-flash-up)] text-[var(--sk-green)]',"
)
s = s.replace(
    "flash?.dir === 'down' && 'bg-red-400/15 text-red-300',",
    "flash?.dir === 'down' && 'bg-[var(--sk-flash-dn)] text-[var(--sk-red)]',"
)
p.write_text(s)

print('OK midask+anim')
