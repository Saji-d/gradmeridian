import { lessons } from "./lessons";

export const pathwaySteps = [
  {
    id: "baseline", title: "Set a baseline", href: "/ielts/mock-tests?type=official&access=free",
    action: "Choose a free official practice test",
    lessons: ["Take an Academic Listening or Reading test under timed conditions. Log your raw result and identify two question types to revisit."],
  },
  {
    id: "listening", title: "Listening course", href: "/ielts/listening", action: "Practise Listening",
    lessons: [...lessons.listening, "Try a short recording twice. After the first attempt, write down the point where you lost track. On replay, listen for the words that brought the speaker back to the topic."],
  },
  {
    id: "reading", title: "Academic Reading course", href: "/ielts/reading", action: "Practise Reading",
    lessons: [...lessons.reading, "After each incorrect answer, underline the smallest phrase that settles the question. Explain why the distractor fails before moving on."],
  },
  {
    id: "writing", title: "Academic Writing course", href: "/ielts/writing", action: "Practise Writing",
    lessons: [...lessons.writing, "Write a first draft under a time limit. Revise one paragraph against the criteria, then read it aloud to check that each sentence advances the argument or comparison."],
  },
  {
    id: "speaking", title: "Speaking course", href: "/ielts/speaking", action: "Practise Speaking",
    lessons: [...lessons.speaking, "Record a second answer to the same prompt after listening back. Keep one useful detail from the first recording and replace one repeated phrase."],
  },
  {
    id: "rehearsal", title: "Rehearse and review", href: "/ielts/progress", action: "Log and compare results",
    lessons: ["Choose a different official practice set and practise under test timing. Compare your raw results, review your notes and schedule another session for the weakest question type."],
  },
] as const;

export const pathwayIds = pathwaySteps.map(({ id }) => id);
