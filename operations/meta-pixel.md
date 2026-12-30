# Meta Pixel

Stare: `in-review`. Codul este pregătit; fără ID, site-ul nu conține nimic de la
Meta. Verificat: 2026-12-30.

## Ce face

| | |
| --- | --- |
| Scop | câte vizite aduc reclamele de pe Facebook și Instagram |
| Pagini | numai `/prima-intalnire/` și `/terapie-online/` |
| Eveniment | numai `PageView`, o dată, după acord |
| Acord | separat de Google Analytics, nebifat implicit, cheia `silvia.marketingConsent` |
| Retragere | din footer, pe orice pagină; șterge `_fbp` și `_fbc` |

Nu trimitem: mesajul, numele, emailul, faptul că cineva a scris, răspunsurile din
„O primă explorare”, textul butoanelor. Potrivirea avansată și configurarea
automată rămân oprite. Celelalte pagini nu pot contacta Meta: regula de securitate
a site-ului (`website/functions/[[path]].js`) o blochează. Vizitele venite din alte
pagini ale site-ului nu se raportează, ca Meta să nu primească adresa lor.

Solicitările se numără din email: mesajele trimise din aceste două pagini au
rândul „Format preferat”; cele din pagina Contact nu îl au.

## Pornire

1. Se creează un set de date (pixel) în Meta Events Manager.
2. ID-ul, format numai din cifre, se pune în `website/src/lib/meta-pixel.ts`
   (`defaultPixelId`) sau în variabila `PUBLIC_META_PIXEL_ID` din Cloudflare Pages.
3. În Events Manager: oprite „Automatic advanced matching” și „Track events
   automatically without code”.
4. După publicare, se verifică în „Test events” un singur `PageView` pe fiecare
   pagină, numai după „Acceptați”.

Oprire: ID-ul se golește și site-ul se publică din nou.

## De verificat înainte de pornire

- Textele politicilor și ale panoului, de o persoană cu pregătire juridică. Vizita
  la pagina unui cabinet de psihoterapie poate fi considerată dată privind
  sănătatea (art. 9 GDPR), de aceea se cere acord explicit.
- Acordul Silviei, ca operator al datelor, inclusiv pentru secretul profesional.
- Dacă Meta încadrează site-ul la „health and wellness”, unele evenimente pot fi
  limitate. Se vede în Events Manager.

## Surse, accesate 2026-12-30

- https://developers.facebook.com/documentation/meta-pixel/implementation/gdpr
- https://developers.facebook.com/documentation/meta-pixel/advanced
