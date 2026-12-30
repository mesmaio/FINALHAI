/**
 * Past Speakers data module — single source of truth for the gallery and detail modal.
 *
 * To add a new speaker later:
 * 1. Place their portrait in `/public/speakers/past/<slug>.webp` (or .jpg / .png).
 * 2. Append a new entry to `PAST_SPEAKERS` below.
 * 3. Omit any field you don't have yet — the UI hides missing optional details cleanly
 *    without inventing names, designations, organizations, or biographies.
 *
 * Source Google Drive folder:
 * https://drive.google.com/drive/folders/1hsw1Ap_TeOodpQk-BBzFt14hnHS1ODCY
 */

export interface Speaker {
  /** Stable unique identifier used as React key and anchor reference. */
  id: string;
  /** Full display name of the speaker. */
  name: string;
  /** Designation / title (leave undefined if not yet confirmed). */
  role?: string;
  /** Company, institution, or organization (leave undefined if not yet confirmed). */
  org?: string;
  /** Local image path under `/public` (served via next/image). */
  photo: string;
  /** Image width in pixels for layout-shift-free rendering. */
  width: number;
  /** Image height in pixels for layout-shift-free rendering. */
  height: number;
  /** Optional CSS `object-position` to center the speaker's face inside the circle. */
  objectPosition?: string;
  /** Optional base scale for wider shots so head framing feels consistent across portraits. */
  baseScale?: number;
  /** Optional CSS `transform-origin` matching the face position when `baseScale` > 1. */
  origin?: string;
  /** Set true for transparent cutout portraits so they sit on a cohesive dark studio backdrop. */
  studioBg?: boolean;
  /** Optional Google Drive file ID for traceability back to the original asset. */
  driveFileId?: string;
  /** Optional LinkedIn profile URL. */
  linkedin?: string;
  /** Optional edition or series label (e.g. "Shark Sphere Masterclass"). */
  edition?: string;
  /** Optional session or talk title (fill manually when confirmed). */
  topic?: string;
  /** Optional short speaker biography (fill manually when confirmed). */
  bio?: string;
}

/**
 * Verified speakers from earlier Shark Sphere masterclasses.
 * Photos correspond 1-to-1 with the files in the provided Google Drive folder.
 */
