// Resume / CV format guides by country. Written for people applying across borders, which is most of
// the traffic these searches bring. Conventions change slowly but do change: re-check each guide when
// you update it, and keep claims to what's common practice ("usually", "often") rather than rules.
import type { Article } from "./types";

const UPDATED = "2026-11-30";

export const usResumeFormat: Article = {
  slug: "us-resume-format",
  category: "Country Guides",
  title: "US Resume Format: What American Recruiters Expect in 2026",
  seoTitle: "USA Resume Format 2026: US Rules, Length & Layout",
  description: "How to format a resume for jobs in the United States: length, sections, what to leave out (photo, age, visa details) and how to get through US applicant tracking systems.",
  published: UPDATED,
  updated: UPDATED,
  readMinutes: 6,
  keywords: ["US resume format", "American resume format", "resume format USA", "how to write a resume for US jobs"],
  body: [
    { type: "p", text: "A US resume is short, achievement-led and stripped of personal details. Most large US employers run applications through an applicant tracking system (Workday, Greenhouse, Lever, iCIMS, Taleo), so the format also has to be easy for software to read. Here is what recruiters there expect." },
    { type: "h2", text: "Length and layout" },
    { type: "ul", items: [
      "**One page** for students and people with under about 5–7 years of experience; **two pages** is fine beyond that.",
      "**Reverse-chronological**: most recent job first. Functional (skills-only) resumes make recruiters suspicious.",
      "**One column**, standard fonts, normal margins. Avoid tables, text boxes and graphics; many ATS read them badly.",
      "Save as **PDF** unless the posting asks for Word.",
    ] },
    { type: "h2", text: "What to include, in order" },
    { type: "ol", items: [
      "**Header**: name, city and state, phone, email, LinkedIn. A full street address is no longer expected.",
      "**Summary** (2–3 lines): the role you're targeting, years of experience, your strongest proof point.",
      "**Experience**: job title, company, location, dates (month and year), then 3–6 bullets per role, each with a result.",
      "**Education**: degree, school, year. GPA only if recent and strong.",
      "**Skills**: tools and technologies, grouped so they scan in seconds.",
    ] },
    { type: "h2", text: "What to leave out" },
    { type: "p", text: "US employers avoid information that could lead to discrimination claims, so including it can work against you:" },
    { type: "ul", items: [
      "**Photo**, date of birth or age, gender, marital status, religion, nationality.",
      "Father's or mother's name, which is common on Indian resumes but unexpected in the US.",
      "\"References available on request\". It's assumed.",
      "Salary history (several US states bar employers from asking).",
    ] },
    { type: "tip", title: "Visa status", text: "If you'll need sponsorship, most recruiters prefer you say so in the application form rather than on the resume. If you're already authorised to work (green card, citizen, OPT), a short line such as \"Authorized to work in the US\" under your contact details can help." },
    { type: "h2", text: "Bullets that work for US recruiters" },
    { type: "example", bad: "Responsible for managing the onboarding process for new clients.", good: "Rebuilt client onboarding for [N] accounts a quarter, cutting time-to-first-value from 30 to 12 days.", note: "Start with a verb, show scale, end with a result. Put a real number where the brackets are." },
    { type: "p", text: "Use American spelling (optimize, organization) and US date format (Mar 2024 – Present). Spell out the company's industry or size if it isn't well known in the US." },
    { type: "cta", kind: "ats" },
  ],
  faq: [
    { q: "Should I include a photo on a US resume?", a: "No. US recruiters generally expect no photo, and many will discard resumes with one to avoid bias claims." },
    { q: "Is a two-page resume OK in the US?", a: "Yes, with significant experience (roughly 7+ years) or for senior and technical roles. Keep the strongest content on page one." },
  ],
};

