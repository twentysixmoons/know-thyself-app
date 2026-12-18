import { saveEntries, clearEntries } from "./entries";
import { saveJournal, clearJournal, type DreamType } from "./journal";

const daysAgo = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
};

export async function seedSampleData() {
  const bodySamples = [
    { date: daysAgo(1), region: "kneeL" as const, intensity: 3, kind: "body" as const, notes: "Slipped on the garden steps. Bruise forming, stiff when bending.", factors: ["fall"] },
    { date: daysAgo(2), region: "head" as const, intensity: 2, kind: "body" as const, notes: "Dull headache behind the eyes, probably dehydration.", factors: ["lowWater"] },
    { date: daysAgo(4), region: "pelvis" as const, intensity: 4, kind: "body" as const, notes: "Cramping, heavy and low. Heat pad helped a little.", factors: ["period"] },
    { date: daysAgo(6), region: "lowerBack" as const, intensity: 3, kind: "body" as const, notes: "Lower back tight after sitting too long.", factors: ["stress"] },
    { date: daysAgo(8), region: "shoulderL" as const, intensity: 2, kind: "body" as const, notes: "Carrying tension in my left shoulder.", factors: ["stress"] },
    { date: daysAgo(10), region: "chest" as const, intensity: 3, kind: "body" as const, feeling: "pleasure" as const, notes: "Deep open feeling after the breathwork session. Breathing fully for the first time in days.", factors: ["exercise", "goodSleep"] },
    { date: daysAgo(11), region: "head" as const, intensity: 3, kind: "body" as const, notes: "Tension headache, jaw clenched during the day.", factors: ["stress", "lowWater"] },
    { date: daysAgo(13), region: "handR" as const, intensity: 2, kind: "body" as const, feeling: "pleasure" as const, notes: "Warm buzz in my palms after an hour of clay work. Tingling and alive.", factors: ["goodSleep"] },
    { date: daysAgo(14), region: "stomach" as const, intensity: 2, kind: "body" as const, notes: "Mild nausea after a heavy meal.", factors: ["alcohol"] },
    { date: daysAgo(17), region: "kneeL" as const, intensity: 2, kind: "body" as const, notes: "Same knee aching after a long walk.", factors: ["exercise"] },
    { date: daysAgo(21), region: "footR" as const, intensity: 3, kind: "body" as const, notes: "Right foot sore from new shoes.", factors: ["exercise"] },
    { date: daysAgo(25), region: "hipL" as const, intensity: 2, kind: "body" as const, notes: "Left hip felt unstable during yoga.", factors: ["exercise"] },
  ];

  const mindSamples = [
    { date: daysAgo(1), title: "Quiet morning", text: "Woke up slowly and made tea. The day felt gentle.", gratitude: ["Tea in bed", "Cool air through the window", "A text from a friend"], moods: ["calm", "grateful"] as const },
    { date: daysAgo(2), title: "Overwhelm", text: "Too many deadlines stacked up. I took a walk at lunch.", gratitude: ["The walk", "Lunch outside", "A good playlist"], moods: ["anxious", "numb"] as const },
    { date: daysAgo(3), title: "Small wins", text: "Finished a task I’d been avoiding. Felt lighter.", gratitude: ["Crossing it off", "A clear desk", "Sunset colors"], moods: ["happy", "confident"] as const },
    { date: daysAgo(5), title: "Sad news", text: "Heard about a friend moving away. Gave myself space.", gratitude: ["Tears", "A soft blanket", "Music that gets it"], moods: ["sad", "calm"] as const },
    { date: daysAgo(7), title: "Angry afternoon", text: "A conversation went sideways. I journaled it out.", gratitude: ["The page", "Time alone", "Deep breaths"], moods: ["angry", "anxious"] as const },
    { date: daysAgo(9), title: "Grateful evening", text: "Dinner was simple and good. Feeling held by routine.", gratitude: ["Warm food", "Clean sheets", "A slow evening"], moods: ["grateful", "calm"] as const },
    { date: daysAgo(12), title: "Numb day", text: "Nothing felt sharp today. Just floated through tasks.", gratitude: ["Coffee", "A shower", "Bed early"], moods: ["numb"] as const },
    { date: daysAgo(15), title: "Confidence", text: "Spoke up in a meeting. Voice shook but I did it.", gratitude: ["Courage", "Kind colleagues", "A clear sky"], moods: ["confident", "happy"] as const },
    { date: daysAgo(18), title: "Missing someone", text: "Felt the absence today. Let it sit without fixing it.", gratitude: ["Memories", "A letter I found", "Tea"], moods: ["sad", "grateful"] as const },
    { date: daysAgo(22), title: "Hopeful", text: "New idea sparked while washing dishes. Wrote it down.", gratitude: ["Inspiration", "Quiet house", "Notebook by the sink"], moods: ["happy", "calm"] as const },
  ];

  const gratitudeSamples = [
    { date: daysAgo(1), gratitude: ["Morning rain on the roof", "Fresh tortillas from the corner shop"] },
    { date: daysAgo(4), gratitude: ["My sister’s laugh on the phone", "The cat sleeping on my notes", "Rain arriving just as I got inside"] },
    { date: daysAgo(8), gratitude: ["A stranger who held the elevator", "Old song on the radio", "Warm socks"] },
    { date: daysAgo(16), gratitude: ["Dad’s garden tomatoes", "An afternoon with no plans at all"] },
  ];

  const feelingsSamples = [
    { date: daysAgo(1), moods: ["calm", "neutral"] as const },
    { date: daysAgo(3), moods: ["anxious", "overwhelmed"] as const },
    { date: daysAgo(6), moods: ["joyful", "happy"] as const },
    { date: daysAgo(10), moods: ["reflective", "sad"] as const },
    { date: daysAgo(14), moods: ["tired", "numb"] as const },
    { date: daysAgo(19), moods: ["confident", "grateful"] as const },
  ];

  const dreamSamples = [
    { date: daysAgo(1), kind: "dream" as const, title: "Flying over the old neighborhood", text: "I realized I was dreaming mid-flight and steered toward my childhood street. The rooftips glowed like the sunset was under them.", dreamTypes: ["lucid"] as DreamType[], symbols: ["flying", "childhood home", "glowing rooftops"] },
    { date: daysAgo(2), kind: "dream" as const, title: "The exam I never studied for", text: "Back in the old classroom, paper blank, clock ticking way too fast. Woke up relieved it was over.", dreamTypes: ["nightmare", "recurring"] as DreamType[], symbols: ["classroom", "blank paper", "clock"] },
    { date: daysAgo(4), kind: "dream" as const, title: "Woke up inside the dream", text: "Got up, made coffee, answered an email — then woke up again and had to check whether the email was real. It wasn’t.", dreamTypes: ["falseAwakening"] as DreamType[], symbols: ["coffee", "email"] },
    { date: daysAgo(6), kind: "dream" as const, title: "Ocean staircase", text: "A staircase of water rising out of the sea, each step holding its shape. I walked up until the stars were underfoot. Every detail was sharp.", dreamTypes: ["vivid", "standard"] as DreamType[], symbols: ["ocean", "staircase", "stars"] },
    { date: daysAgo(9), kind: "dream" as const, title: "Same corridor again", text: "The long hotel corridor with the green carpet. Third time this month. This time the door at the end was open.", dreamTypes: ["recurring"] as DreamType[], symbols: ["corridor", "green carpet", "open door"] },
    { date: daysAgo(12), kind: "dream" as const, title: "The letter", text: "An envelope with my grandmother’s handwriting arrived in the dream. It said exactly what I needed to hear that day.", dreamTypes: ["prophetic", "vivid"] as DreamType[], symbols: ["letter", "grandmother", "handwriting"] },
  ];

  const practiceSamples = [
    { date: daysAgo(1), practices: ["meditation", "journaling"] as const, text: "Ten minutes sitting before coffee, then morning pages. Mind still busy but I stayed." },
    { date: daysAgo(3), practices: ["yoga"] as const, text: "Slow sun salutations on the patio. Hip openers felt good today." },
    { date: daysAgo(5), practices: ["nature", "skyGazing"] as const, text: "Walked to the hill and lay on the grass watching clouds thin out before sunset." },
    { date: daysAgo(7), practices: ["breathwork"] as const, text: "Box breathing for stress. Shoulders finally dropped around minute eight." },
    { date: daysAgo(11), practices: ["altarWork", "divination"] as const, text: "Refreshed the altar water and candle, pulled a single card: the star." },
    { date: daysAgo(15), practices: ["qiGong"] as const, text: "Followed the morning routine video. Arms heavy but energized after." },
    { date: daysAgo(19), practices: ["soundBath"] as const, text: "Community sound bath at the studio. Fell into a half-sleep, woke up soft." },
    { date: daysAgo(24), practices: ["gardening", "singing"] as const, text: "Repotted the herbs and sang along to the radio while doing it. Simple, good." },
  ];

  await saveEntries(bodySamples.map((e) => ({ date: e.date, region: e.region, intensity: e.intensity, kind: e.kind, notes: e.notes, factors: e.factors as any, feeling: (e as { feeling?: "pain" | "pleasure" }).feeling })));
  for (const j of mindSamples) {
    saveJournal({ date: j.date, title: j.title, text: j.text, gratitude: j.gratitude, moods: j.moods as any });
  }
  for (const g of gratitudeSamples) {
    saveJournal({ date: g.date, kind: "gratitude", text: "", gratitude: g.gratitude, moods: [] });
  }
  for (const f of feelingsSamples) {
    saveJournal({ date: f.date, kind: "feelings", text: "", gratitude: [], moods: f.moods as any });
  }
  for (const j of dreamSamples) {
    saveJournal({ date: j.date, kind: j.kind, title: j.title, text: j.text, gratitude: [], moods: [], dreamTypes: j.dreamTypes, symbols: j.symbols });
  }
  for (const p of practiceSamples) {
    saveJournal({ date: p.date, kind: "practice", text: p.text, gratitude: [], moods: [], practices: p.practices as any });
  }
}

export async function clearAllData() {
  await clearEntries();
  clearJournal();
}
