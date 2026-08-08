import React from 'react';
import {
  FaLinkedin,
  FaGithub,
  FaEnvelope,
  FaPhone,
  FaDownload,
  FaMapMarkerAlt,
  FaArrowUp,
} from 'react-icons/fa';
import CopyEmail from './CopyEmail';
import './Footer.css';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="site-footer" id="contact">
      <div className="container">
        <div className="footer-top">
          <div className="footer-cta">
            <span className="footer-cta-label">Contact</span>
            <h2 className="footer-cta-title">Let&rsquo;s build something together</h2>
            <p className="footer-cta-text">
              I'm open to new opportunities and interesting projects. Whether you have a
              role in mind or just want to talk shop, my inbox is always open.
            </p>

            <div className="footer-actions">
              <a href="mailto:hervetusse@gmail.com" className="footer-btn footer-btn-primary">
                <FaEnvelope />
                Get in touch
              </a>
              <a
                href="/Herve_Tusse_Resume.pdf"
                className="footer-btn footer-btn-secondary"
                download
              >
                <FaDownload />
                Download CV
              </a>
            </div>
          </div>

          <div className="footer-reach">
            <span className="footer-reach-label">Direct</span>
            <div className="footer-contact-list">
              <span className="footer-contact-pair">
                <a href="mailto:hervetusse@gmail.com" className="footer-contact-item">
                  <FaEnvelope />
                  <span>hervetusse@gmail.com</span>
                </a>
                <CopyEmail className="on-ink" />
              </span>
              <a href="tel:+27641704892" className="footer-contact-item">
                <FaPhone />
                <span>+27 64 170 4892</span>
              </a>
              <span className="footer-contact-item">
                <FaMapMarkerAlt />
                <span>Pretoria, South Africa</span>
              </span>
            </div>

            <div className="footer-social">
              <a
                href="https://www.linkedin.com/in/herve-tusse-8a2479177/"
                className="footer-social-link"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Visit LinkedIn profile"
              >
                <FaLinkedin />
              </a>
              <a
                href="https://github.com/htusse"
                className="footer-social-link"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Visit GitHub profile"
              >
                <FaGithub />
              </a>
              <a
                href="mailto:hervetusse@gmail.com"
                className="footer-social-link"
                aria-label="Send email"
              >
                <FaEnvelope />
              </a>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <p className="footer-copyright">
            © {currentYear} Herve Tusse. Built with React.
          </p>
          <button className="footer-top-btn" onClick={scrollToTop}>
            Back to top
            <FaArrowUp />
          </button>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
