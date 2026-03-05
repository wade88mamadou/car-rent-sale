import { Link, useNavigate } from 'react-router-dom';
import { clearAuth, getRole, getToken, getUsername } from './api';

export default function NavBar() {
  const nav = useNavigate();
  const token = getToken();
  const role = getRole();
  const username = getUsername();

  const logout = () => {
    clearAuth();
    nav('/cars');
  };

  return (
    <div className="navbar">
      <div className="navbarLeft">
        <div className="navBrand" onClick={() => nav('/cars')} role="button" tabIndex={0}>
          <div className="logo" />
          <div>
            <div className="navTitle">Car App</div>
            <div className="navSub">Vente & location — MVP</div>
          </div>
        </div>

        <div className="navLinks">
          <Link className="navLink" to="/cars">Voitures</Link>
          {token && <Link className="navLink" to="/requests">Mes demandes</Link>}
          {token && role === 'ADMIN' && <Link className="navLink" to="/admin/requests">Admin demandes</Link>}
          {token && role === 'ADMIN' && <Link className="navLink" to="/admin/cars">Admin voitures</Link>}
        </div>
      </div>

      <div className="navbarRight">
        {!token ? (
          <>
            <Link className="navLink" to="/login">Login</Link>
            <Link className="navLink" to="/register">Register</Link>
          </>
        ) : (
          <>
            <span className="navUser">{username || 'connecté'}{role ? ` (${role})` : ''}</span>
            <button className="button" onClick={logout}>Logout</button>
          </>
        )}
      </div>
    </div>
  );
}
