# FDE Foundations Lab: the pathway (v3, confirmed)

You learn in a **real repository on your own laptop, with your own AI coding tool**. The website is the map and guide beside you.
Each stage has one page with five parts: the outcome, the steps, the concepts you'll meet (linked to the Concept Library, Labs 1–10), AI prompts, and a "done when" self-check.

| Stage | You'll be able to… | What you do | Concepts you pick up along the way |
|---|---|---|---|
| **0. Set up** | Clone a repo and open it | Install the terminal tools, git, VS Code, Python and your AI agent | terminal, git, folders and paths |
| **1. Orient** | Say what an app is and how it's organised | Explore a small real repo | zones, root files, entry point |
| **2. Run it** | Start the app and call it | Install its libraries, set its config, start it, hit one endpoint | packages, environment variables, ports, HTTP |
| **3. Read it** | Follow one request through the code | Trace route → service → model | functions, classes, JSON, routes |
| **4. See the data** | Look inside the database | Query tables with basic SQL, read migrations | tables, keys, SQL |
| **5. Break and fix** | Debug from logs, using AI | Fix 3 real bugs and review the AI's changes | errors, logs, diffs |
| **6. Change it** | Add a feature with an agent | Write a spec, have the agent implement it, test it, open a pull request | branches, tests |
| **7. Ship it** | Deploy it | Package it with Docker, deploy to a cloud host, set config per environment | containers, environments |
| **8. Integrate** | Connect to an outside system | Use Stripe's test mode: API keys, webhooks, idempotency | external APIs, auth |
| **9. Add AI** | Put an LLM or agent into the app | Add an LLM call, tool calling, a simple agent | LLM APIs, agents |
| **10. Repeat, unfamiliar** | Do stages 1–5 in a new language | Work through a Java or Go repo | proof the skills carry over |

**Levels:** Basics = stages 0–4 · Advanced = stages 5–8 · Expert = stage 9 onwards, with the payments operations agent as the capstone.

**Practice repos**, all real and frozen at fixed versions in `data/repos/`, with expert notes on each folder:
- `testdrivenio/fastapi-tdd-docker`
- `stripe-samples/accept-a-payment`
- `fastapi/full-stack-fastapi-template`
- `gothinkster/spring-boot-realworld-example-app`

---

*Everything below is the earlier topic inventory (v2). It's kept as a reference list of what each stage covers.*

# FDE Foundations Lab: curriculum v2 (for approval)

An engineering playground that takes a business analyst who has never coded to **forward deployed engineer (FDE)**, not software engineer.
Every concept is a small live example: here's a class, here's what it does, change it and watch what happens.
Every example uses one payments app, **PayOps**, which grows as you learn.

## What this is built on

**1. The FDE job, from 11 real sources.**
Sources: OpenAI, Palantir, Decagon and Databricks job postings, plus write-ups from Pragmatic Engineer, PostHog, a16z, Insight Partners and Latent Space.
The job is to take a platform into a customer's messy systems and data, integrate it, debug it and ship it to production. FDEs spend 60–80% of their time with customers.
They are rarely asked to design systems from scratch or to build the core product.

**2. The realistic target.**
Read, review, test and debug code that an AI agent writes. You won't be writing it all yourself.
Postings still say "production-grade code", so you must understand every line you ship.

**3. Your best-fit roles.**
AI agent deployment in fintech or banking (Sierra- or Decagon-style roles). Your payments, fraud and disputes knowledge is exactly what those teams look for.

**4. Concepts over languages.**
Labs use Python, the default language in nearly every FDE posting. A "Language Lens" switch shows the same idea in JavaScript and Java.

## What the FDE job requires, and where the curriculum covers it

| Must have | Should have | Recognise only |
|---|---|---|
| Scoping and discovery · REST APIs (auth, JSON, webhooks) · SQL · reading Python with AI help · debugging from logs and traces · mapping data between systems · LLM apps (prompts, tool calls, structured output) · evals · agents and guardrails · request flow frontend → API → database · fast prototypes and demos · git and reading diffs · environments, config and secrets | RAG · cloud basics and IAM (who may access what) · deploying a service · security and compliance (PII, PCI) · MCP · acceptance tests · observability · reading frontend code | Docker internals · data warehouses and Spark · CRM integrations · fine-tuning |

