import { NavLink, Outlet } from "react-router-dom";
import ResolveLogo from "./ResolveLogo";
import "../styles/fee-learning.css";

export default function LearningLayout() {
  return (
    <div className="fee-app">
      <header className="fee-topbar">
        <NavLink className="fee-brand" to="/"><ResolveLogo /></NavLink>
        <nav className="fee-nav" aria-label="Learning navigation">
          <NavLink to="/learning">Context Dashboard</NavLink>
          <NavLink to="/learning/forms">Form Demo</NavLink>
          <NavLink to="/">Main App</NavLink>
        </nav>
      </header>
      <main className="fee-content"><Outlet /></main>
      <footer className="fee-footer">Resolve360 · React Router · Context API · Redux Toolkit</footer>
    </div>
  );
}
