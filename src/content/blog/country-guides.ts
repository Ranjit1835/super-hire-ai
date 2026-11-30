// Resume / CV format guides by country. Written for people applying across borders, which is most of
// the traffic these searches bring. Conventions change slowly but do change: re-check each guide when
// you update it, and keep claims to what's common practice ("usually", "often") rather than rules.
import type { Article } from "./types";

const UPDATED = "2026-11-30";

export const usResumeFormat: Article = {
  slug: "us-resume-format",
  category: "Country Guides",
  title: "US Resume Format: What American Recruiters Expect in 2026",
  seoTitle: "US Resume Format 2026: Length, Layout & What to Leave Out",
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
  seoTitle: "Australian Resume Format 2026: Length, Referees & Tips",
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
  title: "UAE & Gulf CV Format: Dubai, Abu Dhabi, Saudi Arabia, Qatar",
  seoTitle: "UAE & Gulf CV Format 2026: Dubai, Saudi Arabia, Qatar",
  description: "How to write a CV for jobs in the UAE and the Gulf: length, photo, nationality and visa details, licences, notice period and how Gulf recruiters scan CVs.",
  published: UPDATED,
  updated: UPDATED,
  readMinutes: 6,
  keywords: ["UAE CV format", "Dubai CV format", "Gulf CV format", "Saudi CV format", "CV for Dubai jobs"],
  body: [
    { type: "p", text: "Gulf recruiters often hire internationally and quickly, so a UAE or Saudi CV includes practical details a UK or US CV would leave out: nationality, visa status, notice period and sometimes a photo. The rest follows international norms: clear structure and results." },
    { type: "h2", text: "Length and layout" },
    { type: "ul", items: [
      "**Two to three pages** is common.",
      "Reverse-chronological, one column. Many Gulf employers and agencies use ATS (Oracle Taleo, SuccessFactors, Workday), so avoid tables and graphics.",
    ] },
    { type: "h2", text: "Details Gulf employers often expect" },
    { type: "ul", items: [
      "**Nationality** and **current location** (in-country candidates can often start sooner).",
      "**Visa status**: employment visa, visit visa, or \"will need sponsorship\".",
      "**Notice period** and availability.",
      "**Driving licence** (UAE or GCC) if the role involves driving.",
      "**Professional licences**: DHA, DOH or MOH for healthcare; Saudi Council of Engineers; local bar admission for law.",
      "**Photo**: common but optional. If you use one, make it a plain, professional head-and-shoulders photo.",
    ] },
    { type: "tip", title: "Applying to roles abroad as well?", text: "Keep two versions: a Gulf CV with these details, and a UK/US version without the photo, date of birth and nationality." },
    { type: "h2", text: "What still matters most" },
    { type: "p", text: "Recruiters scan for title, years in the region and recognisable employers. Name the GCC projects, clients or brands you've worked with, and quantify scale: team size, budget, sites, revenue." },
    { type: "example", bad: "Worked as site engineer for a construction company.", good: "Site engineer, [Company], Dubai (2021–Present): supervised MEP works on a 42-storey residential tower, a team of [N] and a [AED X]m package delivered on schedule.", note: "Region, project scale and outcome: the three things Gulf hiring managers look for." },
    { type: "h2", text: "Arabic" },
    { type: "p", text: "English CVs are standard for most private-sector roles. List Arabic under languages if you have it; it's an advantage in customer-facing and government roles." },
    { type: "cta", kind: "ats" },
  ],
  faq: [
    { q: "Should I put a photo on my Dubai CV?", a: "It's common in the Gulf but not required. Use a professional photo if you include one, or leave it out. Many international firms prefer none." },
    { q: "Do I need to mention my notice period?", a: "It helps. Gulf employers often want to know how soon you can start." },
  ],
};

export const germanCvFormat: Article = {
  slug: "german-cv-format",
  category: "Country Guides",
  title: "German CV (Lebenslauf) Format for International Applicants",
  seoTitle: "German CV (Lebenslauf) Format 2026: English & German",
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
