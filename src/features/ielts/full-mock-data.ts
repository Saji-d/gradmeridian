type Question = {
  prompt: string;
  answer: string;
  evidence: string;
  explanation: string;
  options?: readonly string[];
  alternatives?: readonly string[];
};

export type MockSection = {
  title: string;
  text: readonly string[];
  groups: ReadonlyArray<{
    instructions: string;
    options?: readonly string[];
    questions: readonly Question[];
  }>;
};

export type FullMock = {
  skill: "reading" | "listening";
  minutes: number;
  sections: readonly MockSection[];
  audio?: string;
  partStarts?: readonly number[];
};

export function question(prompt: string, answer: string, evidence: string, explanation: string, options?: string[]): Question {
  return { prompt, answer, evidence, explanation, options };
}

const normalize = (answer: string) => answer.trim().toLowerCase().replace(/\s+/g, " ");

export function acceptsAnswer(question: Question, response: string) {
  return [question.answer, ...(question.alternatives ?? [])].some((answer) => normalize(answer) === normalize(response));
}
