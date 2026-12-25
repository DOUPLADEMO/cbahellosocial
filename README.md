# HELLO! social · jóváhagyó felület

CBA + Príma HELLO! social tartalmak (teaser 2026. december, 2027. január–május) véleményezése és jóváhagyása. DOUPLA belső eszköz, a CBA marketing csapatának.

Cím: **https://cbahellosocial.douplademo.com** (e-mail címes belépés)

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
  posts.json        a posztok (szöveg, dátum, storyboard, promptok)
  meta.json         kampányadatok, felhasználók, határidő-szabály
  img/              posztképek, bélyegképek, márkaelemek
site/               EZ megy ki a webre (gh-pages ág)
  index.html, app.js, app.css
  config.js         só, iteráció, Supabase-beállítás (nem titkos)
  assets/           HELLO!, CBA, Príma, Privát logó (a cba-hello-kat repó public/brand mappájából), favicon
  vault/            titkosított adatok és képek (AES-256-GCM)
supabase/migrations/ adatbázis-séma (fiókok, szerepek, események, RLS)
supabase/functions/hs-admin/  felhasználókezelés (meghívás, belépési link)
tools/vizual/opciok/ a napszemüveges teaser-képek és animációk forrása (Python + cairo), beillesztés: tools/vizual/add_opciok.py
tools/build.mjs     content/ → site/vault titkosítása
tools/deploy.sh     build + kitétel a gh-pages ágra
```

Belépés: Supabase-fiók e-mail címmel és jelszóval (projekt: `cbahellosocial`, Frankfurt). Fiók csak a meghívólistán (`hs_allowlist`) szereplő címre jöhet létre. A szerepet is a lista adja: `superadmin` (DOUPLA) vagy `user` (ügyfél). A felhasználókat a felület **Felhasználók** oldalán kezelik a DOUPLA-adminok: meghívás, új belépési link, hozzáférés elvétele.

A posztok és képek AES-256-GCM-mel titkosítva vannak a `site/vault/` mappában. A kulcs a Supabase `hs_content_key` táblájában van, és csak belépett, aktív felhasználó olvashatja (RLS). A visszajelzések a `hs_events` táblába kerülnek, élőben frissülnek. A szerző nevét és szerepét az adatbázis a fiókból tölti ki, a böngésző nem tudja meghamisítani. Ügyfél nem léptethet státuszt és nem írhat belső megjegyzést (RLS).

## Tartalom frissítése

1. Szerkeszd a `content/posts.json`-t, vagy tedd az új képet a `content/img/posts/` mappába (és a posztnál töltsd ki az `image` és `thumb` mezőt).
2. Bélyegkép: 480 px széles JPG a `content/img/thumbs/` mappába, ugyanazzal a névvel.
3. Kitétel: `HS_KEY_B64='…' ./tools/deploy.sh` (a kulcs: Supabase SQL Editor → `select key_b64 from hs_content_key;`)

## Kitétel (egyszeri beállítás)

1. GitHub → Settings → Pages → Source: **Deploy from a branch**, Branch: **gh-pages / (root)**. Ne a main ágat tedd ki, mert abban a nyílt forrás is benne van.
2. Custom domain: `cbahellosocial.douplademo.com`, majd Enforce HTTPS.
3. DotRoll DNS: `CNAME` rekord, név `cbahellosocial`, érték `douplademo.github.io.`

HTTPS nélkül a titkosítás nem működik a böngészőben, ezért az első percekben, amíg a tanúsítvány elkészül, az oldal hibát írhat.

## Meghívólevelek

A meghívó- és jelszóvisszaállító linket a felület készíti, a **Levél megnyitása** gomb kitölti a levelet a saját levelezőprogramodban. Automatikus levélküldéshez a Supabase-ben saját SMTP kell (Authentication → Emails → SMTP Settings), mert a beépített csak a Supabase-szervezet tagjainak küld. Ajánlott még: Authentication → Providers → Email → Email OTP Expiration 86400 (a link így 24 óráig él), és a Site URL legyen `https://cbahellosocial.douplademo.com`.

## Helyi futtatás

```
cd site && python3 -m http.server 8765
```
majd http://localhost:8765

## Játékok (`/jatek`)

Három 3D játék a HELLO! figurákkal: **Polcfutam** (futam a polcok között), **Hármasával** (hármas kirakó receptcélokkal), **Egy tálba** (recept-elkapó). Cím: https://cbahellosocial.douplademo.com/jatek/

- Forrás: `tools/jatek/src/`, textúrák: `tools/jatek/tex/` (a brandfotókból a `prep.py` készíti).
- Ami kikerül: `site/jatek/index.html` (jelszókapu) és `site/jatek/jatek.bin` (AES-256-GCM, PBKDF2 600 000 kör). A jelszó nincs a repóban.
- Új build vagy új jelszó: `cd tools/jatek && npm i && HJ_PASSWORD='…' node build.mjs`, majd a `site/jatek` kitétele a gh-pages ágra. Minden build új sót kap, ezért utána mindenkinek újra be kell írnia a jelszót.
- Fejlesztés jelszó nélkül: `node build.mjs --dev`, majd a `dev/` mappa kiszolgálása.
