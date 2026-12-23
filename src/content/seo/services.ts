// The done-for-you profile service: one page for LinkedIn (sold everywhere) and one for Naukri (India).
// Both sell PROFILE_OPTIMIZATION; its price is in src/config/pricing.ts. Examples are labelled samples:
// no invented customers, results or ratings (src/seo/claims.test.ts).

export interface ServicePage {
  path: "/linkedin-profile-makeover" | "/naukri-profile-optimization";
  crumb: string;
  title: string;
  description: string;
  keywords: string;
  kicker: string;
  h1: string;
  lead: string;
  whatsapp: string;
  included: { title: string; text: string }[];
  sample: { label: string; before: string; after: string; why: string }[];
  guideTitle: string;
  guide: { title: string; text: string }[];
  faq: { q: string; a: string }[];
}

const SHARED_FAQ = [
  { q: "Do you guarantee recruiter calls or a job?", a: "No, and be careful with anyone who does. We improve how easily recruiters find your profile and how clearly it reads. Calls also depend on your experience, notice period, salary, location and how often you apply." },
  { q: "What if I want changes?", a: "Two rounds of revisions are included within 7 days of delivery. Tell us what to change on WhatsApp." },
  { q: "Can I get a refund?", a: "You get a full refund if we don't deliver your order or if you're charged twice. Once the work is delivered it is non-refundable. The full rules are on our refund policy page." },
];

