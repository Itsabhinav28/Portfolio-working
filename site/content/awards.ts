export type Award = {
  /* the word the photo is seen through */
  mask: string;
  rank: string;
  title: string;
  where: string;
  detail: string;
  image: string;
  /* width / height of the photo */
  ratio: number;
  alt: string;
  stat: { label: string; text?: string; prefix?: string; count?: number; suffix?: string };
};

export const awards: Award[] = [
  {
    mask: "BRONZE",
    rank: "Bronze",
    title: "Global Best M-Gov Award, for India",
    where: "2025 · Dubai",
    detail: "AccessWay, honoured by the UAE Vice President at the World Governments Summit.",
    image: "/awards/wgs.jpg",
    ratio: 1.5171,
    alt: "World Governments Summit award ceremony",
    stat: { text: "UAE VP", label: "presented by" },
  },
  {
    mask: "WINNER",
    rank: "Winner",
    title: "Smart India Hackathon",
    where: "2023 · national",
    detail: "Sangrakshan. Deployed by NDRF and the Ministry of Home Affairs.",
    image: "/awards/sih.jpg",
    ratio: 1.8363,
    alt: "Smart India Hackathon winning team",
    stat: { prefix: "₹", count: 24, suffix: "L", label: "government funding" },
  },
  {
    mask: "TOP 3",
    rank: "Top 3",
    title: "Scale +91 Hackathon",
    where: "2024 · Fintech Festival India",
    detail: "CRYPTXCHANGE.",
    image: "/awards/fintech.jpg",
    ratio: 2.1258,
    alt: "Scale +91 hackathon at the Fintech Festival",
    stat: { count: 5000, suffix: "+", label: "teams competed" },
  },
  {
    mask: "RUNNER-UP",
    rank: "Runner-Up",
    title: "Hack4Purpose",
    where: "2024 · IIT Delhi",
    detail: "Heal-o-Verse, VR healthcare consultations.",
    image: "/awards/iitd24.jpg",
    ratio: 1.0714,
    alt: "Hack4Purpose at IIT Delhi",
    stat: { count: 600, suffix: "+", label: "teams competed" },
  },
  {
    mask: "1ST PRIZE",
    rank: "1st Prize",
    title: "HackBMU",
    where: "2025 · BML Munjal University",
    detail: "Pathshala, an XR learning platform for inclusive education.",
    image: "/awards/hackbmu.jpg",
    ratio: 1.5605,
    alt: "HackBMU 2025 winning team",
    stat: { count: 500, suffix: "+", label: "teams competed" },
  },
];

/* The scrolling strip under the featured awards. */
export const moreWins = [
  "Haryana Police Hackathon · Top 10",
  "BITBOX 4.0 · Best Freshers Team",
  "SIH IDE Bootcamp · Top Performer",
  "FISHTANK · Runner-Up",
  ...awards.map((a) => `${a.title.replace(", for India", "")} · ${a.rank}`),
];
