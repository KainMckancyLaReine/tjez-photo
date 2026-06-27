# TJEZ Photography — inlog & foto-beheer instellen

Je site staat op GitHub Pages (een *statische* site). Die kan zelf geen database
draaien, dus gebruiken we **Supabase**: een gratis cloud-dienst die de login, de
database én de foto-opslag verzorgt. Je hoeft maar **één keer** een paar dingen in
te stellen. Daarna kun je op elke galerij-pagina (corporate, portraits, lifestyle,
structures) foto's toevoegen en verwijderen.

Reken op ~10 minuten. Volg de stappen op volgorde.

---

## 1. Maak een gratis Supabase-account + project

1. Ga naar **https://supabase.com** en maak een gratis account aan.
2. Klik **New project**.
3. Geef een naam (bijv. `tjez-photo`), kies een sterk **database-wachtwoord**
   (bewaar het ergens), kies regio **West EU (Ireland/Frankfurt)** en klik **Create**.
4. Wacht ~1 minuut tot het project klaar is.

## 2. Maak de foto-tabel aan

1. Open in het linker menu **SQL Editor** → **New query**.
2. Plak onderstaande code en klik **Run**:

```sql
-- Tabel met alle door de beheerder toegevoegde foto's
create table if not exists public.photos (
  id          uuid primary key default gen_random_uuid(),
  category    text not null,
  url         text not null,
  path        text,
  caption     text,
  created_at  timestamptz not null default now()
);

-- Beveiliging aanzetten
alter table public.photos enable row level security;

-- Iedereen mag de foto's bekijken (de website is openbaar)
create policy "publiek lezen"
  on public.photos for select
  using ( true );

-- Alleen ingelogde beheerders mogen toevoegen / verwijderen
create policy "ingelogd toevoegen"
  on public.photos for insert
  to authenticated with check ( true );

create policy "ingelogd verwijderen"
  on public.photos for delete
  to authenticated using ( true );
```

## 3. Maak de opslag (storage) voor de foto-bestanden

1. Open **Storage** → **New bucket**.
2. Naam exact: **`photos`**. Zet **Public bucket** **AAN**. Klik **Create**.
3. Nu de regels zodat alleen ingelogde gebruikers mogen up-/verwijderen.
   Open weer **SQL Editor** → **New query**, plak en **Run**:

```sql
-- Iedereen mag fotobestanden bekijken
create policy "foto bestanden publiek lezen"
  on storage.objects for select
  using ( bucket_id = 'photos' );

-- Alleen ingelogde beheerders mogen uploaden
create policy "foto bestanden ingelogd uploaden"
  on storage.objects for insert
  to authenticated with check ( bucket_id = 'photos' );

-- Alleen ingelogde beheerders mogen verwijderen
create policy "foto bestanden ingelogd verwijderen"
  on storage.objects for delete
  to authenticated using ( bucket_id = 'photos' );
```

## 4. Maak je beheerder-account (om mee in te loggen)

1. Open **Authentication** → **Users** → **Add user** → **Create new user**.
2. Vul je e-mail en een wachtwoord in. Zet **Auto Confirm User** **AAN**
   (zodat je meteen kunt inloggen zonder bevestigingsmail).
3. Klik **Create user**. Dit e-mailadres + wachtwoord gebruik je straks op de
   inlogpagina.

> Tip: laat onder **Authentication → Providers → Email** de optie
> "Allow new users to sign up" **uit** staan, zodat alleen jij kunt inloggen.

## 5. Koppel je sleutels aan de site

1. Open **Project Settings** (tandwiel) → **API**.
2. Kopieer de **Project URL** en de **anon public** sleutel.
3. Open het bestand **`supabase-config.js`** in je project en vul ze in:

```js
window.TJEZ_SUPABASE_URL  = "https://xxxxxxxx.supabase.co";   // jouw Project URL
window.TJEZ_SUPABASE_ANON_KEY = "eyJhbGciOi...";              // jouw anon public key
```

> De **anon public** sleutel is veilig om in een openbare website te zetten —
> daar is hij voor bedoeld. Gebruik **nooit** de `service_role` sleutel hier.

## 6. Zet online en test

1. Commit en push de gewijzigde bestanden naar GitHub (Pages werkt automatisch bij).
2. Ga naar je site en open **`/login.html`** (of klik onderaan in de footer op
   **Beheer**).
3. Log in met het account uit stap 4.
4. Je ziet nu onderaan een **beheerbalk**. Open een galerij-pagina (bijv. Corporate)
   en klik **+ Foto toevoegen**. Kies een foto en (optioneel) een bijschrift.
5. De foto verschijnt bovenaan de galerij. Beweeg over een foto en klik op het
   **×** om hem te verwijderen.
6. Klik **Uitloggen** als je klaar bent — de beheerknoppen verdwijnen voor bezoekers.

---

## Hoe het werkt (kort)

- **Inloggen** gebruikt Supabase Auth. Alleen jouw account kan beheren.
- **Toevoegen** uploadt het bestand naar de `photos`-bucket en zet een rij in de
  `photos`-tabel met de juiste **categorie** (afhankelijk van de pagina).
- **Galerijen** laden bij het openen automatisch de toegevoegde foto's van die
  categorie en tonen ze bovenaan het bestaande werk.
- De originele (vaste) portfoliofoto's blijven gewoon staan; je beheert hiermee de
  foto's die je zélf toevoegt.

## Veelgestelde vragen

**De inlogpagina zegt "Supabase is nog niet ingesteld".**
→ Je hebt stap 5 nog niet (goed) gedaan. Controleer `supabase-config.js`.

**Uploaden mislukt / verwijderen mislukt.**
→ Controleer dat de bucket exact **`photos`** heet en **Public** is, en dat je de
SQL uit stap 2 en 3 hebt uitgevoerd.

**Niets verandert voor gewone bezoekers.**
→ Klopt: bezoekers zien geen beheerknoppen. Die verschijnen alleen als jij bent
ingelogd.

**Kost dit geld?**
→ Het gratis Supabase-plan is ruim voldoende voor een portfolio (1 GB opslag,
ruime database). Geen creditcard nodig.
