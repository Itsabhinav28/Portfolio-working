/* Extra facts the AI guide knows but the page does not show.
   Sources: the latest resume, the cover letter and the previous site's data.
   Everything here can be said to a visitor, so keep private details (phone number, pay, marks sheets) out.
   To teach the guide something new, add a line to the right list. */

export const education = {
  school: "Maharaja Agrasen Institute of Technology (MAIT), GGSIPU, Delhi",
  degree: "B.Tech in Computer Science Engineering, specialization in Artificial Intelligence",
  dates: "Sep 2023 – Jun 2027",
  cgpa: "8.8/10",
  /* four-year degree: first year 2023-24, final (fourth) year 2026-27 */
  note: "Four-year degree. His final year is the 2026-27 academic year; he graduates in June 2027.",
};

export const headline =
  "Software engineer who has delivered 20+ real-world platforms, 6 of them nationally or internationally recognised, with 30+ open-source contributions, 10+ hackathon wins and ₹27L+ total funding impact (₹24L of it government funding for Sangrakshan after Smart India Hackathon 2023).";

/* resume skills, including languages and fundamentals the site's skill planets do not list */
export const resumeSkills: Record<string, string> = {
  Languages: "C++, Python, Java, JavaScript, TypeScript, Dart, C#, Solidity",
  "Core CS": "Data Structures and Algorithms, OOP, Operating Systems basics, DBMS, RESTful design",
  Backend: "Java (Spring Boot), Node.js, Express.js, Flask, Django, REST APIs",
  Databases: "MongoDB, PostgreSQL, Firebase",
  "Systems and tools": "Git, Linux, Docker, Nginx, IntelliJ, Figma, Blender",
  "AI/ML": "Model pipelines, NLP, TensorFlow, HuggingFace, LangChain, LlamaIndex, Gemini API, OpenAI API, Pinecone, Streamlit",
  "XR and graphics": "Unity (C#), Unreal Engine (C++), OpenXR, ARCore, MediaPipe, Spark AR, WebGL",
  Frontend: "React.js, Next.js, Flutter, HTML/CSS",
  Blockchain: "Solidity smart contracts, Web3.js, Hardhat, IPFS",
};

/* more depth on each role than the experience section shows; key = company name in experience.ts */
export const roleDetails: Record<string, string[]> = {
  Aspora: [
    "Aspora was formerly called Vance. It is a Y Combinator W22 fintech for cross-border remittance.",
    "Works on Java (Spring Boot) microservices: idempotent transaction-lifecycle APIs, payout-partner integrations, webhook retry and reconciliation.",
    "The platform serves 800K+ users and $4B+ annual volume across 4 corridors.",
  ],
  Vithopia: [
    "Abhinav founded Vithopia in 2025. It is an AI-powered digital ecosystem and automation platform, run as a product engineering agency based in Delhi.",
    "Services: AI agents and machine learning, website development, mobile app development, cloud infrastructure and backend, SEO and optimisation.",
    "Client work shown on its site: CodeSpirit (event and hackathon management SaaS), MicroKahani (short-form storytelling video platform with creator monetisation), ExpertKaro (real-time expert consultation platform). It also lists AccessWay and BUDY, a 3D AI study avatar.",
    "Typical stack: React, Next.js, React Native, Node.js, MongoDB, Redis, Azure, Razorpay.",
    "Website: https://www.vithopia.com/",
  ],
  NDRF: [
    "Led Sangrakshan with the NDRF 8th Battalion under a formal MoU with the Ministry of Home Affairs.",
    "Architected real-time multiplayer drills, posture tracking and AI-assisted guidance; focused on stability, latency and realistic scenarios.",
    "Deployed across NDRF units to train 1,000+ personnel over a 6+ month engagement.",
  ],
  "Persistent Systems": [
    "Mentored agentic-AI project: autonomous agents with contextual decision-making.",
    "Built agent workflows in Python with LangChain, OpenAI API, LlamaIndex and Pinecone for memory; Flask backend, Streamlit interface, Docker deployment.",
    "Implemented task routing, state persistence and workflow optimisation, cutting manual intervention by 70%.",
  ],
  ONDC: [
    "Built an ONDC Retail Protocol-compliant adaptor that connects WooCommerce sellers to the Open Network for Digital Commerce.",
    "API translation layer for catalog sync, order lifecycle and post-fulfilment; seller admin dashboard with real-time tracking.",
    "Stack: React.js, Node.js/Express, Django (Python), PostgreSQL, MongoDB, OAuth, Jest, Docker.",
    "Scaled sync to 1,000+ SKUs and cut seller onboarding time by 35%. Published as open source.",
  ],
  "XR-VERSE": [
    "Founding member of an AR/VR services startup building custom metaverse environments for businesses.",
    "Pitched AR/VR solutions to 50+ clients and secured partnerships. Runner-up at the FISHTANK Pitchathon.",
    "Stack: Unity, Unreal, Web3.js, Solidity, Flutter, MERN.",
    "Website: https://xr-verse.vercel.app/",
  ],
};

