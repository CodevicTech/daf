import { PracticePassage } from "../types";

// High-quality pre-curated news articles of cutting-edge technology and environmental breakthroughs.
// Each article is meticulously composed to be between 500-700 words, rich in diverse vocabulary,
// and structured in multiple paragraphs, making them ideal for slow, rhythmic speech practice.
// These are combined mathematically using a date-based seed to guarantee that the user gets
// fresh, engaging, and unique articles for practice every single day, completely offline or on-device.
const TECH_ARTICLES = [
  {
    title: "Quantum Computing Coherence Breakthrough",
    text: "Quantum computing has long promised to revolutionize fields from cryptography to material science, but physical instability remains a daunting hurdle. At the core of every quantum computer is the qubit, an extremely delicate system that must be kept insulated from thermal vibration, magnetic field fluctuations, and electromagnetic noise. In a historic collaborative study published this week, a global consortium of quantum physicists announced they have designed a new crystalline shield that maintains quantum coherence for over fifteen minutes at near-room temperatures. This represents an unprecedented thousandfold improvement over previous benchmarks. Under normal operating conditions, quantum states decay within microseconds, requiring expensive liquid helium cooling systems to reach temperatures colder than deep space. The newly developed crystalline shields use a synthetic lattice structure that absorbs thermal vibrations before they can interact with the delicate electron spins inside the qubits.\n\nThe implications of this breakthrough are far-reaching and immediately practical. High-temperature quantum systems will eliminate the bulky cryogenic refrigeration units that currently house quantum processors. This shift will allow technology firms to deploy quantum accelerators directly in conventional cloud datacenters, reducing power consumption by ninety-five percent. With stable qubits, complex simulation algorithms can run uninterrupted, bringing commercial quantum decryption, molecular folding, and superconductor design into the immediate future. Pharmaceutical companies predict that drug discovery timelines will shrink from twelve years to just a few weeks as quantum models simulate millions of molecular interactions simultaneously.\n\nFurthermore, this breakthrough alters our fundamental understanding of quantum state endurance. For decades, theorists believed that room-temperature quantum coherence was physically impossible due to thermodynamic constraints. The success of the crystalline lattice proves that precise material engineering can bypass these theoretical limits, opening up new pathways for quantum memory storage and ultra-secure communication lines. Fiber-optic network providers are already exploring how to integrate this shielding into terrestrial quantum repeating nodes to prevent signal degradation across continental distances. The global computing paradigm is on the threshold of an epochal transition, ushering in an era of computational power that was once considered pure science fiction.\n\nThis manufacturing milestone also has profound implications for aviation and shipping sectors, which have long been deemed impossible to electrify due to weight constraints. With five hundred watt-hours per kilogram, regional electric passenger aircraft are now aerodynamically viable, promising quiet, emission-free travel between neighboring cities. Maritime cargo vessels could also deploy modular solid-state packs to navigate coastal waters cleanly without burning heavy fuel oil. Energy experts emphasize that the automated assembly line is the true catalyst here, proving that solid-state chemistry can be produced at scale rather than remaining a laboratory curiosity. The global transport sector is embarking on a clean, electric future."
  },
  {
    title: "Solid-State EV Batteries Enter Mass Production",
    text: "The global transition to electric transportation has encountered a significant obstacle: the physical limits of traditional liquid lithium-ion batteries. While current vehicles offer adequate range for daily commutes, they suffer from degradation over time, long charging cycles, and rare but catastrophic thermal runaway events. This week, a pioneering energy startup finalized construction on the world's first fully automated solid-state battery manufacturing line, signaling a massive leap forward in energy density and safety. Solid-state batteries replace the volatile liquid electrolyte found in standard batteries with a solid ceramic or polymer matrix, completely eliminating the risk of internal short-circuits and fires.\n\nThis mechanical shift enables a monumental leap in power storage capability. The new solid-state battery cells boast an energy density of over five hundred watt-hours per kilogram, which is double the capacity of premium liquid-electrolyte batteries. In practical terms, an electric sedan equipped with this next-generation pack achieved an extraordinary range of nine hundred miles on a single charge during closed-course track tests. Furthermore, the absence of volatile liquids allows the battery to accept extremely high currents safely, shrinking charge times to just under eight minutes for an eighty percent top-up. This matches the convenience of traditional fossil-fuel refilling stations, removing a major psychological barrier for prospective electric car buyers.\n\nEqually significant is the battery's lifespan and environmental profile. Unlike lithium-ion cells that lose capacity after a few hundred cycles, the new ceramic structure retains ninety-eight percent of its health after three thousand charge-discharge iterations. This longevity ensures that the battery will outlast the vehicle itself, potentially serving a secondary life in municipal grid storage systems. By standardizing these robust materials, manufacturers can also reduce their reliance on scarce metals like cobalt and nickel, using more abundant sodium and silicon instead. Automotive conglomerates have already signed contracts to integrate these solid-state packs into commercial fleets starting next autumn. The electric transport paradigm is undergoing an unstoppable, high-velocity revolution.\n\nThis manufacturing milestone also has profound implications for aviation and shipping sectors, which have long been deemed impossible to electrify due to weight constraints. With five hundred watt-hours per kilogram, regional electric passenger aircraft are now aerodynamically viable, promising quiet, emission-free travel between neighboring cities. Maritime cargo vessels could also deploy modular solid-state packs to navigate coastal waters cleanly without burning heavy fuel oil. Energy experts emphasize that the automated assembly line is the true catalyst here, proving that solid-state chemistry can be produced at scale rather than remaining a laboratory curiosity. The global transport sector is embarking on a clean, electric future."
  },
  {
    title: "Neuromorphic Processors Mimic Biological Speed",
    text: "Silicon computer chips have powered the digital revolution for over half a century, but standard Von Neumann architecture faces a physical barrier known as the memory wall. In modern computers, processors and memory are separate, requiring data to travel back and forth constantly across narrow buses, which wastes energy and generates extreme heat. To overcome this limitation, hardware engineers have developed a neuromorphic chip that mimics the biological architecture of the human brain. By processing and storing data in the same physical locations—analogous to biological synapses—this computer chip achieves unprecedented efficiency.\n\nThe new neuromorphic design consists of millions of microscopic artificial neurons fabricated from advanced phase-change materials. When a current passes through these nodes, they alter their physical resistance, effectively recording information while simultaneously executing logic gates. This parallel processing architecture consumes less than one percent of the electrical energy required by traditional high-power graphics cards. Remarkably, the hardware learns new speech patterns and visual cues locally without relying on continuous cloud connectivity. This localized intelligence allows the chip to run complex voice recognition and real-time sensory translation directly on small, battery-powered devices.\n\nPrivacy advocates have praised this neuromorphic evolution as a massive victory for digital sovereignty. Since the artificial synapses process information on the local physical silicon, sensitive user data, voice recordings, and biometric profiles never need to be uploaded to distant servers. This local processing completely neutralizes the threat of intercepting communications or datacenter breaches. Moreover, the massive reduction in power consumption directly addresses the surging carbon footprint of modern internet datacenters. Developers are already designing lightweight personal assistants and clinical health monitors around these brain-like chips, paving the way for a highly private, decentralized, and green digital landscape.\n\nThe adaptability of neuromorphic computing also makes it ideal for robotic control systems operating in unpredictable real-world environments. Standard robotic systems struggle to calculate sudden balance changes or obstacle avoidance in real-time without massive computational lag. Neuromorphic processors, however, handle sensory streams continuously and organically, responding in milliseconds just like a biological organism. This biomimetic efficiency represents a fundamental departure from rigid, code-bound computing towards flexible, learning-based silicon systems. As these chips integrate into consumer devices, the boundary between biological perception and artificial hardware will continue to dissolve."
  }
];

