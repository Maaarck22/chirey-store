import logo from "../../assets/logo-chirey.png";
function Footer() {
  return (
    <footer className="footer" id="ofertas">
      <div>
        <a className="brand" href="#" aria-label="CHIREY - Inicio">
          <img
            src={logo}
            alt="CHIREY"
            className="brand-logo"
          />
        </a>
        <p>Diseñados para moverte. Hechos para destacar.</p>
      </div>

      <div className="footer-links">
        <a href="#tienda">Tienda</a>
        <a href="#tienda">Colecciones</a>
        <a href="#ofertas">Ofertas</a>
      </div>

      <small>© {new Date().getFullYear()} CHIREY Original Brand.</small>
    </footer>
  );
}

export default Footer;