export const PAST_SPEAKERS: Speaker[] = [
  {
    id: "udit-goyal",
    name: "Udit Goyal",
    role: "COO",
    org: "Google Cloud India",
    photo: "/speakers/past/udit_goyal.jpg",
    width: 340,
    height: 340,
    objectPosition: "50% 28%",
    driveFileId: "1VSnpCYZ2Ll-G6puzW_Rh4EAkZcdXMRAr",
    linkedin: "https://www.linkedin.com/in/uditgoyal/",
    edition: "Shark Sphere Masterclass",
  },
  {
    id: "anil-khandelwal",
    name: "Dr. Anil K. Khandelwal",
    role: "Chairman & Managing Director",
    org: "Bank of Baroda",
    photo: "/speakers/past/anil_khandelwal.webp",
    width: 640,
    height: 640,
    objectPosition: "50% 22%",
    driveFileId: "1kJx-l780qh8JnJd7UPEOhBSzbC0yCKRk",
    linkedin: "https://www.linkedin.com/in/dr-anil-k-khandelwal-19b54334/",
    edition: "Shark Sphere Masterclass",
  },
  {
    id: "shashank-tomar",
    name: "Shashank Tomar",
    role: "Scientist, URSC",
    org: "ISRO",
    photo: "/speakers/past/shashank_tomar.webp",
    width: 480,
    height: 480,
    objectPosition: "50% 22%",
    baseScale: 1.48,
    origin: "50% 23%",
    driveFileId: "1jP5QBnMe4mmcuoj9NGgOvBFpy6yvyDgJ",
    linkedin: "https://www.linkedin.com/in/shashank-tomar-1a4b6a248/",
    edition: "Shark Sphere Masterclass",
  },
  {
    id: "onkar-inamdar",
    name: "Onkar Inamdar",
    role: "VP Engineering",
    org: "Mastercard",
    photo: "/speakers/past/onkar_inamdar.webp",
    width: 640,
    height: 640,
    objectPosition: "50% 25%",
    driveFileId: "1otg-YPCoo-4iaO04nKeMdsEztm-Q_Dvm",
    linkedin: "https://www.linkedin.com/in/onkarinamdar/",
    edition: "Shark Sphere Masterclass",
  },
  {
    id: "amol-dhondse",
    name: "Amol Dhondse",
    role: "Chief Architect",
    org: "IBM",
    photo: "/speakers/past/amol_dhondse.webp",
    width: 640,
    height: 640,
    objectPosition: "50% 35%",
    driveFileId: "1ywOsAdgGtPy5Kjh34idrx-83-RGY6rqu",
    linkedin: "https://www.linkedin.com/in/amoldhondse",
    edition: "Shark Sphere Masterclass",
  },
  {
    id: "himani-apte",
    name: "Himani Apte",
    role: "Senior Engineering Leader",
    org: "Google",
    photo: "/speakers/past/himani_apte.webp",
    width: 640,
    height: 640,
    objectPosition: "50% 24%",
    driveFileId: "1NFQ6dRcS1YTHfs_eUW2AUwyQrYx_yrEY",
    linkedin: "https://www.linkedin.com/in/himaniapte/",
    edition: "Shark Sphere Masterclass",
  },
  {
    id: "rakshit-suri",
    name: "Rakshit Suri",
    role: "Director of Product",
    org: "Walmart",
    photo: "/speakers/past/rakshit_suri.webp",
    width: 640,
    height: 640,
    objectPosition: "50% 26%",
    driveFileId: "1Q5bEisDGmpnpaw9mWw4GB4H0so0IMIq-",
    linkedin: "https://www.linkedin.com/in/rakshitsuri",
    edition: "Shark Sphere Masterclass",
  },
  {
    id: "akhil-chugh",
    name: "Akhil Chugh",
    role: "Director of Product",
    org: "Adobe",
    photo: "/speakers/past/akhil_chugh.webp",
    width: 640,
    height: 640,
    objectPosition: "50% 22%",
    driveFileId: "1DaF_x3cibqH91hY2wm2fZLFovUt32roh",
    linkedin: "https://www.linkedin.com/in/akhilchugh/",
    edition: "Shark Sphere Masterclass",
  },
  {
    id: "murali-krishna",
    name: "Murali Krishna",
    role: "Director of Engineering",
    org: "Visa",
    photo: "/speakers/past/murali_krishna.webp",
    width: 640,
    height: 640,
    objectPosition: "48% 26%",
    driveFileId: "1SblZbBo8_FduiL3WHJ313HaeNtx1ZEN2",
    linkedin: "https://www.linkedin.com/in/murali-krishna-923b7326/",
    edition: "Shark Sphere Masterclass",
  },
  {
    id: "shyam-musuvathi",
    name: "Shyam Musuvathi",
    role: "Director of Product Management",
    org: "Freshworks",
    photo: "/speakers/past/shyam_musuvathi.webp",
    width: 640,
    height: 640,
    objectPosition: "50% 24%",
    driveFileId: "1eTNvlPCeJ0UqUUBTfuVzQ2w0S4C1jvY7",
    linkedin: "https://www.linkedin.com/in/shyam-musuvathi/",
    edition: "Shark Sphere Masterclass",
  },
  {
    id: "anil-gorti",
    name: "Anil Gorti",
    role: "Head of Product",
    org: "Upwork",
    photo: "/speakers/past/anil_gorti.webp",
    width: 640,
    height: 640,
    objectPosition: "50% 26%",
    driveFileId: "1GTR0Vy-aYzhCQrHc9EqOG440X_-8aheR",
    linkedin: "https://www.linkedin.com/in/anilgorti/",
    edition: "Shark Sphere Masterclass",
  },
  {
    id: "abhishek-gupta",
    name: "Dr. Abhishek Gupta",
    role: "Associate Professor",
    org: "The Ohio State University",
    photo: "/speakers/past/abhishek_gupta.webp",
    width: 640,
    height: 620,
    objectPosition: "50% 20%",
    studioBg: true,
    driveFileId: "1HrtgDw_Ne-cEMMH3TtaBJcL_k-A8imaO",
    linkedin: "https://www.linkedin.com/in/abhishek-gupta-profile/",
    edition: "Shark Sphere Masterclass",
  },
];