export const ukCvFormat: Article = {
  slug: "uk-cv-format",
  category: "Country Guides",
  title: "UK CV Format: How to Write a CV for Jobs in Britain",
  seoTitle: "UK CV Format 2026: Length, Sections & What to Leave Out",
  description: "How to write a CV for UK jobs: two pages, a personal profile, what to leave out (photo, date of birth), right-to-work wording and British spelling.",
  published: UPDATED,
  updated: UPDATED,
  readMinutes: 6,
  keywords: ["UK CV format", "British CV", "how to write a CV UK", "CV template UK"],
  body: [
    { type: "p", text: "In the UK it's a CV, not a resume, and it's usually a little longer and more narrative than a US resume. Recruiters and the applicant tracking systems large UK employers use (Workday, Taleo, SuccessFactors, iCIMS) still want the same thing: a clear structure and evidence of results." },
    { type: "h2", text: "Length and structure" },
    { type: "ul", items: [
      "**Two pages** is the norm; one page for graduates is fine. Academic CVs run longer.",
      "**Reverse-chronological** order, with month and year on every role.",
      "Plain, single-column layout and a standard font. Save as PDF unless asked for Word.",
    ] },
    { type: "h2", text: "Sections UK recruiters expect" },
    { type: "ol", items: [
      "**Contact details**: name, phone, email, town or city, LinkedIn. No full address needed.",
      "**Personal profile**: 3–4 lines about who you are, what you do and what you're looking for.",
      "**Work experience**: role, employer, dates, then achievement bullets.",
      "**Education**: degree and classification (e.g. 2:1), university, years. A-levels for recent graduates.",
      "**Skills** and, if relevant, **certifications** and **languages**.",
    ] },
    { type: "h2", text: "What to leave out" },
    { type: "ul", items: [
      "**Photo**, **date of birth**, marital status and nationality. UK equality law makes employers wary of them.",
      "\"References available upon request\". It's assumed; employers ask at offer stage.",
      "Every job since school if it isn't relevant; summarise early roles in one line.",
    ] },
    { type: "tip", title: "Right to work", text: "If you have the right to work in the UK (e.g. settled status, a Graduate or Skilled Worker visa), say so in one line under your contact details, such as \"Full right to work in the UK\". It answers the recruiter's first question." },
    { type: "h2", text: "Write it the British way" },
    { type: "p", text: "Use British spelling (organised, optimise, programme) and dates like **Mar 2024 – Present**. Translate grades and job titles that won't mean much in the UK: \"First-class equivalent (8.9/10 CGPA)\" is clearer than the CGPA alone." },
    { type: "example", bad: "I am a hardworking person who is looking for a challenging role.", good: "Data analyst with 4 years in retail banking, building Power BI reporting used by 30 branch managers. Looking for analytics roles in fintech.", note: "A profile should say what you do and prove it, not list adjectives." },
    { type: "cta", kind: "ats" },
  ],
  faq: [
    { q: "Is a CV the same as a resume in the UK?", a: "For most jobs, yes: the UK simply calls it a CV. Academic and medical CVs are longer, complete records." },
    { q: "Should I write a cover letter for UK jobs?", a: "Often, yes, unless the application says not to. Keep it to one page and specific to the role." },
  ],
};

