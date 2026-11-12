"use client";

import {
  PhoneCarousel,
  type ImageItem,
  type PhoneCarouselLabels,
} from "@/components/ui/phone-mockups-1-utils/phone-carousel";

// The 21st.dev "phone-mockups-1" block: one phone, the three Android shots of Templar Wallet.
// The page passes its own images and labels (the EN page its alts and its ../../ paths); without them,
// the Italian defaults below (paths relative to /wallet/).

const DEFAULT_IMAGES: ImageItem[] = [
  { src: "../assets/img/wallet/android-dashboard.webp", alt: "Android: la dashboard, il saldo e le due reti" },
  { src: "../assets/img/wallet/android-utxos.webp", alt: "Android: le monete, una scheda ciascuna" },
  { src: "../assets/img/wallet/android-liquid.webp", alt: "Android: gli asset Liquid, con il tema chiaro" },
];

const DEFAULT_LABELS: PhoneCarouselLabels = {
  region: "Schermate di Templar Wallet su Android",
  prev: "Schermata precedente",
  next: "Schermata successiva",
  screen: "Schermata {n} di {total}",
};

export default function PhoneMockupBasic({
  images = DEFAULT_IMAGES,
  labels = DEFAULT_LABELS,
  className,
}: {
  images?: ImageItem[];
  labels?: PhoneCarouselLabels;
  className?: string;
}) {
  return <PhoneCarousel images={images} labels={labels} className={className} />;
}
