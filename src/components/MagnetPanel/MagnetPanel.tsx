import {useEffect, useState} from "react";
import "./MagnetPanel.css";
import {useTravelMagnets} from "@/context/TravelMagnetsContext.tsx";
import type {TravelMagnet} from "@/lib/travelMagnet.ts";
import {useTranslation} from "react-i18next";
import {countryName} from "@/utils/localized.ts";

const MAGNET_ROTATIONS = [-5, 4, -3, 6, -6, 3]
const MAGNET_SIZES = [150, 125, 170, 135, 160, 140]
const MAGNET_OFFSETS = [0, 26, -14, 34, -8, 18]

const TILT_ZONES = ['tl', 'tc', 'tr', 'ml', 'mc', 'mr', 'bl', 'bc', 'br']

export default function MagnetPanel() {
  const {travelMagnets, status} = useTravelMagnets();
  const [selected, setSelected] = useState<TravelMagnet | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const {t} = useTranslation();
  useEffect(() => {
    setZoomed(false);
    if (!selected) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selected]);

  return (
    <section className="magnet-section" aria-labelledby="magnet-heading" id={"magnets"}>
      <header className="magnet-section__header">
        <p className="eyebrow">{t('magnets.eyebrow')}</p>
        <h2 id="magnet-heading">{t('magnets.title')}</h2>
        <p className="magnet-section__subtitle">
          <span className="magnet-section__subtitle-star" aria-hidden="true">✳</span>
          {t('magnets.hint')}
        </p>
      </header>

      <div className="magnet-board">
        <div className="magnet-board__grid">
          {travelMagnets.map((magnet, index) => (
            <button
              className="magnet-item"
              key={magnet.id}
              type="button"
              style={{
                "--magnet-rotation": `${MAGNET_ROTATIONS[index % MAGNET_ROTATIONS.length]}deg`,
                "--magnet-size": `${MAGNET_SIZES[index % MAGNET_SIZES.length]}px`,
                "--magnet-offset": `${MAGNET_OFFSETS[index % MAGNET_OFFSETS.length]}px`,
                "--magnet-image": `url("${magnet.image}")`,
              } as React.CSSProperties}
              onClick={() => setSelected(magnet)}
              aria-label={`View ${magnet.city}${magnet.country ? `, ${magnet.country}` : ""} magnet${magnet.isNew ? ` (${t('magnets.new')})` : ""}`}
            >
              {TILT_ZONES.map(zone => (
                <span className={`magnet-item__zone magnet-item__zone--${zone}`} key={zone} aria-hidden="true" />
              ))}
              {magnet.isNew && (
                <span className="magnet-item__badge" aria-hidden="true">
                  <span className="magnet-item__badge-star">✳</span>
                  {t('magnets.new')}
                  <span className="magnet-item__badge-twinkle">✦</span>
                </span>
              )}
              <span className="magnet-item__object">
                <img
                    src={magnet.image}
                    alt={`${magnet.city} souvenir magnet`}
                    loading="lazy" />
                <span className="magnet-item__shine" aria-hidden="true" />
              </span>
            </button>
          ))}
          {travelMagnets.length === 0 && status !== 'loading' && (
            <p className="magnet-board__empty">Your collection will find its place here.</p>
          )}
        </div>
      </div>

      {selected && (
        <div
          className="magnet-dialog-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelected(null);
          }}
        >
          <section
            className="magnet-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="magnet-dialog-title"
          >
            <button
              className="magnet-dialog__close"
              type="button"
              onClick={() => setSelected(null)}
              aria-label="Close magnet details"
            >
              ×
            </button>
            <button
              className={`magnet-dialog__image${zoomed ? " is-zoomed" : ""}`}
              type="button"
              onClick={() => setZoomed(value => !value)}
              aria-pressed={zoomed}
              aria-label={t('magnets.modal.zoom', {defaultValue: 'Zoom picture'})}
            >
              <img src={selected.image} alt={`${selected.city} souvenir magnet`} />
            </button>
            <div className="magnet-dialog__details">
              <p className="eyebrow">{t('magnets.modal.title')}</p>
              <h3 id="magnet-dialog-title">{selected.city}</h3>
              {selected.country &&
                <p className="magnet-dialog__country">
                  <i>{countryName(t,selected.country)}</i>
                </p>}
              {selected.year &&
                <p className="magnet-dialog__year">
                  {selected.year}
                </p>}
              {selected.title &&
                <p className="magnet-dialog__memory">
                  {selected.title}
                </p>}
            </div>
          </section>
        </div>
      )}
    </section>
  );
}