export const canadianResumeFormat: Article = {
  slug: "canadian-resume-format",
  category: "Country Guides",
  title: "Canadian Resume Format: A Guide for Newcomers and Locals",
  seoTitle: "Canadian Resume Format 2026: Guide for Newcomers",
  description: "How to format a resume for Canada: length, sections, Canadian experience, what to leave out and how to present international work so Canadian recruiters understand it.",
  published: UPDATED,
  updated: UPDATED,
  readMinutes: 6,
  keywords: ["Canadian resume format", "resume format Canada", "Canada resume for newcomers", "how to write a resume in Canada"],
  body: [
    { type: "p", text: "Canadian resumes look a lot like American ones: short, achievement-focused and free of personal details. The difference that matters most is for newcomers: Canadian recruiters need help understanding international experience, titles and education." },
    { type: "h2", text: "Format basics" },
    { type: "ul", items: [
      "**One to two pages**; two is common for experienced candidates.",
      "**Reverse-chronological**, one column, PDF.",
      "Canadian spelling is a mix of British and American (centre, colour, but organize is common). Be consistent.",
    ] },
    { type: "h2", text: "Sections" },
    { type: "ol", items: [
      "**Contact**: name, city and province, phone, email, LinkedIn.",
      "**Summary** of 2–3 lines aimed at the role.",
      "**Experience** with achievement bullets.",
      "**Education**, with a Canadian equivalency if you have one (e.g. WES).",
      "**Skills**, **certifications** (with Canadian licensing where the job is regulated), **languages**: English and French matter in many roles.",
    ] },
    { type: "h2", text: "Presenting international experience" },
    { type: "ul", items: [
      "Add one line about each employer Canadian recruiters may not know: \"Tata Consultancy Services (IT services, about 600,000 employees)\".",
      "Translate titles to their Canadian equivalent where they differ.",
      "Convert money to CAD or use percentages so scale is clear.",
      "Show work authorisation in one line if you have it (PR, open work permit).",
    ] },
    { type: "h2", text: "What to leave out" },
    { type: "p", text: "Photo, age, date of birth, marital status, religion and SIN number. Canadian human rights law limits what employers can ask, and resumes with these can be set aside." },
    { type: "tip", title: "Canadian experience", text: "Volunteer work, contract roles and bridging programmes in Canada count. List them; recruiters look for local context." },
    { type: "cta", kind: "ats" },
  ],
  faq: [
    { q: "Do Canadian employers use ATS?", a: "Yes. Most large employers and staffing firms do, so plain formatting and the right keywords matter as much as in the US." },
    { q: "Should I include references?", a: "Not on the resume. Have them ready; employers ask later." },
  ],
};

export const australianResumeFormat: Article = {
  slug: "australian-resume-format",
  category: "Country Guides",
  title: "Australian Resume Format: Length, Referees and What Recruiters Want",
  seoTitle: "Australian Resume Format 2026: Standard Layout & Referees",
  description: "How to write a resume for jobs in Australia: two to three pages, key skills, referees, work rights and what to leave out, so both recruiters and ATS can read it.",
  published: UPDATED,
  updated: UPDATED,
  readMinutes: 5,
  keywords: ["Australian resume format", "resume format Australia", "Australian CV", "how to write a resume Australia"],
  body: [
    { type: "p", text: "Australians say resume (CV is understood too). Compared with the US, Australian resumes are allowed to be longer and often include referees, but the reader is just as busy, so the first page still has to do most of the work." },
    { type: "h2", text: "Length and layout" },
    { type: "ul", items: [
      "**Two to three pages** is normal for experienced candidates; one to two for graduates.",
      "Reverse-chronological, one column, PDF or Word as the ad asks.",
      "Australian spelling: organisation, optimise, colour.",
    ] },
    { type: "h2", text: "Sections" },
    { type: "ol", items: [
      "**Contact details** and, if relevant, **work rights** (citizen, PR, visa subclass).",
      "**Career summary**: 3–4 lines.",
      "**Key skills**: a short list matched to the selection criteria in the ad.",
      "**Employment history** with achievements.",
      "**Education** and **licences** (e.g. driver's licence, white card, AHPRA registration where relevant).",
      "**Referees**: two names with role and contact, or \"available on request\".",
    ] },
    { type: "h2", text: "Selection criteria" },
    { type: "p", text: "Government and many large employers list selection criteria. Use the same words in your key skills and bullets; recruiters and ATS both compare against them." },
    { type: "h2", text: "What to leave out" },
    { type: "p", text: "Photo, date of birth, marital status and religion. They aren't expected and can create bias concerns." },
    { type: "cta", kind: "ats" },
  ],
  faq: [
    { q: "Should I list referees on an Australian resume?", a: "It's common to list two at the end. \"Available on request\" is also fine if you'd rather not share contacts upfront." },
    { q: "Do I need to mention my visa?", a: "Yes, briefly. Work rights are one of the first things Australian recruiters check." },
  ],
};

