import type { APIRoute } from "astro";
import { getCollection } from "astro:content";

// Built from published content so new articles appear without a manual edit.
// Copy here repeats wording already public on the site; see
// obsidian-vault/decisions/2026-12-04-llms-txt-si-semnale-pentru-agenti-ai.md.
export const GET: APIRoute = async ({ site }) => {
  const url = (path: string) => new URL(path, site).toString();
  const posts = (await getCollection("blog", ({ data }) => !data.draft)).sort(
    (a, b) => b.data.publishedAt.getTime() - a.data.publishedAt.getTime(),
  );
  const areas = await getCollection("areas", ({ data }) => !data.draft);

  const body = `# DespreSine · Silvia Dinu

> Silvia Dinu oferă psihoterapie psihanalitică și consiliere pentru adulți, tineri adulți și adolescenți de la 16 ani, în București, zona Piața Victoriei / Banu Manta, și online.

Site în limba română. Ședințele au loc în cabinet, în București, sau online. Contactul se face prin e-mail, la silvia.drn@gmail.com, sau prin formularul de contact. Site-ul nu publică număr de telefon, prețuri sau adresa exactă a cabinetului.

## Pagini principale

- [Acasă](${url("/")}): prezentarea practicii, a formatelor de lucru și a primului contact.
- [Psihoterapia psihanalitică](${url("/psihoterapie-si-consiliere/")}): ce este psihoterapia psihanalitică, cui se adresează și cum decurge.
- [Competențe](${url("/competente/")}): studiile, formarea, experiența, orientarea și ariile de lucru ale Silviei Dinu.
- [O primă explorare](${url("/reflectie-ghidata/")}): opt întrebări anonime care pot ajuta la conturarea unui punct de plecare. Nu este un diagnostic, nu înlocuiește o evaluare psihologică de specialitate, iar răspunsurile nu sunt stocate.
- [Contact](${url("/contact/")}): cum poate fi contactată Silvia Dinu pentru a întreba despre disponibilitate.

## Arii de lucru

${areas.map((area) => `- [${area.data.title}](${url(`/arii-de-lucru/${area.id}/`)}): ${area.data.description}`).join("\n")}

## Blog

- [Toate articolele](${url("/blog/")})
${posts.map((post) => `- [${post.data.title}](${url(`/blog/${post.id}/`)}): ${post.data.description}`).join("\n")}

## Informații legale

- [Politica de confidențialitate](${url("/politica-de-confidentialitate/")})
- [Politica de cookies](${url("/politica-cookies/")})
`;

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
