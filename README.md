# HELLO! social · jóváhagyó felület

CBA + Príma HELLO! social tartalmak (teaser 2026. december, 2027. január–május) véleményezése és jóváhagyása. DOUPLA belső eszköz, a CBA marketing csapatának.

Cím: **https://cbahellosocial.douplademo.com** (jelszóval védett)

## Mit tud

- **Áttekintés:** hány poszt van jóváhagyva, mi vár az adott felhasználóra, közelgő határidők, egyeztetendő pontok, legutóbbi aktivitás.
- **Naptár:** havi nézet bélyegképekkel és státusszal. Mobilon napi lista.
- **Lista:** szűrhető táblázat, tömeges jóváhagyás (ügyfél) vagy státuszváltás (DOUPLA).
- **Feed-előnézet:** a CBA és a Príma Instagram-rácsa a tervezett sorrendben.
- **Munkafolyamat:** kanban státuszok szerint. A DOUPLA-felhasználók húzással léptetik a posztokat.
- **Poszt nézet:** Instagram, Facebook, Reels és TikTok előnézet. Itt lehet jóváhagyni (szöveg és vizuál külön is), módosítást kérni, hozzászólni, a képre pontos megjegyzést tenni, és szövegjavaslatot küldeni, amit a DOUPLA egy kattintással új változatként átvesz. A szövegváltozatok kiemelt eltéréssel visszanézhetők.
- **Belső hozzászólás és Gyártás fül:** csak DOUPLA-nézetben látszik (promptok, OpenArt-referenciák).
- **Export:** a visszajelzések CSV-be menthetők (Excelben nyílik).

Státuszok: Tervezet → Belső ellenőrzés → Jóváhagyásra vár → (Módosítás kérve) → Jóváhagyva → Időzítve → Megjelent. A jóváhagyási határidő a megjelenés előtt 7 nap (`content/meta.json`, `dueDays`).

## Felépítés

```
content/            FORRÁS, nyílt szöveg. Nem kerül ki a webre.
  posts.json        a 65 poszt (szöveg, dátum, storyboard, promptok)
  meta.json         kampányadatok, felhasználók, határidő-szabály
  img/              posztképek, bélyegképek, márkaelemek
site/               EZ megy ki a webre (gh-pages ág)
  index.html, app.js, app.css
  config.js         só, iteráció, Supabase-beállítás (nem titkos)
  assets/           HELLO!, CBA, Príma, Privát logó (a cba-hello-kat repó public/brand mappájából), favicon
  vault/            titkosított adatok és képek (AES-256-GCM)
supabase/schema.sql közös tárhely a visszajelzésekhez
tools/build.mjs     content/ → site/vault titkosítása
tools/deploy.sh     build + kitétel a gh-pages ágra
```

A jelszóból a böngésző PBKDF2-vel (250 000 kör) kulcsot képez, és csak ezzel nyílnak meg az adatok és a képek. A jelszó nincs benne a repóban és a kitett oldalban sem. A „DOUPLA / CBA” szerep választása bizalmi alapú: aki ismeri a jelszót, bármelyiket választhatja.

## Tartalom frissítése

1. Szerkeszd a `content/posts.json`-t, vagy tedd az új képet a `content/img/posts/` mappába (és a posztnál töltsd ki az `image` és `thumb` mezőt).
2. Bélyegkép: 480 px széles JPG a `content/img/thumbs/` mappába, ugyanazzal a névvel.
3. Kitétel: `HS_PASSWORD='…' ./tools/deploy.sh`

Jelszócsere: `HS_NEW_SALT=1 HS_PASSWORD='új' ./tools/deploy.sh`, és a Supabase-ben is frissítsd a titkot (lásd a schema.sql elejét).

## Kitétel (egyszeri beállítás)

1. GitHub → Settings → Pages → Source: **Deploy from a branch**, Branch: **gh-pages / (root)**. Ne a main ágat tedd ki, mert abban a nyílt forrás is benne van.
2. Custom domain: `cbahellosocial.douplademo.com`, majd Enforce HTTPS.
3. DotRoll DNS: `CNAME` rekord, név `cbahellosocial`, érték `douplademo.github.io.`

HTTPS nélkül a titkosítás nem működik a böngészőben, ezért az első percekben, amíg a tanúsítvány elkészül, az oldal hibát írhat.

## Közös visszajelzés (Supabase)

Alapból **helyi módban** fut: a jóváhagyások és hozzászólások annak a böngészőnek a tárhelyébe kerülnek, ahol születtek. Hogy a CBA és a DOUPLA ugyanazt lássa:

1. Új Supabase-projekt (az ingyenes csomag elég).
2. SQL Editor: futtasd a `supabase/schema.sql`-t, előtte írd be a jelszót az `IDE_A_JELSZOT` helyére.
3. Project Settings → API: a Project URL és az `anon` kulcs menjen a `site/config.js` `supabaseUrl` és `supabaseAnonKey` mezőjébe.
4. `HS_PASSWORD='…' ./tools/deploy.sh`

A tábla közvetlenül nem érhető el, csak két függvényen keresztül, amelyek a jelszóból képzett titkot ellenőrzik. Az oldal 15 másodpercenként frissít.

## Helyi futtatás

```
cd site && python3 -m http.server 8765
```
majd http://localhost:8765
