import type { HomeContent } from './types';

const home: HomeContent = {
  seo: {
    title: 'Ruslan Hasanov | AI/ML Engineer, Time Series & LLM Agents',
    description:
      'AI/ML engineer and M.Sc. student at TU Ilmenau, based in Bremerhaven. I work on time-series forecasting and LLM agents, after four years of building Flutter apps.',
  },

  hero: {
    name: 'Ruslan Hasanov',
    role: 'M.Sc. student at TU Ilmenau · DAAD scholar',
    pitch:
      'AI/ML engineer who ships. I work on time-series forecasting and LLM agents.',
    availability: 'Available now',
    buttons: { work: 'View work', contact: 'Get in touch' },
    location: 'Bremerhaven, Germany',
    terms: 'Part-time or full-time (working student possible) · remote or on site in the Bremerhaven–Bremen area',
  },

  highlights: {
    heading: 'Highlights',
    items: [
      { value: '6', caption: 'pretrained time-series models in my thesis' },
      {
        value: '29 %',
        caption: 'lower 24-hour error than the seasonal-naive reference (preliminary pilot)',
      },
      { value: '192', caption: 'LLM forecasting experiments' },
      { value: '55,000+', caption: 'app downloads' },
    ],
  },

  work: { heading: 'Featured work' },

  about: {
    heading: 'About',
    paragraphs: [
      'I am Ruslan. For four years I built mobile apps for companies in Turkmenistan and Hungary. Then I came to Germany for a master’s on a full DAAD scholarship, and now I work on machine learning, mostly forecasting and LLM agents.',
      'I study Computer and Systems Engineering at TU Ilmenau and live in Bremerhaven. My coursework is done (90 CP, average grade 2.1), and I am writing my thesis until March 2027.',
      'In my research project I tested if general-purpose LLMs can forecast sensor data. They could not do it reliably. That is how I got to my thesis topic: pretrained models built only for time series, tested on real smart-city sensor data.',
    ],
    route: [
      { id: 'ashgabat', city: 'Ashgabat', country: 'Turkmenistan' },
      { id: 'budapest', city: 'Budapest', country: 'Hungary' },
      { id: 'ilmenau', city: 'Ilmenau', country: 'Germany' },
      { id: 'bremerhaven', city: 'Bremerhaven', country: 'Germany' },
    ],
    liveNote: 'Day and night on this globe are live.',

  },

  experience: {
    heading: 'Experience & education',
    jobs: [
      {
        name: 'Flipgoo',
        role: 'Software Developer (Mobile and Client Applications)',
        period: '09/2023 – 09/2024',
        place: 'Budapest, Hungary',
        text: 'I built a Flutter marketplace app for iOS and Android, with premium and business accounts. I integrated subscriptions, sign-in, maps and error monitoring.',
      },
      {
        name: 'Yashyl Ada',
        role: 'Software Developer (Mobile and Client Applications)',
        period: '03/2021 – 02/2024',
        place: 'Ashgabat, Turkmenistan',
        text: 'I built two iOS/Android apps and released three in the stores. Customer satisfaction reached 95 % within three months.',
      },
      {
        name: 'Freelance',
        role: 'Flutter Developer',
        period: '11/2020 – 03/2021',
        place: 'Ashgabat, Turkmenistan',
        text: 'I built a retailer’s app (revenue +47 %) and an online shop with 20,000+ downloads and 100,000+ transactions.',
      },
      {
        name: 'Sanly Galam',
        role: 'Junior Software Developer (Mobile)',
        period: '12/2019 – 11/2020',
        place: 'Ashgabat, Turkmenistan',
        text: 'I covered about 90 % of the app lifecycle, from concept to support. I improved the performance of a production app by 70 %.',
      },
    ],
    educationHeading: 'Education',
    education: [
      {
        degree: 'M.Sc. Research in Computer and Systems Engineering',
        school: 'Technische Universität Ilmenau, Germany',
        period: '10/2024 – 03/2027',
        details:
          "90 CP, average grade 2.1. Thesis in progress. Courses: Deep Learning, Advanced Database Systems, Cloud Computing, Software Systems Engineering.",
      },
      {
        degree: 'B.Sc. Computer Science and Information Technology',
        school: 'Oguzhan Engineering and Technology University of Turkmenistan, Ashgabat',
        period: '09/2016 – 06/2021',
        details:
          'Grade 87/100 (German equivalent 1.7). Focus: C++, algorithms, operating systems, data structures.',
      },
      {
        degree: 'Graduate Record Examinations (GRE) course',
        school: 'American Councils for International Education, Ashgabat',
        period: '03/2022 – 07/2022',
        details: 'Analytical and quantitative reasoning, completed with 90 %.',
      },
    ],
    awardsHeading: 'Awards',
    awards: [
      {
        title: "Full Scholarship, DAAD Master's Programme",
        detail: 'German Academic Exchange Service (DAAD), Bonn.',
        period: '10/2024 – 03/2027',
      },
      {
        title: '1st place of 23 teams, healthcare category',
        detail:
          'Digital Solution 2020, Ashgabat. I led an e-health system for doctors and patients.',
        period: '12/2020',
      },
    ],
  },

  openSource: {
    heading: 'Open source',
    repos: [
      {
        name: 'sensbee_nvp',
        url: 'https://github.com/Ruslanbek0809/sensbee_nvp',
        lang: 'Python',
        text: 'FastAPI service that forecasts temperature and visitor counts at 15-minute intervals for the next 24 hours.',
      },
      {
        name: 'hw-verif-agent',
        url: 'https://github.com/Ruslanbek0809/hw-verif-agent',
        lang: 'SystemVerilog, Python',
        text: 'Python LLM agent that writes SystemVerilog testbenches.',
      },
      {
        name: 'img_harmnztn_impls',
        url: 'https://github.com/Ruslanbek0809/img_harmnztn_impls',
        lang: 'Python',
        text: 'Implementations of classic image harmonization methods.',
      },
      {
        name: 'Yummify',
        url: 'https://github.com/Ruslanbek0809/Yummify',
        stars: '30 stars',
        lang: 'Dart',
        text: 'Restaurant menu app in Flutter. MVVM, Stacked, JSON API.',
      },
      {
        name: 'DigitalSignature',
        url: 'https://github.com/Ruslanbek0809/DigitalSignature',
        stars: '16 stars',
        lang: 'Dart',
        text: 'Digital signature app “E-Gol”.',
      },
      {
        name: 'yoda_restoran',
        url: 'https://github.com/Ruslanbek0809/yoda_restoran',
        stars: '2 stars',
        lang: 'Dart',
        text: 'Restaurant app in MVVM clean architecture.',
      },
      {
        name: 'thuri_cycle',
        url: 'https://github.com/Ruslanbek0809/thuri_cycle',
        lang: 'Dart',
        text: 'App for recycling and waste reduction in Thuringia.',
      },
    ],
  },

  skills: {
    heading: 'Skills & languages',
    groups: [
      {
        title: 'Programming',
        items: ['Python (NumPy, pandas)', 'C/C++', 'Java', 'Dart', 'Swift', 'SQL', 'Shell scripting'],
      },
      {
        title: 'AI and ML',
        items: [
          'PyTorch',
          'TensorFlow/Keras',
          'Hugging Face',
          'AutoGluon',
          'CNNs and transfer learning (classification, localization, segmentation)',
          'Pretrained foundation models (zero-shot, fine-tuning)',
          'LLMs and LLM agents',
        ],
      },
      {
        title: 'Evaluation',
        items: [
          'Benchmark design',
          'Uncertainty quantification (quantile forecasts, interval coverage, recalibration)',
          'Statistical tests (Diebold-Mariano, Holm correction, bootstrap)',
        ],
      },
      {
        title: 'Systems',
        items: ['Linux', 'SSH', 'HPC GPU cluster (NVIDIA A100)', 'Docker', 'FastAPI', 'Git/GitLab', 'PostgreSQL', 'MongoDB'],
      },
      {
        title: 'Mobile and backend',
        items: ['Flutter', 'Firebase', 'RevenueCat', 'Sentry', 'Twilio', 'Google Maps', 'Django'],
      },
    ],
    languagesHeading: 'Languages',
    languages: [
      { name: 'English', level: 'fluent (C1), TOEFL iBT 108/120' },
      { name: 'German', level: 'basic (A2), B1 in progress' },
      { name: 'Turkish', level: 'fluent' },
      { name: 'Russian', level: 'advanced' },
      { name: 'Uzbek, Turkmen', level: 'native' },
    ],
  },

  contact: {
    heading: 'Get in touch',
    invitation:
      'I am available now, part-time or full-time, remote or in the Bremerhaven–Bremen area. If you work on forecasting, LLM agents or ML in general, I would be glad to hear from you.',
  },

  person: {
    jobTitle: 'AI/ML Engineer',
    almaMater: 'Oguzhan Engineering and Technology University of Turkmenistan',
  },
};

export default home;
