# Correctifs : page livre admin + jeux "prochaine lecture"

Dezipper a la RACINE du depot (les fichiers arrivent dans backend/ et frontend/). Memes chemins = remplacer.

## Corrige
1. Admin : cliquer sur un livre laissait la page en chargement infini (la page attendait une bibliotheque que l'admin n'a pas).
   -> library.service.ts (ne charge plus pour un admin) + book-detail.page.ts.
2. Roue et distributeur : "autres livres" / "reapprovisionner" melangeaient seulement les memes livres.
   -> ils tirent maintenant de NOUVEAUX livres au hasard dans tout le catalogue, jamais un livre deja present dans
      une etagere du lecteur (A lire, En cours, Lu). Nouvelle route API : GET /api/books/random (lecteurs).
3. Resultat du tirage : trois choix = Commencer a lire / Ajouter a "A lire" / Ouvrir le livre.
   Une fois range, le livre ne peut plus etre tire.

## Fichiers
backend: routes/books.js, services/bookService.js
frontend: core/book.service.ts, core/library.service.ts, pages/book-detail/book-detail.page.ts,
          pages/challenge/challenge.page.ts, shared/next-read-picker.component.ts
