import "./styles/styles.css";
import Header from "./components/Header.jsx";
import Recorder from "./components/Recorder/index.jsx";

export const App = () => (
  <div className="main-bg">
    <Header />
    <section className="card">
      <h2 className="dotgothic16-regular"> Record your melody</h2>
      <Recorder />
    </section>
  </div>
);
