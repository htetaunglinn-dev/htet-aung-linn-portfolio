export interface Job {
  company: string;
  companyUrl: string;
  logo: string;
  position: string;
  period: string;
  location: string;
  /** One line for the collapsed row. */
  summary: string;
  description: string;
  achievements: string[];
  techStack: string[];
}

export const WORK: Job[] = [
  {
    company: "Famoulee",
    companyUrl: "https://famoulee.com/en",
    logo: "https://res.cloudinary.com/htetaunglinn-dev/image/upload/w_1000,ar_1:1,c_fill,g_auto,e_art:hokusai/v1781797863/Portfolio%20Next%20JS%202025/logo/dw5vu0pxyrekdk2c5ftm.svg",
    position: "Software Engineer",
    period: "March 2026 - Present",
    location: "Remote, Germany",
    summary: "Encrypted chat, video streaming and calls for a private family platform",
    description:
      "Building Famoulee, a multilingual family-relationship platform for preserving memories and connecting loved ones, shipping production features across the Next.js web app, Node.js API, and Flutter mobile app.",
    achievements: [
      "Engineered end-to-end encrypted (E2EE) chat with passwordless device approval and confidential self-deleting messages, keeping private family conversations secure across web and mobile",
      "Implemented HLS video streaming with server-side transcoding, delivering smooth playback of multi-page video documents on web, iOS, and Android",
      "Built real-time calls and live presence with LiveKit and Socket.io, and integrated Paddle and Apple in-app subscription billing ahead of the production launch",
    ],
    techStack: [
      "Next.js",
      "React",
      "TypeScript",
      "Tailwind CSS",
      "Redux Toolkit",
      "Node.js",
      "Express",
      "PostgreSQL",
      "Flutter",
      "E2EE",
      "HLS",
      "LiveKit",
      "Socket.io",
      "Firebase",
      "Paddle",
      "StoreKit",
    ],
  },
  {
    company: "GoFive",
    companyUrl: "https://www.gofive.co.th/",
    logo: "https://res.cloudinary.com/htetaunglinn-dev/image/upload/v1739081714/Portfolio%20Next%20JS%202025/logo/3.png",
    position: "Software Engineer",
    period: "January 2024 - February 2026",
    location: "Bangkok, Thailand",
    summary: "Led an enterprise CRM from concept to production",
    description:
      "Led end-to-end development of an enterprise CRM platform on a microservices architecture, from concept to production deployment, alongside the company's custom component library, design system, and CRM tools such as an email template builder and web page creator.",
    achievements: [
      "Led end-to-end development of enterprise CRM on microservices, collaborating directly with stakeholders and delivering 15% performance gains through strategic optimization",
      "Designed the company's custom component library and design system, and delivered an email template builder and web page creator that let teams publish marketing content without code",
      "Mentored 3 junior developers on Angular and TypeScript best practices, accelerating team velocity by 25%, and engineered memory optimizations reducing overhead by 30%",
    ],
    techStack: [
      "Angular",
      "Rxjs",
      "TypeScript",
      "Microservices",
      "Design System",
      "Storybook",
      "Tailwind CSS",
      "SCSS",
      "AWS",
      "Git",
    ],
  },
  {
    company: "ThitsaWorks",
    companyUrl: "https://www.thitsaworks.com/",
    logo: "https://res.cloudinary.com/htetaunglinn-dev/image/upload/v1739081714/Portfolio%20Next%20JS%202025/logo/2.png",
    position: "Software Engineer",
    period: "June 2023 - January 2024",
    location: "Remote, Singapore",
    summary: "Digital wallet and financial portals",
    description:
      "Delivered high-impact fintech solutions including digital wallet and financial portals. Led cross-functional teams to build secure, scalable applications while optimizing APIs and establishing development best practices across the organization.",
    achievements: [
      "Led cross-functional team to launch Thitsa Wallet digital platform on schedule, delivering secure financial transfer capabilities and 30% user engagement boost",
      "Optimized RESTful APIs achieving 20% faster response times while designing intuitive React interfaces that improved user experience by 25%",
      "Established comprehensive documentation and development best practices, reducing onboarding time by 40% and enhancing team collaboration",
    ],
    techStack: [
      "React",
      "Node.js",
      "Express",
      "MongoDB",
      "PostgreSQL",
      "Docker",
      "REST APIs",
      "Git",
    ],
  },
  {
    company: "Smilax Global",
    companyUrl: "https://smilaxglobal.com/",
    logo: "https://res.cloudinary.com/htetaunglinn-dev/image/upload/v1739081714/Portfolio%20Next%20JS%202025/logo/1.png",
    position: "Mid Frontend Developer",
    period: "June 2022 - January 2023",
    location: "Yangon, Myanmar",
    summary: "Access management and tracking software",
    description:
      "Built enterprise-grade access management software and tracking solutions for multiple clients. Focused on pixel-perfect UI implementation, performance optimization, and security-first architecture while delivering comprehensive documentation and SOC 2 compliance.",
    achievements: [
      "Delivered pixel-perfect React UIs with 98% design accuracy and optimized component architecture, reducing bundle size by 50% and improving load times by 45%",
      "Built Access Management Software deployed across 3 enterprise clients, integrating Google Maps API and QR tracking to reduce manual monitoring by 40%",
      "Implemented JWT authentication and security middleware ensuring SOC 2 compliance while decreasing vulnerability risks by 15%",
    ],
    techStack: [
      "React",
      "JavaScript",
      "Tailwind CSS",
      "REST APIs",
      "JWT",
      "Google Maps API",
      "Material UI",
    ],
  },
];
