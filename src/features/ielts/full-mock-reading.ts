import { question as q, type FullMock } from "./full-mock-data";

const facts = ["True", "False", "Not given"] as const;
const views = ["Yes", "No", "Not given"] as const;
const letters = ["A", "B", "C", "D", "E", "F"] as const;

export const mock: FullMock = {
  skill: "reading",
  minutes: 60,
  sections: [
    {
      title: "The life of a borrowed tool",
      text: [
        "Most libraries keep careful records of the number of times an object leaves the building. In a tool library, however, a high circulation figure can tell two quite different stories. A drill that leaves every Friday may be helping dozens of households avoid a purchase. The same drill may also be the only one in the collection, and borrowers who cannot reserve it may simply give up. A library in the fictional town of Marlow Reach confronted this problem when its annual report showed rising loans alongside a growing number of complaints. The managers had chosen the first set of tools solely from forecasts in a standard hardware catalogue. They were surprised to discover that the pattern of demand bore little resemblance to the sales forecasts in that catalogue.",
        "On closer examination, the apparent shortage was not constant throughout the week. Demand was strongest on Friday evenings, when borrowers planned weekend repairs. The managers could have bought new stock immediately, but they first changed the collection schedule. Members could reserve a tool for Tuesday or Wednesday at a lower fee. Instead of a single three-day loan period, members choosing these slots could return equipment the following morning. After two months, weekday use had increased, though most of the Friday queues remained. Interviews suggested that some residents were able to change the timing of a small repair, while others could borrow only when they had help from a relative or access to a car.",
        "A second difficulty emerged in the workshop behind the lending desk. Volunteers had been testing electrical tools as soon as they were returned. This worked for drills, but the blades on saws needed a closer check and the volunteers often had to wait for a trained technician. The managers started measuring turnaround time from the return scan to the point at which an item could be lent again. They found that saws spent longer in inspection than on loan. Buying more saws would have increased the load on the same technician. Instead, the library paid for training for two volunteers and separated the inspection bench from the area where members lined up to return tools. The queue shortened even though the stock of saws stayed the same.",
        "The greatest practical improvement came from a change to the catalogue. A record had previously described each object by its manufacturer and model number. Experienced builders understood what those details meant, but occasional users often reserved equipment that was larger or heavier than they needed. Staff added a field headed ‘suitable tasks’ and illustrated each entry with a photograph of the tool next to a familiar object. They also stated whether any accessories were included. For example, a borrower could now see that a sander came with a dust bag, while replacement sheets had to be obtained separately. Staff did not attempt to write complete repair manuals. Free introductory demonstrations were available for people using unfamiliar equipment.",
        "The library also wanted to learn whether sharing changed what households bought. A team recruited participants at the counter and asked them to complete a brief diary after each loan. The survey offered three possible responses, including that the loan had replaced a planned purchase and that it had made possible a project that would otherwise not have happened. Researchers chose to record these answers separately because a new project did not necessarily reduce consumption. They also noted a basic weakness in the resulting figures. People who had failed to reserve a tool had never reached the counter, so they were missing from the sample. The team proposed a follow-up survey of people who searched for equipment online.",
        "In its next report, the library kept the total loan count but added two other measures. The first was the proportion of reservation requests fulfilled by the requested date. The second was the number of hours that popular items spent waiting for repair. These indicators helped distinguish a shortage of tools from a shortage of maintenance capacity. They did not tell managers whether every project had succeeded. That question would have required a different survey, and the organisation decided that it could not collect everything at once. It chose to publish the limitations alongside the figures. As a result, readers had enough information to ask what an apparent improvement actually meant before calling for another purchase.",
      ],
      groups: [
        {
          instructions: "Choose True if the statement agrees with the passage, False if it contradicts the passage, or Not given if the passage does not say.",
          options: facts,
          questions: [
            q("The library’s complaints increased in the same period as its number of loans.", "True", "rising loans alongside a growing number of complaints", "The report recorded both increases."),
            q("The original tools were chosen using interviews with local builders.", "False", "chosen the first set of tools solely from forecasts in a standard hardware catalogue", "The passage identifies the catalogue as the basis of the initial orders."),
            q("Friday evening was the busiest time for borrowing.", "True", "Demand was strongest on Friday evenings", "Demand reached its peak then."),
            q("The library used a grant from the town council to train its volunteers.", "Not given", "the library paid for training for two volunteers", "The passage gives the payer but does not identify the source of its money."),
            q("The library increased the number of saws to shorten the return queue.", "False", "the stock of saws stayed the same", "The queue shortened after the inspection changes without an increase in saws."),
            q("The introductory demonstrations had a maximum of six participants.", "Not given", "Free introductory demonstrations were available", "The passage gives no capacity or attendance limit."),
          ],
        },
        {
          instructions: "Choose the paragraph (A–F) containing the information. A letter may be used more than once.",
          options: letters,
          questions: [
            q("An example of an item a borrower had to supply separately", "D", "replacement sheets had to be obtained separately", "Paragraph D gives the sander example."),
            q("A reason the research overlooked people unable to borrow", "E", "they were missing from the sample", "Paragraph E explains how recruitment at the counter excluded failed reservations."),
            q("A time measurement used to examine the inspection process", "C", "from the return scan to the point at which an item could be lent again", "Paragraph C defines turnaround time."),
            q("An explanation of how a single figure can conceal a shortage", "A", "borrowers who cannot reserve it may simply give up", "Paragraph A gives two interpretations of high circulation."),
          ],
        },
        {
          instructions: "Complete each sentence with one word from the passage.",
          questions: [
            q("Borrowers choosing some weekday slots were offered a lower ___.", "fee", "at a lower fee", "The fee was reduced for those slots."),
            q("To give users a sense of scale, staff added a ___ to each entry.", "photograph", "a photograph of the tool next to a familiar object", "The photo placed each tool beside an object that users knew."),
            q("The report measured how long popular items waited for ___.", "repair", "popular items spent waiting for repair", "This was the second new indicator."),
          ],
        },
      ],
    },
    {
      title: "Recording the shade of a street",
      text: [
        "A map showing the crowns of urban trees can be produced from a photograph taken from above. A shade map asks a different question: how much of a pavement is protected from direct sun at a particular time? The crown might sit above a garden, while most of its shadow falls across a road. Buildings can create substantial shade as well, even in a neighbourhood that appears almost treeless from the air. For a project in the fictional city of Bellmere, planners commissioned both maps. Their immediate question concerned residents walking between bus stops and clinics. The team consequently chose to measure segments of pedestrian route rather than administrative blocks, which often contained both parks and exposed streets.",
        "To build the street model, staff combined tree surveys with estimates of building height from laser scans. A program then projected the shadow of each feature at selected times. The first results were calculated for the middle of the day because this was when sunlight was most intense. Observations outside the clinics revealed an unexpected problem with that choice. Many patients arrived early, before appointments began, while employees walked back to the bus stop after the middle of the afternoon. Staff therefore retained the midday map as a reference, but made separate maps for those morning and afternoon journeys. They later found that several streets ranked highly at one hour and poorly at another.",
        "An overhead photograph usually gives a crisp outline where tree leaves meet an open sky. In a street, layers of foliage sometimes form a patchwork of light rather than one solid block. The modelling team originally drew a sharp line around predicted tree shadows and treated the whole interior as fully shaded. A technician challenged that assumption after seeing narrow bright patches move across a bench under a young tree. For a subset of streets, observers estimated the fraction of the sky blocked at several points in each segment. They used cameras directed upward and compared the results with the predictions. The extra observations took time, so the project used them to check the model rather than to replace the entire survey.",
        "A second adjustment concerned bridges, canopies and covered stops. A high bridge can shade one pavement at the busiest hour without offering much protection to people standing underneath it at noon. A retail canopy may cover a doorway but leave the entire line for a clinic exposed. The team marked places where a person was likely to stop, then calculated whether each spot had shade at the relevant time. This produced a separate waiting-area map. The planners resisted the temptation to assign one score to each whole route. A partly shaded walkway that ends at an exposed bus stop poses a different practical problem from an exposed walkway with an excellent shelter at the end.",
        "For the first year, planners were asked to design an improvement without building anything permanent. They tested portable fabric panels at two waiting areas, selected from the map rather than from the number of complaints. A volunteer counted people waiting before and after the trial. A second volunteer asked a sample whether they had deliberately changed their route or waiting spot. On one street more people stood at the shaded side of the stop, but there was no consistent increase in the total number of passengers. This mattered to the team. A shelter that redistributed existing passengers toward a cooler place could still be useful, even when it did not attract a single additional person to public transport.",
        "A further caution concerned the scale of the evidence. One day of camera observations cannot show how well a tree protects pedestrians over an entire summer. Trees grow, get pruned and may lose leaves after a period of drought. Changes in buildings can also affect measurements. The team's report proposed updating routes on a rotating schedule rather than waiting for a full city survey every year. It also proposed marking scores that had not been rechecked after construction. A map prepared for an early clinical appointment should carry that time range on its face. Used that way, the maps can guide priorities while still being an honest account of which exposures the team has actually observed.",
      ],
      groups: [
        {
          instructions: "Choose the correct letter (A–F) for the paragraph containing each detail. A letter may be used more than once.",
          options: letters,
          questions: [
            q("A distinction between the place a tree grows and the place it shades", "A", "The crown might sit above a garden, while most of its shadow falls across a road.", "Paragraph A shows that crown location and shadow location can differ."),
            q("A suggestion for reporting measurements that may have become outdated", "F", "marking scores that had not been rechecked after construction", "Paragraph F proposes marking potentially stale scores."),
            q("A reason to measure shade on paths separately from shade where people queue", "D", "This produced a separate waiting-area map.", "Paragraph D explains why a walkway and its waiting points can require different interventions."),
            q("A situation in which a positive change does not require more people to use a service", "E", "it did not attract a single additional person to public transport", "Paragraph E says moving current passengers into shade may itself help."),
          ],
        },
        {
          instructions: "Choose the best answer for each question.",
          questions: [
            q("Why did the planners measure route segments rather than administrative blocks?", "Blocks combined locations with different exposure.", "which often contained both parks and exposed streets", "A block average would hide differences relevant to pedestrians.", ["Blocks were absent from the city’s official map.", "Blocks combined locations with different exposure.", "The team could not obtain permission to survey entire blocks.", "Routes were easier to identify in aerial photographs."]),
            q("What did the clinic observations lead staff to do?", "Add maps for other times of day.", "made separate maps for those morning and afternoon journeys", "They kept the midday map and added maps timed to the journeys.", ["Replace all maps with in-person interviews.", "Measure midday conditions at more sites.", "Add maps for other times of day.", "Demonstrate that midday had the greatest number of walkers."]),
            q("How did the team use the camera observations?", "To test the predictions in selected streets.", "used them to check the model rather than to replace the entire survey", "The observations were a validation sample.", ["To photograph all the city's streets.", "To test the predictions in selected streets.", "To calculate the height of every bridge.", "To stop collecting data from existing tree surveys."]),
            q("What was recorded for the first-year trial?", "Whether some people chose another route or waiting spot.", "asked a sample whether they had deliberately changed their route or waiting spot", "A sample interview recorded intentional behaviour changes.", ["The temperature of the fabric panels.", "Changes to clinic appointment lengths.", "The total maintenance cost of each bus stop.", "Whether some people chose another route or waiting spot."]),
          ],
        },
        {
          instructions: "Complete each sentence with one or two words from the passage.",
          questions: [
            q("Building heights were estimated from ___.", "laser scans", "building height from laser scans", "Scans were the source of the height estimates."),
            q("Cameras pointed upwards helped estimate how much of the ___ was blocked.", "sky", "the fraction of the sky blocked", "The observers estimated sky obstruction."),
            q("For the test intervention, the planners installed portable ___.", "fabric panels", "portable fabric panels at two waiting areas", "The intervention consisted of removable fabric panels."),
            q("The report suggested refreshing route information on a rotating ___.", "schedule", "updating routes on a rotating schedule", "The team proposed rotation in place of an annual full survey."),
            q("Tree leaves may be lost following a period of ___.", "drought", "may lose leaves after a period of drought", "Drought is an example of change that can invalidate a measurement."),
          ],
        },
      ],
    },
    {
      title: "What a clock can tell a laboratory",
      text: [
        "In a small laboratory, two instruments may sample the same experiment while keeping time independently. A conductivity probe records a change at 12:04, and a camera shows a bubble appearing at 12:06. The obvious interpretation is that the change preceded the bubble by two minutes. Yet if the camera clock had been running fast all morning, the events might have been simultaneous. This example makes a simple point about experimental evidence. Putting a timestamp beside a reading does not by itself locate the reading on a shared timeline. The important issue is whether each instrument can be related to the others with enough precision for the question under study.",
        "It might seem sensible to prescribe a single clock for every investigation. That would be excessive. If a research team is measuring the average daily brightness in a greenhouse, a few seconds of disagreement between two devices may make no practical difference. A laboratory investigating the passage of a vibration through a short metal bar needs much finer alignment. Accuracy should therefore be chosen after deciding the shortest interval that matters, rather than taken from the marketing specification of the most precise instrument available. One way to justify this choice is to calculate how far a measured result would change if the clocks differed by the largest plausible amount.",
        "Researchers typically distinguish between a constant offset and drift. An offset is the difference visible when two clocks are compared at a given moment. A camera that always runs three seconds ahead can be adjusted by subtracting three seconds from every record. Drift describes a change in that difference over time. If an instrument gains three seconds during the first hour and another three during the second, a fixed correction cannot align both the start and the end. Depending on how temperature and power affect the clock mechanism, the rate of change may itself vary. Checking two devices before an experiment can reveal an initial offset, but it gives no measure of what happens later.",
        "A common low-cost technique is to provide each instrument with a signal it can detect during the experiment. A quick pulse of light might register in the camera and in an optical sensor attached to the measurement system. Those corresponding events offer landmarks that allow time records to be aligned after collection. The signal should be tested under realistic experimental conditions. If a bright reference flash disrupts the process under investigation, the team may need to put the detector outside the observation area or use a different signal altogether. Common landmarks cannot help if one instrument sometimes misses them. Researchers should keep the original records as well as the corrected versions so that later users can check what has changed.",
        "Reference signals are not the only solution. An instrument may be attached directly to a shared timing source, or it may be calibrated before and after a run. In its simplest form, calibration gives a pair of comparisons from which a rate of drift can be estimated. That calculation commonly assumes drift is steady between the two points. The assumption may be reasonable in a temperature-controlled room, yet it can conceal a discontinuity if a device was restarted during a power interruption. When alignment matters, researchers should record interruptions separately and treat different periods independently where their evidence supports doing so. Offering a smoothly corrected line across a period with a known break can imply a precision the record does not possess.",
        "It is customary to discuss measurement uncertainty in the discussion of an experiment. Timing uncertainty deserves the same attention as uncertainty in distance, mass or concentration. One useful reporting habit is to describe the alignment method and state the largest time discrepancy the results can tolerate. This makes it possible for readers to decide whether a causal interpretation depends on the exact order of events. Published corrected data should ideally include enough information to recreate the correction. When data are shared with another team, a short timing note can accompany each file. The note can point to the calibration record and identify the version of the corrected timeline, so that a new analysis starts from the right series. These recommendations need not turn each report into a hardware manual. A short account of the reference events, clock settings and interruptions is generally more useful than several pages describing every menu the instruments offer. The aim is to let a reader see where evidence about timing is strong enough to support a scientific inference.",
      ],
      groups: [
        {
          instructions: "Choose Yes if the statement agrees with the writer’s claims, No if it contradicts them, or Not given if the writer takes no position on it.",
          options: views,
          questions: [
            q("A timestamp alone is enough to compare times recorded by separate instruments.", "No", "does not by itself locate the reading on a shared timeline", "An alignment between the instruments is required."),
            q("Timing accuracy should reflect the interval the experiment needs to distinguish.", "Yes", "after deciding the shortest interval that matters", "The writer recommends choosing accuracy in relation to the scientific question."),
            q("Using laser-triggered instruments always costs more than calibrating existing devices.", "Not given", "A common low-cost technique is to provide each instrument with a signal", "The text does not compare both methods' costs or discuss laser-triggered devices."),
            q("One comparison at the beginning can establish how the clock will drift later.", "No", "it gives no measure of what happens later", "The initial check only indicates offset."),
            q("The writer recommends preserving uncorrected data.", "Yes", "keep the original records as well as the corrected versions", "This enables later verification."),
            q("Strict alignment should be required by peer reviewers in every discipline.", "Not given", "Timing uncertainty deserves the same attention as uncertainty in distance, mass or concentration.", "The writer recommends reporting uncertainty but does not set policy for peer reviewers in every discipline."),
          ],
        },
        {
          instructions: "Choose the correct letter (A–F) for the paragraph containing each detail. A letter may be used more than once.",
          options: letters,
          questions: [
            q("Two investigations that need different levels of alignment", "B", "the average daily brightness in a greenhouse", "Paragraph B contrasts greenhouse averaging with the time scale of a vibration."),
            q("An example of a single treatment that could interrupt the experiment itself", "D", "If a bright reference flash disrupts the process under investigation", "Paragraph D gives the flash as a possible interference."),
            q("A reason that a calculated correction might hide a sudden change", "E", "it can conceal a discontinuity if a device was restarted", "Paragraph E warns against assuming a steady change through a restart."),
            q("A purpose of reporting how much timing error the conclusions can withstand", "F", "decide whether a causal interpretation depends on the exact order of events", "Paragraph F explains how readers can assess the interpretation."),
          ],
        },
        {
          instructions: "Complete each sentence with one word from the passage.",
          questions: [
            q("A change in the difference between two clocks over time is called ___.", "drift", "Drift describes a change in that difference over time.", "This is the definition of drift."),
            q("Matching reference events serve as ___ for aligning records.", "landmarks", "events offer landmarks that allow time records to be aligned", "Landmarks identify corresponding times."),
            q("With only two comparisons, a calibration may assume drift remains ___.", "steady", "assumes drift is steady between the two points", "The simple calculation assumes a steady rate."),
            q("The writer says researchers should record ___ separately when alignment matters.", "interruptions", "researchers should record interruptions separately", "Logging interruptions helps identify periods that must be treated separately."),
          ],
        },
      ],
    },
  ],
};
