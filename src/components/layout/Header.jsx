
import logo from "../../assets/logo-chirey.png";

function Header({ cartCount, onCartClick }) {
  return (
    <>
      <div className="announcement">
        Envíos a todo el país.
      </div>

      <header className="header">
        <a className="brand" href="#" aria-label="CHIREY - Inicio">
          <img
            src={logo}
            alt="CHIREY"
            className="brand-logo"
          />
        </a>

        <nav className="navigation">
          <a href="#tienda">Novedades</a>
          <a href="#tienda">Hombre</a>
          <a href="#tienda">Mujer</a>
          <a href="#ofertas">Ofertas</a>
        </nav>

        <button
          className="cart-button"
          onClick={onCartClick}
          aria-label={`Abrir carrito, ${cartCount} productos`}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="9" cy="21" r="1" />
            <circle cx="20" cy="21" r="1" />
            <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
          </svg>

          <span className="cart-label">Carrito</span>

          <span className="cart-count">
            {cartCount}
          </span>
        </button>
      </header>
    </>
  );
}

export default Header;
