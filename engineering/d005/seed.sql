INSERT INTO skillor_d005_review.media_asset (id,filename,mime,reference_text) VALUES ('019b25d0-0000-700c-8000-000000000005','cash-flow-worksheet.csv','text/csv','Month,Opening cash,Receipts,Payments,Ending cash
January,20000,60000,75000,5000
February,5000,90000,65000,30000
') ON CONFLICT (id) DO UPDATE SET filename=EXCLUDED.filename,mime=EXCLUDED.mime,reference_text=EXCLUDED.reference_text;

INSERT INTO skillor_d005_review.media_asset (id,filename,mime,reference_text) VALUES ('019b25d0-0000-700e-8000-000000000005','budget-template.csv','text/csv','Item,Planned amount,Actual amount
Revenue,100000,
Variable costs,40000,
Fixed costs,35000,
') ON CONFLICT (id) DO UPDATE SET filename=EXCLUDED.filename,mime=EXCLUDED.mime,reference_text=EXCLUDED.reference_text;

INSERT INTO skillor_d005_review.media_asset (id,filename,mime,reference_text) VALUES ('019b25d0-0000-7010-8000-000000000005','customer-interview-guide.csv','text/csv','Question,Notes
What problem are you trying to solve?,
How do you solve it today?,
What works well?,
What is difficult?,
') ON CONFLICT (id) DO UPDATE SET filename=EXCLUDED.filename,mime=EXCLUDED.mime,reference_text=EXCLUDED.reference_text;

INSERT INTO skillor_d005_review.media_asset (id,filename,mime,reference_text) VALUES ('019b25d0-0000-701c-8000-000000000005','customer-research-workshop.csv','text/csv','Activity,Notes
Research question,
Observation,
Interpretation,
Next evidence,
') ON CONFLICT (id) DO UPDATE SET filename=EXCLUDED.filename,mime=EXCLUDED.mime,reference_text=EXCLUDED.reference_text;

INSERT INTO skillor_d005_review.media_asset (id,filename,mime,reference_text) VALUES ('019b25d0-0000-701e-8000-000000000005','process-mapping-template.csv','text/csv','Step,Capacity per hour,Observed delay,Notes
Intake,,,
Review,,,
Completion,,,
') ON CONFLICT (id) DO UPDATE SET filename=EXCLUDED.filename,mime=EXCLUDED.mime,reference_text=EXCLUDED.reference_text;

INSERT INTO skillor_d005_review.article (id,public_id,slug,title,summary,markdown,classification,publication,visibility,access,asset_id) VALUES ('019b25d0-0000-7006-8000-000000000005','00000004-9d04-4a17-8b01-54d001d00401','profit-versus-cash','Why profit and cash are different','Understand the distinction using a simple business case.','## Profit and cash measure different things

Profit reflects economic performance during a period, while cash flow reflects the timing of receipts and payments.

A retailer may show a positive margin while cash is tied up in unsold inventory. Evaluate both statements before deciding whether the business can afford expansion.

## Worked example

Consider a retailer that invoices ₹100,000, pays ₹75,000 in expenses and collects ₹60,000. Under these simplifying assumptions, profit is ₹25,000 and the net cash movement is negative ₹15,000.

| Measure | Amount (₹) |
| --- | --- |
| Revenue | 100,000 |
| Expenses | 75,000 |
| Profit | 25,000 |
| Cash receipts | 60,000 |
| Net cash movement | −15,000 |

## Questions to consider

What could improve cash flow without increasing revenue? Which costs must be paid before customers settle their invoices?

## Decision checklist

- Identify the accounting period and the cash collection period.
- Separate operating costs from payments for assets.
- Explain the assumptions and the limits of your cash estimate.',ARRAY['Finance']::text[],'published','development','open',NULL) ON CONFLICT (public_id) DO UPDATE SET slug=EXCLUDED.slug,title=EXCLUDED.title,summary=EXCLUDED.summary,markdown=EXCLUDED.markdown,classification=EXCLUDED.classification,publication=EXCLUDED.publication,visibility=EXCLUDED.visibility,access=EXCLUDED.access,asset_id=EXCLUDED.asset_id,updated_at=now();

INSERT INTO skillor_d005_review.article (id,public_id,slug,title,summary,markdown,classification,publication,visibility,access,asset_id) VALUES ('019b25d0-0000-7007-8000-000000000005','00000005-9d04-4a17-8b01-54d001d00401','customer-segments','Understanding customer segments','Explore how segmentation supports business decisions.','## What segmentation means

A segment groups customers with similar needs or behaviours. Useful segmentation helps a business choose a relevant product, message and distribution channel.

Consider a training provider serving working professionals and full-time students. Compare their scheduling needs and evaluate how the service might respond.

## Apply the concept

Compare two groups using needs, purchasing context and the cost of reaching them. Avoid assuming that age alone explains behaviour.',ARRAY['Marketing']::text[],'published','development','open',NULL) ON CONFLICT (public_id) DO UPDATE SET slug=EXCLUDED.slug,title=EXCLUDED.title,summary=EXCLUDED.summary,markdown=EXCLUDED.markdown,classification=EXCLUDED.classification,publication=EXCLUDED.publication,visibility=EXCLUDED.visibility,access=EXCLUDED.access,asset_id=EXCLUDED.asset_id,updated_at=now();

INSERT INTO skillor_d005_review.article (id,public_id,slug,title,summary,markdown,classification,publication,visibility,access,asset_id) VALUES ('019b25d0-0000-7018-8000-000000000005','00000017-9d04-4a17-8b01-54d001d00401','process-bottlenecks','Recognizing a process bottleneck','Use capacity and work queues to understand delays.','## Recognizing a process bottleneck

Consider a hypothetical service with two stages. The first handles ten requests each hour and the second handles six. If arrivals exceed six per hour, unfinished work can accumulate.

Changing the first stage alone will not remove the constraint. Compare changes to capacity, process quality and arrival patterns.',ARRAY['Operations']::text[],'published','development','open',NULL) ON CONFLICT (public_id) DO UPDATE SET slug=EXCLUDED.slug,title=EXCLUDED.title,summary=EXCLUDED.summary,markdown=EXCLUDED.markdown,classification=EXCLUDED.classification,publication=EXCLUDED.publication,visibility=EXCLUDED.visibility,access=EXCLUDED.access,asset_id=EXCLUDED.asset_id,updated_at=now();

INSERT INTO skillor_d005_review.course (id,public_id,slug,title,summary,markdown,classification,publication,visibility,access,asset_id,language,level) VALUES ('019b25d0-0000-7001-8000-000000000005','00000001-9d04-4a17-8b01-54d001d00401','business-finance','Business finance essentials','Learn to distinguish revenue, profit and cash flow.','## Business finance essentials

A business can earn a profit without collecting cash immediately. This course introduces the income statement, cash-flow timing and decisions about working capital.

Start with the introductory lesson, then compare cash collections and payment obligations in the practice lesson.',ARRAY['Finance']::text[],'published','development','open',NULL,'English','Foundational') ON CONFLICT (public_id) DO UPDATE SET slug=EXCLUDED.slug,title=EXCLUDED.title,summary=EXCLUDED.summary,markdown=EXCLUDED.markdown,classification=EXCLUDED.classification,publication=EXCLUDED.publication,visibility=EXCLUDED.visibility,access=EXCLUDED.access,asset_id=EXCLUDED.asset_id,language=EXCLUDED.language,level=EXCLUDED.level,updated_at=now();

INSERT INTO skillor_d005_review.module (id,course_id,title,position,publication) VALUES ('019b25d0-0000-7002-8000-000000000005','019b25d0-0000-7001-8000-000000000005','Financial statements and cash timing',1,'published') ON CONFLICT (id) DO UPDATE SET course_id=EXCLUDED.course_id,title=EXCLUDED.title,position=EXCLUDED.position,publication=EXCLUDED.publication;

INSERT INTO skillor_d005_review.lesson (id,public_id,slug,title,summary,markdown,classification,publication,visibility,access,asset_id,module_id,position,practice) VALUES ('019b25d0-0000-7003-8000-000000000005','00000002-9d04-4a17-8b01-54d001d00401','profit-and-cash-flow','Profit and cash flow','Compare accounting profit with actual cash movements.','## Profit and cash flow

A credit sale increases revenue but may not increase cash until the customer pays. Profit measures revenue less expenses; cash flow measures money moving in and out.

Example: a business invoices ₹100,000 and pays ₹75,000 in costs. If it collects ₹60,000 this month, profit is ₹25,000, but these cash flows produce a ₹15,000 shortfall. Explain why a profitable business may still need working capital.',ARRAY['Finance']::text[],'published','development','open',NULL,'019b25d0-0000-7002-8000-000000000005',1,'[{"id":"cash-one","kind":"single","prompt":"A sale is invoiced for ₹10,000 but the customer has not paid. What has increased?","options":["Cash collected","Revenue","Both cash collected and revenue"],"answer":["1"],"explanation":"Revenue is recognized on the sale; cash has not yet been collected."}]'::jsonb) ON CONFLICT (public_id) DO UPDATE SET slug=EXCLUDED.slug,title=EXCLUDED.title,summary=EXCLUDED.summary,markdown=EXCLUDED.markdown,classification=EXCLUDED.classification,publication=EXCLUDED.publication,visibility=EXCLUDED.visibility,access=EXCLUDED.access,asset_id=EXCLUDED.asset_id,module_id=EXCLUDED.module_id,position=EXCLUDED.position,practice=EXCLUDED.practice,updated_at=now();

INSERT INTO skillor_d005_review.module (id,course_id,title,position,publication) VALUES ('019b25d0-0000-7004-8000-000000000005','019b25d0-0000-7001-8000-000000000005','Working capital and decisions',2,'published') ON CONFLICT (id) DO UPDATE SET course_id=EXCLUDED.course_id,title=EXCLUDED.title,position=EXCLUDED.position,publication=EXCLUDED.publication;

INSERT INTO skillor_d005_review.lesson (id,public_id,slug,title,summary,markdown,classification,publication,visibility,access,asset_id,module_id,position,practice) VALUES ('019b25d0-0000-7005-8000-000000000005','00000003-9d04-4a17-8b01-54d001d00401','working-capital-practice','Working capital practice','Apply cash timing to a practical business decision.','## Working capital practice

Assume opening cash of ₹20,000, customer receipts of ₹60,000, supplier payments of ₹50,000 and salaries of ₹25,000. Calculate ending cash and identify a timing risk.

Ending cash is ₹5,000. Consider whether delaying a discretionary purchase or improving collections would provide a safer buffer. Explain the trade-offs rather than assuming one correct response.',ARRAY['Finance']::text[],'published','development','authenticated',NULL,'019b25d0-0000-7004-8000-000000000005',1,'[{"id":"cash-one","kind":"single","prompt":"A sale is invoiced for ₹10,000 but the customer has not paid. What has increased?","options":["Cash collected","Revenue","Both cash collected and revenue"],"answer":["1"],"explanation":"Revenue is recognized on the sale; cash has not yet been collected."},{"id":"cash-two","kind":"multiple","stimulus":"A business has ₹20,000 in cash, ₹8,000 in receivables and ₹12,000 due to suppliers.","prompt":"Which actions improve immediate available cash?","options":["Collect receivables","Pay suppliers immediately","Reduce discretionary cash spending"],"answer":["0","2"],"explanation":"Collections and lower discretionary expenditure preserve or increase cash."},{"id":"cash-three","kind":"numeric","prompt":"With ₹20,000 cash and ₹12,000 immediate payments, how much cash remains (in rupees)?","answer":["8000"],"explanation":"₹20,000 minus ₹12,000 = ₹8,000."}]'::jsonb) ON CONFLICT (public_id) DO UPDATE SET slug=EXCLUDED.slug,title=EXCLUDED.title,summary=EXCLUDED.summary,markdown=EXCLUDED.markdown,classification=EXCLUDED.classification,publication=EXCLUDED.publication,visibility=EXCLUDED.visibility,access=EXCLUDED.access,asset_id=EXCLUDED.asset_id,module_id=EXCLUDED.module_id,position=EXCLUDED.position,practice=EXCLUDED.practice,updated_at=now();

INSERT INTO skillor_d005_review.course (id,public_id,slug,title,summary,markdown,classification,publication,visibility,access,asset_id,language,level) VALUES ('019b25d0-0000-7012-8000-000000000005','00000013-9d04-4a17-8b01-54d001d00401','customer-research','Customer research fundamentals','Learn how to collect and interpret evidence about customer needs.','## Customer research fundamentals

This course uses a hypothetical small-business decision to introduce customer research, interviews and synthesis.

The aim is to distinguish observations from assumptions and decide what evidence would reduce uncertainty.',ARRAY['Marketing']::text[],'published','development','open',NULL,'English','Foundational') ON CONFLICT (public_id) DO UPDATE SET slug=EXCLUDED.slug,title=EXCLUDED.title,summary=EXCLUDED.summary,markdown=EXCLUDED.markdown,classification=EXCLUDED.classification,publication=EXCLUDED.publication,visibility=EXCLUDED.visibility,access=EXCLUDED.access,asset_id=EXCLUDED.asset_id,language=EXCLUDED.language,level=EXCLUDED.level,updated_at=now();

INSERT INTO skillor_d005_review.module (id,course_id,title,position,publication) VALUES ('019b25d0-0000-7013-8000-000000000005','019b25d0-0000-7012-8000-000000000005','Questions and evidence',1,'published') ON CONFLICT (id) DO UPDATE SET course_id=EXCLUDED.course_id,title=EXCLUDED.title,position=EXCLUDED.position,publication=EXCLUDED.publication;

INSERT INTO skillor_d005_review.lesson (id,public_id,slug,title,summary,markdown,classification,publication,visibility,access,asset_id,module_id,position,practice) VALUES ('019b25d0-0000-7014-8000-000000000005','00000014-9d04-4a17-8b01-54d001d00401','research-questions','Framing research questions','Turn an uncertain business decision into researchable questions.','## Framing research questions

A useful research question connects evidence to a decision. For a new learning product, ask what tasks learners are trying to complete and which constraints affect participation.

Compare open questions with questions that suggest an answer. Describe why a neutral prompt provides more useful evidence.',ARRAY['Marketing']::text[],'published','development','open',NULL,'019b25d0-0000-7013-8000-000000000005',1,'[]'::jsonb) ON CONFLICT (public_id) DO UPDATE SET slug=EXCLUDED.slug,title=EXCLUDED.title,summary=EXCLUDED.summary,markdown=EXCLUDED.markdown,classification=EXCLUDED.classification,publication=EXCLUDED.publication,visibility=EXCLUDED.visibility,access=EXCLUDED.access,asset_id=EXCLUDED.asset_id,module_id=EXCLUDED.module_id,position=EXCLUDED.position,practice=EXCLUDED.practice,updated_at=now();

INSERT INTO skillor_d005_review.lesson (id,public_id,slug,title,summary,markdown,classification,publication,visibility,access,asset_id,module_id,position,practice) VALUES ('019b25d0-0000-7015-8000-000000000005','00000015-9d04-4a17-8b01-54d001d00401','interview-evidence','Interpreting interview evidence','Separate direct observations from interpretation.','## Interpreting interview evidence

Imagine four hypothetical interviews with students. Two describe difficulty scheduling study; one describes confusion about course choices; one mentions internet access.

Group observations by theme, retain minority views and explain why four interviews cannot establish population percentages.',ARRAY['Marketing']::text[],'published','development','authenticated',NULL,'019b25d0-0000-7013-8000-000000000005',2,'[]'::jsonb) ON CONFLICT (public_id) DO UPDATE SET slug=EXCLUDED.slug,title=EXCLUDED.title,summary=EXCLUDED.summary,markdown=EXCLUDED.markdown,classification=EXCLUDED.classification,publication=EXCLUDED.publication,visibility=EXCLUDED.visibility,access=EXCLUDED.access,asset_id=EXCLUDED.asset_id,module_id=EXCLUDED.module_id,position=EXCLUDED.position,practice=EXCLUDED.practice,updated_at=now();

INSERT INTO skillor_d005_review.module (id,course_id,title,position,publication) VALUES ('019b25d0-0000-7016-8000-000000000005','019b25d0-0000-7012-8000-000000000005','Decision-making',2,'published') ON CONFLICT (id) DO UPDATE SET course_id=EXCLUDED.course_id,title=EXCLUDED.title,position=EXCLUDED.position,publication=EXCLUDED.publication;

INSERT INTO skillor_d005_review.lesson (id,public_id,slug,title,summary,markdown,classification,publication,visibility,access,asset_id,module_id,position,practice) VALUES ('019b25d0-0000-7017-8000-000000000005','00000016-9d04-4a17-8b01-54d001d00401','research-decisions','From evidence to decisions','Compare possible responses and identify further evidence.','## From evidence to decisions

Create three options for a study-support product: a shorter lesson, clearer course navigation and downloadable notes.

For each option, write the evidence supporting it, the most important uncertainty and a low-cost way to test the assumption.',ARRAY['Marketing']::text[],'published','development','authenticated',NULL,'019b25d0-0000-7016-8000-000000000005',1,'[]'::jsonb) ON CONFLICT (public_id) DO UPDATE SET slug=EXCLUDED.slug,title=EXCLUDED.title,summary=EXCLUDED.summary,markdown=EXCLUDED.markdown,classification=EXCLUDED.classification,publication=EXCLUDED.publication,visibility=EXCLUDED.visibility,access=EXCLUDED.access,asset_id=EXCLUDED.asset_id,module_id=EXCLUDED.module_id,position=EXCLUDED.position,practice=EXCLUDED.practice,updated_at=now();

INSERT INTO skillor_d005_review.career (id,public_id,slug,title,summary,markdown,classification,publication,visibility,access,asset_id) VALUES ('019b25d0-0000-7008-8000-000000000005','00000006-9d04-4a17-8b01-54d001d00401','financial-analyst','Financial analyst','Explore typical analysis tasks and skills.','## Financial analyst

Financial analysts interpret financial statements, build models and communicate findings. A role may involve forecasting, budgeting or evaluating business performance.

Practice interpreting a simple profit and loss statement. Explain the assumptions behind your conclusions, and communicate uncertainty clearly.',ARRAY['Finance']::text[],'published','development','open',NULL) ON CONFLICT (public_id) DO UPDATE SET slug=EXCLUDED.slug,title=EXCLUDED.title,summary=EXCLUDED.summary,markdown=EXCLUDED.markdown,classification=EXCLUDED.classification,publication=EXCLUDED.publication,visibility=EXCLUDED.visibility,access=EXCLUDED.access,asset_id=EXCLUDED.asset_id,updated_at=now();

INSERT INTO skillor_d005_review.career (id,public_id,slug,title,summary,markdown,classification,publication,visibility,access,asset_id) VALUES ('019b25d0-0000-7011-8000-000000000005','00000012-9d04-4a17-8b01-54d001d00401','marketing-specialist','Marketing specialist','Explore customer research and campaign measurement.','## Marketing specialist

Marketing specialists research audiences, support campaigns and measure results. They need communication, analytical and planning skills.

Compare two campaigns with different costs and outcomes. Explain which metrics matter for the campaign objective.',ARRAY['Marketing']::text[],'published','development','open',NULL) ON CONFLICT (public_id) DO UPDATE SET slug=EXCLUDED.slug,title=EXCLUDED.title,summary=EXCLUDED.summary,markdown=EXCLUDED.markdown,classification=EXCLUDED.classification,publication=EXCLUDED.publication,visibility=EXCLUDED.visibility,access=EXCLUDED.access,asset_id=EXCLUDED.asset_id,updated_at=now();

INSERT INTO skillor_d005_review.career (id,public_id,slug,title,summary,markdown,classification,publication,visibility,access,asset_id) VALUES ('019b25d0-0000-7019-8000-000000000005','00000018-9d04-4a17-8b01-54d001d00401','operations-analyst','Operations analyst','Explore process analysis, capacity planning and practical skills.','## Operations analyst

An operations analyst investigates how work moves through an organization. Typical tasks may include tracking delays, measuring capacity and comparing improvement options.

Practise mapping a service process and explaining where extra information would improve a recommendation.',ARRAY['Operations']::text[],'published','development','open',NULL) ON CONFLICT (public_id) DO UPDATE SET slug=EXCLUDED.slug,title=EXCLUDED.title,summary=EXCLUDED.summary,markdown=EXCLUDED.markdown,classification=EXCLUDED.classification,publication=EXCLUDED.publication,visibility=EXCLUDED.visibility,access=EXCLUDED.access,asset_id=EXCLUDED.asset_id,updated_at=now();

INSERT INTO skillor_d005_review.project (id,public_id,slug,title,summary,markdown,classification,publication,visibility,access,asset_id,practice) VALUES ('019b25d0-0000-7009-8000-000000000005','00000007-9d04-4a17-8b01-54d001d00401','monthly-budget','Build a monthly business budget','Practise estimating revenue, costs and cash requirements.','## Instructions

Create a monthly budget with expected revenue, variable costs and fixed costs. Compare the base case against a 10% reduction in sales.

Deliver a table with assumptions and a short explanation of which expenses are flexible. Discuss the difference between profitability and cash availability.

## Deliverables

A base-case budget, a downside scenario, a cash-flow estimate and a short written recommendation. State every assumption.',ARRAY['Finance']::text[],'published','development','authenticated',NULL,'[{"id":"budget-one","kind":"numeric","prompt":"Planned revenue is ₹50,000 and total costs ₹35,000. What is the planned surplus in rupees?","answer":["15000"],"explanation":"Subtract planned costs from planned revenue."}]'::jsonb) ON CONFLICT (public_id) DO UPDATE SET slug=EXCLUDED.slug,title=EXCLUDED.title,summary=EXCLUDED.summary,markdown=EXCLUDED.markdown,classification=EXCLUDED.classification,publication=EXCLUDED.publication,visibility=EXCLUDED.visibility,access=EXCLUDED.access,asset_id=EXCLUDED.asset_id,practice=EXCLUDED.practice,updated_at=now();

INSERT INTO skillor_d005_review.project (id,public_id,slug,title,summary,markdown,classification,publication,visibility,access,asset_id,practice) VALUES ('019b25d0-0000-701a-8000-000000000005','00000019-9d04-4a17-8b01-54d001d00401','service-capacity','Analyse service capacity','Build a small capacity and queue analysis.','## Analyse service capacity

Create a hypothetical two-stage process with hourly demand and capacity. Identify which stage constrains throughput and estimate unfinished work over four hours.

Prepare a table, state simplifying assumptions and compare a capacity improvement with a reduction in avoidable rework.',ARRAY['Operations']::text[],'published','development','authenticated',NULL,'[]'::jsonb) ON CONFLICT (public_id) DO UPDATE SET slug=EXCLUDED.slug,title=EXCLUDED.title,summary=EXCLUDED.summary,markdown=EXCLUDED.markdown,classification=EXCLUDED.classification,publication=EXCLUDED.publication,visibility=EXCLUDED.visibility,access=EXCLUDED.access,asset_id=EXCLUDED.asset_id,practice=EXCLUDED.practice,updated_at=now();

INSERT INTO skillor_d005_review.webinar (id,public_id,slug,title,summary,markdown,classification,publication,visibility,access,asset_id,starts_at,ends_at,time_zone) VALUES ('019b25d0-0000-700a-8000-000000000005','00000008-9d04-4a17-8b01-54d001d00401','business-decisions','Business decision-making workshop','Explore the structure of a learning workshop.','## Session overview

Reference workshop outline: identify a business problem, examine relevant evidence, compare alternatives and communicate a recommendation.

This is a reference schedule for testing only, not a real event.

## Participation

This is a simulated development session. A test registration demonstrates eligibility; no actual meeting link or recording exists.',ARRAY['Management']::text[],'published','development','open',NULL,'2027-01-15T10:00:00+05:30','2027-01-15T11:00:00+05:30','Asia/Kolkata') ON CONFLICT (public_id) DO UPDATE SET slug=EXCLUDED.slug,title=EXCLUDED.title,summary=EXCLUDED.summary,markdown=EXCLUDED.markdown,classification=EXCLUDED.classification,publication=EXCLUDED.publication,visibility=EXCLUDED.visibility,access=EXCLUDED.access,asset_id=EXCLUDED.asset_id,starts_at=EXCLUDED.starts_at,ends_at=EXCLUDED.ends_at,time_zone=EXCLUDED.time_zone,updated_at=now();

INSERT INTO skillor_d005_review.webinar (id,public_id,slug,title,summary,markdown,classification,publication,visibility,access,asset_id,starts_at,ends_at,time_zone) VALUES ('019b25d0-0000-701b-8000-000000000005','00000020-9d04-4a17-8b01-54d001d00401','customer-research-workshop','Customer research workshop','Reference workshop for practicing interview design.','## Customer research workshop

This simulated reference session demonstrates the structure of an educational workshop, not an actual advertised event.

Draft a neutral question, discuss the evidence it could collect and compare different interpretations.

## Reference materials

Use the downloadable practice sheet to separate observations from interpretations. No recording or real meeting exists for this development example.',ARRAY['Marketing']::text[],'published','development','open','019b25d0-0000-701c-8000-000000000005','2026-11-20T10:00:00+05:30','2026-11-20T11:00:00+05:30','Asia/Kolkata') ON CONFLICT (public_id) DO UPDATE SET slug=EXCLUDED.slug,title=EXCLUDED.title,summary=EXCLUDED.summary,markdown=EXCLUDED.markdown,classification=EXCLUDED.classification,publication=EXCLUDED.publication,visibility=EXCLUDED.visibility,access=EXCLUDED.access,asset_id=EXCLUDED.asset_id,starts_at=EXCLUDED.starts_at,ends_at=EXCLUDED.ends_at,time_zone=EXCLUDED.time_zone,updated_at=now();

INSERT INTO skillor_d005_review.resource (id,public_id,slug,title,summary,markdown,classification,publication,visibility,access,asset_id,format) VALUES ('019b25d0-0000-700b-8000-000000000005','00000009-9d04-4a17-8b01-54d001d00401','cash-flow-worksheet','Cash flow worksheet','A practical CSV worksheet for tracking receipts and payments.','## Cash flow worksheet

Use this worksheet to estimate cash movements. Enter opening cash, receipts and payments; ending cash equals opening cash plus receipts minus payments.

The example figures are illustrative. Replace them with your own assumptions and compare different scenarios.',ARRAY['Finance']::text[],'published','development','open','019b25d0-0000-700c-8000-000000000005','CSV worksheet') ON CONFLICT (public_id) DO UPDATE SET slug=EXCLUDED.slug,title=EXCLUDED.title,summary=EXCLUDED.summary,markdown=EXCLUDED.markdown,classification=EXCLUDED.classification,publication=EXCLUDED.publication,visibility=EXCLUDED.visibility,access=EXCLUDED.access,asset_id=EXCLUDED.asset_id,format=EXCLUDED.format,updated_at=now();

INSERT INTO skillor_d005_review.resource (id,public_id,slug,title,summary,markdown,classification,publication,visibility,access,asset_id,format) VALUES ('019b25d0-0000-700d-8000-000000000005','00000010-9d04-4a17-8b01-54d001d00401','budget-template','Monthly budget template','A CSV starting point for a simple business budget.','## Monthly budget template

List expected revenue and expenses. Separate fixed costs from costs that change with sales.

Use the difference between revenue and total expenses as a first estimate of profit, and prepare a separate cash forecast.',ARRAY['Finance']::text[],'published','development','open','019b25d0-0000-700e-8000-000000000005','CSV worksheet') ON CONFLICT (public_id) DO UPDATE SET slug=EXCLUDED.slug,title=EXCLUDED.title,summary=EXCLUDED.summary,markdown=EXCLUDED.markdown,classification=EXCLUDED.classification,publication=EXCLUDED.publication,visibility=EXCLUDED.visibility,access=EXCLUDED.access,asset_id=EXCLUDED.asset_id,format=EXCLUDED.format,updated_at=now();

INSERT INTO skillor_d005_review.resource (id,public_id,slug,title,summary,markdown,classification,publication,visibility,access,asset_id,format) VALUES ('019b25d0-0000-700f-8000-000000000005','00000011-9d04-4a17-8b01-54d001d00401','customer-interview-guide','Customer interview guide','A structured guide for exploring customer needs.','## Customer interview guide

Ask open questions about current behaviour, unmet needs and the context in which the problem occurs. Avoid leading questions.

Record observations separately from interpretations. Look for patterns before drawing conclusions.',ARRAY['Marketing']::text[],'published','development','open','019b25d0-0000-7010-8000-000000000005','CSV worksheet') ON CONFLICT (public_id) DO UPDATE SET slug=EXCLUDED.slug,title=EXCLUDED.title,summary=EXCLUDED.summary,markdown=EXCLUDED.markdown,classification=EXCLUDED.classification,publication=EXCLUDED.publication,visibility=EXCLUDED.visibility,access=EXCLUDED.access,asset_id=EXCLUDED.asset_id,format=EXCLUDED.format,updated_at=now();

INSERT INTO skillor_d005_review.resource (id,public_id,slug,title,summary,markdown,classification,publication,visibility,access,asset_id,format) VALUES ('019b25d0-0000-701d-8000-000000000005','00000021-9d04-4a17-8b01-54d001d00401','process-mapping-template','Process mapping template','A CSV worksheet to document process steps and capacity.','## Process mapping template

List each step in a hypothetical service process, its capacity, dependencies and observed delays. Use the table to identify questions for further investigation.',ARRAY['Operations']::text[],'published','development','open','019b25d0-0000-701e-8000-000000000005','CSV worksheet') ON CONFLICT (public_id) DO UPDATE SET slug=EXCLUDED.slug,title=EXCLUDED.title,summary=EXCLUDED.summary,markdown=EXCLUDED.markdown,classification=EXCLUDED.classification,publication=EXCLUDED.publication,visibility=EXCLUDED.visibility,access=EXCLUDED.access,asset_id=EXCLUDED.asset_id,format=EXCLUDED.format,updated_at=now();

UPDATE skillor_d005_review.project SET solution_markdown='Begin with a monthly revenue and expense budget, then estimate cash collection and payment timing.

- Compare expected and downside scenarios.
- Identify assumptions and the evidence needed to check them.
- Recommend actions only after explaining the trade-offs.' WHERE public_id='00000007-9d04-4a17-8b01-54d001d00401'::uuid;
UPDATE skillor_d005_review.lesson SET notes_markdown='**Remember:** Profit measures revenue less expenses. Cash flow measures cash received and paid.

Use a timeline to distinguish invoice dates from cash collection dates.' WHERE public_id='00000002-9d04-4a17-8b01-54d001d00401'::uuid;
UPDATE skillor_d005_review.article SET published_at=created_at WHERE publication='published' AND published_at IS NULL;
UPDATE skillor_d005_review.course SET published_at=created_at WHERE publication='published' AND published_at IS NULL;
UPDATE skillor_d005_review.career SET published_at=created_at WHERE publication='published' AND published_at IS NULL;
UPDATE skillor_d005_review.project SET published_at=created_at WHERE publication='published' AND published_at IS NULL;
UPDATE skillor_d005_review.webinar SET published_at=created_at WHERE publication='published' AND published_at IS NULL;
UPDATE skillor_d005_review.resource SET published_at=created_at WHERE publication='published' AND published_at IS NULL;
UPDATE skillor_d005_review.lesson SET published_at=created_at WHERE publication='published' AND published_at IS NULL;
