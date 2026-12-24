---
title: Markdown pe homepage pentru agenți
date: 2026-12-24
status: approved
area: website
---

# Markdown pe homepage pentru agenți

## Context

La 2026-12-24, utilizatorul a readus în discuție patru puncte dintr-un raport de
pregătire pentru agenți AI, cu mențiunea că nu sunt obligatorii și că se aplică
numai dacă au sens. Trei dintre ele fuseseră excluse prin
[[2026-12-04-llms-txt-si-semnale-pentru-agenti-ai|decizia din 2026-12-04]].

## Decizie

- **Markdown**: homepage-ul răspunde cu `/llms.txt`, ca `text/markdown`, când
  agentul trimite `Accept: text/markdown`. Motivul excluderii inițiale era
  întreținerea unei a doua reprezentări a fiecărei pagini; `llms.txt` există
  deja și se generează la build, deci nu apare conținut nou de întreținut.
  Celelalte pagini răspund în continuare cu HTML.
- **Termeni**: nu se adaugă. Site-ul nu are o pagină de termeni, iar pagina de
  contact, deja legată din meniu și subsol, nu conține termeni.
- **WebMCP**: nu se adaugă. Site-ul nu are acțiuni utile pentru un agent în
  afara formularului de contact, care trebuie completat și trimis de persoană.
- **MCP Server Card**: nu se adaugă. Practica nu are un server MCP.

## Consecințe

Scanerul va continua să semnaleze termenii, WebMCP și cardul MCP.
