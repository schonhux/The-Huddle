export const pgaEventDetails = {
  'PGA Championship': {
    venue: 'Aronimink Golf Club',
    location: 'Newtown Square, Pennsylvania',
    summary: "Major week brings one of golf's deepest fields to a classic Philadelphia-area championship course.",
    courseDetails:
      'Aronimink is a Donald Ross design with demanding driving lines, firm approaches, and greens that reward players who control distance and spin all week.',
    fieldNotes:
      'The board is built around the major-championship names most users expect to track: recent major winners, top-ranked players, and proven pressure players.',
    competitors: [
      'Scottie Scheffler',
      'Rory McIlroy',
      'Xander Schauffele',
      'Bryson DeChambeau',
      'Brooks Koepka',
      'Collin Morikawa',
      'Viktor Hovland',
      'Jon Rahm',
      'Justin Thomas',
      'Jordan Spieth',
      'Ludvig Aberg',
      'Tommy Fleetwood',
      'Patrick Cantlay',
      'Hideki Matsuyama',
      'Shane Lowry',
      'Tyrrell Hatton',
      'Tony Finau',
      'Max Homa',
      'Sahith Theegala',
      'Cameron Young',
      'Will Zalatoris',
      'Matt Fitzpatrick',
      'Wyndham Clark',
      'Keegan Bradley',
      'Brian Harman',
      'Min Woo Lee',
      'Tom Kim',
      'Sam Burns',
      'Russell Henley',
      'Corey Conners',
      'Akshay Bhatia',
      'Jason Day',
      'Rickie Fowler',
      'Dustin Johnson',
      'Patrick Reed',
      'Phil Mickelson',
    ],
  },
  'Charles Schwab Challenge': {
    venue: 'Colonial Country Club',
    location: 'Fort Worth, Texas',
    summary: 'Colonial turns the PGA lane from major-week power into shot-making, iron control, and classic Texas pressure.',
    courseDetails:
      'Colonial is a tree-lined positional course with the Horrible Horseshoe stretch, tight landing areas, and approach shots that punish players who miss their spots.',
    fieldNotes:
      'The field watch focuses on Texas ties, elite iron players, and players who can handle a tighter course after major week.',
    competitors: [
      'Scottie Scheffler',
      'Jordan Spieth',
      'Collin Morikawa',
      'Max Homa',
      'Tony Finau',
      'Tom Kim',
      'Min Woo Lee',
      'Sahith Theegala',
      'Rickie Fowler',
      'Brian Harman',
      'Sam Burns',
      'Si Woo Kim',
      'Chris Kirk',
      'Denny McCarthy',
      'Sepp Straka',
      'Maverick McNealy',
      'Beau Hossler',
      'Keith Mitchell',
      'Eric Cole',
      'J.T. Poston',
      'Aaron Rai',
      'Austin Eckroat',
      'Davis Riley',
      'Cam Davis',
    ],
  },
}

export function enrichEvent(event) {
  const fallback = pgaEventDetails[event?.title] || {}

  return {
    ...event,
    venue: fallback.venue || event?.venue,
    location: fallback.location || event?.location,
    summary: fallback.summary || event?.summary,
    courseDetails: event?.courseDetails || fallback.courseDetails,
    fieldNotes: fallback.fieldNotes || event?.fieldNotes,
    competitors: event?.competitors?.length ? event.competitors : fallback.competitors || [],
  }
}

export function formatEventRange(start, end) {
  if (!start) {
    return 'Date TBD'
  }

  const startDate = new Date(start)
  const endDate = end ? new Date(end) : null
  const startLabel = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(startDate)

  if (!endDate) {
    return startLabel
  }

  const endLabel = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(endDate)

  return `${startLabel}–${endLabel}`
}
