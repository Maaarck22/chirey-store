
import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function AdminLogin() {
  const { signIn, session, loading, isAdmin } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  if (loading) {
    return <p>Verificando sesión...</p>;
  }

  if (session && isAdmin) {
    return <Navigate to="/admin" replace />;
  }



    const handleSubmit = async (event) => {
        event.preventDefault();

        setError("");
        setSubmitting(true);

        try {
            const profile = await signIn(email.trim(), password);

            console.log("Perfil recibido:", profile);

            if (!profile) {
                setError("No se encontró el perfil del usuario en Supabase.");
                return;
            }

            if (profile.role !== "admin") {
                setError("Tu cuenta no tiene permisos de administrador.");
                return;
            }

            navigate("/admin", { replace: true });

        } catch (err) {
            console.error("Error completo de autenticación:", err);

            setError(err.message || "Error desconocido al iniciar sesión.");

        } finally {
            setSubmitting(false);
        }
    };



  return (
    <main className="admin-login-page">
      <section className="admin-login-card">
        <div className="admin-login-brand">
          <h1>CHIREY</h1>
          <span>ADMINISTRATION</span>
        </div>

        <div className="admin-login-heading">
          <h2>Bienvenido</h2>
          <p>Ingresa tus credenciales para administrar la tienda.</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="admin-form-group">
            <label htmlFor="admin-email">Correo electrónico</label>
            <input
              id="admin-email"
              type="email"
              placeholder="admin@chirey.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="username"
              required
            />
          </div>

          <div className="admin-form-group">
            <label htmlFor="admin-password">Contraseña</label>

            <div className="admin-password-wrapper">
              <input
                id="admin-password"
                type={showPassword ? "text" : "password"}
                placeholder="Ingresa tu contraseña"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                required
              />

              <button
                type="button"
                className="admin-password-toggle"
                onClick={() => setShowPassword((current) => !current)}
              >
                {showPassword ? "Ocultar" : "Mostrar"}
              </button>
            </div>
          </div>

          {error && (
            <p className="admin-login-error" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="admin-login-button"
            disabled={submitting}
          >
            {submitting ? "Verificando..." : "Iniciar sesión"}
          </button>
        </form>

        <a href="/" className="admin-back-link">
          Volver a la tienda
        </a>
      </section>
    </main>
  );
}

export default AdminLogin;
