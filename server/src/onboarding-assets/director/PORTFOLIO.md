# PORTFOLIO.md — operator-supplied portfolio binding (template)

*This file is optional. The substrate may instead set the `PORTFOLIO` environment variable to one of `agent-core`, `platform`, or `frontend`, and the Director will load its specifics from `plans/institutional-design/prompts/director-{portfolio}.md`.*

*If your operator prefers to bind the portfolio inline (so the Director has portfolio-specific text in front of it without a second file fetch), fill in the four blocks below by copying from the relevant `director-{portfolio}.md` instantiation file.*

---

## Portfolio binding

**Portfolio:** `{agent-core | platform | frontend}`

**Subfolder:** `{myco/core/ | myco/platform/ | frontend/}`

---

## Code you own

> *Copy from `plans/institutional-design/prompts/director-{portfolio}.md` §"Your portfolio".*

---

## Spec docs authoritative for your team

> *Copy from `plans/institutional-design/prompts/director-{portfolio}.md` §"Your portfolio".*

---

## Reviewers routinely required for your PRs

> *Copy from `plans/institutional-design/prompts/director-{portfolio}.md` §"Your portfolio".*

---

## First queue items (proposed)

> *If the portfolio file lists proposed first items, copy them here so they're visible at bootstrap. Otherwise leave blank — your first wake will read CoS state and the open-questions log to derive them.*

---

*If this file is empty or absent, the Director loads the canonical instantiation from `plans/institutional-design/prompts/director-{$PORTFOLIO}.md` at the start of its first wake.*
