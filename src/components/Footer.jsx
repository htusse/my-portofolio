import React from 'react';
import { FaArrowRight } from 'react-icons/fa';
import { useT } from '../i18n';
import PatternBand from './PatternBand';
import './Footer.css';

const Footer = () => {
  const t = useT();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="site-footer" id="contact">
      <div className="footer-contact">
        <div className="container">
        <div className="footer-top">
          <div className="footer-cta">
            <span className="footer-cta-label">{t('footer.contactLabel')}</span>
            <h2 className="footer-cta-title">{t('footer.contactTitle')}</h2>
            <p className="footer-cta-text">{t('footer.contactText')}</p>
          </div>

          <div className="footer-actions">
            <a href="mailto:hervetusse@gmail.com" className="btn footer-btn-primary">
              hervetusse@gmail.com
            </a>
            <div className="footer-social">
              <a
                href="https://www.linkedin.com/in/herve-tusse-8a2479177/"
                className="btn footer-btn-secondary"
                target="_blank"
                rel="noopener noreferrer"
              >
                LinkedIn
                <FaArrowRight aria-hidden="true" />
              </a>
              <a
                href="https://github.com/htusse"
                className="btn footer-btn-secondary"
                target="_blank"
                rel="noopener noreferrer"
              >
                GitHub
                <FaArrowRight aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
        </div>
      </div>

      <PatternBand variant="foot" />

      <div className="container">
        <div className="footer-bottom">
          <p className="footer-copyright">{t('footer.copyright', { year: currentYear })}</p>
          <p className="footer-place">
            <a href="https://xcellencetech.africa/">Xcellence Tech</a> · {t('footer.location')}
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