/* more depth on the six featured projects; key = slug in projects.ts */
export const projectDetails: Record<string, { stack: string; features: string[]; link?: string }> = {
  sangrakshan: {
    stack: "Unity, Unreal Engine (C++), MediaPipe, Django (Python), ChatGPT API, Blender, MERN",
    features: [
      "Multiplayer first-person and third-person VR drills with voice and video",
      "Spatial AR visualisations of hazards and an AR equipment model",
      "MediaPipe posture analysis with real-time feedback",
      "AI chatbot support and dual analytics dashboards (app and web)",
    ],
    link: "https://github.com/SagarTeotia1/NDRF-DEMO-SANGRAKSHAN",
  },
  accessway: {
    stack: "Flask (Python), ARCore, Unity (C#), Flutter (Dart), MongoDB, Firebase, Blender",
    features: [
      "Indoor and outdoor AR routing with live accessibility information",
      "AI voice guidance for visually impaired users",
      "Crowdsourced accessibility reviews with a data-validation pipeline",
      "Accessibility certifications and ratings for businesses",
      "Optional smart-glasses companion for hands-free obstacle detection, with bone-conduction audio and haptic alerts",
      "Entered in Microsoft Imagine Cup 2026, built on Microsoft Azure AI services",
    ],
    link: "https://www.accessway.xyz/ (website); demo video https://www.youtube.com/watch?v=4eZ0nuKH_H0",
  },
  cryptxchange: {
    stack: "MERN, Solidity, Web3.js, Node.js, MongoDB, IPFS, TensorFlow, biometric AI, Voiceflow",
    features: [
      "Multi-chain swaps with AI fraud and threat detection (TensorFlow)",
      "Biometric authentication",
      "Crypto Academy with gamified learning",
      "Real-time expense visualisation and portfolio tracking",
    ],
    link: "https://github.com/Itsabhinav28/CRYPTXCHANGE",
  },
  herbalreet: {
    stack: "Unity, Blender, MERN, Gemini LLM, Spark AR",
    features: [
      "AR visualisation to identify medicinal plants",
      "Yoga sessions with real-time posture feedback",
      "AI-guided botany lessons and gamified wellness certifications",
    ],
    link: "https://github.com/SagarTeotia1/demo-reet",
  },
  envirobot: {
    stack: "Flutter, TensorFlow, Flask (Python), Unity, GPT-3",
    features: [
      "Carbon-footprint tracking with personalised recommendations",
      "Community sustainability challenges and learning modules",
      "Natural-language guidance on eco-friendly habits",
    ],
    link: "https://www.youtube.com/watch?v=cw-wSKh8j0U",
  },
  logigreen: {
    stack: "React Native, MERN, TensorFlow, ARCore, Solidity",
    features: [
      "AI route optimisation for fuel efficiency and lower emissions",
      "AR-guided eco-friendly packaging simulations",
      "Real-time carbon-footprint reporting and sustainability certifications",
    ],
    link: "https://www.youtube.com/watch?v=EEmv-fYzNZU",
  },
};

