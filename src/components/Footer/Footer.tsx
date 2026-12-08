import Brand from "../Brand/Brand.tsx";
import "./Footer.css";
import {useTranslation} from "react-i18next";
import SpecularButton from "@/components/SpecularButton/SpecularButton.tsx";
import {ArrowUpRight} from "lucide-react";

const PORTFOLIO_URL = "https://samueljmacedo.github.io/portfolio";

const Footer = () => {
    const {t} = useTranslation();
    return (
        <footer className="footer">
            <div className="section-wrap footer-inner">
                <Brand className="footer-brand" />
                <p>{t('header.title')}</p>
                <div className="footer-right meta-label">
                    <span>© {new Date().getFullYear()} · {t('footer.rights')}</span>
                    <a href="#home">{t('footer.back')} ↑</a>
                </div>
                <SpecularButton
                  href={PORTFOLIO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  size="sm"
                  radius={18}
                  textColor="#1f4c34"
                  lineColor="#c18d69"
                  baseColor="#1f4c34"
                  tint="#ffffff"
                  tintOpacity={0.6}
                  intensity={1}
                  idleIntensity={0.35}
                  shineSize={10}
                  shineFade={34}
                  thickness={1.2}
                  glow={1}
                  followMouse={false}
                  proximity={250}
                  autoAnimate={true}
                >
                    <ArrowUpRight size={"20"}/>{t('footer.hireMe')}
                </SpecularButton>
            </div>
        </footer>
    );
}

export default Footer;
