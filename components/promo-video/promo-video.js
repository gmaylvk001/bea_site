"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import "./promo-video.css";

export default function PromoVideoComponent() {
  const [form, setForm] = useState({
    name: "",
    email_address: "",
    mobile_number: "",
    city: "",
    product: "",
    interest: "",
    _hp: "",
  });
  const [formLoadTime] = useState(() => Date.now());
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [responseMsg, setResponseMsg] = useState("");
  const [statusType, setStatusType] = useState(""); // "success" | "error"
  const [touched, setTouched] = useState({});

  const handleBlur = (e) => {
    setTouched((prev) => ({ ...prev, [e.target.name]: true }));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === "mobile_number") {
      const digits = value.replace(/\D/g, "").slice(0, 10);
      setForm((prev) => ({ ...prev, [name]: digits }));
      setTouched((prev) => ({ ...prev, mobile_number: true }));
      if (!digits) {
        setErrors((prev) => ({ ...prev, mobile_number: "Mobile number is required" }));
      } else if (!/^[6-9]\d{9}$/.test(digits)) {
        setErrors((prev) => ({ ...prev, mobile_number: "Enter a valid 10-digit mobile number" }));
      } else {
        setErrors((prev) => {
          const { mobile_number: _, ...rest } = prev;
          return rest;
        });
      }
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
      if (errors[name]) {
        setErrors((prev) => {
          const { [name]: _, ...rest } = prev;
          return rest;
        });
      }
    }
  };

  const validate = () => {
    const newErrors = {};

    if (!form.name.trim()) newErrors.name = "Full name is required";

    if (!form.mobile_number.trim()) {
      newErrors.mobile_number = "Mobile number is required";
    } else if (!/^[6-9]\d{9}$/.test(form.mobile_number.trim())) {
      newErrors.mobile_number = "Enter a valid 10-digit mobile number";
    }

    if (!form.city.trim()) newErrors.city = "City is required";
    if (!form.product.trim()) newErrors.product = "Please select a product category";

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const allTouched = Object.keys(form).reduce((acc, key) => ({ ...acc, [key]: true }), {});
    setTouched(allTouched);

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setStatusType("error");
      setResponseMsg("Please complete all required fields with valid details.");
      return;
    }

    // Honeypot check — bots fill hidden fields, humans don't
    if (form._hp) return;

    // Timing check — bots submit too fast
    if (Date.now() - formLoadTime < 3000) {
      setStatusType("error");
      setResponseMsg("Please take a moment before submitting.");
      return;
    }

    setLoading(true);
    setResponseMsg("");
    setStatusType("");

    const productPayload = form.interest?.trim()
      ? `${form.product} (${form.interest.trim()})`
      : form.product;
    const emailPayload = form.email_address?.trim()
      ? form.email_address.trim()
      : `${form.mobile_number.trim()}@enquiry.bharathelectronics.in`;

    try {
      const res = await fetch("/api/promo-video/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          mobile_number: form.mobile_number.trim(),
          email_address: emailPayload,
          city: form.city.trim(),
          product: productPayload,
          _hp: form._hp,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        const Promovideo = data.data;

        // Trigger email notification
        try {
          const adminemailFormData = new FormData();
          adminemailFormData.append("campaign_id", "0790ce5c-7017-4006-b3b7-9861ef84c8b8");
          adminemailFormData.append(
            "params",
            JSON.stringify([
              Promovideo.name,
              Promovideo.mobile_number,
              Promovideo.email_address,
              Promovideo.city,
              Promovideo.product,
            ])
          );

          const emailadmin = [
            "arunkarthik@bharathelectronics.in",
            "ecom@bharathelectronics.in",
            "Customercare@bharathelectronics.in",
          ];
          emailadmin.forEach(async (email) => {
            try {
              adminemailFormData.set("email", email);
              await fetch("https://bea.eygr.in/api/email/send-msg", {
                method: "POST",
                headers: {
                  Authorization: "Bearer 2|DC7TldSOIhrILsnzAf0gzgBizJcpYz23GHHs0Y2L",
                },
                body: adminemailFormData,
              });
            } catch (err) {
              console.error("Email send failed:", err);
            }
          });
        } catch (e) {
          console.error("Email notification dispatch error:", e);
        }

        setStatusType("success");
        setResponseMsg("Thank you! Your enquiry has been submitted. Our team will contact you shortly.");
        setForm({
          name: "",
          email_address: "",
          mobile_number: "",
          city: "",
          product: "",
          interest: "",
          _hp: "",
        });
        setErrors({});
        setTouched({});
      } else {
        setStatusType("error");
        setResponseMsg(data.message || "Something went wrong. Please try again.");
      }
    } catch (error) {
      console.error("Submission error:", error);
      setStatusType("error");
      setResponseMsg("Server error. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  const scrollToTop = (e) => {
    e.preventDefault();
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <div className="bea-promo-page" id="top">
      {/* TOP CAMPAIGN BANNER */}
      <section className="campaign-banner">
        <img
          src="/uploads/Promo-Page-New-Banner.jpeg"
          alt="Campaign Banner"
          onError={(e) => {
            e.currentTarget.src = "/uploads/promo-video-default.jpg";
          }}
        />
      </section>

      {/* HERO SECTION */}
      <section className="hero">
        <div className="container hero-grid">
          {/* LEFT CONTENT */}
          <div className="hero-left">
            <div className="eyebrow">Exclusive in-store & online enquiries</div>
            <h1>
              Find the right appliance.
              <br />
              <em>Get great offers.</em>
            </h1>
            <p className="hero-copy">
              Looking for a TV, refrigerator, washing machine, AC or more? Share what you're interested in and let our team help you explore available offers.
            </p>
            <div className="benefits">
              <div className="benefit">
                <span className="tick">✓</span> Top brands, one place
              </div>
              <div className="benefit">
                <span className="tick">✓</span> Personalised assistance
              </div>
              <div className="benefit">
                <span className="tick">✓</span> Easy enquiry process
              </div>
            </div>
          </div>

          {/* RIGHT FORM CARD */}
          <div className="offer-card" id="lead-form">
            <h2>Get special offers</h2>
            <p className="form-desc">Fill in your details, our team will contact you.</p>

            <form onSubmit={handleSubmit} noValidate>
              <div className="fields">
                {/* Full Name */}
                <div className="field">
                  <label htmlFor="name">
                    Full name <span className="required">*</span>
                  </label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    placeholder="Enter your name"
                    maxLength={80}
                    value={form.name}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={errors.name && touched.name ? "has-error" : ""}
                    required
                  />
                  {errors.name && touched.name && (
                    <span className="field-error">{errors.name}</span>
                  )}
                </div>

                {/* Mobile Number */}
                <div className="field">
                  <label htmlFor="phone">
                    Mobile number <span className="required">*</span>
                  </label>
                  <input
                    id="phone"
                    name="mobile_number"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    maxLength={10}
                    placeholder="10-digit number"
                    value={form.mobile_number}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={errors.mobile_number && touched.mobile_number ? "has-error" : ""}
                    required
                  />
                  {errors.mobile_number && touched.mobile_number && (
                    <span className="field-error">{errors.mobile_number}</span>
                  )}
                </div>

                {/* City */}
                <div className="field">
                  <label htmlFor="city">
                    City <span className="required">*</span>
                  </label>
                  <input
                    id="city"
                    name="city"
                    type="text"
                    autoComplete="address-level2"
                    placeholder="Your city"
                    maxLength={80}
                    value={form.city}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={errors.city && touched.city ? "has-error" : ""}
                    required
                  />
                  {errors.city && touched.city && (
                    <span className="field-error">{errors.city}</span>
                  )}
                </div>

                {/* Product Category */}
                <div className="field">
                  <label htmlFor="category">
                    Product category <span className="required">*</span>
                  </label>
                  <select
                    id="category"
                    name="product"
                    value={form.product}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={errors.product && touched.product ? "has-error" : ""}
                    required
                  >
                    <option value="" disabled>
                      Select category
                    </option>
                    <option value="Televisions">Televisions</option>
                    <option value="Refrigerators">Refrigerators</option>
                    <option value="Washing Machines">Washing Machines</option>
                    <option value="Air Conditioners">Air Conditioners</option>
                    <option value="Dishwashers">Dishwashers</option>
                    <option value="Small Appliances">Small Appliances</option>
                    <option value="Mobiles & Accessories">Mobiles & Accessories</option>
                    <option value="Laptops & Computers">Laptops & Computers</option>
                    <option value="Audio">Audio</option>
                    <option value="Cameras">Cameras</option>
                    <option value="Other">Other</option>
                  </select>
                  {errors.product && touched.product && (
                    <span className="field-error">{errors.product}</span>
                  )}
                </div>

                {/* Preferred brand / model (optional) */}
                <div className="field full">
                  <label htmlFor="interest">
                    Preferred brand / model <span style={{ color: "#8594a7", fontWeight: 500 }}>(optional)</span>
                  </label>
                  <input
                    id="interest"
                    name="interest"
                    type="text"
                    maxLength={120}
                    placeholder="e.g. Samsung 55-inch TV or LG washing machine"
                    value={form.interest}
                    onChange={handleChange}
                  />
                </div>
              </div>

              {/* Honeypot field (hidden) */}
              <div style={{ position: "absolute", left: "-9999px", opacity: 0, height: 0, overflow: "hidden" }} aria-hidden="true">
                <input
                  type="text"
                  name="_hp"
                  value={form._hp}
                  onChange={handleChange}
                  tabIndex="-1"
                  autoComplete="off"
                />
              </div>

              {/* Submit button */}
              <button type="submit" disabled={loading} className="submit">
                {loading ? "Submitting..." : (
                  <>
                    Submit <span>→</span>
                  </>
                )}
              </button>

              {/* Status Notice */}
              {responseMsg && (
                <div
                  className={`notice ${statusType}`}
                  role="status"
                  aria-live="polite"
                >
                  {responseMsg}
                </div>
              )}

              <p className="after-submit">Your details stay private · Enquiry only</p>
            </form>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS SECTION */}
      <section className="steps-section" id="how-it-works">
        <div className="container">
          <div className="section-header">
            <span className="kicker">Simple process</span>
            <h2>How it works</h2>
            <p>Three quick steps to start exploring your next purchase.</p>
          </div>
          <div className="steps">
            <article className="step">
              <span className="step-num">01</span>
              <h3>Share your requirement</h3>
              <p>Tell us which product category, brand or model you are looking for.</p>
            </article>
            <article className="step">
              <span className="step-num">02</span>
              <h3>Our team contacts you</h3>
              <p>A BEA representative can discuss your requirements and available options.</p>
            </article>
            <article className="step">
              <span className="step-num">03</span>
              <h3>Explore suitable offers</h3>
              <p>Compare available products, payment options and offers before you decide.</p>
            </article>
          </div>
        </div>
      </section>

      {/* BOTTOM CTA */}
      <section className="bottom-cta">
        <div className="container">
          <div className="cta-shell">
            <div>
              <h2>Contact Us For More Details</h2>
              <p>Have questions? Our team is here to help you.</p>
            </div>
            <Link href="/contact" className="cta-button">
              Click Here!
            </Link>
          </div>
        </div>
      </section>

      {/* SCROLL TO TOP FLOATING BUTTON */}
      <a href="#top" className="float-top" aria-label="Back to top" onClick={scrollToTop}>
        ↑
      </a>
    </div>
  );
}
