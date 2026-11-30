"use client";

import { useState, useEffect } from "react";
import emailjs from "@emailjs/browser";
import { Mail, MapPin, Phone } from "lucide-react";
import SectionHeading from "./common/section-heading";
import { useToast } from "../../../utils/hooks/use-toast";
import { ToastContainer } from "../../../components/ui/ToastContainer";

interface ContactContent {
  section_title?: string;
  description?: string;
  address_title?: string;
  full_address?: string;
  phone_label?: string;
  phone_number?: string;
  email_address?: string;
  facebook_url?: string;
  twitter_url?: string;
  instagram_url?: string;
  linkedin_url?: string;
  youtube_url?: string;
  map_embed_url?: string;
}

interface ContactProps {
  content?: ContactContent | null;
}

interface FormData {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export default function Contact({ content }: ContactProps) {
  const { toasts, showToast, removeToast } = useToast();
  const [formData, setFormData] = useState<FormData>({
    name: "",
    email: "",
    subject: "",
    message: ""
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Initialize EmailJS
  useEffect(() => {
    emailjs.init(process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY || "");
  }, []);

  const defaultContent = {
    section_title: "Get In Touch",
    description: "Have questions about our work or want to explore partnership opportunities? We'd love to hear from you.",
    address_title: "Headquarters",
    full_address: "RET Complex Building, Central Luzon State University, Science City of Muñoz, Nueva Ecija, 3120",
    phone_label: "Phone (CLSU)",
    phone_number: "+63 9537 267 511",
    email_address: "researchoffice@clsu.edu.ph",
    facebook_url: "https://www.facebook.com/clsu.crrdc2/",
    twitter_url: "",
    instagram_url: "",
    linkedin_url: "",
    youtube_url: "",
    map_embed_url: "https://www.google.com/maps/embed?pb=!1m14!1m8!1m3!1d3856.0408010659043!2d120.8889!3d15.7329!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x339726d4a6d1b7f3%3A0xb3f1a68a6472bb7d!2sPWHH%2BG26%2C%20Mu%C3%B1oz%2C%20Nueva%20Ecija!5e0!3m2!1sen!2sph!4v1729101400000!5m2!1sen!2sph"
  };

  const contactContent = content || defaultContent;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { id, value } = e.target;
    const fieldName = id;
    setFormData(prev => ({
      ...prev,
      [fieldName]: value
    }));
  };

  const validateForm = (): boolean => {
    if (!formData.name.trim()) {
      showToast("Please enter your name", "error");
      return false;
    }
    if (!formData.email.trim()) {
      showToast("Please enter your email address", "error");
      return false;
    }
    if (!formData.subject.trim()) {
      showToast("Please enter a subject", "error");
      return false;
    }
    if (!formData.message.trim()) {
      showToast("Please enter your message", "error");
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      showToast("Please enter a valid email address", "error");
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      await emailjs.send(
        process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID || "",
        process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID || "",
        {
          from_name: formData.name,
          from_email: formData.email,
          subject: formData.subject,
          message: formData.message,
          timestamp: new Date().toLocaleString()
        }
      );

      showToast("Message sent successfully! We'll get back to you soon.", "success");
      setFormData({ name: "", email: "", subject: "", message: "" });
    } catch (error: any) {
      console.error("Contact form send failed", error?.text || error?.message || error);
      showToast("Failed to send message. Please try again.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const socials = [
    { url: contactContent.facebook_url, label: "Facebook", icon: "fab fa-facebook-f" },
    { url: contactContent.twitter_url, label: "X (Twitter)", icon: "fab fa-twitter" },
    { url: contactContent.instagram_url, label: "Instagram", icon: "fab fa-instagram" },
    { url: contactContent.linkedin_url, label: "LinkedIn", icon: "fab fa-linkedin-in" },
    { url: contactContent.youtube_url, label: "YouTube", icon: "fab fa-youtube" },
  ].filter((social) => social.url && social.url !== "#");

  const inputClass =
    "w-full rounded-lg border border-line bg-white px-4 py-3 text-ink placeholder:text-ink-muted/70 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30";

  return (
    <>
      <ToastContainer toasts={toasts} onClose={removeToast} />
      <section id="contact" className="bg-white py-20 md:py-28">
        <div className="mx-auto max-w-6xl px-5 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
            {/* Contact details */}
            <div className="flex flex-col">
              <SectionHeading
                title={contactContent.section_title}
                description={contactContent.description}
                align="left"
              />

              <ul className="space-y-6">
                <li className="flex gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-800">
                    <MapPin aria-hidden="true" className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-semibold text-brand-900">{contactContent.address_title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-ink-muted">{contactContent.full_address}</p>
                  </div>
                </li>
                <li className="flex gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-800">
                    <Phone aria-hidden="true" className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-semibold text-brand-900">{contactContent.phone_label}</h3>
                    <a
                      href={`tel:${String(contactContent.phone_number || "").replace(/[^+\d]/g, "")}`}
                      className="mt-1 block text-sm text-ink-muted hover:text-brand-800"
                    >
                      {contactContent.phone_number}
                    </a>
                  </div>
                </li>
                <li className="flex gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-800">
                    <Mail aria-hidden="true" className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-semibold text-brand-900">Email</h3>
                    <a
                      href={`mailto:${contactContent.email_address}`}
                      className="mt-1 block text-sm text-ink-muted hover:text-brand-800"
                    >
                      {contactContent.email_address}
                    </a>
                  </div>
                </li>
              </ul>

              <div className="mt-10">
                <h3 className="mb-4 font-semibold text-brand-900">Follow Us</h3>
                <div className="flex flex-wrap gap-3">
                  {socials.map((social) => (
                    <a
                      key={social.label}
                      href={social.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${social.label} (opens in a new tab)`}
                      className="flex h-11 w-11 items-center justify-center rounded-xl border border-line text-brand-800 transition-colors hover:border-brand-700 hover:bg-brand-50"
                    >
                      <i aria-hidden="true" className={`${social.icon} text-lg`}></i>
                    </a>
                  ))}
                </div>
              </div>

              <div className="mt-10 overflow-hidden rounded-2xl border border-line">
                {contactContent.map_embed_url ? (
                  <iframe
                    title="CRRDC Location Map"
                    className="h-56 w-full md:h-64"
                    src={contactContent.map_embed_url}
                    allowFullScreen
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  ></iframe>
                ) : (
                  <div className="flex h-56 w-full items-center justify-center bg-brand-50 md:h-64">
                    <p className="text-ink-muted">Map embed URL not provided</p>
                  </div>
                )}
              </div>
            </div>

            {/* Contact form */}
            <div>
              <form
                className="rounded-2xl border border-line bg-paper p-6 sm:p-10"
                onSubmit={handleSubmit}
                aria-labelledby="contact-form-title"
              >
                <h3 id="contact-form-title" className="mb-8 font-serif text-2xl font-semibold text-brand-900">
                  Send Us a Message
                </h3>

                <div className="space-y-5">
                  <div>
                    <label htmlFor="name" className="mb-2 block text-sm font-medium text-ink">
                      Your Name
                    </label>
                    <input type="text" id="name" autoComplete="name" value={formData.name} onChange={handleInputChange} className={inputClass} placeholder="Enter your name" required />
                  </div>

                  <div>
                    <label htmlFor="email" className="mb-2 block text-sm font-medium text-ink">
                      Email Address
                    </label>
                    <input type="email" id="email" autoComplete="email" value={formData.email} onChange={handleInputChange} className={inputClass} placeholder="Enter your email" required />
                  </div>

                  <div>
                    <label htmlFor="subject" className="mb-2 block text-sm font-medium text-ink">
                      Subject
                    </label>
                    <input type="text" id="subject" value={formData.subject} onChange={handleInputChange} className={inputClass} placeholder="Enter subject" required />
                  </div>

                  <div>
                    <label htmlFor="message" className="mb-2 block text-sm font-medium text-ink">
                      Message
                    </label>
                    <textarea id="message" value={formData.message} onChange={handleInputChange} rows={5} className={inputClass} placeholder="Write your message here..." required></textarea>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    aria-busy={isSubmitting}
                    className="inline-flex h-12 w-full items-center justify-center rounded-lg bg-brand-700 px-6 font-semibold text-white transition-colors hover:bg-brand-800 disabled:cursor-not-allowed disabled:bg-ink-muted/40"
                  >
                    {isSubmitting ? "Sending..." : "Send Message"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
