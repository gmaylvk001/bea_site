import OfferHubPage from "@/components/offerhub/OfferHubPage";
import { buildCanonicalUrl } from "@/components/CanonicalLink";
import dbConnect from "@/lib/db";
import OfferHub from "@/models/OfferHub";
import { getBaseUrl, mediaUrl } from "@/lib/schema";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const baseUrl = getBaseUrl();
  const title = "Offers Hub – Latest Deals & Campaigns | Bharath Electronics & Appliances";
  const description =
    "Explore live electronics offers, festive deals, and past campaigns at Bharath Electronics & Appliances.";
  const bannerUrl = `${baseUrl}/uploads/offerhub.png`;

  return {
    title,
    description,
    alternates: {
      canonical: buildCanonicalUrl("/offershub"),
    },
    openGraph: {
      title,
      description,
      url: `${baseUrl}/offershub`,
      type: "website",
      images: [{ url: bannerUrl }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [bannerUrl],
    },
  };
}

async function getOffers() {
  try {
    await dbConnect();
    const docs = await OfferHub.find({})
      .sort({ order: 1, createdAt: -1 })
      .lean();

    return docs.map((doc) => ({
      ...doc,
      _id: doc._id.toString(),
      createdAt: doc.createdAt?.toISOString(),
      updatedAt: doc.updatedAt?.toISOString(),
    }));
  } catch (error) {
    console.error("Error loading OfferHub items:", error);
    return [];
  }
}

export default async function OfferHubRoute() {
  const baseUrl = getBaseUrl();
  const offers = await getOffers();

  const activeOffers = offers.filter((o) => o.status === "active");

  const offerHubSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: "Offers Hub | Bharath Electronics & Appliances",
        description:
          "Explore our latest live electronics offers, festival discounts, and past campaigns.",
        url: `${baseUrl}/offershub`,
        primaryImageOfPage: {
          "@type": "ImageObject",
          url: `${baseUrl}/uploads/offerhub.png`,
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: baseUrl,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Offers Hub",
            item: `${baseUrl}/offershub`,
          },
        ],
      },
      ...(activeOffers.length > 0
        ? [
            {
              "@type": "ItemList",
              name: "Live Offers",
              itemListElement: activeOffers.map((offer, idx) => ({
                "@type": "ListItem",
                position: idx + 1,
                name: offer.title,
                description: offer.description,
                image: mediaUrl(baseUrl, offer.image),
                url: offer.redirectUrl
                  ? offer.redirectUrl.startsWith("http")
                    ? offer.redirectUrl
                    : `${baseUrl}${offer.redirectUrl.startsWith("/") ? "" : "/"}${offer.redirectUrl}`
                  : `${baseUrl}/offershub`,
              })),
            },
          ]
        : []),
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(offerHubSchema) }}
      />
      <OfferHubPage initialOffers={offers} />
    </>
  );
}