**Deliberately demoted to "recognise only":**
- algorithms and Big-O
- SOLID and most design patterns (only repository, adapter and middleware stay, because they appear in real repos)
- interfaces and polymorphism theory
- threads, memory and generators
- distributed systems: CQRS, sagas, sharding, replication
- database internals: query plans, isolation levels, normalisation theory
- Kubernetes and Terraform
- GraphQL and gRPC
- frontend architecture: SSR, SSG and BFF
- low-level languages

You'll know what these are when a customer mentions one. You won't study them.

## Three levels, each with a pass test

| Level | You can… | Pass test |
|---|---|---|
| **1. Beginner: recognise and explain** | read code line by line, name what each part does and where it lives, decode common errors | Explain an unseen 40-line PayOps file line by line (≥ 90% right) · name the error type and layer for 4 of 5 errors · label a request trace from route to class to table · explain the refund flow to a "customer ops lead" in 3 minutes |
| **2. Practitioner: read, trace, debug with agents** | run an unfamiliar repo, find and fix bugs with Copilot, Droid or Claude Code, reject wrong AI fixes, load customer data | Given an unseen repo in a **different language**, start it from its README and fix 4 of 5 planted bugs. Write a short incident note for each (symptom, cause, layer, fix, how verified). Reject the planted wrong AI fix with a reason. Load a messy customer CSV and explain every rejected row. |
| **3. FDE: design, deploy and advise** | scope a customer problem, design the integration, direct agents, deploy into a restricted environment, present the trade-offs | From a customer brief:<br>• write discovery questions, an integration design and an agent spec<br>• build it with agents<br>• deploy it from scratch, configured only through environment variables<br>• diagnose an injected failure within 30 minutes<br>• give a 15-minute customer presentation |

## Level 1: Beginner (31 labs, starting from the backend)

**Reading code at all**
1. Code is a text file: open `payops/fees.py`
2. Running code: a play-head moves line by line, and memory shows each value
3. Values and variables: labels on boxes · `=` vs `==` · dot access (`payment.amount`)
4. Types: why `"100" + 5` breaks · `None` vs `0` vs `""` · customer CSV data is all text
5. Your first error: read a traceback (the error report) from the bottom up · syntax errors vs runtime errors
6. Decisions: a fraud rule, `if amount > 5000`
7. Lists and loops: screen a batch of transactions
8. Dictionaries and nested JSON: reach into `payload["card"]["bin"]`
9. Functions, as a fee machine: inputs, `return` vs `print`, why "it works" but returns `None`
10. Functions calling functions: the call stack, and errors that surface two levels deep

**Objects and organisation**
11. Classes and objects: the Payment Stamper
12. Methods change state: `approve()` and `refund()` change only their own object
13. Files, modules, imports: the PayOps folder tree
14. Packages: `requirements.txt` and the error `ModuleNotFoundError`

**The backend as a service**
15. A server is a program that waits: ports, localhost, entry points (`main.py`)
16. HTTP request and response, taken apart · why every request has to say who it's from
17. Routes: URL → function · what `@app.post` means (the framework calls your code)
18. Status codes as signals · 401 vs 403 · where an API key goes
19. The four layers: route → service → model → repository
20. Validation: what 400 and 422 mean · recognising `async` and type hints

**Data**
21. Tables are rows of objects
22. Reading data with SQL: `SELECT`/`WHERE` on transactions
23. Writing data with SQL, and the ORM bridge: `save()` becomes `INSERT`
24. Full trace: route → class → table and back

**The frontend's side**
25. The PayOps dashboard: HTML, CSS and JavaScript, one job each
26. `fetch` and the DevTools Network tab: watch the request leave the browser

**FDE essentials**
27. Config, `.env`, secrets, API base URL per environment
28. Reading logs: levels and request IDs
29. Mapping a customer CSV into PayOps
30. Git save points, and reading an AI-generated diff
31. Map an unfamiliar repo (warm-up for the capstone)

**Capstone:** Read PayOps. Open a real small repo, map its layers, trace one request and explain it twice: once to an engineer, once to the customer.

## Level 2: Practitioner (about 34 labs)

**Code you'll meet in real repos**
- try/except and error-handling strategy
- None-safety
- dates, times and time zones
- money as `Decimal`
- data classes
- inheritance vs composition, enough to follow "go to definition"
- decorators
- reading `async` code

