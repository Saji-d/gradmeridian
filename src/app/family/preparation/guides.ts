import { additionalGuides } from "./additional-guides";

export const reviewedOn = "2026-11-29";

type Step = {
  title: string;
  detail: string;
  sources: [label: string, url: string][];
};

export type Guide = { country: string; code: string; steps: Step[] };

export const guides: Guide[] = [
  {
    country: "Canada", code: "CA", steps: [
      {
        title: "Confirm the programme and campus",
        detail: "For CSE, AI, data science or software engineering, compare thesis and coursework routes. Ask the department to confirm the degree, campus, official duration, supervisor process and itemised funding in writing. Check post-graduation work permit (PGWP) eligibility for the specific programme before paying a deposit.",
        sources: [["Graduate study permit process", "https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada/graduate-student/how-to-apply.html"]],
      },
      {
        title: "Build the study permit file from Bangladesh",
        detail: "Start with the acceptance letter, passport and the Bangladesh visa-office instructions (IMM 5850). Check the federal PAL/TAL exemption for degree-granting master's programmes at public designated learning institutions. For Québec, check the separate CAQ process and provincial financial requirements. Plan tuition, family living costs and return travel, and keep evidence of the source and availability of funds.",
        sources: [["Bangladesh instructions", "https://ircc.canada.ca/english/information/applications/student.asp?countrySelect=BD"], ["Graduate study permit process", "https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada/graduate-student/how-to-apply.html"], ["Federal financial evidence", "https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada/study-permit/get-documents/financial-support.html"], ["Québec conditions", "https://www.quebec.ca/en/education/study-quebec/required-conditions"]],
      },
      {
        title: "Prepare the spouse application and check work rights",
        detail: "For the master's spouse open work permit category, IRCC requires a valid student study permit and a master's of at least 16 months. Prepare marriage evidence and proof of the programme and enrolment as requested. If the work route is unavailable, check visitor eligibility separately and budget without spouse earnings. Eligible students can work off campus up to 24 hours a week during class terms, subject to their study permit and IRCC conditions.",
        sources: [["Spouse open work permit", "https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada/work/help-your-spouse-common-law-partner-work-canada.html"], ["Student off-campus work limits", "https://ircc.canada.ca/English/helpcentre/answer.asp?qnum=503&top=15"]],
      },
      {
        title: "Check graduate work and permanent residence separately",
        detail: "A qualifying master's of at least eight months (900 hours for Québec programmes) can lead to a three-year PGWP. Check full-time study, where and how you studied, the application deadline and the CLB/NCLC 7 requirement in each language ability. For Canadian Experience Class, check authorised paid Canadian work in TEER 0–3, at least 1,560 hours over at least one year within the prior three years, the applicable language threshold and intent to live outside Québec. Work while studying full-time does not count. Check Québec selection separately if you plan to stay there.",
        sources: [["PGWP eligibility", "https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada/work/after-graduation/eligibility.html"], ["PGWP duration", "https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada/work/after-graduation/about.html"], ["Canadian Experience Class", "https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/who-can-apply/canadian-experience-class.html"]],
      },
    ],
  },
  {
    country: "Finland", code: "FI", steps: [
      {
        title: "Check the admission and waiver applications",
        detail: "Find the programme in Studyinfo. Confirm eligible computing credits, degree and English evidence, and whether it uses a joint or separate application. Check the university's tuition waiver application, coverage and renewal rules. Keep any living allowance separately documented.",
        sources: [["Study in Finland admissions", "https://www.studyinfinland.fi/admissions/bachelors-and-masters-admissions"]],
      },
      {
        title: "Prepare permits and verify marriage documents early",
        detail: "Prepare your acceptance, tuition payment or waiver, insurance and funds in your own account. Check the additional household funds for your destination municipality. Use Enter Finland and follow the Bangladesh mission's current identification instructions for New Delhi. For marriage evidence, follow the mission's Bangladesh-origin document rules for originals, translation, legalisation and verification before booking the identification appointment. The mission does not accept a Nikah Nama as a legally binding document.",
        sources: [["Student funds", "https://migri.fi/en/income-requirement-for-students"], ["Insurance and supporting evidence", "https://migri.fi/instructions-for-degree-students-with-tuition-fees"], ["Bangladesh permit procedure", "https://finlandabroad.fi/web/bgd/residence-permits-to-finland"], ["Bangladesh document legalisation", "https://finlandabroad.fi/web/bgd/legalisation-of-documents"], ["Family income requirement", "https://migri.fi/en/students-family-members"]],
      },
      {
        title: "Plan for separate decisions and check work rights",
        detail: "Married partners can apply on family ties and generally both must be at least 21 when the spouse permit takes effect. Check Migri’s separate guardian route if you share custody of a child. The spouse decision can come later than the student's. Budget for staggered travel. A granted family-ties permit gives unrestricted work rights. A study permit allows work in any field averaging up to 30 hours a week, with separate rules for work that is part of the degree.",
        sources: [["Student's family members", "https://migri.fi/en/students-family-members"], ["Spouse permit eligibility", "https://migri.fi/en/spouse-in-finland-with-a-residence-permit"], ["Student work rules", "https://migri.fi/en/studies"]],
      },
      {
        title: "Plan for work after graduation and check the degree route",
        detail: "Eligible Finnish graduates can apply for up to two years to seek work or start a business. The Finnish-degree permanent residence route for qualifying Finnish master's graduates requires a valid basis for a continuous A permit and developing Finnish or Swedish (A2 or accepted evidence such as 15 higher-education credits), plus the other residence conditions. Check your specific permit basis with Migri, especially if you already hold the two-year job-search permit.",
        sources: [["Study and post-study permits", "https://migri.fi/en/studies"], ["Permanent residence conditions", "https://migri.fi/en/application-for-a-permanent-residence-permit"], ["Job-search permit and permanent residence FAQ", "https://migri.fi/en/faq-permanent-residence-permits"]],
      },
    ],
  },
  {
    country: "Germany", code: "DE", steps: [
      {
        title: "Check computing prerequisites and the application channel",
        detail: "Compare the required mathematics and computing credits against your transcript and module descriptions. Confirm whether the university uses direct admission, uni-assist or a preliminary review document (VPD). Check the Bangladesh credential instructions when uni-assist is involved. Confirm tuition, semester contributions and the funding route with the university.",
        sources: [["uni-assist Bangladesh credential instructions", "https://www.uni-assist.de/en/tools/info-country-by-country/details-country/country/bd/"]],
      },
      {
        title: "Prepare the student visa file and confirm required funds",
        detail: "Use the German Embassy in Dhaka master's checklist for admission, academic documents, language evidence, funding and insurance. The Dhaka checklist and the federal study portal show different blocked-account figures. Confirm the amount and accepted form of proof with the mission before transferring funds. Keep separate evidence of funds for the household.",
        sources: [["Dhaka master's visa checklist", "https://dhaka.diplo.de/bd-en/service/2690978-2690978"], ["Federal study visa and funding guidance", "https://www.make-it-in-germany.com/en/visa-recognition/visa-types/studying"]],
      },
      {
        title: "Check family reunification before booking travel",
        detail: "The usual student route requires the student to hold a residence permit, the marriage to have existed when that permit was granted, the expected stay to exceed one year and sufficient household support without public funds. Follow the Dhaka marriage document, accommodation and language requirements, including any applicable A1 exception. Confirm timing before assuming you can travel together. Check employment authority on the issued family residence title. Student work generally allows up to 140 full or 280 half days a year, or up to 20 hours per week under the alternative rule.",
        sources: [["Federal student family guidance", "https://www.auswaertiges-amt.de/en/visa-service/buergerservice/faq/09-familiennachzug-studenten/606700"], ["Dhaka family visa checklist", "https://dhaka.diplo.de/bd-en/service/2684978-2684978"], ["Residence Act, sections 4a, 27 and 30", "https://www.gesetze-im-internet.de/englisch_aufenthg/englisch_aufenthg.html"], ["Student work limits", "https://www.make-it-in-germany.com/en/visa-recognition/visa-types/studying"]],
      },
      {
        title: "Plan the switch from graduation to skilled employment",
        detail: "Eligible graduates of German higher education can apply for up to 18 months to find skilled employment. The graduate settlement route can shorten the qualifying skilled residence period to two years and pension contributions to 24 months. Check the accepted residence titles, qualifying employment, German language and other settlement requirements under section 18c.",
        sources: [["Post-study work and residence", "https://www.make-it-in-germany.com/en/visa-recognition/visa-types/studying"], ["Residence Act, section 18c", "https://www.gesetze-im-internet.de/aufenthg_2004/__18c.html"]],
      },
    ],
  },
  ...additionalGuides,
];