export const uaeCvFormat: Article = {
  slug: "uae-cv-format",
  category: "Country Guides",
  title: "Dubai and UAE CV Format: Template, Personal Details and Examples",
  seoTitle: "Dubai CV Format 2026: UAE Template & Examples",
  description: "Dubai CV format for 2026 with a template you can copy: what to write for visa status, notice period, nationality and photo, plus Gulf CV examples by job.",
  published: UPDATED,
  updated: "2026-12-23",
  readMinutes: 9,
  keywords: ["Dubai CV format", "UAE CV format", "Gulf CV format", "CV for Dubai jobs", "visa status in CV", "notice period in CV", "CV template UAE"],
  body: [
    { type: "p", text: "A Dubai CV is a clean, two-page, one-column CV with one addition: a short line of personal details a UK or US CV would leave out. Recruiters hiring in the UAE want to know where you are, what visa you hold and when you can start. Put that at the top, then prove you can do the job." },
    { type: "h2", text: "Dubai CV format at a glance" },
    { type: "table", head: ["Part", "What to do"], rows: [
      ["Length", "Two pages suits most people. One is enough for under about five years of experience; three is fine for long, project-based careers."],
      ["Layout", "One column, standard headings, newest job first. No tables, text boxes or skill bars."],
      ["Personal details", "Phone with country code, email, city, nationality, visa status, notice period."],
      ["Photo", "Common but optional. If you add one, use a plain head-and-shoulders photo."],
      ["Date of birth, marital status", "Leave out unless the employer asks."],
      ["Salary", "Leave off the CV. Discuss it on the first call."],
      ["File", "PDF, unless the job post or portal asks for Word."],
    ] },
    { type: "h2", text: "Dubai CV template you can copy" },
    { type: "p", text: "Replace everything in [brackets]. Keep the order: a recruiter should see your job title, location, visa and notice period without scrolling." },
    { type: "template", title: "UAE CV template", text: `[FULL NAME]
[Target job title] | [X] years | [Industry]
[+971 / +91 phone] | [email] | [LinkedIn link]
[City, country] | Nationality: [country] | Visa: [status] | Notice: [X days]

PROFILE
[Job title] with [X] years in [industry], including [X] years in the GCC. Strong in [skill], [skill] and [skill]. [One result with a number.]

KEY SKILLS
[Skill from the job post], [tool], [system], [licence or standard]

EXPERIENCE
[Job title], [Company], [City]                [Month Year] - Present
[One line on the company or project: sector, size, value]
- [What you did] + [scale] + [result]
- [What you did] + [scale] + [result]
- [What you did] + [scale] + [result]

[Job title], [Company], [City]                [Month Year] - [Month Year]
- [What you did] + [scale] + [result]

EDUCATION
[Degree], [University], [Country], [Year]     Attested: [Yes / In progress]

LICENCES AND CERTIFICATIONS
[DHA / DOH / MOHAP, PMP, NEBOSH, UAE driving licence]

LANGUAGES
English ([level]), Arabic ([level]), [language] ([level])` },
    { type: "h2", text: "What to write for visa status in your CV" },
    { type: "p", text: "Be exact. \"Visa: Yes\" tells a recruiter nothing. An employer has to arrange a [work permit](https://dubai.ae/jobs-employment) before you can work, so your current status shapes how soon you can start. Pick the line that is true for you:" },
    { type: "table", head: ["Your situation", "What to write"], rows: [
      ["Working in the UAE", "Visa: Employment visa, [X] days' notice"],
      ["In the UAE on a family member's visa", "Visa: Family-sponsored residence visa"],
      ["In the UAE looking for work", "Visa: Visit visa, valid until [date]"],
      ["Contract ended", "Visa: Employment visa cancelled, available immediately"],
      ["Long-term residence", "Visa: Golden Visa"],
      ["Applying from India or elsewhere", "Location: [City, country]. Will need sponsorship. Can relocate in [X] weeks"],
    ] },
    { type: "tip", title: "Applying from outside the UAE?", text: "Say so plainly. Writing a Dubai address when you live elsewhere wastes the first call and costs you trust. A clear relocation date works better." },
    { type: "h2", text: "What to write for notice period" },
    { type: "p", text: "In the UAE private sector, notice after probation is usually [between 30 and 90 days](https://www.arabianbusiness.com/jobs/uae-notice-period-rules-all-you-need-to-know), as set in your contract. Write the real number of days. If you have already resigned, give your last working day instead." },
    { type: "ul", items: [
      "**Still employed:** Notice period: 30 days",
      "**Resigned:** Available from [date]",
      "**Between jobs:** Available immediately",
    ] },
    { type: "h2", text: "Gulf CV examples: weak and strong" },
    { type: "p", text: "Gulf hiring managers look for three things in each line: the type of project or company, its scale, and what you were responsible for. Fill the brackets with your own figures, and never guess them." },
    { type: "h3", text: "Site or civil engineer" },
    { type: "example", bad: "Worked as site engineer for a construction company.", good: "Site engineer on a [N]-storey residential tower in Dubai Marina: supervised MEP works and a team of [N], closing [N] inspection points a month.", note: "Names the project type, the scale and your part in it." },
    { type: "h3", text: "Accountant" },
    { type: "example", bad: "Handled accounts and VAT.", good: "Prepared monthly accounts and UAE VAT returns for [N] trading entities in Tally and Oracle; cut month-end closing from [N] days to [N].", note: "UAE VAT and the system names are words recruiters search for." },
    { type: "h3", text: "Sales executive" },
    { type: "example", bad: "Responsible for sales in the region.", good: "Managed [N] B2B accounts across Dubai and Sharjah for a building materials supplier; reached [X%] of a [AED X] annual target in 2025.", note: "The territory, the product and the target are all clear." },
    { type: "h3", text: "Software or IT" },
    { type: "example", bad: "Worked on web application for a client.", good: "Built payment APIs in Java and Spring Boot for a UAE retail bank's mobile app, serving [N] users a month.", note: "The stack is searchable, and the client type shows regional experience." },
    { type: "h2", text: "Details that depend on your job" },
    { type: "ul", items: [
      "**Healthcare:** your licence and its status: DHA (Dubai), DOH (Abu Dhabi) or MOHAP (other emirates). If you've passed the exam but aren't licensed yet, say exactly that.",
      "**Engineering:** the codes, software and authorities you've worked with.",
      "**Driving and field roles:** UAE or GCC driving licence, and its type.",
      "**Hospitality and retail:** brands, outlets and languages spoken.",
      "**Degree attestation:** if your certificate is already attested for the UAE, add it. It can shorten the paperwork.",
    ] },
    { type: "h2", text: "Is the format the same in Saudi Arabia and Qatar?" },
    { type: "p", text: "Mostly. The layout and length stay the same. Change the parts that are local: write your visa or residence status for that country, use its licensing body (SCFHS for healthcare and the Saudi Council of Engineers in Saudi Arabia), and put projects in that country first." },
    { type: "h2", text: "Mistakes that get a Gulf CV skipped" },
    { type: "ol", items: [
      "No visa status or location, so the recruiter can't tell if you're available.",
      "A long list of personal details such as passport number, religion or parents' names. Never put a passport number on a CV.",
      "One CV for every job. Use the job title and skills from the post you're applying to.",
      "Duties without scale. \"Managed a team\" means little without the size.",
      "A designed template with columns and icons that applicant tracking software reads in the wrong order.",
    ] },
    { type: "tip", title: "Applying to the UK or US as well?", text: "Keep a second version without the photo, nationality and visa line. See our [UK CV format](/blog/uk-cv-format) and [US resume format](/blog/us-resume-format) guides." },
    { type: "cta", kind: "ats" },
    { type: "h2", text: "Make your LinkedIn match" },
    { type: "p", text: "Many Gulf recruiters open LinkedIn straight after your CV. Use the same job title, dates and location on both, and set your location to the city you want to work in only if you're there or have a move date. If you'd rather have it done, our team does [LinkedIn profile makeovers](/linkedin-profile-makeover) for one fixed price." },
  ],
  faq: [
    { q: "What is the best CV format for Dubai jobs?", a: "A two-page, one-column CV with your newest job first, sent as a PDF. Put your job title, city, nationality, visa status and notice period at the top, then a short profile, skills, experience and education." },
    { q: "Should I put a photo on my Dubai CV?", a: "It's common in the Gulf but not required. Use a plain, professional head-and-shoulders photo if you include one, or leave it out. Leave it out for international firms that ask for CVs without photos." },
    { q: "How do I write visa status in a CV?", a: "Name the type and what it means for the employer, for example \"Visit visa, valid until 15 March\" or \"Employment visa, 30 days' notice\". If you live outside the UAE, write your current city and that you'll need sponsorship." },
    { q: "How long should a UAE CV be?", a: "Two pages for most people. One page is enough with under about five years of experience, and three can work for long project-based careers." },
    { q: "Do I need to mention my notice period?", a: "It helps, because employers want to know how soon you can start. Write the number of days in your contract, or your last working day if you've resigned." },
    { q: "Should I write my CV in Arabic?", a: "English is standard for most private-sector jobs. An Arabic version can help for government and some customer-facing roles. List your Arabic level under languages either way." },
  ],
};

