/* ============================================
   MOCK-DATA.JS — Curated Editorial Fallback Dataset
   Provides realistic multi-category stories and topic coverage
   for zero-config first visits and API error/rate-limit resilience.
   ============================================ */

const CURATED_EDITORIAL_DATA = [
  // Technology
  {
    id: "curated-tech-01",
    title: "Next-Generation Neural Architecture Sets Efficiency Benchmarks for Edge AI Inference",
    description: "Researchers unveil a compact quantized transformer model capable of running multimodal artificial intelligence reasoning locally on laptops and mobile silicon with sub-10ms latency and 40% lower power draw.",
    link: "https://techcrunch.com",
    sourceName: "TechCrunch",
    sourceIcon: null,
    pubDate: new Date(Date.now() - 34 * 60 * 1000).toISOString(),
    imageUrl: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80",
    categories: ["technology"],
    keywords: ["artificial intelligence", "ai", "robotics", "edge"]
  },
  {
    id: "curated-tech-02",
    title: "Semiconductor Foundries Confirm 2nm Gate-All-Around Production Timelines",
    description: "Leading chipmakers report higher-than-projected yields for 2-nanometer semiconductors, setting the stage for cooler data centers and next-year mobile processors.",
    link: "https://arstechnica.com",
    sourceName: "Ars Technica",
    sourceIcon: null,
    pubDate: new Date(Date.now() - 95 * 60 * 1000).toISOString(),
    imageUrl: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80",
    categories: ["technology"],
    keywords: ["semiconductors", "chips", "hardware"]
  },
  {
    id: "curated-tech-03",
    title: "Zero-Trust Cybersecurity Standards Adopted Across Critical Cloud Infrastructure",
    description: "Enterprise security teams accelerate migration to hardware-backed passkeys and automated threat isolation as global cybersecurity frameworks tighten compliance windows.",
    link: "https://theverge.com",
    sourceName: "The Verge",
    sourceIcon: null,
    pubDate: new Date(Date.now() - 165 * 60 * 1000).toISOString(),
    imageUrl: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1200&q=80",
    categories: ["technology"],
    keywords: ["cybersecurity", "security", "cloud"]
  },
  {
    id: "curated-tech-04",
    title: "Open Source Consortium Publishes Provenance Spec for Synthetic Media Verification",
    description: "A coalition of software engineers and newsrooms releases an open cryptographic signing standard designed to verify authentic photography and audio online.",
    link: "https://wired.com",
    sourceName: "Wired",
    sourceIcon: null,
    pubDate: new Date(Date.now() - 250 * 60 * 1000).toISOString(),
    imageUrl: null,
    categories: ["technology"],
    keywords: ["artificial intelligence", "cybersecurity", "open source"]
  },

  // Business
  {
    id: "curated-biz-01",
    title: "Central Banks Signal Steady Policy Path as Global Economy Enters Balanced Growth",
    description: "Monetary policymakers point to cooling services inflation and resilient labor markets across major industrial economies, steadying bond yields and global markets.",
    link: "https://bloomberg.com",
    sourceName: "Bloomberg",
    sourceIcon: null,
    pubDate: new Date(Date.now() - 52 * 60 * 1000).toISOString(),
    imageUrl: "https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?auto=format&fit=crop&w=1200&q=80",
    categories: ["business"],
    keywords: ["global economy", "markets", "finance"]
  },
  {
    id: "curated-biz-02",
    title: "Clean Energy Infrastructure Draws Record Institutional Capital in Q3",
    description: "Long-term pension and infrastructure funds committed $18 billion to grid-scale storage, geothermal plants, and clean energy transmission corridors.",
    link: "https://ft.com",
    sourceName: "Financial Times",
    sourceIcon: null,
    pubDate: new Date(Date.now() - 140 * 60 * 1000).toISOString(),
    imageUrl: "https://images.unsplash.com/photo-1466611653911-95081537e5b7?auto=format&fit=crop&w=1200&q=80",
    categories: ["business"],
    keywords: ["clean energy", "climate", "global economy"]
  },
  {
    id: "curated-biz-03",
    title: "European and Asian Automakers Expand Domestic Electric Vehicles Supply Chains",
    description: "New regional battery assembly hubs aim to cut electric vehicles manufacturing costs by 18% while reducing cross-ocean shipping bottlenecks.",
    link: "https://reuters.com",
    sourceName: "Reuters",
    sourceIcon: null,
    pubDate: new Date(Date.now() - 220 * 60 * 1000).toISOString(),
    imageUrl: "https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=1200&q=80",
    categories: ["business"],
    keywords: ["electric vehicles", "ev", "clean energy", "semiconductors"]
  },
  {
    id: "curated-biz-04",
    title: "Port Logistics Automation Cuts Global Freight Turnaround Times to Five-Year Low",
    description: "Predictive berth scheduling and electrified cargo cranes are smoothing global trade flows and easing inventory carrying costs for manufacturers.",
    link: "https://wsj.com",
    sourceName: "Wall Street Journal",
    sourceIcon: null,
    pubDate: new Date(Date.now() - 320 * 60 * 1000).toISOString(),
    imageUrl: null,
    categories: ["business"],
    keywords: ["global economy", "logistics", "trade"]
  },

  // World
  {
    id: "curated-world-01",
    title: "190 Nations Ratify Binding High Seas Biodiversity Protection Accord",
    description: "Delegates finalize maritime monitoring rules protecting 30% of international ocean waters while establishing shared scientific research corridors.",
    link: "https://bbc.com",
    sourceName: "BBC News",
    sourceIcon: null,
    pubDate: new Date(Date.now() - 68 * 60 * 1000).toISOString(),
    imageUrl: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80",
    categories: ["world"],
    keywords: ["climate", "clean energy", "policy"]
  },
  {
    id: "curated-world-02",
    title: "Trans-Continental High-Speed Rail Corridor Completes Full Electrification",
    description: "Cross-border engineering teams energize 480 kilometers of zero-emission passenger rail, cutting intercity travel times by more than half.",
    link: "https://theguardian.com",
    sourceName: "The Guardian",
    sourceIcon: null,
    pubDate: new Date(Date.now() - 185 * 60 * 1000).toISOString(),
    imageUrl: "https://images.unsplash.com/photo-1474487548417-781cb71495f3?auto=format&fit=crop&w=1200&q=80",
    categories: ["world"],
    keywords: ["clean energy", "infrastructure", "rail"]
  },
  {
    id: "curated-world-03",
    title: "Urban Heat Resilience Plans Expand Tree Canopies Across Twenty Major Cities",
    description: "Municipal planners pair reflective pavement coatings with neighborhood cooling corridors to lower peak summer street temperatures.",
    link: "https://apnews.com",
    sourceName: "Associated Press",
    sourceIcon: null,
    pubDate: new Date(Date.now() - 300 * 60 * 1000).toISOString(),
    imageUrl: "https://images.unsplash.com/photo-1449824913935-59a10b8d2000?auto=format&fit=crop&w=1200&q=80",
    categories: ["world"],
    keywords: ["climate", "cities"]
  },

  // Science
  {
    id: "curated-sci-01",
    title: "Space Exploration Mission Maps Subsurface Ice Reserves Near Lunar South Pole",
    description: "High-resolution orbital radar instruments confirm accessible water-ice deposits in permanently shadowed craters, aiding long-term space exploration planning.",
    link: "https://nature.com",
    sourceName: "Nature",
    sourceIcon: null,
    pubDate: new Date(Date.now() - 80 * 60 * 1000).toISOString(),
    imageUrl: "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&w=1200&q=80",
    categories: ["science"],
    keywords: ["space exploration", "astronomy", "lunar"]
  },
  {
    id: "curated-sci-02",
    title: "Solid-State Battery Chemistry Doubles Range Outlook for Electric Vehicles",
    description: "Materials scientists demonstrate a ceramic electrolyte cell retaining 94% capacity after 2,000 rapid charge cycles, opening a path for lighter electric vehicles.",
    link: "https://scientificamerican.com",
    sourceName: "Scientific American",
    sourceIcon: null,
    pubDate: new Date(Date.now() - 195 * 60 * 1000).toISOString(),
    imageUrl: "https://images.unsplash.com/photo-1513836279014-a89f7a76ae86?auto=format&fit=crop&w=1200&q=80",
    categories: ["science"],
    keywords: ["electric vehicles", "clean energy", "battery"]
  },
  {
    id: "curated-sci-03",
    title: "Deep-Ocean Autonomous Gliders Reveal Carbon Sequestration Currents",
    description: "Autonomous robotic ocean sensors complete an 18-month abyssal drift, refining global climate models with direct measurements of deep-water circulation.",
    link: "https://science.org",
    sourceName: "Science",
    sourceIcon: null,
    pubDate: new Date(Date.now() - 340 * 60 * 1000).toISOString(),
    imageUrl: null,
    categories: ["science"],
    keywords: ["artificial intelligence", "climate", "robotics"]
  },

  // Health
  {
    id: "curated-health-01",
    title: "Phase III Trials Validate Personalized mRNA Therapy Against Cancer Recurrence",
    description: "Multi-center oncology teams report durable progression-free survival gains using individualized neoantigen profiles generated from patient sequencing.",
    link: "https://statnews.com",
    sourceName: "STAT News",
    sourceIcon: null,
    pubDate: new Date(Date.now() - 115 * 60 * 1000).toISOString(),
    imageUrl: "https://images.unsplash.com/photo-1532938911079-1b06ac7ceec7?auto=format&fit=crop&w=1200&q=80",
    categories: ["health"],
    keywords: ["medicine", "biotech", "trials"]
  },
  {
    id: "curated-health-02",
    title: "Wearable Blood-Pressure Calibration Moves Closer to Clinical Approval",
    description: "Cardiology researchers publish longitudinal validation showing optical wrist sensors can track nocturnal hypertension trends without cuff inflation.",
    link: "https://nejm.org",
    sourceName: "NEJM",
    sourceIcon: null,
    pubDate: new Date(Date.now() - 240 * 60 * 1000).toISOString(),
    imageUrl: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1200&q=80",
    categories: ["health"],
    keywords: ["health", "sensors", "artificial intelligence"]
  },
  {
    id: "curated-health-03",
    title: "Hospital Cybersecurity Guidelines Updated to Isolate Connected Infusion Systems",
    description: "New healthcare infrastructure recommendations require segmented clinical networks to keep patient-monitoring hardware resilient against ransomware.",
    link: "https://kffhealthnews.org",
    sourceName: "KFF Health News",
    sourceIcon: null,
    pubDate: new Date(Date.now() - 380 * 60 * 1000).toISOString(),
    imageUrl: null,
    categories: ["health"],
    keywords: ["cybersecurity", "healthcare"]
  },

  // Sports
  {
    id: "curated-sports-01",
    title: "World Athletics Finalizes Biomechanical Footwear Standards for Marathon Season",
    description: "Updated technical guidelines balance carbon-plate midsole innovation with fair-competition benchmarks ahead of major international city marathons.",
    link: "https://espn.com",
    sourceName: "ESPN",
    sourceIcon: null,
    pubDate: new Date(Date.now() - 130 * 60 * 1000).toISOString(),
    imageUrl: "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=1200&q=80",
    categories: ["sports"],
    keywords: ["athletics", "marathon"]
  },
  {
    id: "curated-sports-02",
    title: "All-Electric Touring Championship Unveils Fast-Charge Pit Strategy Format",
    description: "Motorsport organizers introduce 600kW rapid-charging pit stops, showcasing thermal management advances relevant to consumer electric vehicles.",
    link: "https://theathletic.com",
    sourceName: "The Athletic",
    sourceIcon: null,
    pubDate: new Date(Date.now() - 270 * 60 * 1000).toISOString(),
    imageUrl: "https://images.unsplash.com/photo-1541447271487-09612b3f49f7?auto=format&fit=crop&w=1200&q=80",
    categories: ["sports"],
    keywords: ["electric vehicles", "motorsport"]
  },
  {
    id: "curated-sports-03",
    title: "Youth Academies Adopt Optical Tracking to Reduce Non-Contact Training Injuries",
    description: "Sports medicine staff combine workload telemetry with sleep recovery metrics to trim soft-tissue strain rates across collegiate rosters.",
    link: "https://bbc.com/sport",
    sourceName: "BBC Sport",
    sourceIcon: null,
    pubDate: new Date(Date.now() - 420 * 60 * 1000).toISOString(),
    imageUrl: "https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=1200&q=80",
    categories: ["sports"],
    keywords: ["sports", "analytics"]
  },

  // Entertainment
  {
    id: "curated-ent-01",
    title: "Independent Film Festivals Spotlight Spatial Sound and Restored 70mm Classics",
    description: "Programmers pair archival celluloid restorations with immersive acoustic installations as theatrical attendance rebounds among younger filmgoers.",
    link: "https://hollywoodreporter.com",
    sourceName: "Hollywood Reporter",
    sourceIcon: null,
    pubDate: new Date(Date.now() - 150 * 60 * 1000).toISOString(),
    imageUrl: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1200&q=80",
    categories: ["entertainment"],
    keywords: ["cinema", "film", "arts"]
  },
  {
    id: "curated-ent-02",
    title: "Game Studios Lean Into Custom Graphics Silicon for Portable Handheld Releases",
    description: "Developers optimize open-world engines for low-wattage handheld semiconductors, bringing 60fps fidelity to commuter-friendly hardware.",
    link: "https://polygon.com",
    sourceName: "Polygon",
    sourceIcon: null,
    pubDate: new Date(Date.now() - 295 * 60 * 1000).toISOString(),
    imageUrl: "https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=1200&q=80",
    categories: ["entertainment"],
    keywords: ["gaming", "semiconductors", "hardware"]
  },
  {
    id: "curated-ent-03",
    title: "Music Venues Pilot Transparent Ticketing Ledgers to Curb Automated Reselling",
    description: "Independent concert promoters roll out verified face-value transfer exchanges to keep tour passes accessible to regular listeners.",
    link: "https://rollingstone.com",
    sourceName: "Rolling Stone",
    sourceIcon: null,
    pubDate: new Date(Date.now() - 440 * 60 * 1000).toISOString(),
    imageUrl: "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1200&q=80",
    categories: ["entertainment"],
    keywords: ["music", "concerts"]
  }
];

/**
 * Returns filtered curated editorial items matching requested category or search query.
 */
function getCuratedEditorialStories(category = "top", query = "") {
  const list = [...CURATED_EDITORIAL_DATA];

  if (query && query.trim()) {
    const normalized = query.toLowerCase().trim();
    const tokens = normalized.split(/\s+/).filter(t => t.length >= 2);

    return list.filter(item => {
      const haystack = [
        item.title,
        item.description,
        item.sourceName,
        ...(item.categories || []),
        ...(item.keywords || [])
      ]
        .join(" ")
        .toLowerCase();

      if (haystack.includes(normalized)) return true;
      return tokens.length > 0 && tokens.every(token => haystack.includes(token));
    });
  }

  const cat = (category || "top").toLowerCase();
  if (cat === "top" || cat === "all") {
    return list;
  }

  const filtered = list.filter(
    item => item.categories && item.categories.some(c => c.toLowerCase() === cat)
  );

  return filtered.length > 0 ? filtered : list.slice(0, 6);
}
