import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Home from "./pages/Home";
import AuthPage from "./pages/AuthPage";
import Genres from "./pages/Genres";
import MovieDetails from "./pages/MovieDetails";
import MyList from "./pages/MyList";
import PaymentVerify from "./pages/PaymentVerify";
import Search from "./pages/Search";
import Watch from "./pages/Watch";

// Full-screen pages that look better without the footer.
const NO_FOOTER = ["/signin", "/join", "/watch/", "/payment/"];

function Layout() {
  const { pathname } = useLocation();
  const showFooter = !NO_FOOTER.some((path) => pathname.startsWith(path));

  return (
    <>
      <Navbar />

      <Routes>
        <Route path="/" element={<Home />} />

        <Route path="/join" element={<AuthPage />} />
        <Route path="/signin" element={<AuthPage />} />
        {/* Old address, kept so existing links still work. */}
        <Route path="/join-prime" element={<Navigate to="/join" replace />} />

        <Route path="/genres" element={<Genres />} />
        <Route path="/search" element={<Search />} />
        <Route path="/my-list" element={<MyList />} />

        {/* Individual movie details */}
        <Route path="/movies/:id" element={<MovieDetails />} />

        {/* Full movie watching page */}
        <Route path="/watch/:id" element={<Watch />} />

        {/* Paystack payment verification */}
        <Route path="/payment/verify" element={<PaymentVerify />} />

        {/* Redirect unknown URLs to Home */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {showFooter && <Footer />}
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Layout />
    </BrowserRouter>
  );
}

export default App;
