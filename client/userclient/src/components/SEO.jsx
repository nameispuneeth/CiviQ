import React from "react";
import { Helmet } from "react-helmet-async";

const SITE_URL = "https://civiqconnectbypj.vercel.app";
const SITE_NAME = "CiviQ - Smart Civic Issue Reporting & Resolution Platform";
const DEFAULT_IMAGE = "/logo.png";

export default function SEO({
  title,
  description = "Report, track, and resolve municipal civic issues in real-time. CiviQ empowers citizens and city administrations with AI-driven civic grievance management.",
  path = "/",
  image = DEFAULT_IMAGE,
  type = "website",
  noIndex = false,
  structuredData = null,
}) {
  const fullTitle = title ? `${title} | CiviQ` : SITE_NAME;
  const canonicalUrl = `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  const imageUrl = image.startsWith("http") ? image : `${SITE_URL}${image.startsWith("/") ? image : `/${image}`}`;

  // Default WebSite & Organization Schema
  const defaultSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": "CiviQ",
    "alternateName": "CiviQ Civic Platform",
    "url": SITE_URL,
    "description": description,
    "potentialAction": {
      "@type": "SearchAction",
      "target": `${SITE_URL}/track-issues?search={search_term_string}`,
      "query-input": "required name=search_term_string"
    }
  };

  const schemaToInject = structuredData || defaultSchema;

  return (
    <Helmet>
      {/* ── Standard Metadata ── */}
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <meta name="robots" content={noIndex ? "noindex, nofollow" : "index, follow, max-image-preview:large"} />
      <link rel="canonical" href={canonicalUrl} />

      {/* ── Open Graph / Facebook / LinkedIn / WhatsApp ── */}
      <meta property="og:type" content={type} />
      <meta property="og:site_name" content="CiviQ" />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:image" content={imageUrl} />
      <meta property="og:image:alt" content={fullTitle} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:locale" content="en_US" />

      {/* ── Twitter / X Cards ── */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={imageUrl} />
      <meta name="twitter:image:alt" content={fullTitle} />

      {/* ── Structured Data (JSON-LD) ── */}
      <script type="application/ld+json">
        {JSON.stringify(schemaToInject)}
      </script>
    </Helmet>
  );
}
