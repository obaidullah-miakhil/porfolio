import {
  supervisedStudentProjects,
  SUPERVISED_PROJECTS_TOTAL_COUNT,
  STUDENTS_TAUGHT_COUNT,
} from './supervisedProjects';

export type PublicationStatus = 'published' | 'review' | 'preparation';

export interface PublicationItem {
  id: string;
  title: string;
  authors: string[];
  year: string;
  venue: string;
  status: PublicationStatus;
  volume?: string;
  articleNumber?: string;
  publishedDate?: string;
  receivedDate?: string;
  acceptedDate?: string;
  funding?: string;
  doi?: string;
  url?: string;
  badges?: string[];
  summary?: string;
  keywords?: string[];
  bibtex?: string;
}

export interface ResearchProjectItem {
  id: string;
  title: string;
  period: string;
  description: string;
  supervisor?: string;
  metricsOrMethods: string[];
}

export interface ExperienceItem {
  id: string;
  role: string;
  organisation: string;
  location: string;
  dates: string;
  points: string[];
}

export interface EducationItem {
  id: 'ms-ai' | 'bs-cs' | 'high-school';
  degree: string;
  institution: string;
  location: string;
  dates: string;
  gpa?: string;
  credits?: string;
  thesis?: string;
  supervisor?: string;
  coursework?: string;
  notes?: string;
}

export interface AwardItem {
  year: string;
  title: string;
  organisation: string;
  description: string;
}

export interface TalkItem {
  id: string;
  title: string;
  venue: string;
  date: string;
  url?: string;
}

export interface CertificationItem {
  title: string;
  issuer: string;
  year: string;
  url?: string;
}

export interface SkillGroup {
  categoryKey: string;
  categoryLabel: string;
  items: string[];
}

export interface GitHubProjectItem {
  slug: string;
  repoName: string;
  title: string;
  date?: string;
  description: string;
  language: string;
  url: string;
  starsFallback: number;
}

export interface WebsiteProjectItem {
  slug: string;
  name: string;
  url: string;
  displayDomain: string;
  role: string;
  /** A real capture of the site. Leave out rather than show a stand-in. */
  desktopImage?: string;
}

/**
 * Single source of truth for facts about Obaidullah. It follows the academic CV
 * in public/cv; update both together. Where the CV and LinkedIn disagree, the
 * CV wins.
 */
