# leadflow-ai

Self-hosted AI lead qualification & routing pipeline. Form submission hits a webhook → DeepSeek classifies the lead → routes to Hot / Nurture / Cold / Review → drafts personalised follow-up emails → logs everything to Airtable → alerts on Discord. No human in the loop.

## Quick Start

1. Make sure you have [Docker](https://docs.docker.com/get-docker/) and [Docker Compose](https://docs.docker.com/compose/install/) installed.

2. Configure environment:

```
cp .env.example .env
```

3. Fill in your API keys in `.env`:

```
DEEPSEEK_API_KEY=your-deepseek-key
AIRTABLE_TOKEN=your-airtable-token
GMAIL_USER=your_email@gmail.com
GMAIL_APP_PASSWORD=your-16-char-app-password
DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/XXX/YYY
```

4. Start the services:

```
docker compose up -d
```

5. Open **http://localhost:5678** and create an owner account.

6. Set up Airtable — create a base called `Lead Pipeline` with four tables:

**Hot Leads / Nurture / Cold** (same schema):

| Field | Type |
|---|---|
| Name | Single line text |
| Email | Email |
| Company | Single line text |
| Message | Long text |
| AI Score | Single line text |
| AI Summary | Long text |
| Submitted At | Date |

**Review**:

| Field | Type |
|---|---|
| Name | Single line text |
| Email | Email |
| Error Message | Long text |
| Raw Payload | Long text |
| Submitted At | Date |

7. Generate an Airtable Personal Access Token at [airtable.com/create/tokens](https://airtable.com/create/tokens) with scopes: `data.records:read`, `data.records:write`, `schema.bases:read`.

8. Configure credentials in n8n (**Credentials → New**):

| Credential | Details |
|---|---|
| DeepSeek API | Paste your DeepSeek API key |
| Airtable Token API | Paste your Airtable Personal Access Token |
| SMTP | Host: `smtp.gmail.com`, Port: `465`, SSL: enabled, User: your Gmail, Password: your **App Password** |
| Discord Webhook | Paste your Discord webhook URL |

9. Deploy workflows from git using n8n-gitops:

```
pip install n8n-gitops==0.4.1
n8n-gitops configure --config local --api-url http://localhost:5678 --api-key YOUR_N8N_API_KEY
n8n-gitops deploy --config local
```

10. Activate the workflow in n8n (top-right toggle) and send a test lead:

```
curl -X POST http://localhost:5678/webhook/lead-capture \
  -H "Content-Type: application/json" \
  -d '{"name":"James Smith","email":"james@bigcorp.com","company":"BigCorp Inc","budget":8000,"message":"We need an enterprise solution for our 50-person team. This is urgent.","source":"website"}'
```

That's it! 🎉

## Architecture

![Leadflow AI Workflow](screenshots/leadflow-ai-workflow.png)

**Error handling:** A separate error-handler workflow catches any failure in the main pipeline and logs it to the Airtable `Review` table + sends a Discord alert.

## Tech Stack

- **n8n** (self-hosted, Docker) — Workflow orchestration
- **PostgreSQL** (Docker) — n8n database backend
- **DeepSeek API** (`deepseek-chat`) — AI lead classification + dynamic email drafting
- **Airtable** — Lightweight CRM (Hot Leads, Nurture, Cold, Review tables)
- **Gmail SMTP** — Personalised follow-up email delivery
- **Discord** (Webhook) — Real-time hot lead + error alerts

## Key Features

- 🤖 **Two-stage AI pipeline** — First call classifies the lead as HIGH/MEDIUM/LOW using DeepSeek + Structured Output Parser for guaranteed JSON. Second call dynamically drafts a personalised follow-up email based on lead context.
- 🛣️ **Multi-branch routing** — Switch node routes leads to different Airtable tables based on AI classification. HIGH leads get an immediate email + Discord alert. MEDIUM leads get a 24-hour delayed nurture email. LOW leads are logged to Cold. Unmatched leads go to Review.
- 📧 **AI-drafted emails** — DeepSeek generates personalised HTML emails with subject lines, referencing the lead's company and message. No templates — each email is unique.
- 🗄️ **Airtable CRM integration** — Every lead is logged with AI score, reasoning, and timestamp. Typecast enabled for automatic field type conversion.
- 🔔 **Real-time Discord alerts** — Hot lead notifications and error alerts via Discord webhooks.
- ⏳ **Time-delayed nurture sequences** — Wait node pauses 24 hours before sending medium-quality lead follow-ups.
- 🛡️ **Dedicated error handler** — Separate workflow triggered by Error Trigger node — logs failures to Airtable and alerts on Discord.
- 🐳 **One-command deploy** — `docker compose up -d` brings up n8n + PostgreSQL with persistent volumes and encryption.
- 📦 **GitOps version control** — Workflows exported via n8n-gitops with externalized JavaScript for clean diffs, linting, and IDE support.

## Project Structure

```
leadflow-ai/
├── docker-compose.yml              # n8n + PostgreSQL stack
├── .env.example                    # Environment variable template
├── n8n/
│   ├── workflows/                  # Exported n8n workflow JSONs
│   │   ├── Lead_Automation_Pipeline.json
│   │   └── Lead_Automation_Error_Handler.json
│   ├── scripts/                    # Externalized JavaScript (Code nodes)
│   │   └── Lead_Automation_Pipeline/
│   │       ├── Sanitise_Lead_Data.js
│   │       └── Merge_Lead_Data.js
│   ├── manifests/
│   │   └── workflows.yaml          # n8n-gitops manifest
│   └── credentials.yaml            # Credential documentation
└── README.md
```

## GitOps Workflow

Workflows are version-controlled using [n8n-gitops](https://pypi.org/project/n8n-gitops/). JavaScript from Code nodes is externalized into separate `.js` files for proper linting, diffs, and IDE support.

**Export** (n8n → git):

```
n8n-gitops export --config local
```

**Deploy** (git → n8n):

```
n8n-gitops deploy --config local
```

## Configuration

All settings are env-driven via `.env`:

| Variable | Description |
|---|---|
| `POSTGRES_DB` | PostgreSQL database name (default: `n8n`) |
| `POSTGRES_USER` | PostgreSQL user (default: `n8n`) |
| `POSTGRES_PASSWORD` | PostgreSQL password |
| `N8N_ENCRYPTION_KEY` | n8n encryption key — generate with `openssl rand -hex 24` |
| `N8N_HOST` | n8n host (default: `localhost`) |
| `WEBHOOK_URL` | Webhook base URL |
| `GENERIC_TIMEZONE` | Timezone (e.g., `Asia/Karachi`) |
| `DEEPSEEK_API_KEY` | DeepSeek API key — get at [platform.deepseek.com](https://platform.deepseek.com/api_keys) |
| `AIRTABLE_TOKEN` | Airtable Personal Access Token — get at [airtable.com/create/tokens](https://airtable.com/create/tokens) |
| `GMAIL_USER` | Gmail address for SMTP |
| `GMAIL_APP_PASSWORD` | Gmail App Password (not your login — generate at [myaccount.google.com](https://myaccount.google.com) → Security → 2-Step Verification → App passwords) |
| `DISCORD_WEBHOOK_URL` | Discord webhook URL |
| `N8N_API_KEY` | n8n Public API key — generate in n8n: Settings → API → Enable → Create API Key |

## Sample Payload

```json
{
  "name": "James Smith",
  "email": "james@bigcorp.com",
  "company": "BigCorp Inc",
  "budget": 8000,
  "message": "We need an enterprise solution for our 50-person team. This is urgent.",
  "source": "website"
}
```

## License

MIT
