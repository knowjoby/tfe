# Authoring a lab

Every lab is one static HTML file in `labs/`, named `l1-NN.html`. Copy `labs/l1-01.html` as the template: same `<head>`, same `<header class="top">` with an `h1` and a `p.mission`, same `<main>` of `section.station` blocks, and `<script src="../assets/engine.js">` last.
Set `<body data-lab="l1-NN">`. The engine adds the top bar, the footer navigation and the Python loader itself.

## Who it is for

The learner is a business analyst with 12 years in payments and fraud who has **never written code**. The goal is forward deployed engineer, not software engineer.
- Plain English. Explain every new term the first time it appears, in one short clause.
- No lectures. A station is one or two sentences, then something to do.
- Every example uses PayOps (payments, merchants, refunds, fees, fraud rules, decline codes).
- Each lab teaches **one concept**, and builds only on earlier labs.
- Include at least one `.ba` box linking the concept to BA or FDE work.

## Station order (use most of these)

1. **Read** (`w-read`) or **Step** (`w-step`): meet the concept
2. **Predict** (`w-predict`): commit to an answer before running
3. **Run** (`w-run`): change it and play
4. **Language lens** (`w-lens`): the same thing in Python, JavaScript and Java
5. **Spot the bug** (`w-bug`)
6. **Quick check** (`w-quiz`): an applied question, never a definition
7. **AI card** (`w-ai`)
8. **Explain it back** (`w-explain`) followed by `w-done`

Number the stations: `<h2><span class="n">1</span>Title</h2>`, then `<p class="lead">`.

## Widgets

Code always goes in a `<textarea>` that is a direct child of the widget, so `<` and `>` need no escaping. Indentation is preserved and common leading spaces are removed.
`data-file` sets the file name shown, for example `payops/fees.py`. In attributes, write `\n` for a new line and separate options with `|`.

| Widget | Markup | Behaviour |
|---|---|---|
| Line reader | `<div class="w-read" data-file>` + `<textarea>` + `<script type="application/json">{"1":"plain English for line 1", ...}</script>` | Click a line to see its note. Notes may contain `<b>` and `<code>`. Blank lines get an automatic note. |
| Run | `<div class="w-run" data-file>` + `<textarea>` | Editable code, Run button, output, and a decoded error if it fails |
| Step | `<div class="w-step" data-file>` + `<textarea>` | Runs line by line with a memory panel and a call stack. Keep it under about 60 steps. |
| Predict | `<div class="w-predict" data-file data-options="A\|B\|C">` + `<textarea>` + `<p class="q">question</p>` + `<div class="explain">shown after answering</div>` | The correct option is worked out automatically: it is the one that **exactly equals the trimmed printed output**, or the **error type name** (for example `TypeError`) if the code crashes. Check every option set by running the code with `python3`. |
| Bug | `<div class="w-bug" data-file data-line="N" data-expect="exact output when fixed" data-hints="h1\|h2\|h3">` + buggy `<textarea>` + `<textarea class="fix">fixed code</textarea>` + `<p class="q">task</p>` | The learner runs it, clicks line N, fixes it, and the output is checked against `data-expect`. Hints go from vague to specific, and the last one gives the answer away. |
| Quiz | `<div class="w-quiz" data-correct="0-based index" data-options="a\|b\|c" data-why="feedback a\|feedback b\|feedback c">question HTML</div>` | Feedback for every option |
| Language lens | `<div class="w-lens">` + `<pre data-lang="Python">`, `<pre data-lang="JavaScript">`, `<pre data-lang="Java">` + `<ul class="legend"><li data-k="1">meaning</li>...</ul>` | Mark matching parts as `⟦1\|code⟧` (k = 1 to 5). Hovering links them across languages. In a `<pre>`, write `<` as `&lt;`. |
| AI card | `<div class="w-ai"><p class="prompt">prompt text</p><ul><li>what to check</li></ul></div>` | Copy button and a checklist |
| Explain / Done | `<div class="w-explain"></div><div class="w-done"></div>` | Saved in the browser |

## Rules for the code

- Python 3, standard library only. Print exact, checkable outputs.
- Short programs of 4–20 lines, with realistic PayOps names (`amount`, `merchant`, `decline_code`, `payment`).
- Run every snippet with `python3` before using it. Predict and bug answers depend on the exact output.
- No `input()`, no files, no network access.
