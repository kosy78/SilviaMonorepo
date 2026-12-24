---
title: llms.txt și semnale pentru agenții AI
date: 2026-12-04
status: approved
area: website
---

# llms.txt și semnale pentru agenții AI

La 2026-12-04, utilizatorul a cerut verificarea unui raport de pregătire pentru
agenți AI (10 puncte) pentru `despresine.ro` și a ales, punct cu punct, ce se
aplică. Decizia actualizează
[[2026-10-08-lansare-publica-seo-si-descoperire-ai|lansarea publică din 2026-10-08]]
numai în privința `llms.txt`; restul acelei decizii rămâne activ.

## Ce se schimbă

- **`robots.txt`** declară `Content-Signal: search=yes, ai-input=yes,
ai-train=no` pentru toți agenții și pentru `OAI-SearchBot`. Semnalul descrie
  politica deja existentă: căutare și răspunsuri AI permise, antrenare nu.
- **`GPTBot` rămâne blocat**, la alegerea explicită a utilizatorului.
  ChatGPT Search folosește `OAI-SearchBot`, care rămâne permis.
- **Sitemap-ul** include `lastmod`: articolele folosesc `publishedAt` sau
  `updatedAt`, paginile de arii de lucru `reviewedAt`, indexul blogului data
  celui mai nou articol publicat, iar celelalte pagini data ultimului commit
  care le-a modificat fișierul sursă. Dacă build-ul rulează pe un clone Git
  superficial, paginile din ultima categorie rămân fără `lastmod`, ca să nu
  pară toate modificate la fiecare deployment.
- **JSON-LD**: nodul practicii trece de la `ProfessionalService` (retras de
  schema.org) la `LocalBusiness` și primește `alternateName`, imagine, e-mailul
  public, adresă numai la nivel de oraș (`București`, `RO`) și `sameAs` către
  contul Instagram `@despre.sine`, deja legat din subsol.
- **`/llms.txt`** se generează la build din conținutul publicat și repetă
  numai formulări deja publice pe site. Nu conține credențiale profesionale,
  prețuri, telefon, adresă exactă sau explicația acordului parental pentru
  16–17 ani, care încă necesită revizuire.
- **Header `Link`** pe homepage indică `/llms.txt` (RFC 8288).

## Ce nu se face

- **Pagină de termeni**: site-ul nu vinde și nu oferă servicii online
  contractate prin site; o pagină juridică nouă ar cere revizuire separată.
- **Markdown la `Accept: text/markdown`**: site-ul are puține pagini statice,
  semantice; beneficiul este mic față de efortul de a menține o a doua
  reprezentare a fiecărei pagini.
  Actualizat pentru homepage prin
  [[2026-12-24-markdown-pe-homepage-pentru-agenti|decizia din 2026-12-24]].
- **MCP Server Card**: practica nu are un server MCP. Publicarea unui card
  pentru un serviciu inexistent ar fi falsă.

Scanerul care a produs raportul va continua să semnaleze punctele 1, 6, 8 și
10\. Aceste alegeri nu garantează indexare, citare sau recomandare în
răspunsuri AI.

## Surse, consultate la 2026-12-04

- [llms.txt](https://llmstxt.org/): format Markdown, cu titlu, rezumat și
  liste de linkuri.
- [Cloudflare: Content Signals Policy](https://blog.cloudflare.com/content-signals-policy/):
  semnalele `search`, `ai-input` și `ai-train`, declarate în grupul
  `User-agent` din `robots.txt`; exprimă preferințe, nu blochează tehnic.
- [schema.org ProfessionalService](https://schema.org/ProfessionalService):
  tipul este marcat ca retras din cauza confuziei cu `Service`.
- [OpenAI: crawleri](https://developers.openai.com/api/docs/bots):
  `OAI-SearchBot` și `GPTBot` sunt controlate separat.
