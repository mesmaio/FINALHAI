# TAKSH ’27 website

The website of the TAKSH ’27 E-Summit. It uses Next.js 16, React 19 and Supabase.

## Start

1. Run `npm install`.
2. Copy `.env.example` to `.env.local`. Add the Supabase URL and the publishable key.
3. Run `npm run dev`. Open http://localhost:3000.

Other commands: `npm run build`, `npm start`, `npm run lint`, `npm test`.

## Pages

| Address | Content |
| :-- | :-- |
| `/` | Home |
| `/events`, `/events/<slug>` | All events, and one event |
| `/register` | Each event with its Unstop button |
| `/sponsors` | Partners and sponsorship contacts |
| `/admin` | Event admin panel |

## Change the content

- **Events, posters and registration links:** use `/admin`. Changes show on the website immediately.
- **Background of an event page:** upload it in `/admin`. Without one, the page shows the sky and Takshashila.
- **Registration:** add the Unstop link to an event in `/admin`. Until then, the site shows "Registration opens soon."
- **Past speakers, partners and sponsors:** edit `lib/taksh-data.ts`.
- **Sponsorship contacts:** edit `app/sponsors/page.tsx`.
- **Colours:** the page follows the time in Pune. Edit the colours of each section in `public/time.js`. The colours that never change (red, logos, buttons) are at the top of `app/globals.css`.

## The sky and the time of day

- `public/time.js` reads the clock and works out the sunlight in Pune at this minute. It sets the colours of each section. It loads before the page shows, so the colours do not jump.
- `public/sky.js` draws the sky, the sun or moon, and Takshashila on the first screen. Clouds, mist, birds and lamps move live. The pictures are in `public/assets/taxila`. Without WebGL, or when a visitor has asked for less motion, the picture stands still.
- The lotus vine behind the home page is `components/Vine.tsx`. Its colours are the `VINE` list in `public/time.js`, and its sizes are at the end of `app/globals.css`.
- To see another hour, add `?time=18:00` to an address.
- The admin panel does not use the time. It always has its light look.

## Supabase

This site uses the same Supabase project as the earlier website. The tables, the poster storage and the admin accounts are already there. Do not run the first three migrations on that project again. Run `supabase/migrations/20261230000000_event_background.sql` one time in the SQL Editor, to turn on the background image field.

For a new project:

1. Run each file in `supabase/migrations`, in the order of the file names.
2. Add a user in **Authentication > Users**.
3. Give that user admin access in the SQL Editor:

   ```sql
   insert into public.admins select id from auth.users where email = 'you@example.com';
   ```

## Deploy

Use a host that runs Next.js, for example Vercel. A static file host does not work. `vercel.json` tells Vercel that this is a Next.js project. Add both values from `.env.example` to the host before you build.
