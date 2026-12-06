
function Cart({
  isOpen,
  cart,
  onClose,
  onUpdateQuantity,
  onRemove,
  onCheckout,
  getCartItemKey,
}) {
  const subtotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  const formatPrice = (price) =>
    `$${Number(price).toFixed(2)}`;

  if (!isOpen) return null;

  return (
    <div className="cart-overlay" onClick={onClose}>
      <aside
        className="cart-panel"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="cart-header">
          <h2>MI CARRITO</h2>

          <button onClick={onClose} aria-label="Cerrar carrito">
            ✕
          </button>
        </div>

        {cart.length === 0 ? (
          <div className="cart-empty">
            <p>Tu carrito está vacío.</p>
            <button onClick={onClose}>SEGUIR COMPRANDO</button>
          </div>
        ) : (
          <>
            <div className="cart-items">
              {cart.map((item) => {
                const key = getCartItemKey(item);

                return (
                  <article className="cart-item" key={key}>
                    <div className="cart-item-info">
                      <h3>{item.name}</h3>

                      <p>{formatPrice(item.price)}</p>

                      <p className="cart-item-variant">
                        Talla: {item.selectedSize}
                      </p>

                      <p className="cart-item-variant">
                        Color: {item.selectedColor}
                      </p>

                      <div className="cart-quantity">
                        <button
                          onClick={() =>
                            onUpdateQuantity(key, item.quantity - 1)
                          }
                          aria-label="Disminuir cantidad"
                        >
                          −
                        </button>

                        <span>{item.quantity}</span>

                        <button
                          onClick={() =>
                            onUpdateQuantity(key, item.quantity + 1)
                          }
                          aria-label="Aumentar cantidad"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <div className="cart-item-actions">
                      <strong>
                        {formatPrice(item.price * item.quantity)}
                      </strong>

                      <button
                        className="cart-remove"
                        onClick={() => onRemove(key)}
                      >
                        Eliminar
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="cart-summary">
              <div className="cart-subtotal">
                <span>Subtotal</span>
                <strong>{formatPrice(subtotal)}</strong>
              </div>

              <p>
                El costo de envío se confirma al realizar el pedido.
              </p>

              <button
                className="cart-checkout"
                onClick={onCheckout}
              >
                CONTINUAR POR WHATSAPP
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}

export default Cart;
