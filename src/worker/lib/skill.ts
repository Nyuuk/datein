import { THEME_IDS } from "../../shared/theme-contract";

const THEME_DESCRIPTIONS: Record<string, string> = {
  "playful-pastel": "Pastel cheerful with sticker/heart animations and confetti",
  "cozy-coffee": "Coffee shop receipt style with steam and stamp transitions",
  "midnight-cinema": "Dark cinema ticket with spotlight and popcorn mascot",
  "pixel-arcade": "Retro pixel art mascot with arcade hop animations",
  "plushie-cloud": "Soft plushie mascot with squish and pop animations",
  "pocket-pet": "Interactive Mochi (cat) or Boba (shiba) pet companion",
};

export function generateSkillMd(baseUrl: string): string {
  const themeList = THEME_IDS.map(
    (id) => `  - \`${id}\` — ${THEME_DESCRIPTIONS[id] ?? id}`,
  ).join("\n");

  return `---
name: datein
description: >
  Manage date invitation pages on datein — a multi-user platform for creating
  interactive, themed date invitations with flexible JSON-driven steps.
  Authenticate via API key (Bearer token or X-API-Key header).
  Canonical skill URL: ${baseUrl}/skill.md
install: |
  Save this file to your agent's skills directory, e.g.:
    ~/.agents/skills/datein/SKILL.md
    .claude/skills/datein/SKILL.md
  Then set the environment variable DATEIN_API_KEY to your API key token.
  Verify with: curl ${baseUrl}/api/auth/me -H "Authorization: Bearer $DATEIN_API_KEY"
---

# datein Agent Skill

**Base URL:** \`${baseUrl}\`

## Installation

1. Save this file at \`~/.agents/skills/datein/SKILL.md\` (or your agent's skill directory).
2. Create an API key at **${baseUrl}/dashboard** → "API Keys & AI Agent Skill" section → click "Buat API Key".
3. Copy the displayed token (shown only once) and set it as an environment variable:
   \`\`\`
   export DATEIN_API_KEY="di_<your_token_here>"
   \`\`\`
4. Verify authentication:
   \`\`\`bash
   curl ${baseUrl}/api/auth/me \\
     -H "Authorization: Bearer $DATEIN_API_KEY"
   \`\`\`

## Authentication

Pass the API key on every request via either header:

- \`Authorization: Bearer $DATEIN_API_KEY\`
- \`X-API-Key: $DATEIN_API_KEY\`

**Error responses:**
- \`401\` — missing, invalid, or revoked API key
- \`403\` — forbidden (e.g. trying to manage API keys via API key — session only)
- \`404\` — resource not found or not owned by you
- \`409\` — slug already taken
- \`400\` — validation error

---

## Endpoints

### GET /api/auth/me
Check current identity.

\`\`\`bash
curl ${baseUrl}/api/auth/me \\
  -H "Authorization: Bearer $DATEIN_API_KEY"
\`\`\`

**Response 200:**
\`\`\`json
{
  "user": {
    "id": "uuid",
    "email": "you@example.com",
    "name": "Your Name",
    "avatarUrl": null,
    "createdAt": "2026-01-01T00:00:00.000Z"
  }
}
\`\`\`

---

### GET /api/invites
List all your invitations.

\`\`\`bash
curl ${baseUrl}/api/invites \\
  -H "Authorization: Bearer $DATEIN_API_KEY"
\`\`\`

**Response 200:**
\`\`\`json
{
  "invites": [
    {
      "id": "uuid",
      "slug": "kopi-sore",
      "ownerId": "uuid",
      "theme": "cozy-coffee",
      "title": "Ngopi Sore Ini?",
      "config": { "openerTitle": "...", "openerMessage": "...", "steps": [] },
      "isActive": true,
      "createdAt": "2026-01-01T00:00:00.000Z",
      "updatedAt": "2026-01-01T00:00:00.000Z",
      "responseCount": 3
    }
  ]
}
\`\`\`

---

### POST /api/invites
Create a new invitation.

\`\`\`bash
curl -X POST ${baseUrl}/api/invites \\
  -H "Authorization: Bearer $DATEIN_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "slug": "nonton-bareng",
    "title": "Mau nonton bareng?",
    "theme": "midnight-cinema",
    "isActive": true,
    "config": {
      "openerTitle": "Date Invitation 🎬",
      "openerMessage": "Hei! Aku punya <b>ide seru</b> buat weekend ini. Mau nonton bareng nggak?",
      "yesLabel": "Mau banget!",
      "noLabel": "Nanti dulu",
      "playfulNoButton": true,
      "askRespondentName": true,
      "ticketFooter": "See you at the movies! 🍿 <a href=\\"https://maps.app.goo.gl/example\\">Lihat lokasi bioskop</a>",
      "steps": [
        {
          "id": "genre",
          "type": "single",
          "label": "Genre favorit kamu?",
          "description": "Pilih satu genre untuk malam ini.",
          "required": true,
          "options": [
            { "id": "action", "label": "Action", "emoji": "💥" },
            { "id": "romance", "label": "Romance", "emoji": "💕" },
            { "id": "horror", "label": "Horror", "emoji": "👻" },
            { "id": "other", "label": "Lainnya", "emoji": "✍️", "allowFreeText": true, "freeTextPlaceholder": "Genre apa?" }
          ]
        },
        {
          "id": "snacks",
          "type": "multi",
          "label": "Camilan pilihan",
          "required": false,
          "min": 1,
          "max": 3,
          "options": [
            { "id": "popcorn", "label": "Popcorn", "emoji": "🍿" },
            { "id": "nachos", "label": "Nachos", "emoji": "🧀" },
            { "id": "cola", "label": "Cola", "emoji": "🥤" }
          ]
        },
        {
          "id": "schedule",
          "type": "datetime",
          "label": "Kapan kamu bisa?",
          "required": true
        },
        {
          "id": "mood",
          "type": "rating",
          "label": "Seberapa semangat kamu?",
          "min": 1,
          "max": 5
        },
        {
          "id": "catatan",
          "type": "text",
          "label": "Ada catatan khusus?",
          "placeholder": "Tulis di sini..."
        }
      ]
    }
  }'
\`\`\`

**Response 201:**
\`\`\`json
{ "invite": { "id": "uuid", "slug": "nonton-bareng", ... } }
\`\`\`

**Public shareable URL:** \`${baseUrl}/d/<slug>\`

---

### GET /api/invites/:slug
Get a specific invitation (must be yours).

\`\`\`bash
curl ${baseUrl}/api/invites/nonton-bareng \\
  -H "Authorization: Bearer $DATEIN_API_KEY"
\`\`\`

---

### PUT /api/invites/:slug
Update an invitation (all fields required).

\`\`\`bash
curl -X PUT ${baseUrl}/api/invites/nonton-bareng \\
  -H "Authorization: Bearer $DATEIN_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "title": "Nonton Bareng — Updated",
    "theme": "midnight-cinema",
    "isActive": true,
    "config": { ... }
  }'
\`\`\`

---

### DELETE /api/invites/:slug
Delete an invitation and all its responses.

\`\`\`bash
curl -X DELETE ${baseUrl}/api/invites/nonton-bareng \\
  -H "Authorization: Bearer $DATEIN_API_KEY"
\`\`\`

---

### GET /api/invites/:slug/responses
List all responses to your invitation.

\`\`\`bash
curl ${baseUrl}/api/invites/nonton-bareng/responses \\
  -H "Authorization: Bearer $DATEIN_API_KEY"
\`\`\`

**Response 200:**
\`\`\`json
{
  "invite": { "slug": "nonton-bareng", "title": "...", "config": { ... } },
  "responses": [
    {
      "id": "uuid",
      "inviteId": "uuid",
      "slug": "nonton-bareng",
      "ownerId": "uuid",
      "respondentName": "Nadia",
      "answers": {
        "genre": "romance",
        "snacks": ["popcorn", "cola"],
        "schedule": "2026-02-14T19:00",
        "mood": 5,
        "catatan": "Mau nonton yang seram juga boleh!"
      },
      "submittedAt": "2026-01-02T10:00:00.000Z"
    }
  ]
}
\`\`\`

---

## Schema Reference

### slug
- 4–64 characters
- Only lowercase letters, digits, and hyphens (\`[a-z0-9-]\`)
- Must not start or end with a hyphen
- Reserved slugs (forbidden): \`api\`, \`create\`, \`edit\`, \`dashboard\`, \`auth\`, \`admin\`, \`login\`, \`logout\`, \`d\`, \`public\`, \`static\`, \`assets\`

### Theme IDs
${themeList}

### config fields
| Field | Type | Required | Description |
| --- | --- | --- | --- |
| \`openerTitle\` | string | ✅ | Bold headline on the opener screen |
| \`openerMessage\` | string (Safe HTML) | ✅ | Body message on opener — renders Safe HTML |
| \`openerEmoji\` | string | — | Decorative emoji on opener |
| \`yesLabel\` | string | — | Label for the Yes/Accept button |
| \`noLabel\` | string | — | Label for the No/Decline button |
| \`playfulNoButton\` | boolean | — | Make the No button dodge the cursor |
| \`askRespondentName\` | boolean | — | Ask respondent for their name |
| \`ticketTitle\` | string | — | Title on the confirmation ticket screen |
| \`ticketFooter\` | string (Safe HTML) | — | Footer on the ticket — renders Safe HTML |
| \`steps\` | InviteStep[] | ✅ | 1–20 steps; each id must be unique |
| \`customMeta\` | Record<string,unknown> | — | Arbitrary metadata for custom use |

**title:** max 100 characters. **Max config size:** 64 KB (JSON-encoded).

### Step fields
| Field | Type | Description |
| --- | --- | --- |
| \`id\` | string | Unique step identifier |
| \`type\` | StepType | \`single\` \| \`multi\` \| \`text\` \| \`datetime\` \| \`rating\` |
| \`label\` | string | Question label shown to respondent |
| \`description\` | string (Safe HTML) | Optional body text below label |
| \`required\` | boolean | If true, respondent must answer this step |
| \`placeholder\` | string | Hint text for \`text\` and \`datetime\` inputs |
| \`options\` | StepOption[] | Required for \`single\` and \`multi\` |
| \`min\` / \`max\` | number | Selection bounds (\`multi\`) or scale (\`rating\`, default 1–5) |

### StepOption fields
| Field | Type | Description |
| --- | --- | --- |
| \`id\` | string | Unique option identifier |
| \`label\` | string | Display label |
| \`emoji\` | string | Optional decorative emoji |
| \`description\` | string (Safe HTML) | Optional detail text (links extracted outside \`<button>\`) |
| \`imageUrl\` | string (URL) | Optional image URL for the option |
| \`allowFreeText\` | boolean | Only on \`single\` steps: allow free-text input when this option is chosen |
| \`freeTextPlaceholder\` | string | Placeholder for the free-text input field |

### Step types
| Type | \`options\` | \`min\`/\`max\` | Notes |
| --- | --- | --- | --- |
| \`single\` | Required (≥1) | — | Single-choice; supports \`allowFreeText\` per option (only for \`single\` type) |
| \`multi\` | Required (≥1) | Optional (selection bounds) | Multi-choice |
| \`text\` | — | — | Free text input |
| \`datetime\` | — | — | Date/time picker |
| \`rating\` | — | Optional (scale, default 1–5) | Numeric rating |

### Free-text answer encoding
When a respondent selects a \`single\` option with \`allowFreeText: true\`, the answer is encoded as:
\`\`\`
__datein_freetext__:["<optionId>","<freeText>"]
\`\`\`
Example: option id \`other\`, free text \`"Sci-fi please\`\`:\n\`\`\`json
{ "genre": "__datein_freetext__:[\\"other\\",\\"Sci-fi please\\"]" }
\`\`\`
Use \`parseSingleAnswer(val)\` (from \`src/shared/theme-contract.ts\`) to decode.

---

## Safe HTML

The following fields render **Safe HTML** (not plain text):
- \`config.openerMessage\`
- \`config.steps[].description\`
- \`config.steps[].options[].description\`
- \`config.ticketFooter\`

**Allowed HTML tags:**
\`<b>\`, \`<strong>\`, \`<i>\`, \`<em>\`, \`<u>\`, \`<s>\`, \`<small>\`, \`<code>\`, \`<mark>\`, \`<br>\`, \`<p>\`, \`<ul>\`, \`<ol>\`, \`<li>\`, \`<span>\`, \`<a href="https://...">\`

**Sanitization rules:**
- Only \`http:\`/\`https:\` URLs are allowed in \`<a href>\`
- \`<script>\` and \`<style>\` tags and their contents are stripped
- Plain \`https://...\` URLs in text auto-linkify to clickable links
- Google Maps links (\`maps.app.goo.gl\`, \`goo.gl/maps\`, \`maps.google.*\`) render as "Lihat di Google Maps"
- For option descriptions on \`single\`/\`multi\` steps: links are extracted and rendered **outside** the option button (not nested inside \`<button>\`)

---

## Common Error Codes

| HTTP | code | Cause |
| --- | --- | --- |
| 400 | \`VALIDATION_ERROR\` | Invalid request body (Zod errors in \`details\`) |
| 400 | \`INVALID_JSON\` | Malformed JSON body |
| 400 | \`LIMIT_EXCEEDED\` | Resource limit reached |
| 401 | \`UNAUTHORIZED\` | Missing, invalid, or revoked API key / session |
| 403 | \`FORBIDDEN\` | CSRF origin mismatch or session-only endpoint called with API key |
| 404 | \`NOT_FOUND\` | Resource does not exist or is not owned by you |
| 409 | \`SLUG_TAKEN\` | The slug is already in use |
| 500 | \`INTERNAL_ERROR\` | Unexpected server error |
`;
}
