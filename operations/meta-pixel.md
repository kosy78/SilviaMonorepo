# Meta Pixel

Stare: `in-review`. Codul este pregătit; fără ID, site-ul nu conține nimic de la
Meta. Verificat: 2026-12-30.

## Ce face

| | |
| --- | --- |
| Scop | câte vizite aduc reclamele de pe Facebook și Instagram |
| Pagina | numai `/contact/`, când adresa conține `utm_source=meta` (linkul din reclame) |
| Eveniment | numai `PageView`, o dată, după acord |
| Acord | în același panou cu Google Analytics, o singură alegere pentru amândouă (cerut de utilizator, 2026-12-30: panoul rămâne scurt); cheia `silvia.marketingConsent` |
| Retragere | din footer, pe orice pagină; șterge `_fbp` și `_fbc` |

Nu trimitem: mesajul, numele, emailul, faptul că cineva a scris, răspunsurile din
„O primă explorare”, textul butoanelor. Potrivirea avansată și configurarea
automată rămân oprite. Celelalte pagini nu pot contacta Meta: regula de securitate
a site-ului (`website/functions/[[path]].js`) o blochează. Cine
deschide pagina Contact altfel decât din reclamă vede panoul obișnuit, fără Meta.

Reclamele trimit la `https://despresine.ro/contact/?utm_source=meta`. Solicitările
venite din reclame nu se disting în email; Silvia întreabă „Cum ați aflat de
cabinet?”.

## Pornire

1. Se creează un set de date (pixel) în Meta Events Manager.
2. ID-ul, format numai din cifre, se pune în `website/src/lib/meta-pixel.ts`
   (`defaultPixelId`) sau în variabila `PUBLIC_META_PIXEL_ID` din Cloudflare Pages.
3. În Events Manager: oprite „Automatic advanced matching” și „Track events
   automatically without code”.
4. După publicare, se verifică în „Test events” un singur `PageView` pe
   `/contact/?utm_source=meta`, numai după „Acceptați”.

Oprire: ID-ul se golește și site-ul se publică din nou.

## De verificat înainte de pornire

- Textele politicilor și ale panoului, de o persoană cu pregătire juridică,
  inclusiv dacă o singură alegere pentru statistici și reclame este suficientă. Vizita
  la pagina unui cabinet de psihoterapie poate fi considerată dată privind
  sănătatea (art. 9 GDPR), de aceea se cere acord explicit.
- Acordul Silviei, ca operator al datelor, inclusiv pentru secretul profesional.
- Dacă Meta încadrează site-ul la „health and wellness”, unele evenimente pot fi
  limitate. Se vede în Events Manager.

## Surse, accesate 2026-12-30

- https://developers.facebook.com/documentation/meta-pixel/implementation/gdpr
- https://developers.facebook.com/documentation/meta-pixel/advanced
