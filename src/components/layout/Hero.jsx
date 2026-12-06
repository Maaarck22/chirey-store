
import { useState } from "react";

import heroDecorationImg from "../../assets/hero-chirey.jpg";

function Hero() {
  const [transitioning, setTransitioning] = useState(false);

  const handleShopClick = () => {
    const tienda = document.getElementById("tienda");

    if (!tienda || transitioning) return;

    setTransitioning(true);

    setTimeout(() => {
      tienda.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });

      setTimeout(() => {
        setTransitioning(false);
      }, 900);
    }, 250);
  };

  return (
    <section
      className={`hero ${transitioning ? "hero-transitioning" : ""}`}
    >
      <div className="hero-content">
        <span className="eyebrow hero-animate hero-delay-1">
          CHIREY ORIGINAL BRAND
        </span>

        <h1 className="hero-animate hero-delay-2">
          NADA
          <br />
          TE <span>DETIENE</span>
        </h1>

        <p className="hero-animate hero-delay-3">
          Ropa deportiva diseñada para rendir al máximo.
          Tejidos ligeros, cortes que acompañan cada
          movimiento y colores que se notan desde lejos.
        </p>

<button
  type="button"
  className="primary-button hero-animate hero-delay-4"
  onClick={handleShopClick}
  disabled={transitioning}
>
  <span className="button-label">Comprar ahora</span>
  <span className="button-arrow" aria-hidden="true">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
         strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14" />
      <path d="M13 6l6 6-6 6" />
    </svg>
  </span>
</button>
      </div>

      <div className="hero-decoration" aria-hidden="true">
        <img
          src={heroDecorationImg}
          alt=""
          className="hero-decoration-img"
        />
      </div>
    </section>
  );
}

export default Hero;
