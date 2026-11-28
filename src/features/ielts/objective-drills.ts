export const drills = {
  listening: [{
    id: "workshop", title: "Workshop arrangements",
    text: "The evening workshop was originally scheduled for Tuesday, but it has moved to Thursday. Meet at the east entrance at quarter past six. Bring a notebook. The organizer will provide pencils.",
    questions: [
      { prompt: "What day will the workshop take place?", options: ["Tuesday", "Thursday", "Friday"], correct: "Thursday", explanation: "Thursday is the revised date." },
      { prompt: "What should participants bring?", options: ["A pencil", "A notebook", "An entrance pass"], correct: "A notebook", explanation: "The organizer supplies the pencils." },
    ],
  }, {
    id: "repair-cafe", title: "Repair café announcement",
    text: "This Saturday, our repair café is moving into the sports hall because repairs to the town hall have overrun. Please use the entrance on Bridge Street. We can look at lamps and small kitchen appliances, but we cannot take phones. If you booked a morning slot, it will start at the time on your confirmation. Afternoon bookings will begin half an hour later than planned. Bring the appliance and its power lead if you have one.",
    questions: [
      { prompt: "Where will the event take place?", options: ["The town hall", "The sports hall", "The library"], correct: "The sports hall", explanation: "The original venue is still being repaired." },
      { prompt: "What item will the volunteers turn away?", options: ["A lamp", "A kitchen appliance", "A phone"], correct: "A phone", explanation: "The speaker explicitly rules out phones." },
      { prompt: "Which bookings start later?", options: ["Morning", "Afternoon", "All bookings"], correct: "Afternoon", explanation: "Morning times stay as confirmed. Afternoon slots move back by thirty minutes." },
    ],
  }, {
    id: "river-survey", title: "River survey briefing",
    text: "On Friday, the first survey team will count birds from the footbridge. The second team will record water levels beside the old mill. If the path floods, the second team should use the access gate to the north. The cameras are already charged, so leave the spare batteries at the office and collect a waterproof notebook instead. The supervisor will collect both sets of records at noon.",
    questions: [
      { prompt: "What will the first team measure?", options: ["Bird numbers", "Water levels", "Path depth"], correct: "Bird numbers", explanation: "The first team is assigned to count birds from the bridge." },
      { prompt: "What should volunteers collect from the office?", options: ["Spare batteries", "A camera", "A waterproof notebook"], correct: "A waterproof notebook", explanation: "Charged cameras make spare batteries unnecessary for the briefing." },
      { prompt: "When will the supervisor collect the records?", options: ["In the morning before the survey", "At noon", "At the end of the day"], correct: "At noon", explanation: "The last sentence gives the collection time." },
    ],
  }],
  reading: [{
    id: "tool-library", title: "A library of tools",
    text: "A neighbourhood library began lending hand tools on Saturdays. A survey of borrowers found that some had used the tools to repair furniture, while others had tried a project for the first time. The library plans to extend the service to Wednesday evenings if enough volunteers offer to help.",
    questions: [
      { prompt: "Which description best captures the passage?", options: ["A trial lending service and its possible expansion", "The financial costs of furniture repair", "The training required for library staff"], correct: "A trial lending service and its possible expansion", explanation: "The passage describes how the service is used and what could happen next." },
      { prompt: "The library has decided to open the service on Wednesday evenings.", options: ["True", "False", "Not given"], correct: "False", explanation: "The plan is conditional on finding volunteers." },
    ],
  }, {
    id: "street-trees", title: "Cooling with street trees",
    text: "A council compared shaded and unshaded pavements on three residential streets. On clear afternoons, the shaded surfaces were cooler, although the researchers did not measure indoor temperatures. The council concluded that shade could make walking more comfortable, but planting alone would not create shade immediately. It proposed keeping existing mature trees while planting younger trees along routes where people walk to schools and shops.",
    questions: [
      { prompt: "Which result did the council measure?", options: ["Pavement temperatures", "Indoor temperatures", "Numbers of shoppers"], correct: "Pavement temperatures", explanation: "The team compared shaded and unshaded pavements." },
      { prompt: "The council measured indoor temperatures.", options: ["True", "False", "Not given"], correct: "False", explanation: "The passage specifically says indoor temperatures were not measured." },
      { prompt: "Which action is part of the proposal?", options: ["Replace all mature trees", "Keep mature trees and plant along walking routes", "Wait until walking levels rise"], correct: "Keep mature trees and plant along walking routes", explanation: "The final sentence describes both parts of the proposal." },
    ],
  }, {
    id: "freezing-seeds", title: "Storing seeds",
    text: "A university seed bank stores dried seeds at low temperatures to preserve them for future research. Some plant species cannot tolerate drying, so their seeds must be studied with other storage methods. Staff test a portion of each stored collection by trying to germinate it. When a collection loses viability, staff may grow the remaining seeds to create a fresh batch.",
    questions: [
      { prompt: "Why are some seeds unsuitable for ordinary storage?", options: ["They cannot tolerate drying", "They grow immediately in the cold", "They are too small to record"], correct: "They cannot tolerate drying", explanation: "The passage identifies an exception for species sensitive to drying." },
      { prompt: "Staff test the seeds once every year.", options: ["True", "False", "Not given"], correct: "Not given", explanation: "Testing is described without its frequency." },
      { prompt: "What may happen when a collection loses viability?", options: ["Its seeds are exchanged with another bank", "Its remaining seeds are grown", "The freezer is warmed"], correct: "Its remaining seeds are grown", explanation: "Successful germination can replenish the collection." },
    ],
  }],
};

