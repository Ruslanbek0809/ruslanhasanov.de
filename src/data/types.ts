/** Shape of the home page copy. Both locales implement it, so a missing field is a type error. */

export interface HomeContent {
  seo: { title: string; description: string };
  hero: {
    name: string;
    role: string;
    pitch: string;
    availability: string;
    buttons: { work: string; contact: string };
    location: string;
    /** Kind of work and place, in one line. */
    terms: string;
  };
  highlights: {
    heading: string;
    items: {
      value: string;
      caption: string;
    }[];
  };
  work: { heading: string };
  about: {
    heading: string;
    paragraphs: string[];
    /** Cities of the route on the globe, in order. */
    route: { id: 'ashgabat' | 'budapest' | 'ilmenau' | 'bremerhaven'; city: string; country: string }[];
    /** Shown while the globe has real day and night. */
    liveNote: string;
  };
  experience: {
    heading: string;
    jobs: { name: string; role: string; period: string; place: string; text: string }[];
    educationHeading: string;
    education: { degree: string; school: string; period: string; details: string }[];
    awardsHeading: string;
    awards: { title: string; detail: string; period: string }[];
  };
  openSource: {
    heading: string;
    repos: { name: string; url: string; stars?: string; lang: string; text: string }[];
  };
  skills: {
    heading: string;
    groups: { title: string; items: string[] }[];
    languagesHeading: string;
    languages: { name: string; level: string }[];
  };
  contact: {
    heading: string;
    invitation: string;
    note?: string;
  };
  person: { jobTitle: string; almaMater: string };
}
