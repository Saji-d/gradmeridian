export const studyLevels = ["Beginner", "Intermediate", "Advanced"] as const;

export const skillStages = {
  listening: [
    "Try the workshop booking drill. Before playing it, predict the kind of detail each question asks for. Replay with the transcript and mark every correction the speakers make.",
    "Try the survey and repair café drills without the transcript. After checking, classify each miss as a lost place, a missed paraphrase or a mistaken detail.",
    "Take a 40-question official Listening section with one playthrough. Record the raw result and practise the section where errors cluster before repeating with a fresh test.",
  ],
  reading: [
    "Start with the library passage. For each answer, underline the shortest phrase that supports it. Identify which part of an incorrect option goes beyond the passage.",
    "Work through the longer drills. For each claim, mark whether the passage supports it, contradicts it or leaves part of it open. Revisit any sentence where a qualifier changed the answer.",
    "Use an official Academic Reading test with three passages and 60 minutes. Reserve time to revisit flagged questions. Review errors by question type before taking another timed set.",
  ],
  writing: [
    "Outline a Task 1 overview and two comparisons. For Task 2, write a clear position and give each body paragraph one main point.",
    "Draft one response for each task. In Task 1, verify each number against the prompt. In Task 2, check whether each example supports the claim it follows.",
    "Complete both Academic tasks in 60 minutes. Try 20 minutes for Task 1 and 40 for Task 2, including a final check. Pick a specific weakness from the official descriptors and revise one paragraph.",
  ],
  speaking: [
    "Record three Part 1 answers. Give a direct answer and add one relevant detail. Play the recording back and mark any words you cannot hear clearly.",
    "Use one minute to plan Part 2 and speak for up to two minutes. After listening back, add one concrete detail where the listener would need more context.",
    "Ask a partner to run a full three-part interview in 11–14 minutes. In Part 3, explain a cause, consider an exception and respond to a follow-up question you have not seen.",
  ],
} satisfies Record<string, [string, string, string]>;

export const languageExercises = {
  vocabulary: [
    {
      prompt: "A ticket rises from £20 to £25. Complete both sentences: ‘The price rose ___ £5. The price rose ___ £25.’",
      explanation: "Use ‘by £5’ for the size of the change and ‘to £25’ for the final value. In Task 1, check which of those two facts your sentence reports.",
    },
    {
      prompt: "Complete the comparison with ‘proportion’ or ‘number’: ‘The ___ of commuters who cycled rose from 8% to 12%.’",
      explanation: "‘Proportion’ fits because the data gives shares of the whole. To claim that the number of cyclists rose, you also need counts or enough information to derive them.",
    },
  ],
  grammar: [
    {
      prompt: "Revise this sentence: ‘The number of evening buses have increased since May.’",
      explanation: "Write ‘The number of evening buses has increased since May.’ The subject is the singular ‘number’. The prepositional phrase ‘of evening buses’ tells you what was counted.",
    },
    {
      prompt: "Join these facts with ‘although’: ‘Weekday traffic rose. Weekend traffic fell.’",
      explanation: "One answer is ‘Although weekday traffic rose, weekend traffic fell.’ The opening subordinate clause sets up the contrast. A comma separates it from the main clause.",
    },
  ],
  pronunciation: [
    {
      prompt: "Read ‘We need the report on Friday.’ First correct someone who said Monday, then correct someone who asked for the budget. Record both versions.",
      explanation: "Stress ‘Friday’ when correcting the day and ‘report’ when correcting the item. Listen for which word stands out through a change in pitch, length or emphasis.",
    },
    {
      prompt: "Read this sentence into a recorder: ‘After checking the figures, we sent a short summary to the team.’ Where would you pause so the listener can follow?",
      explanation: "A natural break comes after ‘figures’, where the introductory phrase ends. Keep ‘a short summary’ together so the listener hears it as a unit.",
    },
  ],
};