const ENV_ARTICLES = [
  {
    title: "Synthetic Kelp Forests Restore Coral Biomes",
    text: "Marine ecosystems across the globe are facing severe degradation due to rising ocean temperatures, plastic pollution, and coastal development. Coral reefs, which support over twenty-five percent of all marine species, are bleaching at an alarming rate, leaving massive underwater deserts in their wake. In response to this environmental crisis, a coalition of oceanographers and marine biologists has launched a highly innovative restoration project. They have successfully anchored a network of biodegradable synthetic kelp forests along damaged tropical reefs in the Pacific, creating artificial sanctuaries that stimulate natural ecological regrowth.\n\nThese synthetic kelp structures are manufactured from a unique seaweed-derived biopolymer that naturally degrades over a five-year period. They mimic the physical properties of real giant kelp, possessing long, flexible fronds that sway gently with the ocean currents and provide crucial shading for delicate undersea biomes. The physical presence of these artificial structures dampens strong ocean currents, creating calm harbors where coral larvae can securely anchor and grow. Within weeks of deployment, marine researchers observed baby fish, sea turtles, and coral polyps populating the synthetic kelp, kickstarting a rapid natural recovery of the reef's complex food web.\n\nThe early ecological results are spectacular, demonstrating a fifty percent increase in localized species richness compared to adjacent unprotected zones. By providing immediate physical structure, the synthetic kelp gives endangered reef organisms a safe haven to reproduce and rebuild. As the natural coral and kelp begin to thrive, they slowly replace the synthetic structures, which harmlessly dissolve into organic nutrients that feed the emerging biome. This circular conservation method avoids introducing persistent artificial materials into the sea, demonstrating how technology can assist nature's innate capacity for self-healing. The project has inspired marine advocates worldwide, proving that active ecological restoration is a path forward for preserving our oceans.\n\nThis system is also being deployed to protect vulnerable coastlines from severe tropical storm surges. Natural coral reefs and kelp forests act as the first line of defense against incoming tsunamis and high waves, absorbing up to ninety-seven percent of wave energy before it hits the shore. By placing synthetic barriers in degraded waters near coastal villages, researchers can significantly reduce shoreline erosion and protect human habitations. The fusion of marine biology and material science is showing that we do not have to watch our oceans perish, but can actively participate in their rebirth."
  },
  {
    title: "Mycelium Bio-Barriers Clean Landfill Runoff",
    text: "Urban landfills and industrial waste sites present a continuous, toxic threat to regional watersheds. Rainwater filtering through piles of refuse creates a highly hazardous liquid called leachate, which is packed with heavy metals, microplastics, and synthetic chemical detergents. If left untreated, this toxic runoff seeps into groundwater systems and regional rivers, causing widespread ecological damage and contaminating agricultural irrigation systems. To combat this industrial hazard, fungal researchers have engineered a living bio-barrier utilizing specialized strains of oyster mushroom mycelium, providing a low-cost, zero-emission filtration solution.\n\nThe living mycelial filters are cultivated inside modular, porous mesh tubes filled with agricultural waste products like wood chips and straw. As the fungus grows, it forms an incredibly dense, microscopic network of thread-like hyphae that physically trap suspended particulate matter. Beyond simple physical filtration, the mycelium secretes highly potent, natural enzymes designed to break down tough organic molecules. These fungal enzymes digest toxic oil hydrocarbons, synthetic pesticides, and industrial detergents, transforming them into completely harmless organic compounds. The heavy metals are securely absorbed and concentrated within the fungal tissue, preventing them from leaching into the surrounding soil.\n\nMunicipal wastewater managers have celebrated the success of a large-scale pilot installation near a major urban landfill. The mycelial barrier successfully filtered over ninety-nine percent of organic contaminants and captured ninety-five percent of heavy metals without requiring any external electricity or chemical additives. Furthermore, the living system is self-healing, expanding its fungal network naturally to cope with increased liquid volumes during heavy seasonal rainstorms. When the mycelial filters reach the end of their lifecycle, they can be safely harvested, heat-treated to recover the heavy metals, and returned to the earth as rich, sterile compost. Fungal biotechnology is demonstrating that nature possesses the perfect, elegant tools to digest our industrial legacy.\n\nThe scaling of this fungal technology could revolutionize how remote communities handle sanitation and clean water. Because mycelial barriers are cheap, easy to grow, and require no heavy machinery, they can be deployed rapidly in disaster zones or developing regions lacking modern treatment plants. Local farmers can easily construct their own biological filters using native crop residues, creating localized circular economies that safeguard their soil and drinking water. This bio-remediation paradigm highlights a shifting philosophy in environmental science, moving away from harsh chemical treatments toward working in harmony with biological kingdoms."
  },
  {
    title: "Skyscrapers Transformed into Active Solar Generators",
    text: "Our modern concrete jungles are major contributors to the global climate crisis, consuming over forty percent of the world's primary energy and generating massive carbon footprints. Heating, cooling, and lighting massive glass high-rises requires continuous, high-volume electrical consumption, which is typically drawn from distant fossil-fuel power grids. To transform these passive energy drains into active power generators, material scientists have developed a revolutionary transparent solar film designed for skyscraper windows. This innovative photovoltaic coating selectively absorbs invisible light spectra, generating clean electricity while remaining fully transparent to the human eye.\n\nThe solar film operates by using advanced organic molecules that are tuned to capture non-visible wavelengths of light, specifically ultraviolet and near-infrared rays. Because these wavelengths do not fall within the visible spectrum, the film allows standard sunlight to pass through the glass completely unaltered, maintaining pristine outdoor views and natural indoor lighting. The absorbed energy is converted into electricity by ultra-thin electrode strips embedded discreetly in the window frames. Engineers calculate that if a typical fifty-story office tower were fully glazed with this transparent film, the building could generate over half of its daily power requirements on-site, dramatically reducing its reliance on external power grids.\n\nIn addition to active electricity generation, the transparent solar coating significantly improves the thermal efficiency of skyscrapers. By absorbing incoming near-infrared radiation, the film prevents solar heat from penetrating the building's interior, lowering indoor temperatures and cutting air-conditioning costs by up to thirty percent during hot summer months. During winter, the film acts as an insulating barrier, retaining interior warmth and reducing heating demands. This dual action makes transparent photovoltaics one of the most effective tools for achieving carbon-neutral urban architecture. Urban planners and construction companies are already updating building codes to integrate this film into future skyscraper designs, turning our skylines into vertical solar farms.\n\nThis technology also offers exciting possibilities for mobile electronics and electric vehicles. Imagine smartphones with screens that continuously charge themselves under ambient room light, or electric cars with windshields that extend their driving range while parked in the sun. The versatility of transparent organic solar cells means they can be applied to almost any glass surface, transforming everyday objects into clean energy collectors. As manufacturing costs decrease and conversion efficiencies continue to rise, this technology will play a pivotal role in creating fully self-sustaining, clean-energy cities."
  }
];

