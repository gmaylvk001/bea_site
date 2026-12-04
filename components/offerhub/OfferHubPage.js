"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { FiClock, FiGift } from "react-icons/fi";

function formatExpiredDate(dateStr) {
  if (!dateStr) return "";
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function OfferHubPage({ initialOffers = [] }) {
  const [activeFilter, setActiveFilter] = useState("all");
  const [bannerError, setBannerError] = useState(false);

  const filteredOffers = useMemo(() => {
    if (activeFilter === "live") {
      return initialOffers.filter((o) => o.status === "active");
    }
    if (activeFilter === "previous") {
      return initialOffers.filter((o) => o.status !== "active");
    }
    if (activeFilter === "festival") {
      return initialOffers.filter((o) => o.category === "festival");
    }
    return initialOffers;
  }, [initialOffers, activeFilter]);

  const renderCardContent = (offer, isActive) => (
    <div
      className={`h-full flex flex-col rounded-2xl overflow-hidden border transition-all duration-300 ${
        isActive
          ? "bg-[#fdf8ee] border-[#efe6d5] shadow-sm hover:shadow-lg hover:-translate-y-1 cursor-pointer"
          : "bg-[#f3f4f6] border-gray-200 grayscale opacity-85 shadow-sm hover:shadow-md hover:-translate-y-1 cursor-pointer"
      }`}
    >
      {/* Offer Card Image */}
      <div className="w-full aspect-square bg-gray-100 overflow-hidden">
        <img
          src={offer.image}
          alt={offer.title}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </div>

      {/* Offer Card Body */}
      <div className="p-3.5 sm:p-4 flex-1 flex flex-col items-start">
        {isActive ? (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded text-[11px] font-semibold bg-[#16a34a] text-white mb-1.5">
            Live
          </span>
        ) : (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded text-[11px] font-semibold bg-gray-500 text-white mb-1.5">
            Expired
          </span>
        )}

        <h2
          className={`text-base font-bold leading-snug mb-1 line-clamp-1 ${
            isActive ? "text-gray-900" : "text-gray-600"
          }`}
        >
          {offer.title}
        </h2>

        <p
          className={`text-xs leading-[1.4] line-clamp-2 h-[34px] ${
            isActive ? "text-gray-600" : "text-gray-500"
          }`}
          title={offer.description}
        >
          {offer.description}
        </p>

        {offer.expiredDate && (
          <p className="text-[11px] text-gray-500 font-medium mt-1">
            Offer period ended on {formatExpiredDate(offer.expiredDate)}
          </p>
        )}
      </div>
    </div>
  );

  return (
    <div className="bg-white min-h-screen pb-14">
      {/* Top Banner */}
      <section className="w-full bg-[#eef5ff] overflow-hidden">
        {!bannerError ? (
          <img
            src="/uploads/offerhub.png"
            alt="Offers Hub - Explore our latest offers & past campaigns"
            className="w-full h-auto max-h-[380px] object-cover block"
            onError={() => setBannerError(true)}
          />
        ) : (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
            <div className="border-l-4 border-[#0b5ed7] pl-4">
              <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0b1f44]">
                Offers <span className="text-[#0b5ed7]">Hub</span>
              </h1>
              <p className="text-sm sm:text-base text-gray-600 mt-1">
                Explore our latest offers &amp; past campaigns.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Filter Bar & Offers Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-7">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setActiveFilter("all")}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition ${
                activeFilter === "all"
                  ? "bg-[#0b5ed7] text-white border-[#0b5ed7] shadow-sm"
                  : "bg-white text-gray-700 border-gray-200 hover:border-gray-300"
              }`}
            >
              All Offers
            </button>

            <button
              type="button"
              onClick={() => setActiveFilter("live")}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition ${
                activeFilter === "live"
                  ? "bg-[#0b5ed7] text-white border-[#0b5ed7] shadow-sm"
                  : "bg-white text-gray-700 border-gray-200 hover:border-gray-300"
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  activeFilter === "live" ? "bg-green-300" : "bg-green-500"
                }`}
              />
              <span>Live Offers</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveFilter("previous")}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition ${
                activeFilter === "previous"
                  ? "bg-[#0b5ed7] text-white border-[#0b5ed7] shadow-sm"
                  : "bg-white text-gray-700 border-gray-200 hover:border-gray-300"
              }`}
            >
              <FiClock className="text-sm" />
              <span>Previous Offers</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveFilter("festival")}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition ${
                activeFilter === "festival"
                  ? "bg-[#0b5ed7] text-white border-[#0b5ed7] shadow-sm"
                  : "bg-white text-gray-700 border-gray-200 hover:border-gray-300"
              }`}
            >
              <FiGift className="text-sm" />
              <span>Festival</span>
            </button>
          </div>
        </div>

        {/* Cards Grid */}
        {filteredOffers.length === 0 ? (
          <div className="text-center py-16 bg-gray-50 rounded-2xl border border-gray-100">
            <p className="text-gray-600 font-medium">
              No offers available in this category right now.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredOffers.map((offer) => {
              const isActive = offer.status === "active";
              const href = (offer.redirectUrl || "").trim();

              if (!href) {
                return (
                  <div key={offer._id}>
                    {renderCardContent(offer, isActive)}
                  </div>
                );
              }

              const isExternal =
                href.startsWith("http://") || href.startsWith("https://");

              if (isExternal) {
                return (
                  <a
                    key={offer._id}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group block h-full"
                  >
                    {renderCardContent(offer, isActive)}
                  </a>
                );
              }

              return (
                <Link key={offer._id} href={href} className="group block h-full">
                  {renderCardContent(offer, isActive)}
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
