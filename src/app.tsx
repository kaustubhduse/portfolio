import { MotionConfig } from "framer-motion";
import { BrowserRouter } from "react-router-dom";

import {
  About,
  Contact,
  Experience,
  Hero,
  Navbar,
  Tech,
  Works,
  StarsCanvas,
} from "./components";
import Footer from "./components/footer";
import { BackToTop, ScrollProgress } from "./components/scroll-ui";

// App
const App = () => {
  return (
    // reducedMotion="user" makes every framer animation in the tree collapse
    // to a plain opacity change when the OS asks for less motion, so the
    // preference is honoured once here instead of per component.
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <ScrollProgress />

        <div className="relative z-0 bg-primary">
          <div className="bg-hero-pattern bg-cover bg-no-repeat bg-center">
            <Navbar />
            <Hero />
          </div>

          <About />
          <Experience />
          <Tech />
          <Works />

          {/* Contact */}
          <div className="relative z-0">
            <Contact />
            <StarsCanvas />
          </div>

          <Footer />
          <BackToTop />
        </div>
      </BrowserRouter>
    </MotionConfig>
  );
};

export default App;