/* projects that are not among the six featured on the page */
export const otherProjects: { name: string; what: string; stack?: string; result?: string }[] = [
  {
    name: "WooCommerce ONDC Adaptor",
    what: "Full-stack open-source adaptor that bridges WooCommerce sellers to the decentralised ONDC network: API translation layer, real-time order tracking, admin dashboard.",
    stack: "React.js, Node.js, Express.js, Django (Python), PostgreSQL, MongoDB, OAuth, Jest",
    result: "Built during the ONDC internship; 1,000+ SKU sync, onboarding time down 35%.",
  },
  { name: "Heal-o-Verse", what: "Virtual-appointment metaverse for VR healthcare consultations.", result: "1st Runner-Up at Hack4Purpose 2024, IIT Delhi, out of 600+ teams." },
  { name: "Pathshala", what: "XR learning platform for inclusive education.", result: "1st Prize at HackBMU 2025, out of 500+ teams." },
  { name: "Nav Yuva Chetna", what: "AR/VR platform against drug abuse.", result: "Top 10 at the Haryana Police Hackathon 2024." },
  { name: "XR Labs", what: "Metaverse for disaster-management training.", result: "Top-performing idea at the SIH IDE Bootcamp 2024; startup registered with the Wadhwani Foundation." },
  { name: "Agentic AI orchestration framework", what: "Multi-agent workflow system built at Persistent Systems.", stack: "Python, LangChain, LlamaIndex, OpenAI API, Pinecone, Flask, Streamlit, Docker" },
];

/* context on the award list the page shows only briefly */
export const awardNotes = [
  "Global Best M-Gov Award 2025: Bronze for India, for AccessWay, presented by the UAE Vice President at the World Governments Summit in Dubai.",
  "Smart India Hackathon 2023: winner with Sangrakshan; ₹24L government funding; adopted by the NDRF 8th Battalion and the Ministry of Home Affairs.",
  "Scale +91 Hackathon, Fintech Festival India 2024: Top 3 among 5,000+ teams, with CRYPTXCHANGE.",
  "Hack4Purpose 2024 at IIT Delhi: 1st Runner-Up out of 600+ teams, with Heal-o-Verse.",
  "HackBMU 2025: 1st Prize out of 500+ teams, with Pathshala.",
  "BITBOX 4.0 at JIIT: Best All-Freshers Team.",
];

/* things visitors often get wrong; the guide uses these to answer precisely */
export const clarifications = [
  "All his industry roles so far are internships or project roles held while studying full time; he has not yet held a full-time job.",
  "His hackathon wins and projects were team efforts. He led Sangrakshan. The profile does not record team sizes or teammates' names.",
  "XR-VERSE is a startup he co-founded as a student and has continued alongside his internships.",
  "He has not worked at Google, Amazon, Meta, Apple, Microsoft or any other big-tech company.",
];

export const leadership = [
  "Business Development Head, Startup Sphere (MAIT): advised 15+ startups and led events with 500+ participants.",
  "Technical Head, AIvolutions (MAIT): ran workshops on the metaverse, Unity and blockchain for 200+ students and led the society's tech initiatives.",
];

/* how he describes himself, paraphrased from his cover letter */
export const approach = [
  "Likes messy, real-world problems and building things that hold up in real environments, not demos.",
  "Hackathons taught him to prototype fast, stay calm under pressure and get working software in front of people.",
  "Has had end-to-end ownership across AI workflow automation (Persistent), national digital infrastructure (ONDC) and high-throughput fintech systems (Aspora).",
  "Mentors students and helps run technical and entrepreneurship communities at MAIT.",
  "Looking for software engineering roles where he can take real ownership and learn from engineers who care about craft.",
];