export const SERVICE_PAGES: ServicePage[] = [
  {
    path: "/linkedin-profile-makeover",
    crumb: "LinkedIn Profile Makeover",
    title: "LinkedIn Profile Makeover Service, Done for You | HiResume",
    description: "Our team rewrites your LinkedIn headline, About, experience and skills for the role you want, so recruiters can find you and see why you fit. One-time price.",
    keywords: "LinkedIn profile makeover, LinkedIn profile optimization service, LinkedIn profile writing service, LinkedIn profile writer",
    kicker: "Done by our team · one-time price",
    h1: "A LinkedIn profile written for the job you want next",
    lead: "Recruiters search LinkedIn by job title, skill and location. If your profile doesn't use those words, or your headline only names your employer, you don't come up. We rewrite the profile around one target role, using facts you can back up in an interview.",
    whatsapp: "Hi HiResume, I'd like a LinkedIn profile makeover. My target role is: ",
    included: [
      { title: "Headline", text: "Your target role, main skills and strongest proof, inside LinkedIn's 220-character limit." },
      { title: "About section", text: "A short, first-person summary: what you do, what you've done and what you want next." },
      { title: "Experience", text: "Each recent role rewritten from duties to outcomes, in line with your resume." },
      { title: "Skills", text: "The skills job descriptions for your role ask for, in order of importance. Only ones you have." },
      { title: "Recruiter settings", text: "Open to Work, job titles, locations and contact details checked, so your profile matches what you're looking for." },
      { title: "Your other job profiles", text: "Your Indeed profile, and your Naukri profile if you're applying in India, written to match." },
    ],
    sample: [
      { label: "Headline", before: "Software Engineer at ABC Technologies", after: "Java Backend Developer | Spring Boot, Microservices, AWS | 4 years in payments", why: "A recruiter searching \"Java Spring Boot\" can now find it, and sees level and domain at a glance." },
      { label: "Experience", before: "Responsible for testing the web application", after: "Tested the claims portal across [N] releases a year; automated the regression suite in Selenium, cutting each run from [N] hours to [N]", why: "It says what was tested and what changed. Bracketed numbers are filled in by you; we never invent them." },
    ],
    guideTitle: "Check your own profile first",
    guide: [
      { title: "Search for yourself", text: "Search LinkedIn for your target job title in your city. Compare your headline with the first few profiles. Do you use the same words?" },
      { title: "Count the job titles you're chasing", text: "One profile can't aim at a data analyst, a tester and a business analyst together. Pick one role; it decides every other line." },
      { title: "Read only the first two lines of About", text: "That's what shows before \"see more\". If they don't name your role and best result, rewrite them." },
      { title: "Match it to your resume", text: "Different dates or titles on LinkedIn and your resume raise doubts. Fix the mismatch before you apply." },
    ],
    faq: [
      { q: "What do I need to send?", a: "Your current resume, your LinkedIn link, the role and location you want, and your notice period. If a number is missing from your achievements, we'll ask you for it." },
      { q: "Does this include a new resume?", a: "No. The price covers your job profiles. You can check your resume free on HiResume and buy the Resume Fix separately, or ask us about doing both." },
      { q: "Do you work with people outside India?", a: "Yes. Prices show in US dollars outside India, and international cards work." },
      { q: "Is LinkedIn connected with HiResume?", a: "No. We're an independent service and aren't affiliated with or endorsed by LinkedIn, Indeed or Naukri." },
      ...SHARED_FAQ,
    ],
  },
  {
    path: "/naukri-profile-optimization",
    crumb: "Naukri Profile Optimization",
    title: "Naukri Profile Optimization Service in India | HiResume",
    description: "Our team rewrites your Naukri resume headline, key skills, profile summary and projects for your target role, and matches your LinkedIn to it. One-time price.",
    keywords: "Naukri profile optimization, Naukri profile update service, Naukri resume headline, Naukri profile makeover, Naukri profile summary",
    kicker: "Done by our team · one-time price",
    h1: "Make your Naukri profile match what recruiters search",
    lead: "Recruiters on Naukri filter by skill, experience, location, salary and notice period before they open a profile. A missing skill or an old notice period can keep you out of the list even when you fit the job. We fix the fields they search and the words they read.",
    whatsapp: "Hi HiResume, I'd like my Naukri profile optimized. My target role and experience: ",
    included: [
      { title: "Resume headline", text: "Role, years of experience and top skills in one searchable line, within Naukri's limit." },
      { title: "Key skills", text: "The exact skill names job posts for your role use, with the most important first. Only skills you have." },
      { title: "Profile summary", text: "A short paragraph on your experience, tools and results, written for a recruiter in a hurry." },
      { title: "Employment and projects", text: "Duties turned into results, with the tools you used named in each project." },
      { title: "Search filters", text: "Preferred locations, notice period, expected salary, industry and role category checked against the job you want." },
      { title: "LinkedIn and Indeed too", text: "The same story across all three profiles, so nothing contradicts your resume." },
    ],
    sample: [
      { label: "Resume headline", before: "Looking for a challenging position in a reputed organisation", after: "Data Engineer, 3 years | Azure Data Factory, Databricks, PySpark, SQL | Hyderabad, Bengaluru", why: "Every part of the new line is something a recruiter filters by. The old line had none." },
      { label: "Project", before: "Worked on ETL project for a banking client", after: "Built [N] Azure Data Factory pipelines loading daily transactions for a banking client into Databricks", why: "The tools and the purpose are now in the text. Bracketed numbers are filled in by you; we never invent them." },
    ],
    guideTitle: "Five things to check on Naukri today",
    guide: [
      { title: "Notice period", text: "If you've resigned, update it and add your last working day. Recruiters often filter by it." },
      { title: "Expected salary", text: "A figure far above the range for your experience can remove you from searches." },
      { title: "Key skills", text: "Open five job posts you'd apply to. Any skill that appears in most of them, and that you have, belongs in your list." },
      { title: "Your resume file", text: "Upload the current one. Your headline and the file should name the same role." },
      { title: "Your phone number", text: "Check it's right and answer unknown numbers during the day. Missed calls are missed interviews." },
    ],
    faq: [
      { q: "What do I need to send?", a: "Your current resume, the role and cities you want, your notice period, and your current and expected salary. If a number is missing from your achievements, we'll ask you for it." },
      { q: "I'm a fresher. Will this help me?", a: "It helps if you have projects, internships or certifications to show. If your resume is still thin, start with our free resume check and fresher resume guide first." },
      { q: "Does this include a new resume?", a: "No. The price covers your job profiles. You can check your resume free on HiResume and buy the Resume Fix separately, or ask us about doing both." },
      { q: "Is this Naukri's own service?", a: "No. We're an independent service and aren't affiliated with or endorsed by Naukri, LinkedIn or Indeed." },
      ...SHARED_FAQ,
    ],
  },
];
