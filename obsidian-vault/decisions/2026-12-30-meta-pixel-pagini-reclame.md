---
title: Meta Pixel numai pe paginile deschise din reclame
date: 2026-12-30
status: proposed
area: website
---

# Meta Pixel numai pe paginile deschise din reclame

## Context

Utilizatorul a cerut pe 2026-12-30 parcursul reclame Facebook → pixel → campanii.
Cercetarea din aceeași zi recomanda un prim test fără pixel, din cauza regulilor
Meta despre date de sănătate.

## Decizie

Pixelul rulează numai pe `/prima-intalnire/` și `/terapie-online/`, după un acord
separat, și trimite numai `PageView`. Nu trimite faptul că cineva a scris: la
câteva solicitări pe lună Meta nu poate optimiza după ele, iar informația ar spune
Meta cine a contactat un psihoterapeut. Solicitările se numără din email.

## Consecințe

- Meta numără numai vizitele celor care acceptă, deci mai puține decât cele reale.
- Fără ID, nimic nu se schimbă pentru vizitatorii site-ului.
- Pornirea cere acordul Silviei și revizuirea politicilor. Detalii:
  `operations/meta-pixel.md`.