**Backend**
- middleware
- services holding business rules
- dependency injection, recognise only
- background jobs
- receiving webhooks

**Integration (the heaviest block)**
- calling an external API
- API keys, OAuth client credentials, JWT
- pagination
- timeouts, retries and backoff
- **idempotency keys** (so a payment is never charged twice)
- rate limits (429)
- webhook signature checks
- reading OpenAPI docs
- curl and Postman

**Data**
- JOINs and GROUP BY
- foreign keys
- transactions and the double-charge story
- constraints
- "why is this query slow?" (indexes)
- migrations
- ORM queries
- a CSV import pipeline with an error report

**Frontend's side**
- CORS
- tokens in the browser
- loading and error states
- reading a React component

**Running it**
- Docker images and containers
- per-environment config
- deploying to a hosting platform
- reading deploy logs
- reading a GitHub Actions workflow

**Observability and security**
- structured logs and request IDs
- health checks
- Sentry
- SQL injection, XSS, broken access control
- PII and PCI basics

**Working with agents**
- giving AI the right context
- instruction files (`AGENTS.md`, `CLAUDE.md`)
- **AI Diff Judge**: accept or reject a proposed fix
- writing a test that reproduces a bug
- branches, pull requests and merge conflicts

**AI engineering**
- calling an LLM
- structured output
- tool calling
- embeddings and RAG
- evals basics
- MCP

**Capstone:** Fix PayOps in a different language. Five planted bugs, one planted wrong AI fix, and one messy customer CSV.

## Level 3: FDE (about 26 labs)

**Scoping**
- discovery workshops
- turning vague needs into success criteria
- proof-of-concept scoping
- writing agent-ready specs with acceptance tests

**Designing**
- integration design documents and field mapping
- architecture diagrams (C4) and decision records (ADRs)
- reconciliation
- ISO 20022 field mapping

**AI systems**
- agents and orchestration
- guardrails and human approval
- evals as acceptance tests
- tracing model behaviour
- RAG at production quality

**Deploying in a customer's environment**
- "can it reach it?": DNS, firewalls, allowlists, proxies, certificates
- cloud IAM
- private endpoints
- Docker Compose in restricted environments
- setting up CI/CD

**Operating**
- dashboards and SLOs
- incident response
- game days
- runbooks and handover

**Advising**
- security reviews and compliance questionnaires
- fast demos
- presenting trade-offs
- feeding customer insight back to the product team

**Capstone:** Ship the Payments Operations Intelligence Platform. A failed transaction ID goes in. An AI agent investigates using the transaction API, the database and the operations docs, then proposes an action that needs human approval. Deployed, monitored and presented.

## The eight interaction types (the playground, not a course)

| Type | You do | The page shows |
|---|---|---|
| **Class Stamper** | Edit a class, then stamp objects from it | Live object cards. A method call changes only its own card. |
| **Predict-then-Run** | Commit to an answer, then run real Python in the browser | Your prediction next to the result, with the surprising line highlighted |
| **Request Tracer** | Compose a request and send it | A packet moves through route, service, model and table, with live values at each step |
| **Spot the Bug** | Click the faulty line and fix it | The error, plus hints that each reveal a little more |
| **Log Detective** | Filter logs by request ID or level | A timeline. You name the symptom, cause and layer. |
| **Data Mapper** | Drag customer fields onto PayOps fields and add transforms | Transformed JSON, plus the rows that failed and why |
| **Language Lens** | Switch between Python, JavaScript and Java | The same concept, with matching parts colour-linked |
| **AI Diff Judge** | Read a prompt and an agent's proposed diff, then accept or reject it with a reason | What the agent got right or wrong |

Every lab also has:
- **Find it in the real repo:** the same thing in an actual PayOps codebase
- **AI card:** a Copilot, Droid or Claude Code prompt, and what to check in the answer
- **Explain it back, twice:** once to an engineer, once to a customer
- **Notebook:** your strengths and gaps, kept in your browser

## Hosting

- A static site on **GitHub Pages**; nothing is installed and no server is needed.
- Real Python and SQLite run in the browser (Pyodide).
- HTTP and logs are simulated on the page.
- A companion **PayOps repository** gives you the real code that "Find it in the real repo" points to.
- The repository is public, which free Pages hosting requires, so it contains no personal data.
