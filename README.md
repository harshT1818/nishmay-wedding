# Wedding website

A personal wedding invitation website. Every guest gets a private link that opens
to their own name and only the ceremonies they are invited to. It also has a
save-the-date page, a live page for the wedding days, and an admin for guests,
replies and photos.

## Make one for your wedding

Open this project in [Claude Code](https://claude.com/claude-code) and say:

> Read docs/TEMPLATE.md completely and help me turn this project into my own
> wedding website.

The [template guide](docs/TEMPLATE.md) covers what to gather, what to change,
setting up the database, going online, and what to check before inviting anyone.

The names, photos, card artwork and music here belong to the original couple.
Please replace them with your own.

## Run it

Needs Node.js 22 or later.

```bash
npm install
npm run dev
```

Then open <http://localhost:3000/i/demo-all>, a sample invitation that needs no
database.

| | |
| --- | --- |
| [docs/TEMPLATE.md](docs/TEMPLATE.md) | Full guide |
| [supabase/schema.sql](supabase/schema.sql) | Database tables, access rules and storage |
| [supabase/seed.example.sql](supabase/seed.example.sql) | Example ceremonies |
| [.env.example](.env.example) | Settings to fill in |

Built with Next.js, React, Tailwind CSS, Framer Motion, three.js and Supabase.
