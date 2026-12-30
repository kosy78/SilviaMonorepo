---
title: Meta Pixel numai pe pagina Contact, pentru vizitele din reclame
date: 2026-12-30
status: proposed
area: website
---

# Meta Pixel numai pe pagina Contact, pentru vizitele din reclame

## Context

Utilizatorul a cerut pe 2026-12-30 parcursul reclame Facebook → pixel → campanii.
Cercetarea din aceeași zi recomanda un prim test fără pixel, din cauza regulilor
Meta despre date de sănătate.

## Decizie

Reclamele trimit la pagina Contact existentă. Două pagini noi, construite inițial
pentru reclame, au fost scoase la cererea utilizatorului.

Pixelul rulează numai pe `/contact/?utm_source=meta`, după acord,
și trimite numai `PageView`. Panoul de confidențialitate rămâne cel scurt, cu două
butoane; alegerea acoperă și Google Analytics. Nu trimite faptul că cineva a scris: la
câteva solicitări pe lună Meta nu poate optimiza după ele, iar informația ar spune
Meta cine a contactat un psihoterapeut. Solicitările se numără
întrebând „Cum ați aflat de cabinet?”.

## Consecințe

- Meta numără numai vizitele celor care acceptă, deci mai puține decât cele reale.
- Fără ID, nimic nu se schimbă pentru vizitatorii site-ului.
- Pornirea cere acordul Silviei și revizuirea politicilor. Detalii:
  `operations/meta-pixel.md`.