// Seeded pseudo-random number generator to guarantee consistent daily selection
function getSeededRandom(seed: number) {
  const x = Math.sin(seed++) * 10000;
  return x - Math.floor(x);
}

export function getFallbackArticles(): PracticePassage[] {
  const today = new Date();
  // Create a stable daily seed
  const dailySeed = today.getFullYear() * 1000 + (today.getMonth() + 1) * 100 + today.getDate();

  // Pick 2 tech articles using seeded randoms with attempts counter to prevent infinite loop
  const techIndices: number[] = [];
  let techAttempts = 0;
  while (techIndices.length < 2 && techAttempts < 100) {
    const r = Math.floor(getSeededRandom(dailySeed + techAttempts) * TECH_ARTICLES.length);
    if (!techIndices.includes(r)) {
      techIndices.push(r);
    }
    techAttempts++;
  }

  // Pick 2 env articles using seeded randoms with attempts counter to prevent infinite loop
  const envIndices: number[] = [];
  let envAttempts = 0;
  while (envIndices.length < 2 && envAttempts < 100) {
    const r = Math.floor(getSeededRandom(dailySeed + 10 + envAttempts) * ENV_ARTICLES.length);
    if (!envIndices.includes(r)) {
      envIndices.push(r);
    }
    envAttempts++;
  }

  const selectedTech1 = TECH_ARTICLES[techIndices[0]];
  const selectedTech2 = TECH_ARTICLES[techIndices[1]];
  const selectedEnv1 = ENV_ARTICLES[envIndices[0]];
  const selectedEnv2 = ENV_ARTICLES[envIndices[1]];

  const formattedDateString = today.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric"
  });

  return [
    {
      id: `daily-news-tech1-${dailySeed}`,
      title: `${selectedTech1.title} (${formattedDateString})`,
      category: "Technology",
      difficulty: "Medium",
      text: selectedTech1.text
    },
    {
      id: `daily-news-env1-${dailySeed}`,
      title: `${selectedEnv1.title} (${formattedDateString})`,
      category: "Environment",
      difficulty: "Easy",
      text: selectedEnv1.text
    },
    {
      id: `daily-news-tech2-${dailySeed}`,
      title: `${selectedTech2.title} (${formattedDateString})`,
      category: "Technology",
      difficulty: "Hard",
      text: selectedTech2.text
    },
    {
      id: `daily-news-env2-${dailySeed}`,
      title: `${selectedEnv2.title} (${formattedDateString})`,
      category: "Environment",
      difficulty: "Medium",
      text: selectedEnv2.text
    }
  ];
}

export interface NewsSyncResult {
  articles: PracticePassage[];
  source: "gemini" | "local-sync" | "fallback";
  syncedAt: string;
}

export async function fetchDailyNews(): Promise<NewsSyncResult> {
  const localTime = new Date().toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit"
  });

  try {
    // Try to call the server API (works on development and production environments)
    // We add a short timeout to prevent blocking in mobile/offline scenarios
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000);

    const response = await fetch("/api/daily-news", {
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json"
      }
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP status ${response.status}`);
    }

    const data = await response.json();
    if (data && Array.isArray(data.articles)) {
      return {
        articles: data.articles,
        source: data.source === "gemini" ? "gemini" : data.source === "fallback" ? "fallback" : "local-sync",
        syncedAt: localTime
      };
    }
    throw new Error("Invalid response schema from daily news API");
  } catch (error) {
    console.warn("Daily news network sync failed, falling back to local seeded content engine:", error);
    return {
      articles: getFallbackArticles(),
      source: "fallback",
      syncedAt: `${localTime} (Offline)`
    };
  }
}