export const profile = {
  name: 'Obaidullah Miakhil',
  givenName: 'Obaidullah',
  familyName: 'Miakhil',
  nativeScript: {
    ps: 'عبیدالله میاخیل',
    fa: 'عبیدالله میاخیل',
    ur: 'عبیداللہ میاخیل',
  },
  roleLine: 'AI Engineer & Machine Learning Researcher',
  location: 'Haripur, Pakistan',
  emailPrimary: 'obaidullah.miakhil.khan@gmail.com',
  emailAcademic: 'obaidullah.miakhil@paf-iast.edu.pk',
  whatsappUrl:
    'https://wa.me/923189175285?text=Hi%20Obaidullah%2C%20I%20found%20your%20portfolio%20and%20would%20like%20to%20connect.',
  githubUrl: 'https://github.com/obaidullah-miakhil',
  githubHandle: 'github.com/obaidullah-miakhil',
  githubOwner: 'obaidullah-miakhil',
  linkedinUrl: 'https://www.linkedin.com/in/obaidullah-miakhil-b28a16248/',
  huggingfaceUrl: 'https://huggingface.co/Obaidullahmiakhil',
  scholarUrl:
    'https://scholar.google.com/citations?user=JVFkpVgAAAAJ&hl=en&oi=ao',
  researchgateUrl: 'https://www.researchgate.net/profile/Obaidullah-Miakhil',
  // Optional: links that use it stay hidden while it is empty
  orcidUrl: '',
  domain: 'https://obaidullah.online',
  // Optional: overridden by NEXT_PUBLIC_GSC_VERIFICATION
  gscToken: '',
  profilePhoto: '/images/obaidullah-miakhil.jpg',
  academicCvPath: '/cv/Obaidullah-Miakhil-Academic-CV.pdf',
  resumePath: '/cv/Obaidullah-Miakhil-Resume.pdf',

  nameVariants: [
    'Obaidullah Miakhil Khan',
    'Obaid Ullah Miakhil',
    'Ubaidullah Miakhil',
    'Ubaid Ullah Miakhil',
    'Obaidullah Myakhail',
    'Obaidullah Miakhel',
    'Obaidullah Miakheil',
    'Obaidullah Mia Khil',
    'Obaidullah Miyakhil',
    'Obaidullah Mayakhil',
    'Ubaidullah Mayakhel',
    'Obaidulla Miakhil',
    'O. Miakhil',
    'عبیدالله میاخیل',
    'عبیداللہ میاخیل',
  ],

  researchInterests: [
    'Trustworthy and reliable machine learning',
    'Uncertainty quantification, calibration and conformal prediction',
    'Robustness and generalization under distribution shift',
    'Computer vision and medical image analysis',
    'Representation, multimodal and foundation models',
    'Sequence and time-series modeling',
    'Large language models and AI agents',
    'Rigorous, reproducible evaluation',
  ],

  publications: [
    {
      id: 'frontiers-2026-claim-denial',
      title:
        'A machine learning framework for predicting healthcare insurance claim denials',
      authors: [
        'Jadoon MM',
        'Miakhil O',
        'Chakari NR',
        'Qureshi MB',
        'Ullah I',
        'Ahmed Haider S',
        'Ur Rehman M',
      ],
      year: '2026',
      venue: 'Frontiers in Health Services',
      volume: '6',
      articleNumber: '1927175',
      publishedDate: '14 Oct 2026',
      receivedDate: '3 Jul 2026',
      acceptedDate: '28 Sep 2026',
      funding: 'Funded by EPSRC IAA project SISSTEM',
      doi: '10.3389/frhs.2026.1927175',
      url: 'https://www.frontiersin.org/articles/10.3389/frhs.2026.1927175',
      status: 'published',
      badges: ['Peer-reviewed', 'Q1 · SJR 2025', 'Open access'],
      summary:
        'A two-stage system that first flags insurance claim lines likely to be denied (Random Forest over 26 features) and then suggests the most likely denial reason code, alongside a rule-based pre-submission scrubber. Evaluated on 678,881 professional claim lines from a U.S. payer (2017–2024) with a temporal, claim-grouped held-out split: PR-AUC 0.777 against a no-skill baseline of 0.330, ROC-AUC 0.865, with SHAP-based explanations.',
      keywords: [
        'claim denial prediction',
        'class imbalance',
        'random forest',
        'explainable AI',
        'health insurance claims',
        'revenue cycle management',
      ],
      bibtex: `@article{jadoon2026claimdenial,
  title   = {A machine learning framework for predicting healthcare insurance claim denials},
  author  = {Jadoon, Muhammad Mohsin and Miakhil, Obaidullah and Chakari, Noor Rahman and Qureshi, Muhammad Bilal and Ullah, Ihsan and Ahmed Haider, Sami and Ur Rehman, Masood},
  journal = {Frontiers in Health Services},
  volume  = {6},
  pages   = {1927175},
  year    = {2026},
  doi     = {10.3389/frhs.2026.1927175}
}`,
    },
    {
      id: 'blank-frames-2026',
      title:
        'Silent Blank Frames and Patient Clustering in Weakly Supervised Intracranial Hemorrhage Detection on CT',
      authors: ['Miakhil O'],
      year: '2026',
      venue: 'International journal',
      status: 'review',
    },
    {
      id: 'selective-refusal-2026',
      title:
        'Sequence-Aware Multi-Label Categorization of Intracranial Hemorrhage with Calibrated Predictive Uncertainty and Selective Refusal',
      authors: ['Miakhil O'],
      year: '2026',
      venue: 'International journal',
      status: 'review',
    },
    {
      id: 'benchmark-symmetry-2026',
      title:
        'Benchmark Symmetry in Deep Learning for Financial Return Forecasting: Evidence from Eight Equity Indices',
      authors: ['Miakhil O'],
      year: '2026',
      venue: 'International journal',
      status: 'review',
    },
    {
      id: 'xai-ich-review-2026',
      title:
        'Explainable Artificial Intelligence for Intracranial Hemorrhage on Head CT: A Systematic Review and Evidence Map of Explanation Quality, Validation, and Clinical Utility',
      authors: ['Miakhil O', 'Ullah H', 'Ali A'],
      year: '2026',
      venue: 'Manuscript',
      status: 'preparation',
    },
    {
      id: 'kneesam2-2026',
      title:
        'KneeSAM2: Anatomy-Guided Detection of Knee MRI Abnormalities With a Low-Rank-Adapted Segment Anything Model 2',
      authors: ['Niazi O', 'Miakhil O', 'Shaheen S', 'Ali A'],
      year: '2026',
      venue: 'Manuscript',
      status: 'preparation',
    },
    {
      id: 'mri-ct-registration-2026',
      title:
        'Down-Weighting Registration Disagreement in MRI-to-CT Synthesis: A Controlled Study of Robustness to the Registration Convention on SynthRAD2025',
      authors: ['Ullah H', 'Ahmad G', 'Rehman A', 'Miakhil O', 'Ali A'],
      year: '2026',
      venue: 'Manuscript',
      status: 'preparation',
    },
  ] as PublicationItem[],

  researchProjects: [
    {
      id: 'ich-detection',
      title: 'Finding brain bleeds, and knowing when to refuse (MS thesis)',
      period: '2025–present',
      description:
        'Weakly supervised detection and subtyping of intracranial hemorrhage on head CT, learned from scan-level labels only. An EfficientNet slice encoder feeds a bidirectional LSTM that reads the scan as a sequence. Monte Carlo Dropout drives a refusal rule that sends uncertain scans to a radiologist, Grad-CAM++ localisation is scored on BHX, and a data audit caught silent blank frames.',
      supervisor: 'Dr. Muhammad Mohsin Khan Jadoon',
      metricsOrMethods: [
        'AUROC 0.983',
        '752,802 CT slices',
        'External validation: CQ500, CT-ICH',
      ],
    },
    {
      id: 'benchmark-symmetry',
      title: 'Fair benchmarks for deep learning forecasters',
      period: '2025–2026',
      description:
        'Evaluates deep learning return-forecasting models across eight equity indices under a symmetric benchmark design, so a model only wins when the comparison is fair.',
      metricsOrMethods: [
        'Eight equity indices',
        'Symmetric benchmarks',
        'First-author paper under review',
      ],
    },
    {
      id: 'claim-denial-bs-thesis',
      title: 'Predicting insurance claim denials (BS final year project)',
      period: '2024–2026',
      description:
        'Built with Cube Healthcare (USA): a denial-prediction model and a rule-based claim scrubber that catches problems before submission. Became the published Frontiers in Health Services paper.',
      metricsOrMethods: [
        '678,881 U.S. claim lines',
        'PR-AUC 0.777 · ROC-AUC 0.865',
        'Rule-based claim scrubber',
      ],
    },
    {
      id: 'federated-gleason',
      title: 'Federated learning for Gleason grade classification',
      period: '2024',
      description:
        'EfficientNet-B0 with FedProx on the PANDA prostate dataset, trained on Kaggle T4×2, checkpoints on Hugging Face.',
      metricsOrMethods: [
        'EfficientNet-B0 + FedProx',
        'PANDA prostate dataset',
        'Hugging Face checkpoints',
      ],
    },
  ] as ResearchProjectItem[],

  experience: [
    {
      id: 'spcai-research-engineer',
      role: 'Research Engineer',
      organisation: 'Sino-Pak Center for Artificial Intelligence (SPCAI), PAF-IAST',
      location: 'Haripur, Pakistan',
      dates: 'Jul 2025 – present',
      points: [
        'Weakly supervised intracranial hemorrhage detection and subtyping on head CT (752,802 RSNA slices): AUROC 0.983, external validation on CQ500 and CT-ICH, and a blank-frame data-fault audit.',
        'Monte Carlo Dropout uncertainty with a selective-refusal rule that routes uncertain scans to a radiologist, and Grad-CAM++ heatmaps for localisation.',
      ],
    },
    {
      id: 'pafiast-lab-engineer',
      role: 'Lab Engineer',
      organisation: 'School of Computing Sciences, PAF-IAST',
      location: 'Haripur, Pakistan',
      dates: 'Jul 2025 – present',
      points: [
        'Teaches undergraduate labs in Artificial Intelligence, Data Structures and Algorithms, Object-Oriented Programming and ICT, for four consecutive semesters and 800+ students.',
        'Supervised 250+ student projects, coaching teams in debugging, clean code and shipping what they build.',
      ],
    },
    {
      id: 'kpitb-bi-trainer',
      role: 'Professional BI Trainer',
      organisation: 'Khyber Pakhtunkhwa Information Technology Board (KPITB)',
      location: 'Haripur, Pakistan',
      dates: 'Jun 2026 – Sep 2026',
      points: [
        'Delivered a 144-hour Power BI and business intelligence workshop to 50+ graduates, 80% hands-on.',
      ],
    },
    {
      id: 'spcai-apprentice-llm',
      role: 'Apprentice, LLM Chatbot',
      organisation: 'SPCAI, PAF-IAST',
      location: 'Haripur, Pakistan',
      dates: 'Jun 2025 – Aug 2025',
      points: [
        'Built an LLM-based chatbot that guides applicants through the university admission process.',
      ],
    },
    {
      id: 'pafiast-ta',
      role: 'Teaching Assistant',
      organisation: 'PAF-IAST',
      location: 'Haripur, Pakistan',
      dates: 'Jan 2025 – Jun 2025',
      points: [
        'Supported Project Management and Project Management Tools: grading, quizzes and course materials.',
      ],
    },
    {
      id: 'insafdaar-genai-intern',
      role: 'Generative AI Intern',
      organisation: 'Insafdaar',
      location: 'Abbottabad, Pakistan',
      dates: 'Jul 2024 – Sep 2024',
      points: [
        'Built generative AI solutions for legal-domain questions in a team of AI interns.',
      ],
    },
    {
      id: 'cube-healthcare-intern',
      role: 'AI Research Intern',
      organisation: 'Cube Healthcare',
      location: 'Michigan, USA (remote)',
      dates: 'Jun 2024 – Aug 2024',
      points: [
        'Built an insurance claim-denial prediction model and a rule-based claim scrubber, and integrated them with claim-management workflows. Became the BS final year project and a Q1 publication.',
      ],
    },
    {
      id: 'byteedge-intern',
      role: 'Software Developer Intern',
      organisation: 'ByteEdge Software Solutions',
      location: 'Jalalabad, Afghanistan',
      dates: 'Jul 2024 – Aug 2024',
      points: ['Hospital management system in ASP.NET.'],
    },
    {
      id: 'pafiast-software-cell-intern',
      role: 'Software Application Developer Intern',
      organisation: 'PAF-IAST Software Cell',
      location: 'Haripur, Pakistan',
      dates: 'Jul 2023 – Aug 2023',
      points: [
        'Windows LMS features with SQL Server; CMS modules in ASP.NET.',
      ],
    },
    {
      id: 'pafiast-cms-intern',
      role: 'CMS Developer Intern',
      organisation: 'PAF-IAST',
      location: 'Haripur, Pakistan',
      dates: 'Apr 2022 – Jun 2022',
      points: ["Customised the university's Moodle CMS."],
    },
    {
      id: 'capital-import-export',
      role: 'Website Manager, then Project Manager',
      organisation: 'Capital Import Export',
      location: 'United States (remote)',
      dates: 'Jan 2022 – present',
      points: [
        "Built and maintained the company's website with monthly performance reports; since 2023, coordinates its export, e-commerce (Fulfillment by Amazon) and charity projects.",
      ],
    },
    {
      id: 'omar-esl-instructor',
      role: 'English Language Instructor',
      organisation: 'Omar Educational Centre',
      location: 'Jalalabad, Afghanistan',
      dates: 'Aug 2019 – May 2020',
      points: ['Taught English as a second language.'],
    },
  ] as ExperienceItem[],

  teachingAndService: [
    'Lab Engineer, PAF-IAST, 2025–present: labs in AI, Data Structures and Algorithms, OOP and ICT for 800+ students; 250+ projects supervised',
    'Professional BI Trainer, KPITB, 2026: 144 hours, 50+ graduates',
    'Teaching Assistant, PAF-IAST, 2025',
    'Student Mentor, PAF-IAST Software Cell, 2023–present',
    'University representative, AI Conference & Expo, PAF-IAST, 2024–present',
    'English Language Instructor, Omar Educational Centre, Jalalabad, 2019–2020',
  ],

  education: [
    {
      id: 'ms-ai',
      degree: 'M.S. Artificial Intelligence',
      institution:
        'PAF-IAST (Pak-Austria Fachhochschule: Institute of Applied Sciences and Technology)',
      location: 'Haripur, Pakistan',
      dates: 'Expected Feb 2027',
      gpa: 'CGPA 4.00/4.00 (two semesters completed)',
      thesis:
        'Weakly-Supervised Localization and Subtype Categorization of Intracranial Hemorrhage: A Two-Stage Cascade Architecture',
      supervisor: 'Dr. Muhammad Mohsin Khan Jadoon',
      coursework:
        'Advanced Machine Learning, Advanced Deep Learning, Advanced Digital Image Processing, Time Series Analysis; final semester includes Advanced NLP.',
    },
    {
      id: 'bs-cs',
      degree: 'B.S. Computer Science',
      institution: 'PAF-IAST',
      location: 'Haripur, Pakistan',
      dates: 'Aug 2021 – May 2025',
      gpa: 'CGPA 3.16/4.00',
      credits: '132 credits',
      thesis:
        'AI-Based Prediction of Insurance Claim Denials & Management, with Cube Healthcare (USA)',
      notes: 'Funded by the HEC Allama Iqbal Scholarship.',
    },
    {
      id: 'high-school',
      degree: 'High School Diploma',
      institution: 'Taayef Private High School',
      location: 'Jalalabad, Afghanistan',
      dates: 'Sep 2016 – Apr 2019',
      gpa: '92.98%',
    },
  ] as EducationItem[],

  awards: [
    {
      year: '2021',
      title: 'Allama Iqbal Scholarship for Afghan Students',
      organisation: 'Higher Education Commission (HEC) Pakistan',
      description: 'Competitive, exam-based; funded the BS at PAF-IAST.',
    },
    {
      year: '2023',
      title: 'Winner, Robo Tech 01 competition',
      organisation: 'PAF-IAST',
      description: 'First place in the university robotics competition.',
    },
    {
      year: '2019',
      title: 'Kankor national examination',
      organisation: 'Ministry of Higher Education, Afghanistan',
      description: 'Merit-based admission to BS Computer Science.',
    },
  ] as AwardItem[],

  talksAndConferences: [
    {
      id: 'giki-basecamp-2026',
      title: 'Blockchain Basecamp hackathon (participant)',
      venue: 'GIKI',
      date: '2026',
      url: '/certificates/giki-blockchain-basecamp-2026.pdf',
    },
    {
      id: 'salford-dec-2025',
      title: 'Research Methodologies Workshop',
      venue: 'University of Salford (UK)',
      date: 'Dec 2025',
    },
    {
      id: 'salford-nov-2025',
      title: 'Embedding Sustainability in Research & Practice',
      venue: 'University of Salford (UK)',
      date: 'Nov 2025',
    },
    {
      id: 'pafiast-ai-expo-2024',
      title: 'AI Conference & Expo 2024',
      venue: 'PAF-IAST',
      date: 'May 2024',
    },
  ] as TalkItem[],

  certifications: [
    {
      title: 'AI Engineer for Developers Associate',
      issuer: 'DataCamp',
      year: '2026',
      url: '/certificates/datacamp-ai-engineer-associate-2026.pdf',
    },
    {
      title: 'Google Advanced Data Analytics Specialization',
      issuer: 'Google/Coursera',
      year: '2025',
      url: 'https://www.coursera.org/account/accomplishments/specialization/7H2L868OZG7Z',
    },
    {
      title: 'Fundamentals to Become a Machine Learning Engineer',
      issuer: 'LinkedIn Learning',
      year: '2025',
    },
    {
      title: 'The Nuts and Bolts of Machine Learning',
      issuer: 'Google/Coursera',
      year: '2024',
      url: 'https://www.coursera.org/account/accomplishments/verify/TJIB3WGNJA3E',
    },
    {
      title: 'Build Your Generative AI Productivity Skills',
      issuer: 'Microsoft/LinkedIn',
      year: '2024',
    },
    {
      title: 'Google Project Management Professional Certificate',
      issuer: 'Google/Coursera',
      year: '2023',
      url: 'https://www.coursera.org/account/accomplishments/specialization/certificate/V4PD79SYBR22',
    },
    {
      title: 'Fundamentals of Digital Marketing',
      issuer: 'Google',
      year: '2023',
    },
  ] as CertificationItem[],

  skills: [
    {
      categoryKey: 'deepLearning',
      categoryLabel: 'Deep learning',
      items: [
        'PyTorch',
        'TensorFlow',
        'Keras',
        'scikit-learn',
        'CNNs',
        'RNNs (GRU/LSTM)',
        'Weakly supervised learning',
        'Multi-label learning',
        'Federated learning',
      ],
    },
    {
      categoryKey: 'reliableMl',
      categoryLabel: 'Reliable ML',
      items: [
        'Conformal prediction',
        'Calibration',
        'Selective prediction',
        'MC Dropout',
        'External validation',
        'Grouped resampling',
        'Data-integrity audits',
      ],
    },
    {
      categoryKey: 'visionImaging',
      categoryLabel: 'Vision and imaging',
      items: [
        'Image classification',
        'Grad-CAM++',
        'SHAP',
        'DICOM and CT preprocessing',
        'HU windowing',
        'RSNA 2019, CQ500, CT-ICH, BHX',
      ],
    },
    {
      categoryKey: 'llms',
      categoryLabel: 'LLMs',
      items: [
        'LLM chatbots',
        'Generative AI applications',
        'Hugging Face',
      ],
    },
    {
      categoryKey: 'programming',
      categoryLabel: 'Programming',
      items: ['Python', 'C++', 'C#', 'SQL', 'MATLAB', 'Flask', 'ASP.NET'],
    },
    {
      categoryKey: 'dataTools',
      categoryLabel: 'Data and tools',
      items: ['Power BI', 'SQL Server', 'Kaggle GPU workflows', 'Git/GitHub', 'Moodle'],
    },
  ] as SkillGroup[],

  languages: [
    { code: 'ps', level: 'native' },
    { code: 'fa', level: 'native' },
    { code: 'en', level: 'C1' },
    { code: 'ur', level: 'C1' },
  ] as const,

  githubProjects: [
    {
      slug: 'emotion-detector',
      repoName: 'emotion_detector_v1',
      title: 'Emotion Detector',
      date: 'Mar 2025',
      description:
        'Flask backend for real-time facial emotion detection via webcam, responsive HTML/CSS/JS front end.',
      language: 'Python',
      url: 'https://github.com/obaidullah-miakhil/emotion_detector_v1',
      starsFallback: 0,
    },
    {
      slug: 'network-scanner',
      repoName: 'Network-scanner',
      title: 'Network Scanner',
      date: 'Jun 2024',
      description:
        'Flask web app that scans and lists devices and connections on a network.',
      language: 'Python',
      url: 'https://github.com/obaidullah-miakhil/Network-scanner',
      starsFallback: 0,
    },
    {
      slug: 'predicting-flight-delays',
      repoName: 'Predicting-Flight-Delays',
      title: 'Predicting Flight Delays',
      description:
        'Random Forest classifier for delays over 15 minutes; 84% accuracy on an 80/20 split; notes on class imbalance and next steps (gradient boosting, XGBoost).',
      language: 'Jupyter Notebook',
      url: 'https://github.com/obaidullah-miakhil/Predicting-Flight-Delays',
      starsFallback: 0,
    },
    {
      slug: 'naive-bayes-advanced-ml',
      repoName: 'Naive-Bayes-and-Advanced-Models-in-ML',
      title: 'Naive Bayes and Advanced Models in ML',
      date: 'Oct 2024',
      description:
        'Teaching notebook covering EDA, Naive Bayes, Random Forest, SVM, dimensionality reduction and evaluation.',
      language: 'Jupyter Notebook',
      url: 'https://github.com/obaidullah-miakhil/Naive-Bayes-and-Advanced-Models-in-ML',
      starsFallback: 0,
    },
  ] as GitHubProjectItem[],

  websitesBuilt: [
    {
      slug: 'capital-import-export',
      name: 'Capital Import Export',
      url: 'https://www.capitalimpoexpo.com',
      displayDomain: 'capitalimpoexpo.com',
      role: 'Layout and UI/UX design, product showcase and service pages, ongoing maintenance (Hostinger website builder).',
      desktopImage: '/projects/capital-import-export-desktop.webp',
    },
    {
      slug: 'swift-bulk-traders',
      name: 'Swift Bulk Traders',
      url: 'https://swiftbulktraders.com',
      displayDomain: 'swiftbulktraders.com',
      role: 'Layout, product listings, contact forms, ongoing content updates (Hostinger website builder).',
    },
  ] as WebsiteProjectItem[],

  supervisedProjectsTotal: SUPERVISED_PROJECTS_TOTAL_COUNT,
  studentsTaught: STUDENTS_TAUGHT_COUNT,
  supervisedStudentProjects,
};

export function getFeaturedPublication(): PublicationItem {
  const pub = profile.publications.find((p) => p.status === 'published');
  if (!pub) {
    throw new Error('Featured published paper not found in profile.ts');
  }
  return pub;
}

export function countPublications(status: PublicationStatus): number {
  return profile.publications.filter((p) => p.status === status).length;
}

export function getEducation(id: EducationItem['id']): EducationItem {
  const item = profile.education.find((e) => e.id === id);
  if (!item) throw new Error(`Education entry "${id}" not found in profile.ts`);
  return item;
}

/** Grade figure without its label or scale, e.g. "4.00" or "92.98%". */
export function getGrade(id: EducationItem['id']): string {
  return getEducation(id).gpa?.match(/[\d.]+%?/)?.[0] ?? '';
}
