import type {
  AccountProfile,
  AdminUser,
  Listing as ApiListing,
  ListingCategory,
  ListingStatus,
} from "@workspace/api-client-react";

export type Category = ListingCategory;
export type Listing = ApiListing;
export type RegistryUser = AdminUser;
export type UserStatus = AccountProfile["status"];
export type { ListingStatus };

export function getListingImageSource(
  imagePath: string | undefined,
  category: Category,
  index = 0,
): string {
  if (!imagePath) return createListingArt(category, index);
  if (imagePath.startsWith("data:") || /^https?:\/\//.test(imagePath)) {
    return imagePath;
  }
  return `/api/storage${imagePath}`;
}

export function createListingArt(category: Category, index = 0): string {
  const palette =
    category === "motorcycle"
      ? [
          ["#d1ad57", "#a75d32"],
          ["#d7d2c2", "#4c5d5c"],
          ["#cc7950", "#383b3a"],
          ["#97a094", "#a8844c"],
        ]
      : [
          ["#d4b65f", "#78877b"],
          ["#9bada2", "#c28b5c"],
          ["#ded2af", "#75818a"],
          ["#c8a46a", "#495c51"],
        ];
  const [glow, object] = palette[index % palette.length];
  const vehicle =
    category === "motorcycle"
      ? `<g stroke="${object}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" fill="none"><circle cx="126" cy="253" r="39"/><circle cx="354" cy="253" r="39"/><path d="M126 253l65-83h53l47 83h63M192 170l-23 83h125l-48-83M236 170h46l30 27h-45M209 164h40"/></g><path d="M188 157h76l20 17h-93z" fill="${glow}"/><path d="M242 171l32-13 25 14" fill="none" stroke="${glow}" stroke-width="8" stroke-linecap="round"/>`
      : `<g stroke="${object}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none"><circle cx="137" cy="245" r="49"/><circle cx="350" cy="245" r="49"/><path d="M137 245l67-87 54 87H137l71-1 41-86 77 87M197 155h35M248 155h36"/></g><path d="M182 151h56" stroke="${glow}" stroke-width="8" stroke-linecap="round"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 340"><defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="#28251d"/><stop offset="1" stop-color="#171713"/></linearGradient><radialGradient id="light"><stop stop-color="${glow}" stop-opacity=".2"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient></defs><rect width="480" height="340" fill="url(#bg)"/><ellipse cx="236" cy="170" rx="220" ry="150" fill="url(#light)"/><path d="M0 286h480" stroke="#65573a" stroke-opacity=".42"/><path d="M0 298h480M25 310h140" stroke="#4b4538" stroke-width="2" stroke-dasharray="3 9"/>${vehicle}<text x="28" y="43" fill="#d4bb78" font-family="sans-serif" font-size="12" letter-spacing="3">MOTO MARKET  /  IRAQ</text><circle cx="436" cy="43" r="4" fill="${glow}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export const iraqiCities = [
  "بغداد",
  "أربيل",
  "البصرة",
  "الموصل",
  "النجف",
  "كربلاء",
  "السليمانية",
  "كركوك",
  "دهوك",
];

export const brands = [
  "Honda",
  "Yamaha",
  "Suzuki",
  "Kawasaki",
  "BMW",
  "KTM",
  "Trek",
  "Giant",
  "Scott",
  "Phoenix",
  "Merida",
  "Specialized",
];