export const germanCvFormat: Article = {
  slug: "german-cv-format",
  category: "Country Guides",
  title: "German CV (Lebenslauf) Format for International Applicants",
  seoTitle: "German CV Format 2026: Lebenslauf in English or German",
  description: "How to write a CV for jobs in Germany: the tabular Lebenslauf, photo and date of birth, certificates, English vs German CVs and what German recruiters look for.",
  published: UPDATED,
  updated: UPDATED,
  readMinutes: 6,
  keywords: ["German CV format", "Lebenslauf", "CV for Germany", "how to write a CV in Germany", "English CV Germany"],
  body: [
    { type: "p", text: "A German CV, the Lebenslauf, is traditionally a tidy, tabular record of your career. International companies in Germany, especially in tech, increasingly accept an English, achievement-led CV. Knowing both helps you choose." },
    { type: "h2", text: "The traditional Lebenslauf" },
    { type: "ul", items: [
      "**Tabular**: dates on the left, role and details on the right, no gaps left unexplained.",
      "**One to two pages**.",
      "A **photo** and **date of birth** are still common but no longer required: anti-discrimination law means employers can't demand them.",
      "Often **signed and dated** at the bottom when sent as part of a formal application (Bewerbungsmappe) with certificates.",
    ] },
    { type: "h2", text: "English CV for international roles" },
    { type: "p", text: "Start-ups, tech companies and multinationals in Berlin, Munich and Hamburg often advertise in English and accept a standard international CV: summary, experience with results, education, skills. Leave out the photo and date of birth here." },
    { type: "h2", text: "What German recruiters look for" },
    { type: "ul", items: [
      "**Precise dates** (month and year) and an explanation for gaps.",
      "**Formal qualifications**: degree, grade and institution. Recognition (anabin, ZAB) helps for non-EU degrees.",
      "**Language level**: German on the CEFR scale (B1, B2, C1). It's often a filter even for English-speaking roles.",
      "**Work permit**: EU Blue Card, EU citizen, or \"requires visa sponsorship\".",
    ] },
    { type: "tip", title: "Language level", text: "Write German skills as a CEFR level (\"German: B1\"), not \"basic\" or \"intermediate\". Recruiters search for the level." },
    { type: "h2", text: "Certificates" },
    { type: "p", text: "Traditional German applications include certificates and employer references (Arbeitszeugnisse). For online applications, attach them as one PDF if the form allows; mention on the CV that they're available." },
    { type: "cta", kind: "ats" },
  ],
  faq: [
    { q: "Do I need a photo on a German CV?", a: "No. It's still common on German-language applications but not required by law. For English-language roles at international companies, leave it out." },
    { q: "Should my CV be in German or English?", a: "Match the job ad's language. If the ad is in English, an English CV is fine." },
  ],
};

export const COUNTRY_GUIDES = [usResumeFormat, ukCvFormat, canadianResumeFormat, australianResumeFormat, uaeCvFormat, germanCvFormat];
