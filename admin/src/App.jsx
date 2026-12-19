import { useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import Sidebar from "./components/Sidebar";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Movies from "./pages/Movies";
import Genres from "./pages/Genres";
import Users from "./pages/Users";
import Watchlists from "./pages/Watchlists";

function App() {
  const [isOpen, setIsOpen] = useState(false);

  const [isLoggedIn, setIsLoggedIn] = useState(
    Boolean(localStorage.getItem("token"))
  );

  // Logged-out visitors see the login page at whatever URL they opened,
  // and land on that same page after signing in.
  if (!isLoggedIn) {
    return <Login setIsLoggedIn={setIsLoggedIn} />;
  }

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-crown-ink">
        <Sidebar
          isOpen={isOpen}
          setIsOpen={setIsOpen}
          setIsLoggedIn={setIsLoggedIn}
        />

        <div className="min-h-screen lg:pl-64">
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route
              path="/dashboard"
              element={<Dashboard setIsOpen={setIsOpen} />}
            />
            <Route path="/movies" element={<Movies setIsOpen={setIsOpen} />} />
            <Route path="/genres" element={<Genres setIsOpen={setIsOpen} />} />
            <Route path="/users" element={<Users setIsOpen={setIsOpen} />} />
            <Route
              path="/watchlists"
              element={<Watchlists setIsOpen={setIsOpen} />}
            />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </div>
      </div>
    </BrowserRouter>
  );
}

export default App;
