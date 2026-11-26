# Browser profile import

Open **Profile → Import profile JSON** and choose a JSON file up to 1 MiB. The browser reads and validates it locally. A signed-in owner's import is then saved to the private account profile instead of the browser. Use **Settings → Download JSON** to export the same format. Anyone using this browser profile can view the saved data. Keep downloaded copies somewhere you control.

A successful import replaces your profile. Omitting `preferences` preserves your saved destination settings. Including it replaces the destination settings and applies defaults to omitted preference keys. Invalid input leaves saved records untouched. Use `null` or omit a profile field when it is unknown. Publication statuses remain distinct.

## Fictional example

```json
{
  "version": 1,
  "profile": {
    "nationality": "NZ",
    "residenceCountry": "NZ",
    "university": "Fictional Fern Coast University",
    "bachelorDegree": "Bachelor of Science",
    "academicDiscipline": "Environmental science",
    "cgpa": null,
    "gradingScale": null,
    "graduationYear": 2024,
    "technicalSkills": ["Geospatial analysis"],
    "publications": [
      { "title": "A fictional coastline mapping study", "status": "under-review" }
    ],
    "englishProficiency": "pending",
    "ieltsOverall": null,
    "preferredDisciplines": ["Climate change"],
    "tuitionBudget": { "amount": 8000, "currency": "NZD" }
  },
  "preferences": {
    "includedCountries": [],
    "excludedCountries": [],
    "prioritizedCountries": ["CA", "DE"]
  }
}
```

## Fields

The app writes version 2 and reads versions 1 and 2. Version 2 adds the last three profile fields below.

| Fields | Format |
| --- | --- |
| `nationality`, `residenceCountry`, `plannedApplicationCountry` | Two-letter country code |
| `university`, `bachelorDegree`, `academicDiscipline`, `targetIntake` | Single-line text up to 300 characters |
| `educationalBackground`, `academicAchievements`, `employmentHistory`, `technicalSkills`, `programmingLanguages`, `professionalProjects`, `personalProjects`, `researchExperience`, `certifications`, `extracurricularActivities`, `leadershipActivities`, `preferredDisciplines`, `fundingPreferences`, `careerInterests` | Up to 30 single-line entries of 300 characters each |
| `cgpa`, `gradingScale`, `graduationYear` | CGPA and original scale maximum as numbers. Graduation year as a whole number |
| `experienceMonths`, `relevantFullTimeExperienceMonths` | Whole months from 0 to 1200 |
| `publications` | Up to 30 objects with `title` and `status`. Status is `planned`, `submitted`, `under-review`, `accepted`, `published` or null |
| `ieltsOverall`, `ieltsListening`, `ieltsReading`, `ieltsWriting`, `ieltsSpeaking` | Scores from 0 to 9 in half-band steps |
| `englishProficiency` | `completed` or `pending` |
| `timeZone` | IANA time zone name, such as `Asia/Dhaka` |
| `comparisonCurrency` | Three-letter currency code |
| `preferredSpecialisation` | Single-line text up to 300 characters |
| `tuitionBudget` | Object with nonnegative `amount` and three-letter `currency` |
| `courseBuildsOnPriorStudy`, `allDegreesCompletedInBangladesh`, `ugcRecognizedDegree` | `yes`, `no` or `pending` for the Australia Awards Bangladesh conditions |
| `preferences.includedCountries`, `preferences.excludedCountries`, `preferences.prioritizedCountries` | Arrays of two-letter country codes. All lists start empty. Exclusions take precedence |

The top-level keys are `version`, `profile` and optional `preferences`. Other keys are rejected. The exported JSON can be imported directly.
