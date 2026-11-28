import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { getRequestUrl } from "@tanstack/react-start/server";
import useEmblaCarousel from "embla-carousel-react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  Clock3,
  Copy,
  Download,
  Facebook,
  Globe,
  Images,
  Instagram,
  Mail,
  MapPin,
  Phone,
  Plane,
  Share2,
  Sparkles,
  Ticket,
  Users,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState } from "react";
import type { LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import additionalFleetPhotos from "@/assets/fleet-photos.json";
import {
  buildHonkVCard,
  buildReviewDraft,
  HONK_CARD,
  HONK_SERVICES,
  HONK_VCARD_FILENAME,
} from "@/lib/honk-digital-card";

const originalFleetPhotos = [
  {
    src: "/honk-image/honk-fleet-lineup.png",
    alt: "Three HONK fleet SUVs lined up outside a residence.",
  },
  {
    src: "/honk-image/honk-fleet-pair.png",
    alt: "Two HONK fleet SUVs parked at a residence.",
  },
] as const;

const fleetPhotos = [...originalFleetPhotos, ...additionalFleetPhotos];
const exteriorFleetPhotos = [
  ...originalFleetPhotos,
  ...additionalFleetPhotos.filter((photo) => photo.exterior),
];

const serviceIconMap: Record<(typeof HONK_SERVICES)[number]["icon"], LucideIcon> = {
  plane: Plane,
  briefcase: Briefcase,
  sparkles: Sparkles,
  users: Users,
  clock: Clock3,
  ticket: Ticket,
};

type QuickAction = {
  label: string;
  Icon: LucideIcon;
  href?: string;
  onClick?: () => void;
  external?: boolean;
};

function downloadFile(name: string, contents: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([contents], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const getCardUrl = createServerFn().handler(() => new URL("/", getRequestUrl()).href);

export const Route = createFileRoute("/")({
  loader: () => getCardUrl(),
  head: () => ({
    meta: [
      { title: "HONK Limousine Service | Chicago Chauffeur Service" },
      {
        name: "description",
        content:
          "Connect with HONK Limousine Service for Chicago airport transfers, corporate travel, events, and private journeys.",
      },
      { property: "og:title", content: "HONK Limousine Service | Chicago Chauffeur Service" },
      {
        property: "og:description",
        content:
          "Premium chauffeur transportation for airport transfers, corporate travel, events, and private journeys in Chicago.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HonkDigitalCard,
});

function HonkDigitalCard() {
  const shareUrl = Route.useLoaderData();
  const [heroViewportRef, heroApi] = useEmblaCarousel({ loop: true, align: "start" });
  const [galleryViewportRef, galleryApi] = useEmblaCarousel({ loop: true, align: "start" });
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [reviewPurpose, setReviewPurpose] = useState("");
  const [reviewExperience, setReviewExperience] = useState("");
  const [reviewDraft, setReviewDraft] = useState("");
  const [actionNotice, setActionNotice] = useState("");
  const [shareFallback, setShareFallback] = useState(false);

  useEffect(() => {
    if (!heroApi || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => heroApi.scrollNext(), 5600);
    return () => window.clearInterval(timer);
  }, [heroApi]);

  useEffect(() => {
    if (!galleryApi || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => galleryApi.scrollNext(), 6200);
    return () => window.clearInterval(timer);
  }, [galleryApi]);

  async function copyText(text: string, successMessage: string) {
    try {
      if (!navigator.clipboard) throw new Error("Clipboard is unavailable");
      await navigator.clipboard.writeText(text);
      setActionNotice(successMessage);
    } catch {
      setActionNotice(`Copy this link: ${text}`);
    }
  }

  async function shareCard() {
    if (navigator.share) {
      try {
        await navigator.share({
          title: HONK_CARD.name,
          url: shareUrl,
        });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
      }
    }
    try {
      if (!navigator.clipboard) throw new Error("Clipboard is unavailable");
      await navigator.clipboard.writeText(shareUrl);
      setShareFallback(false);
      setActionNotice("Card link copied.");
    } catch {
      setActionNotice("");
      setShareFallback(true);
    }
  }

  function saveContact() {
    downloadFile(HONK_VCARD_FILENAME, buildHonkVCard(), "text/vcard;charset=utf-8");
    setActionNotice("HONK contact downloaded.");
  }

  function downloadQr(format: "svg" | "png") {
    const svg = document.getElementById("honk-share-qr");
    if (!(svg instanceof SVGSVGElement)) return;

    const foreground = getComputedStyle(document.documentElement)
      .getPropertyValue("--qr-foreground")
      .trim();
    const background = getComputedStyle(document.documentElement)
      .getPropertyValue("--qr-background")
      .trim();
    const svgText = new XMLSerializer()
      .serializeToString(svg)
      .replaceAll("var(--qr-foreground)", foreground)
      .replaceAll("var(--qr-background)", background);

    if (format === "svg") {
      downloadFile("honk-digital-card-qr.svg", svgText, "image/svg+xml;charset=utf-8");
      return;
    }

    const svgUrl = URL.createObjectURL(new Blob([svgText], { type: "image/svg+xml" }));
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 640;
      canvas.height = 640;
      const context = canvas.getContext("2d");
      if (!context) {
        URL.revokeObjectURL(svgUrl);
        return;
      }
      context.fillStyle = background;
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => {
        if (blob) downloadFile("honk-digital-card-qr.png", blob, "image/png");
        URL.revokeObjectURL(svgUrl);
      }, "image/png");
    };
    image.onerror = () => URL.revokeObjectURL(svgUrl);
    image.src = svgUrl;
  }

  const quickActions: QuickAction[] = [
    { label: "Call", Icon: Phone, href: HONK_CARD.phoneHref },
    { label: "Email", Icon: Mail, href: HONK_CARD.emailHref },
    { label: "Website", Icon: Globe, href: HONK_CARD.website, external: true },
    { label: "Instagram", Icon: Instagram, href: HONK_CARD.instagramUrl, external: true },
    { label: "Facebook", Icon: Facebook, href: HONK_CARD.facebookUrl, external: true },
    { label: "Save Contact", Icon: Download, onClick: saveContact },
    { label: "Share Card", Icon: Share2, onClick: () => void shareCard() },
  ];

  const renderQuickAction = (action: QuickAction) => {
    const content = (
      <>
        <action.Icon aria-hidden="true" />
        <span>{action.label}</span>
      </>
    );

    if (action.href) {
      return (
        <Button asChild key={action.label} variant="ghost" className="quick-action-button">
          <a
            href={action.href}
            target={action.external ? "_blank" : undefined}
            rel={action.external ? "noopener noreferrer" : undefined}
          >
            {content}
          </a>
        </Button>
      );
    }

    return (
      <Button
        key={action.label}
        type="button"
        variant="ghost"
        className="quick-action-button"
        onClick={action.onClick}
      >
        {content}
      </Button>
    );
  };

  function goToReview() {
    const reviewSection = document.getElementById("review");
    if (!reviewSection) return;
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "auto"
      : "smooth";
    reviewSection.scrollIntoView({ behavior, block: "start" });
  }

  function openPhoto(index: number) {
    setPhotoIndex(index);
    setGalleryOpen(true);
  }

  function createDraft() {
    setReviewDraft(buildReviewDraft(reviewPurpose, reviewExperience));
  }

  function downloadReviewDraft() {
    void copyText(reviewDraft, "Review draft copied.");
  }

  return (
    <div className="honk-page-shell">
      <main className="honk-frame">
        <header className="flex items-center justify-between gap-3 px-5 py-3">
          <p className="honk-eyebrow flex min-w-0 items-center gap-2">
            <span className="status-dot" aria-hidden="true" />
            <span>Premium Chauffeur Service · Chicago</span>
          </p>
          <Button
            aria-label="Share HONK digital card"
            title="Share card"
            variant="ghost"
            size="icon"
            onClick={() => void shareCard()}
            className="size-11 shrink-0 rounded-full border border-border text-primary"
          >
            <Share2 aria-hidden="true" />
          </Button>
        </header>

        <div className="hero-panel mx-5 mb-5">
          <section className="hero-carousel" aria-label="HONK fleet exterior photos">
            <div className="embla-viewport" ref={heroViewportRef}>
              <div className="embla-track">
                {exteriorFleetPhotos.map((photo, index) => (
                  <div className="embla-slide" key={photo.src} aria-roledescription="slide">
                    <img
                      className="hero-photo"
                      src={photo.src}
                      alt={photo.alt}
                      loading={index === 0 ? "eager" : "lazy"}
                    />
                    <span className="sr-only">Photo {index + 1} of {exteriorFleetPhotos.length}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>
          <section className="hero-copy px-4 pb-5 text-center" aria-labelledby="honk-hero-title">
            <div className="honk-logo-plate">
              <img src="/honk-image/honk-logo.png" alt="" />
            </div>
            <h1 id="honk-hero-title" className="mt-3 font-display font-semibold text-foreground">
              {HONK_CARD.name}
            </h1>
            <p className="mt-2 font-display text-lg text-primary">{HONK_CARD.tagline}</p>
            <p className="mx-auto mt-3 max-w-[34ch] text-sm leading-6 text-muted-foreground">
              Private chauffeur service for airport transfers, business travel, group rides, and special occasions.
            </p>
            <span className="availability-pill mt-4">
              <span className="status-dot" aria-hidden="true" />24/7 service
            </span>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button asChild className="h-12 flex-[2_1_8rem] rounded-xl font-semibold">
                <a href={HONK_CARD.bookingUrl} target="_blank" rel="noopener noreferrer">
                  Book your ride
                </a>
              </Button>
              <Button asChild variant="outline" className="h-12 flex-[1_1_7rem] rounded-xl font-semibold">
                <a href={HONK_CARD.phoneHref}>
                  <Phone aria-hidden="true" /> Call now
                </a>
              </Button>
            </div>
          </section>
        </div>

        <nav className="quick-actions mx-5 border-y border-border" aria-label="Quick actions">
          <div className="quick-actions-row">
            {quickActions.slice(0, 4).map(renderQuickAction)}
          </div>
          <div className="quick-actions-row quick-actions-row-centered">
            {quickActions.slice(4).map(renderQuickAction)}
          </div>
        </nav>
        <div className="mx-5" aria-live="polite">
          {actionNotice ? (
            <p className="mt-2 break-words text-center text-xs text-muted-foreground" role="status">
              {actionNotice}
            </p>
          ) : null}
          {shareFallback ? (
            <label className="mt-2 block text-xs text-muted-foreground">
              Copy this card link
              <input
                className="review-input mt-1"
                readOnly
                value={shareUrl}
                onFocus={(event) => event.currentTarget.select()}
              />
            </label>
          ) : null}
        </div>

        <section id="about" className="card-section px-5 pb-7 pt-8">
          <div className="honk-panel">
            <SectionHeading eyebrow="About HONK" title="Arrive in Style." />
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              HONK provides private chauffeur service across Chicago for airport transfers,
              business travel, group rides, and special occasions.
            </p>
            <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-border pt-4 text-xs font-medium">
              <li className="flex items-center gap-2">
                <MapPin aria-hidden="true" className="size-4 shrink-0 text-primary" />
                {HONK_CARD.serviceArea}
              </li>
              <li className="flex items-center gap-2">
                <Clock3 aria-hidden="true" className="size-4 shrink-0 text-primary" />
                Available 24/7
              </li>
            </ul>
          </div>
        </section>

        <section id="services" className="card-section border-t border-border px-5 py-7">
          <SectionHeading eyebrow="Our Services" title="Every Occasion. Every Journey." />
          <ul className="service-grid mt-5">
            {HONK_SERVICES.map((service) => {
              const Icon = serviceIconMap[service.icon];
              return (
                <li className="service-tile" key={service.title}>
                  <span className="service-icon"><Icon aria-hidden="true" /></span>
                  <span>{service.title}</span>
                </li>
              );
            })}
          </ul>
        </section>

        <section id="photos" className="card-section border-t border-border px-5 py-7">
          <div className="honk-panel">
            <SectionHeading eyebrow="The HONK Experience" title="A Closer Look at Luxury." />
            <div className="gallery-wrap embla-viewport mt-5" ref={galleryViewportRef}>
              <div className="gallery-track">
                {fleetPhotos.map((photo, index) => (
                  <div className="gallery-slide" key={photo.src}>
                    <Button
                      type="button"
                      variant="ghost"
                      className="gallery-photo-button"
                      aria-label={`Open photo ${index + 1}: ${photo.alt}`}
                      onClick={() => openPhoto(index)}
                    >
                      <img src={photo.src} alt={photo.alt} loading="lazy" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              className="mt-4 h-11 w-full rounded-xl text-primary"
              onClick={() => openPhoto(0)}
            >
              <Images aria-hidden="true" /> View all photos
            </Button>
          </div>
        </section>

        <section id="contact" className="card-section border-t border-border px-5 py-7">
          <div className="honk-panel">
            <SectionHeading eyebrow="Plan Your Ride" title="Your Next Journey Starts Here." />
            <div className="mt-4 flex flex-wrap gap-2">
              <Button asChild className="h-11 flex-[2_1_8rem] rounded-xl">
                <a href={HONK_CARD.bookingUrl} target="_blank" rel="noopener noreferrer">
                  Book a ride
                </a>
              </Button>
              <Button asChild variant="outline" className="h-11 flex-[1_1_7rem] rounded-xl">
                <a href={HONK_CARD.phoneHref}><Phone aria-hidden="true" /> Call HONK</a>
              </Button>
            </div>
            <div className="mt-5 divide-y divide-border border-t border-border">
              <ContactRow icon={Phone} label="Phone" value={HONK_CARD.phone} href={HONK_CARD.phoneHref} />
              <ContactRow icon={Mail} label="Email" value={HONK_CARD.email} href={HONK_CARD.emailHref} />
              <ContactRow icon={Globe} label="Website" value="honklimousineservice.com" href={HONK_CARD.website} external />
              <ContactRow icon={MapPin} label="Service area" value={HONK_CARD.serviceArea} href={null} />
            </div>
          </div>
        </section>

        <section id="review" className="card-section border-t border-border px-5 py-7">
          <div className="honk-panel">
            <SectionHeading eyebrow="Your Experience Matters" title="How Was Your Ride?" />
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              Tell us about your ride. You can edit your review draft before sharing it.
            </p>
            <Button
              type="button"
              className="mt-4 h-11 w-full rounded-xl"
              onClick={() => setReviewOpen(true)}
            >
              <Sparkles aria-hidden="true" /> Draft a review
            </Button>
            {HONK_CARD.googleReviewUrl && (
              <Button asChild variant="outline" className="mt-2 h-11 w-full rounded-xl">
                <a href={HONK_CARD.googleReviewUrl} target="_blank" rel="noreferrer">
                  Write a Google review
                </a>
              </Button>
            )}
          </div>
        </section>

        <section id="connect" className="card-section border-t border-border px-5 py-7">
          <div className="honk-panel">
            <SectionHeading eyebrow="Let’s Stay Connected" title="Stay in Touch." />
            <div className="mt-4 divide-y divide-border border-t border-border">
              <ContactRow icon={Instagram} label="Instagram" href={HONK_CARD.instagramUrl} external />
              <ContactRow icon={Facebook} label="Facebook" href={HONK_CARD.facebookUrl} external />
              <ContactRow icon={Globe} label="Website" value="honklimousineservice.com" href={HONK_CARD.website} external />
              <ContactRow icon={Mail} label="Email" value={HONK_CARD.email} href={HONK_CARD.emailHref} />
            </div>
          </div>
        </section>

        <section id="digital-card" className="card-section border-t border-border px-5 py-7">
          <div className="honk-panel text-center">
            <SectionHeading eyebrow="Stay Connected" title="Keep HONK Close." />
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              Scan to open our digital card. Save it for your next journey.
            </p>
            <div className="qr-tool mt-5">
              <QRCodeSVG
                id="honk-share-qr"
                value={shareUrl}
                size={196}
                level="M"
                includeMargin
                fgColor="var(--qr-foreground)"
                bgColor="var(--qr-background)"
                title="QR code for the HONK digital card"
              />
            </div>
            <div className="service-grid mt-5">
              <Button type="button" className="h-11 rounded-xl" onClick={saveContact}>
                <Download aria-hidden="true" /> Save contact
              </Button>
              <Button type="button" variant="secondary" className="h-11 rounded-xl" onClick={() => void shareCard()}>
                <Share2 aria-hidden="true" /> Share card
              </Button>
              <Button type="button" variant="outline" className="h-11 rounded-xl" onClick={() => downloadQr("png")}>
                <Download aria-hidden="true" /> Download PNG
              </Button>
              <Button type="button" variant="outline" className="h-11 rounded-xl" onClick={() => downloadQr("svg")}>
                <Download aria-hidden="true" /> Download SVG
              </Button>
            </div>
            <Button
              type="button"
              variant="ghost"
              className="mt-2 w-full text-primary"
              onClick={() => void copyText(shareUrl, "Card link copied.")}
            >
              <Copy aria-hidden="true" /> Copy card link
            </Button>
          </div>
        </section>

        <footer className="honk-footer px-5 py-9 text-center">
          <div className="flex flex-col items-center">
            <img className="footer-logo" src="/honk-image/honk-logo.png" alt="" loading="lazy" />
            <p className="mt-3 font-display text-2xl leading-tight font-semibold">{HONK_CARD.name}</p>
            <p className="mt-2 text-sm leading-5 text-muted-foreground">
              Premium Chauffeur Transportation
            </p>
            <p className="mt-1 text-xs text-primary">{HONK_CARD.serviceArea}</p>
          </div>

          <div className="mx-auto mt-6 flex max-w-xs flex-col items-center gap-3 border-t border-border pt-4">
            <a
              className="inline-flex min-h-10 max-w-full items-center text-sm font-medium text-primary hover:underline"
              href={HONK_CARD.website}
              target="_blank"
              rel="noopener noreferrer"
            >
              honklimousineservice.com
            </a>
            <nav className="flex gap-3" aria-label="Footer links">
              <Button asChild variant="ghost" size="icon" className="size-11 rounded-full border border-border text-primary">
                <a href={HONK_CARD.emailHref} aria-label="Email HONK">
                  <Mail aria-hidden="true" />
                </a>
              </Button>
              <Button asChild variant="ghost" size="icon" className="size-11 rounded-full border border-border text-primary">
                <a href={HONK_CARD.instagramUrl} target="_blank" rel="noopener noreferrer" aria-label="HONK on Instagram">
                  <Instagram aria-hidden="true" />
                </a>
              </Button>
              <Button asChild variant="ghost" size="icon" className="size-11 rounded-full border border-border text-primary">
                <a href={HONK_CARD.facebookUrl} target="_blank" rel="noopener noreferrer" aria-label="HONK on Facebook">
                  <Facebook aria-hidden="true" />
                </a>
              </Button>
            </nav>
          </div>
        </footer>
      </main>

      <nav className="bottom-action-bar" aria-label="Main actions">
        <Button asChild variant="ghost" className="bottom-action">
          <a href={HONK_CARD.phoneHref}><Phone aria-hidden="true" /><span>Call</span></a>
        </Button>
        <Button asChild className="bottom-action bottom-action-primary">
          <a href={HONK_CARD.bookingUrl} target="_blank" rel="noopener noreferrer"><ArrowUpRight aria-hidden="true" /><span>Book</span></a>
        </Button>
        <Button variant="ghost" className="bottom-action" onClick={goToReview}>
          <Mail aria-hidden="true" /><span>Review</span>
        </Button>
      </nav>

      <Dialog open={galleryOpen} onOpenChange={setGalleryOpen}>
        <DialogContent className="gallery-dialog-content">
          <DialogHeader className="flex-row items-center justify-between pr-8 text-left">
            <div>
              <DialogTitle className="font-display">The HONK Experience</DialogTitle>
              <DialogDescription>Photo {photoIndex + 1} of {fleetPhotos.length}</DialogDescription>
            </div>
          </DialogHeader>
          <div className="lightbox-stage">
            <img src={fleetPhotos[photoIndex]?.src ?? fleetPhotos[0].src} alt={fleetPhotos[photoIndex]?.alt ?? fleetPhotos[0].alt} />
            <Button
              type="button"
              variant="secondary"
              size="icon"
              aria-label="Previous photo"
              className="lightbox-arrow lightbox-arrow-left"
              onClick={() => setPhotoIndex((current) => (current + fleetPhotos.length - 1) % fleetPhotos.length)}
            ><ArrowLeft aria-hidden="true" /></Button>
            <Button
              type="button"
              variant="secondary"
              size="icon"
              aria-label="Next photo"
              className="lightbox-arrow lightbox-arrow-right"
              onClick={() => setPhotoIndex((current) => (current + 1) % fleetPhotos.length)}
            ><ArrowRight aria-hidden="true" /></Button>
          </div>
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{fleetPhotos[photoIndex]?.alt}</span>
            <span className="shrink-0">{photoIndex + 1} / {fleetPhotos.length}</span>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={reviewOpen} onOpenChange={setReviewOpen}>
        <DialogContent className="review-dialog-content">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Help me write my review</DialogTitle>
            <DialogDescription>
              Use your own ride details to make an editable draft. It is not sent or posted.
            </DialogDescription>
          </DialogHeader>
          <p className="text-xs text-muted-foreground">No AI is used here; the draft includes only what you enter.</p>
          <label className="grid gap-2 text-sm font-medium text-foreground" htmlFor="review-purpose">
            What was your trip for?
            <input
              id="review-purpose"
              className="review-input"
              value={reviewPurpose}
              onChange={(event) => setReviewPurpose(event.target.value)}
              placeholder="For example, an airport transfer"
            />
          </label>
          <label className="grid gap-2 text-sm font-medium text-foreground" htmlFor="review-experience">
            What would you like to share about your actual ride?
            <Textarea
              id="review-experience"
              value={reviewExperience}
              onChange={(event) => setReviewExperience(event.target.value)}
              placeholder="Add the details you want included in your review."
              className="review-input min-h-24 resize-y"
            />
          </label>
          <Button
            type="button"
            onClick={createDraft}
            disabled={!reviewPurpose.trim() && !reviewExperience.trim()}
          >
            Create editable draft <ArrowRight aria-hidden="true" />
          </Button>
          {reviewDraft ? (
            <>
              <label className="grid gap-2 text-sm font-medium text-foreground" htmlFor="review-draft">
                Your editable draft
                <Textarea
                  id="review-draft"
                  value={reviewDraft}
                  onChange={(event) => setReviewDraft(event.target.value)}
                  className="review-input min-h-28 resize-y"
                />
              </label>
              <Button type="button" variant="outline" onClick={downloadReviewDraft}>
                <Copy aria-hidden="true" /> Copy my draft
              </Button>
            </>
          ) : null}
          {HONK_CARD.googleReviewUrl ? (
            <Button asChild variant="secondary">
              <a href={HONK_CARD.googleReviewUrl} target="_blank" rel="noreferrer">Open Google Reviews <ArrowUpRight aria-hidden="true" /></a>
            </Button>
          ) : (
            <p className="text-xs text-muted-foreground">Official Google review link has not been supplied.</p>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SectionHeading({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div>
      <p className="honk-eyebrow text-primary">{eyebrow}</p>
      <h2 className="mt-2 font-display text-[1.45rem] font-semibold leading-tight text-foreground">{title}</h2>
    </div>
  );
}

function ContactRow({
  icon: Icon,
  label,
  value,
  href,
  external = false,
}: {
  icon: LucideIcon;
  label: string;
  value?: string;
  href: string | null;
  external?: boolean;
}) {
  const content = (
    <>
      <span className="contact-icon"><Icon aria-hidden="true" /></span>
      <span className="min-w-0 flex-1">
        {value ? (
          <>
            <span className="block text-xs text-muted-foreground">{label}</span>
            <span className="mt-1 block break-words text-sm text-foreground">{value}</span>
          </>
        ) : (
          <span className="block text-sm font-medium text-foreground">{label}</span>
        )}
      </span>
    </>
  );
  return href ? (
    <a
      className="contact-row"
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noreferrer" : undefined}
    >
      {content}
    </a>
  ) : (
    <div className="contact-row">{content}</div>
  );
}
