"use client";

import { useState, useEffect } from "react";
import emailjs from "@emailjs/browser";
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
    twitter_url: "#",
    instagram_url: "#",
    linkedin_url: "#",
    youtube_url: "#",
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
      console.log("Attempting to send with:", {
        serviceId: process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID,
        templateId: process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID,
        publicKey: process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY,
      });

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
      console.error('Full error:', error);
      console.error('Error text:', error?.text);
      console.error('Error message:', error?.message);
      showToast("Failed to send message. Please try again.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <ToastContainer toasts={toasts} onClose={removeToast} />
      <section id="contact" className="py-24 bg-white">
        <div className="container mx-auto px-6 lg:px-12">
          <div className="flex flex-col md:flex-row md:gap-12 lg:gap-16">
            {/* Left side - contact info */}
            <div className="md:w-1/2 flex flex-col justify-between">
              <div>
                <h2 className="text-3xl md:text-4xl font-extrabold mb-6 text-[#1e6508]">
                  {contactContent.section_title}
                </h2>
                <p className="text-lg mb-10 text-gray-700 leading-relaxed max-w-lg">
                  {contactContent.description}
                </p>

                {/* Contact Info */}
                <div className="space-y-7">
                  {/* Address */}
                  <div className="flex items-start">
                    <div className="flex-shrink-0 bg-[#fbd502] text-[#1e6508] w-12 h-12 flex items-center justify-center rounded-full mr-4 shadow-md">
                      <i className="fas fa-map-marker-alt text-lg"></i>
                    </div>
                    <div>
                      <h4 className="font-semibold text-lg text-[#1e6508]">
                        {contactContent.address_title}
                      </h4>
                      <p className="text-gray-600 text-sm leading-relaxed">
                        {contactContent.full_address}
                      </p>
                    </div>
                  </div>

                  {/* Phone */}
                  <div className="flex items-center">
                    <div className="flex-shrink-0 bg-[#fbd502] text-[#1e6508] w-12 h-12 flex items-center justify-center rounded-full mr-4 shadow-md">
                      <i className="fas fa-phone-alt text-lg"></i>
                    </div>
                    <div>
                      <h4 className="font-semibold text-lg text-[#1e6508]">
                        {contactContent.phone_label}
                      </h4>
                      <p className="text-gray-600 text-sm">{contactContent.phone_number}</p>
                    </div>
                  </div>

                  {/* Email */}
                  <div className="flex items-center">
                    <div className="flex-shrink-0 bg-[#fbd502] text-[#1e6508] w-12 h-12 flex items-center justify-center rounded-full mr-4 shadow-md">
                      <i className="fas fa-envelope text-lg"></i>
                    </div>
                    <div>
                      <h4 className="font-semibold text-lg text-[#1e6508]">
                        Email
                      </h4>
                      <p className="text-gray-600 text-sm">
                        {contactContent.email_address}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Social Links */}
                <div className="mt-12">
                  <h4 className="font-semibold text-lg mb-4 text-[#1e6508]">
                    Follow Us
                  </h4>
                  <div className="flex flex-wrap gap-4">
                    {contactContent.facebook_url && contactContent.facebook_url !== "#" && (
                      <a
                        href={contactContent.facebook_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bg-[#ebeceb] hover:bg-[#fbd502] text-[#1e6508] w-12 h-12 flex items-center justify-center rounded-full shadow-sm transition duration-300"
                      >
                        <i className="fab fa-facebook-f text-lg"></i>
                      </a>
                    )}
                    {contactContent.twitter_url && contactContent.twitter_url !== "#" && (
                      <a
                        href={contactContent.twitter_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bg-[#ebeceb] hover:bg-[#fbd502] text-[#1e6508] w-12 h-12 flex items-center justify-center rounded-full shadow-sm transition duration-300"
                      >
                        <i className="fab fa-twitter text-lg"></i>
                      </a>
                    )}
                    {contactContent.instagram_url && contactContent.instagram_url !== "#" && (
                      <a
                        href={contactContent.instagram_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bg-[#ebeceb] hover:bg-[#fbd502] text-[#1e6508] w-12 h-12 flex items-center justify-center rounded-full shadow-sm transition duration-300"
                      >
                        <i className="fab fa-instagram text-lg"></i>
                      </a>
                    )}
                    {contactContent.linkedin_url && contactContent.linkedin_url !== "#" && (
                      <a
                        href={contactContent.linkedin_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bg-[#ebeceb] hover:bg-[#fbd502] text-[#1e6508] w-12 h-12 flex items-center justify-center rounded-full shadow-sm transition duration-300"
                      >
                        <i className="fab fa-linkedin-in text-lg"></i>
                      </a>
                    )}
                    {contactContent.youtube_url && contactContent.youtube_url !== "#" && (
                      <a
                        href={contactContent.youtube_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bg-[#ebeceb] hover:bg-[#fbd502] text-[#1e6508] w-12 h-12 flex items-center justify-center rounded-full shadow-sm transition duration-300"
                      >
                        <i className="fab fa-youtube text-lg"></i>
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {/* Google Map */}
              <div className="mt-12 rounded-2xl overflow-hidden shadow-lg border border-[#145006]/20">
                {contactContent.map_embed_url ? (
                  <iframe
                    title="CRRDC Location Map"
                    className="w-full h-56 md:h-64"
                    src={contactContent.map_embed_url}
                    allowFullScreen
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  ></iframe>
                ) : (
                  <div className="w-full h-56 md:h-64 bg-gray-200 flex items-center justify-center">
                    <p className="text-gray-500">Map embed URL not provided</p>
                  </div>
                )}
              </div>
            </div>

            {/* Right side - contact form */}
            <div className="md:w-1/2 mt-10 md:mt-0">
              <form
                className="bg-[#ebeceb] p-10 rounded-2xl shadow-lg border border-gray-200"
                onSubmit={handleSubmit}
              >
                <h3 className="text-2xl font-bold text-[#1e6508] mb-8">
                  Send Us a Message
                </h3>

                <div className="space-y-6">
                  <div>
                    <label htmlFor="name" className="block text-gray-700 font-medium mb-2">
                      Your Name
                    </label>
                    <input
                      type="text"
                      id="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                      placeholder="Enter your name"
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="email" className="block text-gray-700 font-medium mb-2">
                      Email Address
                    </label>
                    <input
                      type="email"
                      id="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                      placeholder="Enter your email"
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="subject" className="block text-gray-700 font-medium mb-2">
                      Subject
                    </label>
                    <input
                      type="text"
                      id="subject"
                      value={formData.subject}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                      placeholder="Enter subject"
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="message" className="block text-gray-700 font-medium mb-2">
                      Message
                    </label>
                    <textarea
                      id="message"
                      value={formData.message}
                      onChange={handleInputChange}
                      rows={5}
                      className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                      placeholder="Write your message here..."
                      required
                    ></textarea>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className={`w-full font-bold py-3 px-6 rounded-lg shadow-md transition duration-300 ${
                      isSubmitting
                        ? 'bg-gray-400 cursor-not-allowed text-gray-200'
                        : 'bg-[#1e6508] hover:bg-[#154a06] text-white'
                    }`}
                  >
                    {isSubmitting ? 'Sending...' : 'Send Message'}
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