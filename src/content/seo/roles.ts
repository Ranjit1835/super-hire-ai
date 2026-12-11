// Role pages: /resume-checker/<slug>. Each is a real landing page for "<role> resume checker" searches:
// the upload, the keywords recruiters in that role search for, before/after bullets and the mistakes
// we see most. Pre-rendered and in the sitemap (src/seo/routes.ts). Keep every page specific to its
// role; a page that could be any role adds nothing for the reader or for search.
// Bracketed numbers in "after" bullets are placeholders, the way HiResume's own rewrites show them:
// the reader puts in their real figure.

export interface RolePage {
  slug: string;
  role: string; // "Software Engineer"
  plural: string; // "software engineers"
  seoTitle: string; // under ~60 characters
  description: string; // 140–160 characters
  intro: string;
  keywords: { group: string; items: string[] }[];
  examples: { before: string; after: string; why: string }[];
  mistakes: string[];
  faq: { q: string; a: string }[];
}

export const ROLE_PAGES: RolePage[] = [
  {
    slug: "software-engineer",
    role: "Software Engineer",
    plural: "software engineers",
    seoTitle: "Software Engineer Resume Checker (Free ATS Scan)",
    description: "Free ATS check for software engineer resumes. See the languages, frameworks and impact recruiters search for, which ones you're missing, and one bullet rewritten.",
    intro: "Engineering recruiters search an ATS by stack: language, framework, cloud, level. Then a hiring manager skims for scale and ownership. A software engineer resume has to pass both: the exact tool names in context, and bullets that say what you built and what changed because of it.",
    keywords: [
      { group: "Languages", items: ["Java", "Python", "TypeScript", "JavaScript", "Go", "C#", "C++", "SQL"] },
      { group: "Frameworks & platforms", items: ["Spring Boot", "Node.js", "React", "Django", ".NET", "REST APIs", "GraphQL", "Microservices"] },
      { group: "Cloud & delivery", items: ["AWS", "Azure", "GCP", "Docker", "Kubernetes", "CI/CD", "Terraform", "Git"] },
      { group: "Practices", items: ["System design", "Unit testing", "Code review", "Agile / Scrum", "Observability", "Performance tuning"] },
    ],
    examples: [
      { before: "Responsible for developing REST APIs for the payments module.", after: "Built 6 REST APIs in Spring Boot for the payments module, cutting settlement time from [X] hours to [Y] minutes.", why: "Names the framework the ATS searches for, and says what changed." },
      { before: "Worked on migrating services to the cloud.", after: "Moved [N] services from on-prem to AWS (ECS, RDS), reducing hosting cost by [X%] with zero downtime.", why: "Scale and outcome instead of a duty." },
    ],
    mistakes: [
      "A skills list with 40 tools and no bullet that shows any of them in use.",
      "Bullets that describe the team's project, not what you did on it.",
      "No scale anywhere: users, requests per second, data size, team size.",
      "Leaving out the level signal: 'led', 'owned', 'mentored' for senior roles.",
    ],
    faq: [
      { q: "Should a software engineer resume be one page?", a: "Under about 5 years of experience, one page is usually enough. With more, two pages is normal, as long as the first half-page shows your strongest, most recent work." },
      { q: "Do I need a GitHub link?", a: "It helps when it shows real work: a maintained project, contributions or code you'd be happy to discuss. An empty profile helps less than no link." },
      { q: "How do I match a job description without keyword stuffing?", a: "Use the job's exact tool names where you genuinely used them, inside bullets. HiResume lists the core terms for your target role that your resume doesn't mention yet." },
    ],
  },
  {
    slug: "data-analyst",
    role: "Data Analyst",
    plural: "data analysts",
    seoTitle: "Data Analyst Resume Checker (Free ATS Scan)",
    description: "Free ATS check for data analyst resumes. See which tools (SQL, Excel, Power BI, Tableau, Python) and business outcomes recruiters look for, and what's missing in yours.",
    intro: "Data analyst roles are filtered on tools first (SQL, Excel, a BI tool, sometimes Python), then judged on whether your analysis changed a decision. The strongest analyst resumes read like small case studies: the question, the data, the tool and what the business did with the answer.",
    keywords: [
      { group: "Tools", items: ["SQL", "Excel", "Power BI", "Tableau", "Python", "pandas", "R", "Looker"] },
      { group: "Data work", items: ["Data cleaning", "ETL", "Data modelling", "Dashboards", "KPIs", "A/B testing", "Statistical analysis"] },
      { group: "Platforms", items: ["BigQuery", "Snowflake", "Redshift", "Google Analytics", "dbt"] },
      { group: "Business", items: ["Stakeholder reporting", "Forecasting", "Cohort analysis", "Funnel analysis", "Data storytelling"] },
    ],
    examples: [
      { before: "Created dashboards for the sales team.", after: "Built a Power BI sales dashboard used weekly by [N] regional managers, replacing a 4-hour manual Excel report.", why: "Tool, audience and the time it saved." },
      { before: "Analyzed customer data to find insights.", after: "Ran a cohort analysis in SQL on [N]k customers that found churn spiked after month 2; the onboarding change it led to cut churn by [X%].", why: "The question, the method and the decision it drove." },
    ],
    mistakes: [
      "Listing Excel, SQL and Python with no bullet showing how you used them.",
      "Describing dashboards without saying who used them or what changed.",
      "No data scale: rows, sources, frequency.",
      "Burying the BI tool name the job asks for (Power BI vs Tableau matters to the ATS).",
    ],
    faq: [
      { q: "Should I include projects if I have work experience?", a: "Only if they show a tool or skill your jobs don't, or the role is a career switch. Otherwise your work bullets carry more weight." },
      { q: "Is a portfolio link worth adding?", a: "Yes for analysts: a public Tableau or GitHub notebook a recruiter can open in one click is strong evidence." },
      { q: "What does the HiResume check look at for analysts?", a: "Which analysis tools and methods appear in context, how many bullets show a business outcome, and the core analyst terms your resume doesn't mention yet." },
    ],
  },
  {
    slug: "data-scientist",
    role: "Data Scientist",
    plural: "data scientists",
    seoTitle: "Data Scientist Resume Checker (Free ATS Scan)",
    description: "Free ATS check for data scientist and ML resumes. See which models, frameworks and production signals recruiters search for, and get one bullet rewritten.",
    intro: "Data science hiring has moved from 'knows the algorithms' to 'shipped a model that moved a metric'. Recruiters search for the ML stack; hiring managers look for production, evaluation and business impact. Model names alone don't get interviews.",
    keywords: [
      { group: "ML & stats", items: ["Machine learning", "Deep learning", "NLP", "Computer vision", "Time series", "Statistical modelling", "Experiment design"] },
      { group: "Frameworks", items: ["Python", "scikit-learn", "PyTorch", "TensorFlow", "XGBoost", "Hugging Face", "LLMs"] },
      { group: "Production", items: ["MLOps", "MLflow", "Feature engineering", "Model monitoring", "Docker", "Airflow", "Spark"] },
      { group: "Cloud", items: ["AWS SageMaker", "Azure ML", "Vertex AI", "Databricks"] },
    ],
    examples: [
      { before: "Built a machine learning model to predict churn.", after: "Built an XGBoost churn model (AUC [0.XX]) now scoring [N]k accounts weekly; targeted retention offers from it saved [X] in revenue.", why: "Model, evaluation, production and money." },
      { before: "Worked on NLP projects using transformers.", after: "Fine-tuned a BERT classifier to route support tickets, cutting manual triage by [X%] across [N] tickets a month.", why: "What the model did for the business." },
    ],
    mistakes: [
      "Listing every algorithm you've studied instead of the ones you shipped.",
      "No evaluation metric on any model.",
      "Nothing about deployment, monitoring or who used the model.",
      "Kaggle projects above real work experience.",
    ],
    faq: [
      { q: "Should I list LLM / GenAI experience separately?", a: "If you've built with LLMs (RAG, fine-tuning, evaluation), yes: recruiters search those terms directly now. Put them in bullets with what the system did." },
      { q: "How technical should the summary be?", a: "Name your focus (e.g. NLP, forecasting) and one result. Leave the full stack to the skills section and bullets." },
      { q: "Do publications help?", a: "For research roles, list them. For industry roles, one line pointing to them is enough; impact in production matters more." },
    ],
  },
  {
    slug: "product-manager",
    role: "Product Manager",
    plural: "product managers",
    seoTitle: "Product Manager Resume Checker (Free ATS Scan)",
    description: "Free ATS check for product manager resumes. See the outcomes, metrics and product terms PM recruiters look for, and which ones your resume is missing.",
    intro: "Product manager resumes fail most often by describing activities (ran standups, wrote PRDs) instead of outcomes. Recruiters want to see the product, the metric you owned and how far you moved it, with enough context to judge scope.",
    keywords: [
      { group: "Product", items: ["Product strategy", "Roadmap", "Product discovery", "User research", "PRD", "Prioritisation", "Go-to-market"] },
      { group: "Metrics", items: ["Activation", "Retention", "Conversion", "Revenue", "NPS", "A/B testing", "OKRs"] },
      { group: "Delivery", items: ["Agile", "Scrum", "Jira", "Stakeholder management", "Cross-functional teams"] },
      { group: "Tools", items: ["Amplitude", "Mixpanel", "SQL", "Figma", "Productboard"] },
    ],
    examples: [
      { before: "Managed the product roadmap for the mobile app.", after: "Owned the mobile app roadmap ([N]k MAU); shipped a redesigned onboarding that lifted day-7 retention from [X%] to [Y%].", why: "Scope, ownership and the metric moved." },
      { before: "Worked with engineering and design to launch features.", after: "Led a team of [N] engineers and 1 designer to launch in-app payments, adding [X] in monthly revenue within a quarter.", why: "Team size and business result." },
    ],
    mistakes: [
      "Bullets that list ceremonies (standups, sprint planning) as achievements.",
      "No product context: B2B or B2C, users, stage.",
      "Metrics without a baseline ('improved retention').",
      "Every bullet says 'collaborated with'; recruiters can't see what you decided.",
    ],
    faq: [
      { q: "How do I show impact if my product's numbers are confidential?", a: "Use relative numbers (percent change, multiples) or ranges. 'Grew weekly active users 3x' tells the story without the absolute number." },
      { q: "Should I include technical skills?", a: "A short line (SQL, analytics tools) helps for technical PM roles. Don't let it crowd out outcomes." },
      { q: "What's the most common PM resume fix?", a: "Rewriting activity bullets into outcome bullets: the decision you made and the metric it moved." },
    ],
  },
  {
    slug: "project-manager",
    role: "Project Manager",
    plural: "project managers",
    seoTitle: "Project Manager Resume Checker (Free ATS Scan)",
    description: "Free ATS check for project manager resumes. See the delivery terms, methodologies and certifications recruiters search for, plus budget and timeline signals.",
    intro: "Project manager resumes are searched on methodology and certification (PMP, PRINCE2, Agile) and judged on delivery: scope, budget, timeline and whether it landed. A strong PM bullet reads like a project summary in one line.",
    keywords: [
      { group: "Methods", items: ["Agile", "Scrum", "Waterfall", "Kanban", "PRINCE2", "PMP", "SAFe"] },
      { group: "Delivery", items: ["Project planning", "Risk management", "Budget management", "Resource planning", "Change management", "Status reporting"] },
      { group: "Tools", items: ["Jira", "MS Project", "Smartsheet", "Asana", "Confluence"] },
      { group: "People", items: ["Stakeholder management", "Vendor management", "Cross-functional teams"] },
    ],
    examples: [
      { before: "Managed multiple projects for clients.", after: "Delivered [N] client implementations a year ([X] budget each) on time, with [Y%] average under budget.", why: "Volume, money and delivery record." },
      { before: "Responsible for project planning and tracking.", after: "Re-planned a slipping ERP rollout across [N] sites, recovering [X] weeks and going live on the original date.", why: "A real problem, your action and the result." },
    ],
    mistakes: [
      "No budget, team size or timeline on any project.",
      "Certifications missing or only in a footer (ATS filters on them).",
      "Listing duties of the PM role instead of projects delivered.",
      "Not naming the industry or type of project (IT, construction, marketing).",
    ],
    faq: [
      { q: "Should I list PMP if it's in progress?", a: "Yes, marked clearly: 'PMP (exam scheduled [month year])'. Recruiters searching PMP will still find you." },
      { q: "How many projects should I list?", a: "Your 3–5 most relevant, with scope and outcome each. A full list goes in a portfolio, not the resume." },
      { q: "Does HiResume check for certifications?", a: "The check looks for the methods and certifications common in project manager job descriptions and lists the ones your resume doesn't mention." },
    ],
  },
  {
    slug: "business-analyst",
    role: "Business Analyst",
    plural: "business analysts",
    seoTitle: "Business Analyst Resume Analysis (Free ATS Check)",
    description: "Free ATS check for business analyst resumes. See the requirements, process and tool keywords BA recruiters search for, and get a weak bullet rewritten.",
    intro: "Business analyst roles sit between the business and delivery teams, and recruiters search for both sides: requirements and process terms, and the tools you used. Hiring managers look for problems you clarified and what changed after.",
    keywords: [
      { group: "Analysis", items: ["Requirements gathering", "User stories", "BRD", "FRD", "Process mapping", "Gap analysis", "UAT"] },
      { group: "Methods", items: ["Agile", "Scrum", "BPMN", "UML", "Use cases"] },
      { group: "Tools", items: ["Jira", "Confluence", "SQL", "Excel", "Power BI", "Visio"] },
      { group: "Domain", items: ["Stakeholder management", "Change management", "Banking", "Insurance", "Healthcare", "ERP / CRM"] },
    ],
    examples: [
      { before: "Gathered requirements from stakeholders.", after: "Ran [N] workshops with operations and IT to define a claims workflow; the new process cut handling time by [X%].", why: "How you gathered them and what they produced." },
      { before: "Did UAT for the new system.", after: "Wrote [N] UAT scenarios and led testing with [N] business users; go-live had zero severity-1 defects.", why: "Scope and quality outcome." },
    ],
    mistakes: [
      "Generic 'liaised with stakeholders' bullets with no project.",
      "No domain mentioned, though many BA jobs filter on it.",
      "Tools missing (SQL, Jira) that the job lists.",
      "No outcome after the requirements were delivered.",
    ],
    faq: [
      { q: "Should a BA resume mention SQL?", a: "If you've used it, yes. Many BA job descriptions ask for it and recruiters filter on it." },
      { q: "IT BA vs business-side BA?", a: "Lead with whichever matches the job. The keywords differ: user stories and UAT for IT, process and operations for business-side." },
      { q: "How long should it be?", a: "One to two pages. Put your most relevant domain first." },
    ],
  },
  {
    slug: "devops-engineer",
    role: "DevOps Engineer",
    plural: "DevOps engineers",
    seoTitle: "DevOps Engineer Resume Checker (Free ATS Scan)",
    description: "Free ATS check for DevOps and SRE resumes. See the cloud, CI/CD, IaC and reliability terms recruiters search for, and which ones your resume is missing.",
    intro: "DevOps and SRE resumes are tool-heavy by nature, so the ATS step is usually fine. Where they fail is the human read: lists of tools with no sign of what got faster, cheaper or more reliable because of your work.",
    keywords: [
      { group: "Cloud", items: ["AWS", "Azure", "GCP", "EC2", "EKS", "AKS", "Lambda", "IAM"] },
      { group: "Delivery", items: ["CI/CD", "Jenkins", "GitHub Actions", "GitLab CI", "Argo CD", "Helm"] },
      { group: "Infrastructure", items: ["Terraform", "Ansible", "Docker", "Kubernetes", "Linux", "Bash", "Python"] },
      { group: "Reliability", items: ["Prometheus", "Grafana", "Datadog", "SLOs", "Incident response", "On-call", "Cost optimisation"] },
    ],
    examples: [
      { before: "Maintained CI/CD pipelines using Jenkins.", after: "Rebuilt [N] Jenkins pipelines in GitHub Actions, cutting average deploy time from [X] to [Y] minutes.", why: "Before/after on the metric DevOps exists to improve." },
      { before: "Worked on Kubernetes clusters.", after: "Ran [N] production EKS clusters (≈[N] pods); autoscaling changes cut monthly compute cost by [X%].", why: "Scale plus a cost or reliability result." },
    ],
    mistakes: [
      "A tool list with no outcome: deploy time, uptime, cost, MTTR.",
      "Not saying production vs lab experience.",
      "No scale: clusters, services, environments.",
      "Certifications (AWS, CKA) missing though the job asks for them.",
    ],
    faq: [
      { q: "Should I list every tool I've touched?", a: "List what you'd be comfortable being interviewed on. Group them (cloud, CI/CD, IaC, observability) so a recruiter can scan in seconds." },
      { q: "Do certifications matter?", a: "Many DevOps job descriptions list AWS, Azure or Kubernetes certifications, and recruiters filter on them. Put them near the top if you have them." },
      { q: "SRE vs DevOps wording?", a: "Mirror the job title you're applying for, and use the reliability terms (SLOs, error budgets, on-call) when it's an SRE role." },
    ],
  },
  {
    slug: "nurse",
    role: "Nurse",
    plural: "nurses",
    seoTitle: "Nursing Resume Checker (Free ATS Scan for Nurses)",
    description: "Free ATS check for nursing resumes and CVs. See the licences, specialties and clinical skills hospital recruiters filter on, and which ones yours is missing.",
    intro: "Hospital applicant tracking systems filter nurses on licence, specialty and certifications before anyone reads the resume. After that, managers look for unit type, patient ratios and the situations you've handled. A clear, scannable layout matters more than design.",
    keywords: [
      { group: "Licences & certs", items: ["RN", "BLS", "ACLS", "PALS", "NCLEX", "NMC PIN", "DHA / HAAD / MOH licence"] },
      { group: "Specialties", items: ["ICU", "Emergency", "Med-surg", "Paediatrics", "Oncology", "Operating theatre", "Telemetry"] },
      { group: "Clinical", items: ["Patient assessment", "Medication administration", "Care planning", "Wound care", "IV therapy", "Triage"] },
      { group: "Systems", items: ["EHR", "Epic", "Cerner", "Infection control", "Patient safety"] },
    ],
    examples: [
      { before: "Provided patient care in the ICU.", after: "Cared for [1–2] critical patients per shift in a [N]-bed ICU, including ventilated and post-cardiac-surgery patients.", why: "Unit size, ratio and acuity: what a nurse manager scans for." },
      { before: "Helped train new staff.", after: "Precepted [N] newly qualified nurses through a 12-week orientation; all completed sign-off on schedule.", why: "Turns a duty into a responsibility with a result." },
    ],
    mistakes: [
      "Licence number, state or country missing (or hidden at the bottom).",
      "Not naming the unit type and bed count.",
      "Certifications without expiry dates.",
      "A two-column template the hospital ATS can't parse.",
    ],
    faq: [
      { q: "Should I include my licence number?", a: "Include the licence type, issuing body and status. Many applications ask for the number separately; include it on the resume if the posting asks." },
      { q: "Nursing resume or CV?", a: "Same idea, different word: the US and Canada say resume; the UK, Gulf and Australia usually say CV. Follow the employer's wording." },
      { q: "How long should a nursing resume be?", a: "One to two pages for most nurses; longer is normal for senior and academic roles." },
    ],
  },
  {
    slug: "accountant",
    role: "Accountant",
    plural: "accountants",
    seoTitle: "Accountant Resume Checker (Free ATS Scan)",
    description: "Free ATS check for accountant and finance resumes. See the qualifications, standards and systems recruiters filter on, and the ones your resume doesn't show.",
    intro: "Finance recruiters filter on qualification (CPA, ACCA, CA, CMA), standards (GAAP, IFRS) and systems (SAP, Oracle, QuickBooks). Hiring managers then look for accuracy, speed and control: closes shortened, errors caught, money saved.",
    keywords: [
      { group: "Qualifications", items: ["CPA", "ACCA", "CA", "CMA", "CIMA"] },
      { group: "Accounting", items: ["Month-end close", "Reconciliations", "General ledger", "Accounts payable", "Accounts receivable", "Financial reporting", "Audit"] },
      { group: "Standards & tax", items: ["GAAP", "IFRS", "Ind AS", "VAT", "GST", "SOX", "Internal controls"] },
      { group: "Systems", items: ["SAP", "Oracle", "NetSuite", "QuickBooks", "Xero", "Excel (advanced)"] },
    ],
    examples: [
      { before: "Responsible for month-end closing activities.", after: "Cut month-end close from [X] to [Y] working days by automating [N] reconciliations in Excel and SAP.", why: "Speed is what finance managers reward." },
      { before: "Handled vendor payments.", after: "Processed [N] vendor invoices a month across [N] entities; a duplicate-payment check recovered [X] in the first quarter.", why: "Volume plus money saved." },
    ],
    mistakes: [
      "Qualification missing or written inconsistently (ATS may search 'ACCA' not 'Chartered Certified').",
      "No ERP named.",
      "Duties copied from the job description instead of results.",
      "No sense of scale: entities, transactions, revenue size.",
    ],
    faq: [
      { q: "Should I list part-qualified status?", a: "Yes, precisely: 'ACCA — 9 of 13 exams passed'. It's searchable and honest." },
      { q: "How do I quantify accounting work?", a: "Close days, number of entities or transactions, errors caught, money recovered, audit findings reduced." },
      { q: "Does the checker know finance terms?", a: "It compares your resume against the qualifications, standards and systems common in accountant job descriptions and lists the gaps." },
    ],
  },
  {
    slug: "marketing-manager",
    role: "Marketing Manager",
    plural: "marketers",
    seoTitle: "Marketing Resume Checker (Free ATS Scan)",
    description: "Free ATS check for marketing resumes. See the channels, tools and growth metrics marketing recruiters look for, and get one campaign bullet rewritten.",
    intro: "Marketing is measured, so marketing resumes are expected to be too. Recruiters search channels and tools (SEO, paid social, HubSpot, GA4); hiring managers look for budgets, pipeline and growth you can attribute to your work.",
    keywords: [
      { group: "Channels", items: ["SEO", "SEM / PPC", "Paid social", "Email marketing", "Content marketing", "Performance marketing", "Influencer"] },
      { group: "Tools", items: ["Google Ads", "Meta Ads", "GA4", "HubSpot", "Salesforce", "Semrush", "Marketing automation"] },
      { group: "Metrics", items: ["CAC", "ROAS", "Conversion rate", "MQLs / SQLs", "Pipeline", "LTV"] },
      { group: "Strategy", items: ["Go-to-market", "Brand", "Positioning", "Campaign management", "A/B testing"] },
    ],
    examples: [
      { before: "Ran social media campaigns.", after: "Ran Meta and LinkedIn campaigns on a [X]/month budget, bringing in [N] SQLs a quarter at a [X%] lower CAC.", why: "Budget, output and efficiency." },
      { before: "Managed the company blog.", after: "Grew organic traffic from [X]k to [Y]k monthly visits in 12 months with an SEO content plan of [N] articles.", why: "Before/after with a timeframe." },
    ],
    mistakes: [
      "Creative work described without any result.",
      "No budget or channel named.",
      "Vanity metrics (likes, followers) instead of pipeline or revenue.",
      "Tools missing that every posting lists (GA4, HubSpot).",
    ],
    faq: [
      { q: "Should I link a portfolio?", a: "Yes, especially for content, brand and design-heavy roles. Keep the link in the header." },
      { q: "What if I can't share revenue numbers?", a: "Use percentages and multiples: '3x leads', '+40% conversion'." },
      { q: "Generalist or specialist resume?", a: "Mirror the job: lead with the channel the job is about and keep the rest brief." },
    ],
  },
  {
    slug: "sales",
    role: "Sales Representative",
    plural: "sales professionals",
    seoTitle: "Sales Resume Checker (Free ATS Scan)",
    description: "Free ATS check for sales resumes (SDR, AE, account manager). See the quota, pipeline and CRM signals recruiters look for and which ones yours is missing.",
    intro: "Sales resumes are judged on numbers more than any other kind: quota, attainment, deal size, pipeline. A sales resume without a number on the first half-page is usually passed over, however good the candidate is.",
    keywords: [
      { group: "Roles & motion", items: ["SDR", "BDR", "Account Executive", "Account management", "B2B sales", "SaaS sales", "Enterprise sales"] },
      { group: "Results", items: ["Quota attainment", "Pipeline generation", "Revenue growth", "Deal size", "Win rate", "Upsell", "Renewals"] },
      { group: "Process", items: ["Prospecting", "Cold calling", "Discovery", "Negotiation", "MEDDIC", "Solution selling"] },
      { group: "Tools", items: ["Salesforce", "HubSpot", "Outreach", "Apollo", "LinkedIn Sales Navigator"] },
    ],
    examples: [
      { before: "Exceeded sales targets consistently.", after: "Hit [X%] of a [Y] annual quota in 2025 ([rank] of [N] AEs), closing [N] new logos at an average [Z] deal size.", why: "Quota, attainment and ranking: the three numbers sales leaders ask for." },
      { before: "Generated leads through cold calling.", after: "Booked [N] qualified meetings a month from outbound calls and email, sourcing [X] in pipeline in two quarters.", why: "Activity tied to pipeline." },
    ],
    mistakes: [
      "'Exceeded targets' with no numbers.",
      "No deal size, segment or sales cycle.",
      "CRM missing (Salesforce is filtered on often).",
      "Awards (President's Club) buried at the bottom.",
    ],
    faq: [
      { q: "Should I put quota numbers on my resume?", a: "Yes. Attainment percentage and quota size are what sales hiring managers look for first." },
      { q: "What if I missed quota one year?", a: "Show the years you hit it and explain context in interview; a ranking against peers can help." },
      { q: "SDR moving to AE?", a: "Show pipeline sourced and any deals you closed or co-owned." },
    ],
  },
  {
    slug: "customer-service",
    role: "Customer Service",
    plural: "customer service professionals",
    seoTitle: "Customer Service Resume Checker (Free ATS Scan)",
    description: "Free ATS check for customer service and support resumes. See the metrics, tools and skills recruiters filter on, and get one bullet rewritten.",
    intro: "Customer service roles get a lot of applicants, so recruiters lean on ATS filters for tools and channels, then skim for service metrics. Showing your CSAT, volume or resolution time puts you ahead of most applicants, who list only soft skills.",
    keywords: [
      { group: "Channels", items: ["Phone support", "Live chat", "Email support", "Omnichannel", "Social media support"] },
      { group: "Metrics", items: ["CSAT", "NPS", "First contact resolution", "Average handle time", "SLA"] },
      { group: "Tools", items: ["Zendesk", "Freshdesk", "Salesforce Service Cloud", "Intercom", "CRM"] },
      { group: "Skills", items: ["Complaint handling", "De-escalation", "Troubleshooting", "Upselling", "Knowledge base"] },
    ],
    examples: [
      { before: "Answered customer queries.", after: "Handled [N] chats and calls a day in Zendesk with a [X%] CSAT, top [N] on a team of [N].", why: "Volume, quality and comparison." },
      { before: "Resolved customer complaints.", after: "Took over escalated complaints for the billing queue, cutting repeat contacts by [X%] in three months.", why: "Responsibility plus result." },
    ],
    mistakes: [
      "Only soft skills ('patient', 'good communicator') with no proof.",
      "No metric at all, though CSAT and handle time are tracked in almost every team.",
      "Ticketing tool missing.",
      "Languages spoken buried or missing (often a filter).",
    ],
    faq: [
      { q: "What if I don't know my CSAT?", a: "Use what you do know: contacts per day, queues handled, awards, or a manager's quote you can reference." },
      { q: "Should I list languages?", a: "Yes, near the top. Many support roles filter on them." },
      { q: "Is one page enough?", a: "For most customer service roles, yes." },
    ],
  },
  {
    slug: "student",
    role: "Student & Fresher",
    plural: "students and freshers",
    seoTitle: "Resume Checker for Students & Freshers (Free)",
    description: "Free ATS check for student, graduate and fresher resumes. See how your projects, internships and skills read to recruiters, and fix the gaps before you apply.",
    intro: "Without full-time experience, your projects, internships and coursework are the evidence. The difference between fresher resumes that get calls and ones that don't is almost always specificity: what you built, with what, and what it did.",
    keywords: [
      { group: "Evidence", items: ["Internship", "Capstone project", "Hackathon", "Research project", "Open source", "Certifications"] },
      { group: "Detail recruiters look for", items: ["Tech stack", "GitHub / portfolio link", "Users or accuracy", "Team size", "Your role"] },
      { group: "Basics", items: ["Degree and graduation year", "GPA / CGPA (if strong)", "Relevant coursework", "Skills"] },
    ],
    examples: [
      { before: "Made a college project on face recognition.", after: "Built a face-recognition attendance system in Python (OpenCV) used by [N] classmates for a semester, at [X%] accuracy.", why: "What, with what, and proof it worked." },
      { before: "Did an internship at XYZ company.", after: "Web development intern, XYZ (8 weeks): built [N] React pages for the admin dashboard that went to production.", why: "Role, length and something shipped." },
    ],
    mistakes: [
      "An objective statement instead of a summary of what you can do.",
      "Projects with no tech stack, link or result.",
      "Personal details (date of birth, father's name) that most employers abroad don't want.",
      "Two pages with half of it on school-level achievements.",
    ],
    faq: [
      { q: "Should a fresher resume be one page?", a: "Yes, almost always." },
      { q: "Should I include my GPA?", a: "Include it if it's strong or the employer asks; otherwise it's optional." },
      { q: "Does HiResume treat student resumes differently?", a: "Yes. It recognises student and fresher resumes and judges them against other freshers, focusing on projects and internships, and gives next steps for your target role." },
    ],
  },
];

export const roleBySlug = (slug: string | undefined) => ROLE_PAGES.find((r) => r.slug === slug);
