export interface PhotoCredit {
  id: string;
  title: string;
  imageSrc: string;
  author?: string;
  authorUrl?: string;
  source?: string;
  sourceUrl?: string;
  licenseUrl?: string;
}

const unsplashLicense = "https://unsplash.com/it/licenza";

export const photoCredits: readonly PhotoCredit[] = [
  {
    id: "woman-squat",
    title: "Squat con bilanciere",
    imageSrc: "/images/woman-squat.jpg",
    author: "Sushil Ghimire",
    authorUrl: "https://unsplash.com/@hipcravo",
    source: "Unsplash",
    sourceUrl: "https://unsplash.com/photos/greyscale-photo-of-woman-in-bralette-inside-room-5UbIqV58CW8",
    licenseUrl: unsplashLicense,
  },
  {
    id: "man-pullup",
    title: "Trazioni alla sbarra",
    imageSrc: "/images/man-pullup.jpg",
    author: "Edgar Chaparro",
    authorUrl: "https://unsplash.com/@echaparro",
    source: "Unsplash",
    sourceUrl: "https://unsplash.com/photos/grayscale-photo-of-man-working-out-sHfo3WOgGTU",
    licenseUrl: unsplashLicense,
  },
  {
    id: "man-sitting",
    title: "Giorno di riposo",
    imageSrc: "/images/man-sitting.jpg",
    author: "Alekon pictures",
    authorUrl: "https://unsplash.com/@alekonpictures",
    source: "Unsplash",
    sourceUrl: "https://unsplash.com/photos/young-man-in-black-athletic-wear-sits-on-striped-pavement--1sBIOYbPj4",
    licenseUrl: unsplashLicense,
  },
];

export const resourceLicenses = [
  { title: "Unsplash License", description: "Consulta i termini di utilizzo", url: unsplashLicense },
] as const;
