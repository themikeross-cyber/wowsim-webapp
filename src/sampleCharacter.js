// SAMPLE retail character for the armory sheet.
// Gear and stats are placeholders, not a live profile.

const items = {
  head: { name: "Cosmic Penitent's Truesight", quality: 'epic', itemLevel: 316 },
  neck: { name: 'Aqirbane Reliquary', quality: 'epic', itemLevel: 318 },
  shoulders: { name: 'Mantle of Ceremonial Ascension', quality: 'epic', itemLevel: 314 },
  back: { name: 'Silken Voodoo Drape', quality: 'epic', itemLevel: 312 },
  chest: { name: "Cosmic Penitent's Eclipsing Robes", quality: 'epic', itemLevel: 318 },
  wrist: { name: "Martyr's Bindings", quality: 'rare', itemLevel: 310 },
  hands: { name: "Cosmic Penitent's Celestial Grips", quality: 'epic', itemLevel: 316 },
  waist: { name: "Martyr's Waistwrap", quality: 'rare', itemLevel: 310 },
  legs: { name: 'Enveloping Legwraps of the Cosmic Penitent', quality: 'epic', itemLevel: 316 },
  feet: { name: 'Cackling Soultreads', quality: 'epic', itemLevel: 314 },
  ring1: { name: 'Band of the Swarmcaller', quality: 'epic', itemLevel: 318 },
  ring2: { name: "Vile Alchemist's Band", quality: 'epic', itemLevel: 315 },
  trinket1: { name: "Twisted Horror's Tendril", quality: 'epic', itemLevel: 318 },
  trinket2: { name: "Freightrunner's Flask", quality: 'uncommon', itemLevel: 312 },
  mainHand: { name: "Jan'thrazet, the Soul Fang", quality: 'legendary', itemLevel: 318 },
  offHand: { name: 'Spine of the Hissing Abyss', quality: 'epic', itemLevel: 316 },
}

const equipped = Object.values(items)
const averageItemLevel = Math.round(
  equipped.reduce((sum, item) => sum + item.itemLevel, 0) / equipped.length,
)

export const midnightSample = {
  sampleLabel: 'SAMPLE',
  game: 'midnight',
  name: 'Elyndra Dawnwhisper',
  level: 80,
  race: 'Night Elf',
  class: 'Priest',
  activeSpec: 'Shadow',
  specs: ['Shadow', 'Holy', 'Discipline'],
  averageItemLevel,
  items,
  stats: {
    health: 2480000,
    primary: { name: 'Intellect', value: 8420 },
    stamina: 12150,
    crit: 18.4,
    haste: 22.1,
    mastery: 27.6,
    versatility: 4.2,
  },
}

// Kept so the Midnight sheet is still the retail sample.
export const sampleCharacter = midnightSample

// Fury pre-raid names from wow-forever/bis-level-60/warrior.md.
// The Fury leveling guide calls Persuader an Epic one-hand mace.
// Those guides do not give item levels, or a quality for the other pieces.
// Stats are sample classic totals; the guides list item stats, not a character total.
export const foreverSample = {
  sampleLabel: 'SAMPLE',
  game: 'forever',
  name: 'Gareth Holt',
  level: 60,
  race: 'Human',
  class: 'Warrior',
  activeSpec: 'Fury',
  specs: ['Arms', 'Fury', 'Protection'],
  items: {
    head: { name: 'Lionheart Helm' },
    neck: { name: 'Beads of Ogre Might' },
    shoulders: { name: 'Spaulders of Heroism' },
    back: { name: 'Shifting Cloak' },
    chest: { name: 'Timbermaw Tunic' },
    wrist: { name: 'Bracers of Heroism' },
    hands: { name: 'Gauntlets of Heroism' },
    waist: { name: "Valiant's Waistguard" },
    legs: { name: 'Titanic Leggings' },
    feet: { name: 'Boots of Heroism' },
    ring1: { name: 'Blackstone Ring' },
    ring2: { name: "Cutthroat's Signet" },
    trinket1: { name: 'Adaptive Combat Assistant' },
    trinket2: { name: 'Shard of the Splithooves' },
    mainHand: { name: 'Persuader', quality: 'epic' },
    offHand: { name: 'Claw of Celebras' },
  },
  stats: {
    health: 4186,
    strength: 254,
    agility: 149,
    stamina: 228,
    attackPower: 748,
    crit: 22.4,
    hit: 8,
  },
}
