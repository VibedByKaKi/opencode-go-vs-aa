# OpenCode Go vs Artificial Analysis

Interactive chart: Intelligence Index vs. estimated monthly task allowance for models on the OpenCode Go plans, by reasoning level.

Tasks/month = Go monthly $ limit (opencode.ai/console/go) ÷ cost per Intelligence Index task (artificialanalysis.ai).

Neither site allows cross-origin browser requests, so a GitHub Action (`.github/workflows/update-data.yml`) runs `scripts/update.mjs` hourly, scrapes both sites and commits `data.json`; the page loads it fresh on every visit. Scraping depends on both sites' current HTML and may need adjusting if they change.
Reasoning levels are filtered to those OpenCode actually offers per model, read from the models.dev catalog (`opencode-go` provider).
