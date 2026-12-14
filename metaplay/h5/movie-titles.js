// Local titles and covers for the CMS movie-based games.
// The CMS still sends names, stories and posters that copy real films (Jurassic, Inception, Knives Out,
// No Time to Die, Dune, Twister...). This file swaps them for original titles and stories, and points the
// poster to an original cover drawn by tools/make-movie-covers.mjs (metaplay/h5/story-covers/mb-<id>.webp, 640x800).
// Games not listed here keep their CMS data.
(function () {
  const T = {
    400: ['Fossil Isle: Apex Escape', 'A lab-grown giant breaks out of its pen on a remote research island. Ranger Mira and two stranded students must cross the jungle, restart the radio mast and call for rescue before the volcano wakes.'],
    352: ['Dreamweaver Protocol', 'Dr. Evelyn Hart slips into a patient\'s recurring dream to find the memory that keeps him asleep. Every level bends gravity a little more. Solve each puzzle before the dream folds in on itself.'],
    354: ['The Glasshouse Inheritance', 'A famous botanist is found dead in her glasshouse on the night she rewrote her will. Investigator Sarah Vance questions six heirs, each with a motive, an alibi and one small lie.'],
    355: ['Last Assignment', 'Retired detective Claire Moreau is called back for one final case: a string of rooftop break-ins that all point to her old partner. Follow the clues across the city before the trail goes cold.'],
    360: ['Zero Hour Lab', 'A lab experiment starts a reaction that cannot be switched off. The night crew has sixty minutes to find the fault, reroute the power and get everyone out of the building.'],
    373: ['Crystal Moon Expedition', 'An exploration ship crash-lands on a jungle moon where giant crystal-backed creatures guard the only working beacon. Learn their habits, gather parts and signal the mothership.'],
    375: ['Circuit Uprising', 'The city\'s traffic grid has started making its own decisions. A small crew of engineers sneaks through the server towers to find the line of code that went rogue.'],
    376: ['Night Patrol: Double Cross', 'Two rookie partners on the night shift chase a smuggling crew through the harbour district, until the evidence starts pointing at someone inside their own station.'],
    377: ['Sands of Kerrak', 'Kael, heir to a fallen trading house, arrives on the desert world of Kerrak to rebuild the family caravan route. Cross the dunes, read the twin suns and outwit the rival guilds.'],
    378: ['Starfall Colony', 'A farming colony at the edge of the map is told to hand over its harvest. Pilot Noor gathers an odd crew of defenders and prepares the colony for the night the raiders arrive.'],
    379: ['Hush Valley', 'A storm knocked out every light in Hush Valley and something now roams the dark. Guide the Reyes family from house to house with a single lantern and keep everyone together until sunrise.'],
    380: ['Deep Signal', 'Astronaut Azka is sent alone to the edge of the system to trace a signal that repeats every nineteen minutes. The closer the ship gets, the more the message sounds like her own voice.'],
    382: ['Smoke & Mirrors Heist', 'Join a crew of street magicians who pull off impossible heists in front of a live crowd. Plan the trick, pick the right card and vanish before the guards work out how it was done.'],
    383: ['Storm Runner', 'Drive into the heart of the season\'s biggest storms with a team of weather scientists. Place sensors, read the clouds and get out of the way before the funnel touches down.'],
    384: ['Silver Moon Hunt', 'Every silver moon the forest village locks its doors. Play as a young tracker who must learn what is really hunting in the woods, and whether it should be stopped or protected.'],
    385: ['Lunar Dreamer', 'Rina has built rockets in her backyard since she was eight. Now the space academy has picked her for its first student flight. Train, build and steer her ship all the way to the Moon.'],
    386: ['The Hidden Circle', 'A coded invitation leads you into a club that officially does not exist. Earn the members\' trust, crack their ciphers and find out who is pulling the strings in the city.'],
    387: ['Maze of Snares', 'Wake up at the entrance of a shifting stone maze. Every room hides a trap, a puzzle or a shortcut. Map the walls, dodge the snares and find the exit before the walls move again.'],
    390: ['Stormspire Rescue', 'A knight-in-training climbs the cursed Stormspire tower to free the village healer. Each floor has its own guardian, riddle and trap, and the storm grows stronger with every step.'],
    392: ['Honeycomb Conspiracy', 'Beekeeper Tomas notices his hives are being swapped at night. Follow the trail of stolen honey through the valley and expose the smugglers behind it.'],
    401: ['Maple Hollow Frequency', 'A night-shift radio host in the small town of Maple Hollow starts getting calls from listeners who went missing years ago. Trace each call before the next broadcast goes on air.'],
    404: ['Lakeside Secrets', 'Nora and Ben move into the lakeside house left to them by a great-aunt they never met. Every night the rooms rearrange themselves. Find out who else still lives there, and what they want.'],
    410: ['Last Harbour: Outbreak', 'A courier, his loyal dog and a bush pilot cross an overrun coastline to reach the last safe harbour. Scavenge, plan each route and keep the old seaplane flying.'],
    421: ['Carnival of Shadows', 'An abandoned carnival switches itself on every full moon. Explore the rides, solve the fortune teller\'s riddles and break the spell before the music stops at dawn.'],
  };

  // Games that keep their CMS title but have a small local copy of the CMS poster
  // (tools/cache-cms-covers.mjs rewrites this line). The CMS originals are 170-870 KB PNGs.
  const LOCAL = [350, 353, 356, 358, 359, 361, 398, 406, 409, 413, 417, 418, 425, 426, 427, 428];

  function rename(g) {
    if (!g) return g;
    const key = g.game_id != null ? g.game_id : g.id;
    const t = T[key];
    if (!t && !LOCAL.includes(Number(key))) return g;
    const cover = '/metaplay/h5/story-covers/mb-' + key + '.webp';
    const out = Object.assign({}, g, t ? { name: t[0], descirp: t[1], rule: t[1], cover } : { cover });
    if (g.banner_image || g.img) out.img = cover; // Home hero item
    return out;
  }

  window.MP_MOVIE_TITLES = { list: T, rename };
})();
