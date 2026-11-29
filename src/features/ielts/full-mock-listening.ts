import { question as q, type FullMock } from "./full-mock-data";
import { scripts } from "./full-mock-listening-transcript";

const stops = [
  "A · Listen to recorded bird calls",
  "B · Refill a water bottle",
  "C · Read the garden’s history",
  "D · Give equipment to the garden",
  "E · Try making a plant container",
  "F · Buy a packet of seeds",
  "G · Have your own tools repaired",
];
const people = ["Mira", "Leon", "Both students"] as const;

export const mock: FullMock = {
  skill: "listening",
  minutes: 30,
  audio: "/ielts/audio/full-listening-mock.mp3",
  partStarts: [0.0, 394.35, 787.6, 1219.92],
  sections: [
    {
      ...transcript(0),
      groups: [
        {
          instructions: "Complete the booking details. Write no more than two words or a number in each gap.",
          questions: [
            q("Workshop location: the ___.", "Birch Room", "We keep the apple-preserving class in the Birch Room now.", "Willow was the venue in the old programme."),
            q("Workshop day: ___.", "Thursday", "The preserving session is on Thursday.", "Monday is for the lentil class."),
            { ...q("Price: £___.", "18", "The price for this workshop is eighteen pounds.", "The price fell from twenty pounds."), alternatives: ["eighteen"] },
            q("Bring two empty ___ for samples.", "jars", "Please bring two empty jars to take your samples home.", "The kitchen supplies the rest of the equipment."),
            q("The coordinator can reserve a clean ___ if necessary.", "apron", "If you don't have an apron, tell me now and I can reserve a clean one for you.", "An apron is the item reserved on request."),
          ],
        },
        {
          instructions: "Complete the transport and cancellation details. Write no more than two words in each gap.",
          questions: [
            q("Caller’s surname: ___.", "Darsa", "It's Darsa. D, A, R, S, A.", "The caller spells the name with S and a final A."),
            q("Caller’s transport: ___.", "bicycle", "I'll come by bicycle.", "The car park and diversion are mentioned as other transport information."),
            q("The rack is beside the ___.", "side entrance", "It is beside the side entrance now", "The rack moved away from the main gate."),
            q("Last day to cancel and get money back: ___.", "Tuesday", "a cancellation made by Tuesday qualifies for a refund", "Tuesday is the cancellation deadline."),
            q("After Tuesday the kitchen allows a change of name but offers no ___.", "refund", "we cannot refund the fee then", "The kitchen can transfer the booking to another person but cannot return the money."),
          ],
        },
      ],
    },
    {
      ...transcript(1),
      groups: [
        {
          instructions: "Choose the best answer for each question.",
          questions: [
            q("What is the garden’s main purpose?", "Preserving varieties that are seldom grown commercially.", "our main purpose is to keep varieties available that commercial growers rarely plant", "Seed conservation is its primary purpose.", ["Selling vegetables at the gate.", "Preserving varieties that are seldom grown commercially.", "Training people who work for commercial farms."]),
            q("Why is the wooden crossing currently closed?", "Rain has made the surface slippery.", "Yesterday's rain has left that crossing slippery.", "The wood is wet. The crossing does not need repairs.", ["Rain has made the surface slippery.", "The wood needs to be replaced.", "A group has booked it for an activity."]),
            q("Where should people wait for the guided tour?", "By the water tank.", "please wait beside the water tank", "The blue gate is the children's meeting point.", ["At the blue gate.", "Under the first covered bench.", "By the water tank."]),
            q("Why does the guide ask visitors not to photograph the seed store?", "Some labels identify donors.", "The labels there give the names of private donors", "The restriction protects donor information.", ["Some labels identify donors.", "Camera flashes damage stored seeds.", "The store contains unfinished publicity photographs."]),
            q("What can a visitor take away today?", "An information card.", "Today's visitors may take an information card", "Seed packets will be available at the later exchange.", ["One packet of seeds.", "An information card.", "A label for donated seeds."]),
          ],
        },
        {
          instructions: "Match each stop with its activity. There are two extra options.",
          options: stops,
          questions: [
            q("Orchard Gate", stops[2], "a short timeline there with photographs showing the layout in different years", "The photographs show the garden's history."),
            q("Listening Bench", stops[0], "a brief recording that identifies common calls", "Visitors can play an audio recording at the bench."),
            q("Clay Table", stops[4], "Visitors can try shaping a sample at certain times.", "The sample is a clay container for a seedling."),
            q("North Shed", stops[3], "volunteers accept spare equipment that visitors have arranged to give us", "The shed accepts donations. It does not repair visitors' tools."),
            q("Lower Deck", stops[1], "This is the place to refill drinking bottles.", "The marked tap provides drinking water."),
          ],
        },
      ],
    },
    {
      ...transcript(2),
      groups: [
        {
          instructions: "Choose the best answer for each question.",
          questions: [
            q("What will the interviews investigate?", "The decisions students describe making on a journey.", "I want our aim to be about the choices they describe", "Mira limits the aim to reported choices.", ["What commuters remember after studying.", "The decisions students describe making on a journey.", "Whether commuting lowers university marks."]),
            q("How do the students plan to group participants?", "By how long they travel.", "recruit two groups based on journey length", "The students plan to compare people with different journey lengths.", ["By their usual form of transport.", "By the courses they study.", "By how long they travel."]),
            q("How should the opening question be changed?", "Ask about one recent journey without suggesting a response.", "Use a more neutral invitation to describe one recent journey.", "The new opening removes the assumption that people should study.", ["Ask about one recent journey without suggesting a response.", "Ask for a list of productive study habits.", "Ask each student to compare two recent exams."]),
            q("Who should participate in the pilot?", "Volunteers outside the study who have not seen the questions.", "volunteers outside the research sample who have not seen the questions", "Unfamiliar participants can reveal unclear wording.", ["The first two members of the final sample.", "Close friends familiar with the project.", "Volunteers outside the study who have not seen the questions."]),
            q("What should the researchers do if someone declines recording?", "Offer to proceed using written notes.", "Include an option to continue with written notes if someone declines recording.", "The participant can still be interviewed.", ["Offer to proceed using written notes.", "Record anonymously instead.", "Require a written explanation before continuing."]),
            q("How will the students begin analysing the material?", "Read and mark the same interview separately.", "read the same interview separately and mark the reasons", "They will compare their initial interpretations before dividing the work.", ["Count common words across the whole sample.", "Read and mark the same interview separately.", "Divide all transcripts before agreeing what to mark."]),
          ],
        },
        {
          instructions: "Choose the person or people responsible for each task. An option may be used more than once.",
          options: people,
          questions: [
            q("Writing the participant invitation", "Mira", "I'll write the participant invitation.", "Mira volunteers to prepare the invitation."),
            q("Reserving a room", "Leon", "I'll reserve the interview room.", "Leon agrees to handle the booking."),
            q("Reviewing the pilot", "Both students", "We will both review the pilot.", "Both will try delivering the introduction and agree on revisions."),
            q("Preparing the first coding sheet", "Leon", "I'll prepare the first version of the coding sheet as well.", "Leon makes the template before they agree on definitions together."),
          ],
        },
      ],
    },
    {
      ...transcript(3),
      groups: [
        {
          instructions: "Complete the lecture notes. Write no more than two words from the recording in each gap.",
          questions: [
            q("The surveyor identifies a fixed ___ beside each gauge.", "benchmark", "identify a fixed benchmark beside each gauge", "Its height can be checked independently of the gauge."),
            q("Fieldworkers measure the reference distance with a ___.", "measuring tape", "fieldworkers used a measuring tape", "A photograph did not give the required height difference."),
            q("The team compares readings where there is little ___.", "wave action", "where there was little wave action", "A calmer stretch lets the workers compare readings at a stable level."),
            q("A blanket of ___ interfered with readings at one gauge.", "leaves", "a blanket of leaves usually floated past then", "The leaves briefly interfered with the measurement."),
            q("At the example site, rising water first made a ___ unusable.", "footbridge", "It was a footbridge becoming unusable.", "The threshold described a route closure that occurred before water reached a building."),
          ],
        },
        {
          instructions: "Complete the lecture notes. Write no more than two words from the recording in each gap.",
          questions: [
            q("Staff consider the ___ of rise as well as the water level.", "rate", "examined the rate of rise as well as the level", "The speed of the rise can be important even below the threshold."),
            q("To make old readings clear, the display adds a ___.", "time label", "they added a time label next to the last received value", "The label identifies when the reading was received."),
            q("The revised warning message gives people an ___ to take.", "action", "The revised message named an action", "The warning tells readers what to do."),
            q("Recalibration is planned after changes to the gauge, support or ___.", "riverbed", "its support or the surrounding riverbed", "Changes near the gauge can invalidate the old measurement."),
            q("A ___ shows which warning thresholds were used in the past.", "version history", "retained a version history for the warning thresholds", "It records the threshold values that applied at different times."),
          ],
        },
      ],
    },
  ],
};

function transcript(index: number) {
  const { title, lines } = scripts[index];
  return { title, text: lines.map(([speaker, text]) => `${speaker} — ${text}`) };
}
